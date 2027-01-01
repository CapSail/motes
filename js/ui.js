'use strict';
// Motes — the panels: two people at the bottom, a window into a mind, the story so far.

var U = K.UI = { open: null, tab: 'mind', lastBody: '' };
var $ = function (id) { return document.getElementById(id); };
U.GOALS = {
  drink: 'Get a drink', eat: 'Find food', sleep: 'Sleep', warm: 'Get warm', heal: 'Get well', talk: 'Be with the other', share: 'Share food', teach: 'Teach something',
  provide: 'Hunt and fish for both of them', camp: 'Make a camp', reap: 'Gather something rare', watchfire: 'Light a watch fire', l_kite: 'Fly the kite', comfort: 'Comfort the other', pack: 'Pack for a journey', odyssey: 'Sail somewhere new', reunite: 'Find the other again', homeward: 'Sail for home', trek: 'Walk on, further in', watch: 'Watch and learn', gift: 'Give a gift', explore: 'Explore', experiment: 'Experiment', collect: 'Pick things up', make: 'Make something',
  industry: 'Make stronger tools', homestead: 'Improve the home', repair: 'Mend the roof',
  fuel: 'Feed the fire', relight: 'Relight the fire', stock: 'Store food', art: 'Make art', music: 'Play music', cookdish: 'Invent a dish', garden: 'Plant', pray: 'Speak to the sky',
  dream: 'Work on the dream', work: 'Build together', probe: 'Try the tool on something', fetch: 'See what fell', hunt: 'Hunt', fish: 'Go fishing', makeup: 'Make up', beacon: 'Light the tower', rescue: 'Fetch the other home',
  snare: 'Check the snare', voyage: 'Cross the sea', 'return': 'Go home across the sea', home: 'Go home', rest: 'Rest', wander: 'Wander', down: 'Collapsed'
};
for (var lg in K.LIFE) if (lg !== 'raise' && lg !== 'light') U.GOALS['l_' + lg] = K.LIFE[lg].name;
U.GOALS.l_story = 'Tell a story'; U.GOALS.guided = 'Go where you pointed';
U.NEEDS = [['food', 'Food', '#e8a04a'], ['water', 'Water', '#5fb5e0'], ['energy', 'Energy', '#b39ae8'], ['warmth', 'Warmth', '#ff7a59'], ['health', 'Health', '#e05a6a'], ['social', 'Company', '#ffd25c'], ['fun', 'Fun', '#9ccf6a'], ['novelty', 'Newness', '#8fd3ff']];
U.EMO = { joy: 'happy', fear: 'afraid', sad: 'sad', anger: 'cross', wonder: 'amazed', pride: 'proud', love: 'loving', lonely: 'lonely', disgust: 'queasy' };
U.TRAIT = function (t) {
  var out = [];
  out.push(t.open > 0.66 ? 'endlessly curious' : t.open < 0.42 ? 'sticks to what works' : 'curious');
  out.push(t.consc > 0.66 ? 'careful, plans ahead' : t.consc < 0.42 ? 'lives in the moment' : 'steady');
  out.push(t.extra > 0.66 ? 'loves company' : t.extra < 0.42 ? 'quiet' : 'sociable');
  out.push(t.agree > 0.66 ? 'very kind' : t.agree < 0.45 ? 'independent' : 'warm');
  out.push(t.neuro > 0.6 ? 'worries a lot' : t.neuro < 0.3 ? 'calm' : 'sensitive');
  out.push(t.iq > 1.25 ? 'quick-witted' : 'thoughtful');
  return out;
};
U.bond = function (aff) {
  return aff < -0.2 ? 'wary of each other' : aff < 0.15 ? 'strangers' : aff < 0.35 ? 'companions' : aff < 0.55 ? 'friends' : aff < 0.75 ? 'close' : 'inseparable';
};
U.desc = function (W, a) {
  var te = K.topEmotion(a), m = K.mood(a);
  var mood = m > 0.45 ? 'content' : m > 0.15 ? 'alright' : m > -0.2 ? 'uneasy' : m > -0.5 ? 'unhappy' : 'miserable';
  return te ? U.EMO[te] : mood;
};

U.init = function (W) {
  var cards = $('cards');
  cards.innerHTML = W.agents.map(function (a) {
    return '<button class="card" id="card' + a.idn + '" data-i="' + a.idn + '"><canvas width="32" height="32"></canvas><div><div class="nm"><span class="n"></span><i class="m"></i></div><div class="dn"></div><div class="wk"><i></i></div><div class="bars">' +
      U.NEEDS.slice(0, 5).map(function (n) { return '<span title="' + n[1] + '"><i style="background:' + n[2] + '"></i></span>'; }).join('') + '</div></div></button>';
  }).join('');
  cards.querySelectorAll('.card').forEach(function (b) { b.onclick = function () { U.openSheet(+b.dataset.i); K.Main.snap(+b.dataset.i); }; });
  $('sheetPic').onclick = $('sheetName').onclick = function () { if (U.open != null) K.Main.snap(U.open); };
  $('sheetX').onclick = U.closeSheet;
  var tabs = [['mind', 'Mind'], ['brain', 'Brain'], ['thoughts', 'Thoughts'], ['memory', 'Memory'], ['knows', 'Knows'], ['words', 'Words'], ['bond', 'Bond']];
  $('tabs').innerHTML = tabs.map(function (t) { return '<button role="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('');
  $('tabs').querySelectorAll('button').forEach(function (b) { b.onclick = function () { U.tab = b.dataset.t; U.lastBody = ''; $('tabBody').scrollTop = 0; U.renderSheet(); }; });
  $('ovX').onclick = U.closeOverlay;
  $('overlay').onclick = function (e) { if (e.target.id === 'overlay') U.closeOverlay(); };
  $('menuBtn').onclick = U.menu;
  U.renderCards();
};
U.renderCards = function () {
  var W = K.W;
  W.agents.forEach(function (a) {
    var el = $('card' + a.idn); if (!el) return;
    el.classList.toggle('sel', U.open === a.idn);
    el.querySelector('.n').textContent = K.nameOf(W, a);
    el.querySelector('.m').textContent = a.asleep ? 'asleep' : a.down ? 'collapsed' : U.desc(W, a);
    var dn = el.querySelector('.dn'); if (dn.textContent !== a.doing) { dn.textContent = a.doing; dn.style.fontSize = ''; if (dn.scrollWidth > dn.clientWidth) dn.style.fontSize = Math.max(10, Math.floor(24 * dn.clientWidth / dn.scrollWidth) / 2) + 'px'; }
    var pg = K.Show.progress(a), wk = el.querySelector('.wk'); wk.className = 'wk' + (pg ? pg.build ? ' on big' : ' on' : ''); wk.firstChild.style.width = pg ? Math.round(pg.f * 100) + '%' : '0';
    var bars = el.querySelectorAll('.bars i');
    U.NEEDS.slice(0, 5).forEach(function (n, i) { bars[i].style.width = Math.round(a.needs[n[0]] * 100) + '%'; });
    R.portrait(a, el.querySelector('canvas'));
  });
};
U.openSheet = function (i) {
  U.open = i; R.sel = i; U.lastBody = ''; K.Main.aim(i);
  $('sheet').hidden = false; $('cards').style.visibility = 'hidden';
  if (window.innerWidth < 900) while ($('toasts').children.length > 1) $('toasts').removeChild($('toasts').firstChild);
  U.renderSheet(); U.renderCards();
};
// names in any piece of writing (already escaped) become something to tap: it takes you to them
U.names = function (html) {
  var W = K.W; W.agents.forEach(function (a) { html = html.replace(new RegExp('\\b' + K.nameOf(W, a) + '\\b(?![^<]*>)', 'g'), '<span class="pn" role="link" data-p="' + a.idn + '">$&</span>'); }); return html;
};
U.closeSheet = function () { U.open = null; R.sel = null; $('sheet').hidden = true; $('cards').style.visibility = ''; U.renderCards(); };

U.renderSheet = function () {
  if (U.open == null) return;
  var W = K.W, a = W.agents[U.open];
  $('sheetName').textContent = K.nameOf(W, a);
  $('sheetDoing').textContent = U.tab === 'mind' ? K.cap(U.desc(W, a)) : (a.asleep ? 'Asleep' : K.cap(a.doing)) + ' · ' + U.desc(W, a);
  R.portrait(a, $('sheetPic'));
  $('tabs').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === U.tab); }); U.tabEdge();
  var html = U['tab_' + U.tab](W, a); if (/memory|thoughts|bond/.test(U.tab)) html = U.names(html);
  if (html !== U.lastBody) { // what they are reading stays put, even when something new arrives above it
    var tb = $('tabBody'), st = tb.scrollTop, h0 = tb.scrollHeight, fed = U.lastBody && st > 6 && (U.tab === 'thoughts' || U.tab === 'memory');
    tb.innerHTML = html; tb.scrollTop = fed ? st + tb.scrollHeight - h0 : st; U.lastBody = html;
  }
  if (U.tab === 'brain') K.Brain.attach();
  if ($('mindBar')) { var mp = K.Show.progress(a); $('mindBar').style.width = (mp ? Math.round(mp.f * 100) : 0) + '%'; }
  var acts = [['follow', R.follow === a.idn ? 'Following' : 'Follow', R.follow === a.idn], ['whisper', 'Whisper', false], ['gift', 'Gift', false]];
  acts.splice(1, 0, ['talk', 'Speak', false]);
  var ah = acts.map(function (x) { return '<button data-a="' + x[0] + '"' + (x[2] ? ' class="hot"' : '') + '>' + x[1] + '</button>'; }).join('');
  if ($('acts').dataset.h !== ah) {
    $('acts').innerHTML = ah; $('acts').dataset.h = ah;
    $('acts').querySelectorAll('button').forEach(function (b) { b.onclick = function () { U.action(b.dataset.a, a); }; });
  }
};
U.bar = function (label, v, col, note) {
  return '<div class="row"><span>' + label + '</span><span class="b"><i style="width:' + Math.round(K.clamp(v, 0, 1) * 100) + '%;background:' + col + '"></i></span><em>' + (note != null ? note : Math.round(v * 100)) + '</em></div>';
};
U.stepText = function (W, a, s) {
  var d = K.doingText(W, a, s);
  if (s.a === 'craft' && s.rid) d = K.recipeName(s.rid);
  return K.esc(K.cap(d));
};
U.tab_mind = function (W, a) { // redrawn every couple of seconds, not every moment, so it can be read
  var c = U._mind, now = performance.now(); if (c && c.W === W && c.a === a && now - c.t < 2500) return c.h;
  U._mind = { W: W, a: a, t: now, h: U.mindHtml(W, a) }; return U._mind.h;
};
U.mindHtml = function (W, a) {
  var h = '';
  var g = a.goal ? (U.GOALS[a.goal.g] || a.goal.g) : 'Deciding';
  var s = K.Show.story(W, a), line = function (l, x, cls) { return '<div class="ln ' + cls + '"><em>' + l + '</em><span class="one">' + (K.esc(x) || '&nbsp;') + '</span></div>'; };
  h += '<div class="now plan"><b class="one">' + K.esc(g) + '</b><span class="muted one">' + K.esc(a.goal && a.goal.why ? 'Because: ' + a.goal.why : 'Thinking it over') + '</span>' +
    line('Just did', s.did, 'past') + line('Now', s.now, 'cur') + '<span class="ab"><i id="mindBar"></i></span>' + line('Next', s.next, 'nxt') + '</div>';
  var last = a.thoughts[a.thoughts.length - 1];
  h += '<p class="th last" style="margin-top:10px"><span>' + K.esc(last ? last.text : 'Quiet so far.') + '</span><small>' + (last ? K.agoText(W.t - last.t) : '') + '</small></p>';
  if (a.amb) {
    var wk = a.amb.work && K.workOf(W), fr = wk ? K.workFrac(wk) : a.amb.work ? 1 : 1 - (a.amb.left == null ? a.amb.n0 || 1 : a.amb.left) / (a.amb.n0 || 1);
    var nx = wk ? Object.keys(K.WORKS[wk.w].need).map(function (k) { return (wk.got[k] || 0) + ' of ' + K.WORKS[wk.w].need[k] + ' ' + K.iname(k) + 's'; }).join(', ') : a.amb.seek ? 'Something is missing. Still looking for it.' : a.amb.try ? 'Has a hunch, and wants to try it.' : a.amb.next ? 'There is something to work out first.' : a.recipes[a.amb.rid] ? 'Knows how now. Gathering what it takes.' : '';
    h += '<h3>' + (a.amb.work ? 'Building together' : 'Dreaming of') + '</h3><div class="now amb"><b class="one">' + K.esc(K.cap(K.ambText(W, a))) + '</b><span class="ab"><i style="width:' + Math.round(4 + K.clamp(fr, 0, 1) * 96) + '%"></i></span><span class="muted one">' + (K.esc(nx) || '&nbsp;') + '</span></div>';
  } else h += '<h3>Dreaming of</h3><div class="now amb"><b class="one">Nothing just now</b><span class="ab"></span><span class="muted one">A new dream will come to them.</span></div>';
  h += '<h3>Weighing up</h3>';
  var mx = Math.max.apply(null, a.delib.map(function (d) { return d.u; }).concat([1]));
  var dl = a.delib.slice(0, 6); h += dl.map(function (d) { return U.bar(K.esc(U.GOALS[d.g] || d.g), d.u / mx, d.g === (a.goal && a.goal.g) ? '#ffd25c' : '#4f8f8f', d.u.toFixed(1)); }).join('') + '<div class="row nil"><span>-</span></div>'.repeat(6 - dl.length);
  h += '<h3>Body and heart</h3>';
  h += U.NEEDS.map(function (n) { return U.bar(n[1], a.needs[n[0]], n[2]); }).join('');
  if (a.sick > 0.05) h += U.bar('Sickness', a.sick, '#8ac04a');
  var emos = K.EMOS.filter(function (e) { return a.em[e] > 0.12; }).sort(function (p, q) { return a.em[q] - a.em[p]; });
  h += '<p class="muted one">Feeling ' + K.esc(emos.length ? K.listText(emos.slice(0, 3).map(function (e) { return U.EMO[e]; })) : 'calm') + '.</p>';
  var wants = Object.keys(a.desires).filter(function (d) { return a.desires[d] > 0.2; }).sort(function (p, q) { return a.desires[q] - a.desires[p]; });
  if (wants.length) { h += '<h3>Wishes</h3><div class="chips">' + wants.slice(0, 6).map(function (d) { return '<span class="chip" style="padding-left:10px">to ' + K.esc(K.desireText(d)) + '</span>'; }).join('') + '</div>'; }
  if (a.ideas.length) { h += '<h3>Hunches to try</h3><div class="chips">' + a.ideas.slice(-4).map(function (i) { return '<span class="chip" style="padding-left:10px">' + K.esc(K.listText(i.ids.map(K.iname))) + ' <span class="muted">(' + K.esc(i.why) + ')</span></span>'; }).join('') + '</div>'; }
  h += '<h3>Who they are</h3><p class="muted">' + K.esc(K.cap(U.TRAIT(a.traits).join(', '))) + '. Loves ' + K.esc(a.hobby) + '. Afraid of ' + K.esc(a.fear) + '.' + (a.favFood ? ' Favorite food: ' + K.esc(K.iname(a.favFood)) + '.' : '') + '</p>';
  return h;
};
U.tab_brain = function (W, a) {
  return '<div id="brainWrap"><canvas id="brainCv" aria-label="A picture of this mind"></canvas></div>' +
    '<p id="brainSel" class="muted" style="margin:6px 0 2px">Tap a light to see what it is.</p>' +
    '<p id="brainStats" class="muted" style="margin:0 0 8px;font-size:14px"></p>' +
    '<div class="chips brainKey"><span class="chip"><i style="background:#ffd25c"></i>hands: what they know and make</span><span class="chip"><i style="background:#5fe0c0"></i>gut feelings they learned</span><span class="chip"><i style="background:#9ccf6a"></i>words</span><span class="chip"><i style="background:#b39ae8"></i>memories</span><span class="chip"><i style="background:#ff7a59"></i>body</span><span class="chip"><i style="background:#ff8fb0"></i>feelings</span><span class="chip"><i style="background:#fff"></i>right now</span></div>' +
    '<p class="muted" style="margin-top:8px">Every light is something really in this mind, and every line is a real link: a recipe, a word for a thing, or a gut feeling that grew stronger or weaker with each experiment. Sparks run along whatever they are thinking about right now. While they sleep, the sparks run through their memories: that is their dreams sorting what to keep.</p>';
};
U.tab_thoughts = function (W, a) {
  var h = '';
  if (a.dream) h += '<p class="th dream">' + K.esc(a.dream.text) + '<small>last dream · ' + K.agoText(W.t - a.dream.t) + '</small></p>';
  h += a.thoughts.filter(function (t) { return !a.dream || t.k !== 'dream' || t.text !== a.dream.text; }).reverse().slice(0, 40).map(function (t) { return '<p class="th' + (t.k === 'dream' ? ' dream' : t.k === 'sky' ? ' sky' : '') + '">' + K.esc(t.text) + '<small>' + K.agoText(W.t - t.t) + '</small></p>'; }).join('');
  return h || '<p class="muted">Quiet so far.</p>';
};
U.tab_memory = function (W, a) {
  var core = a.eps.filter(function (e) { return e.core && !e.era; }).slice().reverse();
  var rest = a.eps.filter(function (e) { return !e.core; }).slice().reverse().slice(0, 30);
  var mem = function (e) { return '<div class="mem' + (e.core ? ' core' : '') + '">' + K.esc(e.txt) + '<small>Day ' + K.dayOf(e.t) + ' · ' + (e.v > 0.3 ? 'a good memory' : e.v < -0.3 ? 'a hard memory' : 'a memory') + ' · ' + (e.s > 0.6 ? 'vivid' : e.s > 0.3 ? 'clear' : 'fading') + '</small></div>'; };
  var h = (K.Founders && W.folk ? K.Founders.page(W, a) : '') + '<h3>Memories that will stay</h3>' + (core.map(mem).join('') || '<p class="muted">None yet.</p>');
  var facts = Object.keys(a.facts).map(function (k) { return a.facts[k]; }).filter(function (f) { return f && f.text; });
  if (facts.length) h += '<h3>Things they believe</h3>' + facts.map(function (f) { return '<div class="mem">' + K.esc(f.text) + '</div>'; }).join('');
  h += '<h3>Recent, and fading</h3>' + (rest.map(mem).join('') || '<p class="muted">Nothing yet.</p>');
  h += '<p class="muted">Each night, dreams keep the strong memories and let the small ones go. The longer they watch the world change, the more this mind can hold and the slower it forgets.</p>';
  return h;
};
U.tabEdge = function () { var t = $('tabs'); if (!t.onscroll) t.onscroll = U.tabEdge; t.classList.toggle('more', t.scrollLeft + t.clientWidth < t.scrollWidth - 6); }; // the row fades where there is more of it
U.recPic = function (r, id) { // a picture of what comes out of it, whether it is held, built or lit
  var out = r ? K.recipeOutIds(r)[0] : null, sp = !out && r && r.out && r.out.s ? R.structSprite({ type: r.out.s, got: {} }) : null;
  return out ? '<img alt="" src="' + R.iconURL(out) + '">' : sp ? '<img alt="" style="object-fit:contain" src="' + sp.toDataURL() + '">' : id === 'plant' ? '<img alt="" src="' + R.iconURL('seeds') + '">' : '<span></span>';
};
U.tab_knows = function (W, a) {
  var h = '<h3>Things they can make (' + Object.keys(a.recipes).length + ')</h3>';
  var how = { self: 'worked it out', watch: 'learned by watching', taught: 'was taught', dream: 'dreamt it', sky: 'an urge from the sky', find: 'learned from something old they found' };
  var recs = Object.keys(a.recipes).map(function (rid) { return [rid, a.recipes[rid]]; }).sort(function (p, q) { return q[1].t - p[1].t; });
  h += recs.map(function (e) {
    var r = K.RID[e[0]];
    var nm = e[0] === 'plant' ? 'planting seeds' : K.recipeName(e[0]);
    var ins = r ? r.in.map(function (x) { return (x.n > 1 ? x.n + '× ' : '') + K.specName(x.t); }).concat(r.tool.map(function (t) { return 'using ' + K.specName(t); })).join(', ') + (r.st ? ' at a ' + r.st : '') : '';
    var img = U.recPic(r, e[0]);
    return '<div class="rec">' + img + '<div>' + K.esc(K.cap(nm)) + '<small>' + K.esc(ins) + ' · ' + (how[e[1].by] || 'picked it up somewhere') + (e[1].gen ? '' : ' · knows just one way so far') + '</small></div></div>';
  }).join('') || '<p class="muted">Nothing yet. Their hands are still learning.</p>';
  var items = Object.keys(a.known.items);
  h += '<h3>Things they have held (' + items.length + ')</h3><div class="chips">' + items.map(function (id) {
    var k = a.known.items[id], bad = k.tox > 0.5;
    return '<span class="chip' + (bad ? ' bad' : '') + '"><img alt="" src="' + R.iconURL(id) + '">' + K.esc(K.ITEMS[id].name) + (bad ? ' · makes you sick' : k.like > 0.6 ? ' · loves it' : '') + '</span>';
  }).join('') + '</div>';
  var hs = Object.keys(a.hunch).map(function (f) { return [f, a.hunch[f]]; }).filter(function (x) { return x[1] > 0.15; }).sort(function (p, q) { return q[1] - p[1]; }).slice(0, 6);
  if (hs.length) h += '<h3>Gut feelings</h3><p class="muted">From every try, they learn what tends to go together:</p><div class="chips">' + hs.map(function (x) { return '<span class="chip" style="padding-left:10px">' + K.esc(x[0].replace('+', ' with ').replace('@', ' near ').replace(/_/g, ' ')) + '</span>'; }).join('') + '</div>';
  h += '<p class="muted">Tried ' + a.stats.tried + ' combinations · invented ' + (a.stats.discovered || 0) + ' things · made ' + a.stats.crafted + '.</p>';
  return h;
};
U.tab_words = function (W, a) {
  var o = K.findOther(W, a);
  var list = Object.keys(a.lex).map(function (c) { var t = K.lexTop(a, c); return { c: c, w: t[0], s: t[1], sh: o && K.lexTop(o, c) && K.lexTop(o, c)[0] === t[0] }; }).filter(function (x) { return x.w; });
  list.forEach(function (x) { x.g = K.glossOf(W, x.c); x.key = x.g.toLowerCase().replace(/^(the|a|an) /, ''); });
  var seen = {}; list.forEach(function (x) { seen[x.g] = (seen[x.g] || 0) + 1; });
  list = list.filter(function (x) { return !/^a_a_/.test(x.c); }); // an old slip in old saves
  list.forEach(function (x) { if (seen[x.g] > 1 && /_/.test(x.c) && x.c.split('_').pop() !== x.g) { x.g += ' (' + x.c.split('_').pop() + ')'; x.key = x.g.toLowerCase(); } }); // two berry bushes: say which
  list.sort(function (p, q) { return p.key < q.key ? -1 : p.key > q.key ? 1 : 0; }); // A to Z by meaning
  var shared = list.filter(function (x) { return x.sh; }).length;
  var h = '<p class="muted">Every word here was made up by one of them, listed A to Z by what it means. Gold words are shared: both use them. ' + shared + ' shared of ' + list.length + '.</p>';
  var letter = '';
  h += list.map(function (x) {
    var L = (x.key[0] || '?').toUpperCase(), head = '';
    if (L !== letter) { letter = L; head = '<div class="wordL">' + K.esc(L) + '</div>'; }
    return head + '<div class="word' + (x.sh ? ' sh' : '') + '"><span>' + K.esc(x.g) + '</span><b>' + K.esc(x.w) + '</b><span class="s">' + (x.sh ? 'shared' : x.s > 0.7 ? 'sure' : 'unsure') + '</span></div>';
  }).join('');
  return h || '<p class="muted">No words yet.</p>';
};
U.tab_bond = function (W, a) {
  var o = K.findOther(W, a), on = K.nameOf(W, o);
  var B = W.bond || { lv: 0, at: {} }, h = '<div class="now"><b class="one">' + K.BONDS[B.lv] + '</b><span class="muted one">' + (B.w ? 'Their word for it is ' + K.esc(B.w) : 'With ' + K.esc(on) + ': ' + U.bond(a.om.aff)) + '</span></div>';
  h += '<div class="road">' + K.BONDS.map(function (n, i) { var on2 = i <= B.lv; return '<div class="' + (on2 ? 'on' : '') + (i === B.lv ? ' here' : '') + '"><i></i><span>' + (on2 ? n : i === B.lv + 1 ? 'What comes next is up to them' : '???') + '</span><small>' + (B.at[i] ? 'Day ' + K.dayOf(B.at[i]) : '') + '</small></div>'; }).filter(function (x, i) { return i <= B.lv + 1; }).join('') + '</div>';
  h += U.bar('Affection', (a.om.aff + 1) / 2, '#ff8fb0', Math.round(a.om.aff * 100));
  h += U.bar('Trust', a.om.trust, '#8fd3ff');
  var me = K.lexTop(a, a.id), them = K.lexTop(a, o.id);
  var own = K.ownName(W, a), oOwn = K.ownName(W, o);
  h += '<h3>Names</h3>' + (own || oOwn ? '<p>In their own language: ' + (own ? K.esc(K.nameOf(W, a)) + ' is <b>' + K.esc(own) + '</b>. ' : '') + (oOwn ? K.esc(on) + ' is <b>' + K.esc(oOwn) + '</b>.' : '') + '</p>' : '') + '<p>' + (me ? 'Calls ' + (a.look.fem ? 'herself' : 'himself') + ' <b>' + K.esc(me[0]) + '</b>. ' : 'Has no word for ' + (a.look.fem ? 'herself' : 'himself') + ' yet. ') + (them ? 'Calls ' + K.esc(on) + ' <b>' + K.esc(them[0]) + '</b>.' : '') + '</p>';
  h += '<h3>What they think ' + K.esc(on) + ' is like</h3><p class="muted">Seems ' + (a.om.estMood > 0.3 ? 'happy' : a.om.estMood < -0.3 ? 'unhappy' : 'alright') + (a.om.estHunger > 0.5 ? ', and hungry' : '') + '. Thinks ' + K.esc(on) + ' knows ' + Object.keys(a.om.knowsR).length + ' of the things they can make. Has been helped ' + a.om.helped + ' times.</p>';
  if ((a.om.grudge || 0) > 0.05) h += '<p class="muted">Still sore from the quarrel.</p>';
  var pet = K.petOf(W, a); if (pet) h += '<h3>A small friend</h3><p>' + K.esc(pet.nm) + ', a rabbit who chose to stay.</p>';
  var leg = (W.legends || []).slice().sort(function (p, q) { return q.n - p.n; }).slice(0, 6);
  if (leg.length) h += '<h3>Stories they tell</h3>' + leg.map(function (l) { return '<div class="mem' + (l.n >= 5 ? ' core' : '') + '">' + K.esc(K.cap(l.s)) + '<small>first told by ' + K.esc(K.nameOf(W, W.agents[l.by])) + ' · told ' + (l.n === 1 ? 'once' : l.n + ' times') + (l.n >= 5 ? ' · a legend now' : '') + '</small></div>'; }).join('');
  var gifts = a.eps.filter(function (e) { return e.k === 'gift' || e.k === 'helped' || e.k === 'learn' || e.k === 'quarrel' || e.k === 'makeup' || e.k === 'together' || e.k === 'play'; }).slice(-6).reverse();
  if (gifts.length) h += '<h3>Moments together</h3>' + gifts.map(function (e) { return '<div class="mem">' + K.esc(e.txt) + '<small>Day ' + K.dayOf(e.t) + '</small></div>'; }).join('');
  h += '<h3>The sky</h3><p class="muted">' + (a.sky.b > 0.6 ? 'Believes the sky is watching over them, and talks to it.' : a.sky.b > 0.3 ? 'Has started to wonder about the sky.' : a.sky.b > 0.05 ? 'Once saw something fall from the sky.' : 'Has never thought about the sky.') + (a.sky.answered ? ' Thinks the sky has answered them ' + a.sky.answered + ' time' + (a.sky.answered > 1 ? 's' : '') + '.' : '') + '</p>';
  return h;
};

// ---- actions
U.action = function (k, a) {
  var W = K.W;
  if (k === 'follow') { if (R.follow === a.idn) R.follow = null; else K.Main.snap(a.idn); U.renderSheet(); }
  else if (k === 'gift') U.giftPicker(a);
  else if (k === 'whisper') U.whisperPicker(a);
  else if (k === 'talk') U.talkBox(a);
};
U.overlay = function (title, html) { U.ovN = (U.ovN || 0) + 1; $('ovTitle').textContent = title; $('ovBody').innerHTML = html; $('overlay').hidden = false; };
U.closeOverlay = function () { $('overlay').hidden = true; U.fromMenu = false; var f = document.activeElement; if (f && /textarea|input/i.test(f.tagName)) f.blur(); };
U.giftPicker = function (a) { // for somebody, or for a place on the map
  var W = K.W, h = '<p class="muted">' + (a ? 'Pick one. It lands beside ' + K.esc(K.nameOf(W, a)) + '.' : 'Pick one, then tap the map where it should land.') + '</p>', g0 = '';
  K.GIFTS.forEach(function (g) {
    if (g.g !== g0) { h += (g0 ? '</div>' : '') + '<h3>' + g.g + '</h3><div class="grid sky">'; g0 = g.g; }
    h += '<button class="pick" data-id="' + g.id + '">' + (g.em ? '<span class="em">' + g.em + '</span>' : '<img alt="" src="' + R.iconURL(g.pic) + '">') + '<b>' + g.name + '</b><small>' + g.note + '</small></button>';
  });
  U.overlay(a ? 'A gift for ' + K.nameOf(W, a) : 'Gifts', h + '</div>');
  $('ovBody').querySelectorAll('.pick').forEach(function (b) { b.onclick = function () {
    U.closeOverlay(); U.closeSheet(); if (!a) { K.Power.gift(b.dataset.id); return; }
    var no = K.giveGift(W, b.dataset.id, Math.round(a.x), Math.round(a.y)); if (no) U.toast(no, 'sky'); else { K.Snd.cue('gift'); K.Main.snap(a.idn); K.Main.dirty = true; }
  }; });
};
U.whisperPicker = function (a) {
  var W = K.W;
  var ids = Object.keys(a.known.items).concat(Object.keys(a.known.src).map(function (s) { return s.split('>')[1]; }));
  ids = ids.filter(function (v, i) { return ids.indexOf(v) === i && K.ITEMS[v]; });
  var h = '<p class="muted">Put a thought into ' + K.esc(K.nameOf(W, a)) + '\'s head. Choose up to three things they know. They may feel a pull to try them together. Or they may ignore it.</p><div class="grid" id="wgrid">' +
    ids.map(function (id) { return '<button class="pick" data-id="' + id + '"><img alt="" src="' + R.iconURL(id) + '">' + K.esc(K.ITEMS[id].name) + '</button>'; }).join('') + '</div><p style="margin-top:12px"><button class="btn main" id="wGo" disabled>Whisper</button></p>';
  U.overlay('Whisper', h);
  var chosen = [];
  $('wgrid').querySelectorAll('.pick').forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.id, i = chosen.indexOf(id);
      if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 3) chosen.push(id);
      $('wgrid').querySelectorAll('.pick').forEach(function (q) { q.style.borderColor = chosen.indexOf(q.dataset.id) >= 0 ? 'var(--sky)' : ''; });
      $('wGo').disabled = !chosen.length;
    };
  });
  $('wGo').onclick = function () {
    var take = K.chance(0.35 + a.traits.open * 0.5 + a.sky.b * 0.3);
    if (take) {
      a.ideas.push({ ids: chosen.slice(), why: 'a whisper', str: 1.3, t: W.t });
      K.think(a, 'whisper', { x: K.listText(chosen.map(K.iname)) }, 'sky');
      a.thoughts[a.thoughts.length - 1].k = 'sky';
      a.sky.b = Math.min(1, a.sky.b + 0.04);
      K.log(W, 'A whisper on the wind reaches ' + K.nameOf(W, a) + '.', 'sky', a.idn);
    } else K.log(W, K.nameOf(W, a) + ' doesn\'t seem to hear the whisper.', 'sky', a.idn);
    U.closeOverlay();
  };
};
U.talkBox = function (a) {
  var W = K.W;
  U.overlay('Speak to ' + K.nameOf(W, a), '<p class="muted">They don\'t know your words, but they feel your tone, and they may catch a word for something they know. What they answer comes from everything they remember and feel right now.</p><div class="chips say">' + ['I love you', 'Don\'t be afraid', 'You\'re doing so well', 'Try making fire', 'Look after each other', 'Who are you?'].map(function (q) { return '<button data-q="' + q + '">' + q + '</button>'; }).join('') + '</div><textarea id="talkIn" rows="2" maxlength="400" enterkeyhint="send" placeholder="Or say anything..."></textarea><p style="display:flex;gap:8px;margin-top:10px"><button class="btn main" id="talkGo">Speak</button></p><div id="talkOut"></div>');
  $('ovBody').querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { $('talkIn').value = b.dataset.q; $('talkGo').click(); }; });
  $('talkIn').onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('talkGo').click(); } };
  $('talkGo').onclick = function () {
    var text = $('talkIn').value.trim(); if (!text) return;
    var go = $('talkGo'), out = $('talkOut'), box = $('talkIn'); // kept, in case the panel is closed before they answer
    go.disabled = true; out.innerHTML = '<p class="muted">Listening...</p>';
    K.Talk.ask(W, a, text).then(function (r) {
      go.disabled = false;
      out.innerHTML = (r.words ? '<p style="font:700 18px \'Pixelify Sans\',monospace;color:var(--moss)">' + K.esc(r.words) + '</p>' : '') + '<div class="quote">' + K.esc(r.reply) + '</div>';
      box.value = '';
      if (!out.isConnected || $('overlay').hidden) U.toast(K.nameOf(W, a) + ' heard you' + (r.words ? ': "' + r.words + '"' : '.'), 'sky', a.idn);
    }).catch(function (e) { go.disabled = false; out.innerHTML = '<p class="muted">' + K.esc(e && e.message || 'They could not hear you just now.') + '</p>'; });
  };
};

// ---- menu
U.menu = function () {
  U.fromMenu = false;
  U.overlay('Motes', '<div class="menuList">' +
    '<button data-m="sky">✦ The sky\'s powers<small>Help, create, change the weather, or destroy</small></button>' +
    '<button data-m="fam">🌾 The families<small>Who was born to whom, the peoples, and their history</small></button>' +
    '<button data-m="world">🌍 The world<small>Turn the globe. Go anywhere they have been</small></button>' +
    '<button data-m="skip">⏩ Skip ahead<small>Let a hundred years or more go by</small></button>' +
    '<button data-m="photo">📷 Take a picture<small>Save this moment</small></button>' +
    '<button data-m="album">🖼️ Photo album<small>Big moments, kept by themselves</small></button>' +
    '<button data-m="guide">📖 Field guide<small>Creatures, food, things built, places. Fills in as they find them</small></button>' +
    '<button data-m="story">📜 The story so far<small>Everything that has happened to them</small></button>' +
    '<button data-m="book">💡 Discoveries<small>What they have worked out, and who knows it</small></button>' +
    '<button data-m="island">🏡 Their life<small>Day, season, words, things built</small></button>' +
    K.GetApp.menuEntry() +
    '<button data-m="how">❔ How to play<small>What you can do here</small></button>' +
    '<button data-m="settings">⚙️ Settings<small>Subtitles, camera, a new world</small></button></div>');
  $('ovBody').querySelectorAll('button').forEach(function (b) { b.onclick = function () { U['m_' + b.dataset.m](); U.fromMenu = !$('overlay').hidden && $('ovTitle').textContent !== 'Motes'; }; });
};
U.m_skip = function () { K.Skip.open(); };
U.m_guide = function () {
  var W = K.W, A = W.agents;
  var kinds = function (k) { return A.some(function (a) { return a.known.kinds[k]; }); };
  var who = function (f) { return A.filter(f).map(function (a) { return K.nameOf(W, a); }); };
  var sec = function (title, items, fold) {
    var got = items.filter(function (x) { return x.ok; }).length, all = items.length;
    if (fold) { var miss = all - got; items = items.filter(function (x) { return x.ok; }); if (miss) items.push({ fold: miss }); }
    return '<h3>' + title + ' · ' + got + ' of ' + all + '</h3><div class="guide">' + items.map(function (x) {
      if (x.fold) return '<div class="gi no"><span class="ge">+' + x.fold + '</span><b>still to find</b></div>';
      return '<div class="gi' + (x.ok ? '' : ' no') + '">' + (x.img ? '<img alt="" src="' + x.img + '">' : '<span class="ge">' + (x.ok ? x.em : '?') + '</span>') + '<b>' + (x.ok ? K.esc(x.name) : '???') + '</b>' + (x.ok && x.note ? '<small>' + K.esc(x.note) + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  };
  var built = W.built || {}; W.structs.forEach(function (s) { if (!built[s.type]) built[s.type] = { t: s.t, by: s.by }; });
  var h = '<p class="muted">Everything here is something they found or made themselves. Question marks are still out there.</p>';
  h += sec('Creatures', [
    { em: '🐇', name: 'Rabbits', ok: kinds('a_rabbit'), note: A.some(function (a) { return a.known.items.meat_raw; }) ? 'They have caught one' : 'Quick, hard to catch' },
    { em: '🐟', name: 'Fish', ok: kinds('a_fish'), note: A.some(function (a) { return a.known.items.fish_raw; }) ? 'They have caught some' : 'Flicker in the shallows' },
    { em: '🦀', name: 'Crabs', ok: kinds('a_crab'), note: 'Scuttle on the sand' },
    { em: '🐝', name: 'Bees', ok: kinds('beehive'), note: A.some(function (a) { return a.known.items.honey; }) ? 'They found honey (and stings)' : 'A buzzing hive' },
    { em: '🐦', name: 'Birds', ok: kinds('nest'), note: 'Nests with eggs' },
    { em: '🦪', name: 'Oysters', ok: kinds('oysters'), note: 'On the far island' }
  ].concat([['deer', '🦌', 'Deer', 'Graze the wide grass, quick to run'], ['goat', '🐐', 'Mountain goats', 'At home on the rocks'], ['fox', '🦊', 'Foxes', 'Slip away when anyone comes near'], ['penguin', '🐧', 'Penguins', 'In the frozen south, not shy at all'], ['parrot', '🦜', 'Bright birds', 'Loud, in the jungle'], ['turtle', '🐢', 'Turtles', 'Slow, on warm sand']].map(function (b) { return { em: b[1], name: b[2], ok: kinds('a_' + b[0]), note: b[3] }; })));
  var foods = Object.keys(K.ITEMS).filter(function (id) { var it = K.ITEMS[id]; return it.food > 0 && !/^dish/.test(id); });
  h += sec('Foods tasted', foods.map(function (id) {
    var eaters = who(function (a) { var k = a.known.items[id]; return k && k.ate > 0; });
    var bad = A.some(function (a) { var k = a.known.items[id]; return k && k.tox > 0.5 && k.ate > 0; });
    var fav = A.filter(function (a) { return a.favFood === id; }).map(function (a) { return K.nameOf(W, a); });
    return { name: K.ITEMS[id].name, ok: eaters.length > 0, img: eaters.length ? R.iconURL(id) : null, note: bad ? 'Made someone sick' : fav.length ? fav[0] + '\'s favorite' : 'Eaten by ' + K.listText(eaters) };
  }), true);
  var dishes = W.dishes || [];
  if (dishes.length) h += '<p class="muted">Dishes they invented: ' + K.esc(K.listText(dishes.slice(-8))) + '</p>';
  h += sec('Things built', Object.keys(K.STRUCTS).filter(function (k) { return k !== 'decor' && k !== 'work'; }).map(function (k) {
    var b = built[k];
    var em = { fire: '🔥', kiln: '🏺', bed: '🛏', shelter: '🍃', tent: '⛺', hut: '🛖', rack: '🪵', quern: '🪨', snare: '🪤', cache: '🧺', raft: '🛶', hammock: '🌿', cistern: '💧', bench: '🪑', chime: '🎐', shrine: '🗿', snowman: '⛄', sandcastle: '🏖️' }[k] || '•';
    return { em: em, name: K.cap(K.STRUCTS[k].name), ok: !!b, note: b ? 'First on day ' + K.dayOf(b.t) + (A[b.by] ? ', by ' + K.nameOf(W, A[b.by]) : '') : '' };
  }));
  h += sec('Great works', Object.keys(K.WORKS).map(function (k) {
    var w = W.structs.filter(function (s) { return s.type === 'work' && s.w === k; }).sort(function (p, q) { return (q.done || 0) - (p.done || 0); })[0];
    return { em: { ring: '🗿', tower: '🗼', figure: '🧍', hall: '🏠', dial: '☀️', stair: '🪜' }[k] || '🏛', name: K.cap(K.WORKS[k].name), ok: !!w, note: w ? w.done ? 'Finished on day ' + K.dayOf(w.done) : Math.round(K.workFrac(w) * 100) + '% built' : '' };
  }));
  var tools = Object.keys(K.ITEMS).filter(function (id) { return K.ITEMS[id].tool; });
  h += sec('Tools made', tools.map(function (id) {
    var has = A.some(function (a) { return a.known.items[id]; });
    return { name: K.ITEMS[id].name, ok: has, img: has ? R.iconURL(id) : null };
  }), true);
  var made = {}; K.RECIPES.forEach(function (r) { K.recipeOutIds(r).forEach(function (id) { var it = K.ITEMS[id]; if (it && !it.tool && !(it.food > 0) && !/^dish/.test(id)) made[id] = 1; }); });
  h += sec('Made by hand', Object.keys(made).map(function (id) {
    var has = A.some(function (a) { return a.known.items[id]; });
    return { name: K.ITEMS[id].name, ok: has, img: has ? R.iconURL(id) : null };
  }), true);
  h += sec('Plants and stones', Object.keys(K.OBJ_NAMES).filter(function (k) { return !/^lm_|^(burning|stump|sapling|ruin|glowcap|beehive|nest|oysters)$/.test(k); }).map(function (k) {
    var ok = kinds(k), sp = ok && R.objSprite({ k: k, f: 1, n: 1 }, 0, 1, 1);
    return { name: K.cap({ bush_red: 'red berry bush', bush_blue: 'blue berry bush', bush_gold: 'gold berry bush' }[k] || K.OBJ_NAMES[k]), ok: ok, em: '🌿', img: sp ? sp.toDataURL() : null };
  }), true);
  var seenZ = {};
  A.forEach(function (a) { for (var i = 0; i < a.seen.length; i += 3) if (a.seen[i]) seenZ[W.zone[i]] = 1; });
  var zem = { beach: '🏖', woods: '🌲', rocks: '⛰', pond: '💧', meadow: '🌼', heath: '🌾', islet: '🏝', stream: '🏞', snow: '❄️', desert: '🏜', jungle: '🌴', plains: '🦌', mountains: '🏔', ashlands: '🌋' };
  h += sec('Places', K.ZONES.map(function (z, i) { return { em: zem[z], name: K.cap(z === 'islet' ? 'the far island' : 'the ' + z), ok: !!seenZ[i] || (z === 'islet' && W.isletReached) }; }));
  h += sec('Wonders', [
    { em: '🍄', name: 'Glowing mushrooms', ok: kinds('glowcap'), note: 'They light the dark' },
    { em: '🏛', name: 'An old ruin', ok: kinds('ruin'), note: 'Someone was here before' },
    { em: '⚡', name: 'Fire from the sky', ok: A.some(function (a) { return a.known.fire; }), note: 'Lightning set a tree burning' },
    { em: '🌱', name: 'Seeds grow', ok: A.some(function (a) { return a.recipes.plant; }), note: 'They worked out planting' },
    { em: '🗣', name: 'A name', ok: Object.keys(W.names || {}).length > 0, note: 'They gave each other names' },
    { em: '❤️', name: 'A word for love', ok: !!W.saidLove, note: 'They said it' },
    { em: '🔥', name: 'A feast of their own', ok: !!Object.keys(W.feasts || {}).length, note: 'Named in their own words' },
    { em: '💍', name: 'A promise', ok: !!(W.bond && W.bond.at[5]), note: W.bond && W.bond.at[5] ? 'Day ' + K.dayOf(W.bond.at[5]) : '' }
  ]);
  var lm = {}; (W.lms || []).forEach(function (m) { if (!lm[m.k]) lm[m.k] = 0; if (W.lmSeen[m.y * W.w + m.x]) lm[m.k] = 1; });
  h += sec('Far wonders', Object.keys(lm).map(function (k) { return { em: '✨', name: K.cap(K.LM[k][0]), ok: !!lm[k], note: 'Somewhere out in the world' }; }), true);
  h += K.farGuide(W, sec);
  U.overlay('Field guide', h);
};
U.m_sky = function () { K.Sky.open(); };
U.m_getapp = function () { K.GetApp.open(); };
U.m_photo = function () { // the panel opens at once, and the picture arrives in it, unless something else has been opened since
  if (U.picURL) { URL.revokeObjectURL(U.picURL); U.picURL = null; }
  var cv = $('map'), day = K.dayOf(K.W.t); U.overlay('A picture', '<p class="muted">Developing…</p>'); var mine = U.ovN;
  cv.toBlob(function (b) {
    if (U.ovN !== mine || $('overlay').hidden) return;
    if (!b) { $('ovBody').innerHTML = '<p>That picture did not come out. Try once more.</p>'; return; }
    var file = new File([b], 'motes-day' + day + '.png', { type: 'image/png' });
    var url = U.picURL = URL.createObjectURL(b);
    $('ovBody').innerHTML = '<img alt="The world right now" src="' + url + '" style="width:100%;border-radius:12px;image-rendering:pixelated"><p style="display:flex;gap:8px;margin-top:10px"><a class="btn main" style="display:inline-flex;align-items:center;text-decoration:none" download="' + file.name + '" href="' + url + '">Save</a>' + (navigator.canShare && navigator.canShare({ files: [file] }) ? '<button class="btn" id="shareP">Share</button>' : '') + '</p>';
    if ($('shareP')) $('shareP').onclick = function () { navigator.share({ files: [file], title: 'Motes' }).catch(function () { }); };
  });
};
U.m_fam = function () { K.FolkView.open(); };
U.m_story = function () {
  var W = K.W;
  var big = U.storyAll !== true, list = big ? W.miles || [] : W.log, day = -1;
  var h = '<div class="seg"><button data-s="1"' + (big ? ' class="on"' : '') + '>The big moments</button><button data-s="0"' + (big ? '' : ' class="on"') + '>Everything lately</button></div>';
  h += list.slice().reverse().map(function (e) { var d = K.dayOf(e.t), head = big && d !== day ? '<div class="wordL num">Day ' + d + '</div>' : ''; day = d; return head + '<div class="log ' + e.kind + '">' + U.names(K.esc(e.text)) + '<small>' + (big ? '' : 'Day ' + d + ', ') + K.fmtTime(e.t) + '</small></div>'; }).join('');
  U.overlay('The story so far', h);
  $('ovBody').querySelectorAll('.seg button').forEach(function (b) { b.onclick = function () { U.storyAll = b.dataset.s === '0'; U.m_story(); }; });
};
U.m_book = function () {
  var W = K.W, A = W.agents;
  var known = K.RECIPES.filter(function (r) { return A.some(function (a) { return a.recipes[r.id]; }); });
  var h = '<p class="muted">' + known.length + ' of ' + K.RECIPES.length + ' things worked out, plus endless dishes and art. ' + (A.some(function (a) { return a.recipes.plant; }) ? 'They also know how to plant.' : '') + '</p>';
  h += known.map(function (r) {
    var img = U.recPic(r);
    var who = A.filter(function (a) { return a.recipes[r.id]; }).map(function (a) { return K.nameOf(W, a); });
    return '<div class="rec">' + img + '<div>' + K.esc(K.cap(K.recipeName(r))) + '<small>Known by ' + K.esc(K.listText(who)) + '</small></div></div>';
  }).join('');
  var left = K.RECIPES.length - known.length;
  if (left) h += '<p class="muted" style="margin-top:12px">' + left + ' more are still out there, waiting to be found.</p>';
  U.overlay('Discoveries', h);
};
U.the = function (s) { var is = function (L) { return Object.keys(L).some(function (i) { return L[i].name && L[i].name.toLowerCase() === String(s).toLowerCase(); }); }; return is(K.ITEMS) || is(K.STRUCTS) ? 'the first ' + s : s; }; // a kiln becomes the first kiln
U.m_island = function () {
  var W = K.W;
  var shared = K.sharedWords(W).length;
  var counts = {}; W.structs.forEach(function (s) { if (s.type !== 'work') counts[s.type] = (counts[s.type] || 0) + 1; });
  var h = '<div class="now">Day ' + K.dayOf(W.t) + '. ' + K.cap(K.SEASONS[K.seasonOf(W.t)]) + ', ' + W.weather.k + ', ' + Math.round(K.tempAt(W, W.agents[0].y)) + '°.</div>';
  h += '<h3>Their language</h3><p>' + shared + ' shared words.</p>';
  h += '<h3>Things built</h3><p>' + (Object.keys(counts).map(function (k) { return counts[k] + ' ' + (counts[k] > 1 ? K.STRUCTS[k].name.replace(/ch$/, 'che') + 's' : K.STRUCTS[k].name); }).join(', ') || 'Nothing yet.') + '</p>';
  var works = W.structs.filter(function (s) { return s.type === 'work'; });
  if (works.length) h += '<h3>Great works</h3>' + works.map(function (s) { return '<div class="now amb" style="margin-bottom:6px"><b>' + K.esc(K.cap(K.WORKS[s.w].name)) + '</b>' + (s.done ? ' <span class="muted">finished on day ' + K.dayOf(s.done) + (s.of ? ', in memory of ' + K.esc(U.the(s.of)) : '') + '</span>' : '<span class="ab"><i style="width:' + Math.round(4 + K.workFrac(s) * 96) + '%"></i></span>') + '</div>'; }).join('');
  h += K.farIsland(W);
  if ((W.stars || []).length) h += '<h3>Shapes in their stars</h3><p>' + K.esc(K.cap(K.listText(W.stars.map(function (s) { return s.n; })))) + '.</p>';
  var fe = Object.keys(W.feasts || {}); if (fe.length) h += '<h3>Their feasts</h3>' + fe.map(function (k) { var f = W.feasts[k]; return '<p><b>' + K.esc(f.w) + '</b>, the ' + K.FEAST[k] + ' feast. Held ' + (f.n === 1 ? 'once' : f.n === 2 ? 'twice' : f.n + ' times') + '.</p>'; }).join('');
  if (W.bond && W.bond.at[5]) h += '<h3>Their promise</h3><p><b>' + K.esc(W.bond.w) + '</b>, made on day ' + K.dayOf(W.bond.at[5]) + '.</p>';
  if (W.skim) h += '<h3>Best stone skip</h3><p>' + W.skim.n + ' skips, by ' + K.esc(K.nameOf(W, W.agents[W.skim.by])) + ' on day ' + K.dayOf(W.skim.t) + '.</p>';
  U.overlay('Their life', h);
};
U.m_how = function () {
  U.overlay('How to play', '<p>This is not a game you win. It starts with two people, alone, who think for themselves. Each one has needs, moods, memories, dreams, plans and a personality. They learn by trying things, by watching each other, and by talking. They start with no words, so they make up words and slowly come to share them.</p>' +
    '<h3>Watching</h3><p>Drag to move around. Pinch or double-tap to zoom. Tap a person, or their card at the bottom, to go to them and open their mind. Tap a <b>name</b> anywhere in the writing and you go straight to that person. Press and hold a person to give them a pat. Press and hold the <b>ground</b> until the ring fills to guide whoever you tapped last (let go early to cancel): they walk over there, then carry on with their own life. Tap anything else to see what it is. ⌖ finds them again. Tap a message at the top to go to whoever it is about. A bar over someone shows how far along their work is: gold for building, green for everything else. Big moments are kept in the <b>Photo album</b>, in the menu.</p><p><b>If you are not sure what to do:</b> set it to 10×, open someone\'s <b>Mind</b>, and see what they are dreaming of. Then give them a gift that might help.</p>' +
    '<h3>The world</h3><p>The island is one small place on a whole round world. Tap 🌍, or keep pinching out, to see it from far away: drag to turn it, pinch to come closer, and tap anywhere they have been to go down there. Haze and cloud lie over what nobody has seen. They have to work out how to cross the water themselves, and that can take them a few seasons. After that, where they go is up to them. Every land has something that is found nowhere near home, like silk, coffee or wool, and each one changes life in the hut. Some of it runs out, and then they go back for more. The animals live and die too: hunt a land hard and they grow few, small and shy. Some lands are dangerous. A fire, a roof, a spear and each other all help, and they remember which places bit them. Tap a land under the globe to see what it is known for.</p><h3>Their minds</h3><p>At the top of <b>Mind</b> you can read what they just did, what they are doing now and what comes next. Under that, <b>Mind</b> shows what they want right now and the plan they have made, and what else they were weighing up. <b>Thoughts</b> is their inner voice. <b>Memory</b> is what they will keep. <b>Knows</b> is everything they can make. <b>Words</b> is their language. <b>Bond</b> is how they feel about each other. <b>Brain</b> is a picture of the whole mind at work.</p><p>Each of them usually has a dream: one far-off thing they work toward for days. You can see it under <b>Mind</b>. Whispering the right things to them can help.</p>' +
    '<h3>The two of them</h3><p>They think ahead: they pack before a journey, fill the store before winter, and stay off the cold sea without a cloak. They start as strangers. How close they become is up to them, and <b>Bond</b> shows how far they have come. In the first days of each season they may light a big fire and hold a feast, and give it a name of their own. Where they walk most, the grass wears into paths.</p>' +
    '<h3>The families</h3><p>In time the two of them have children, and the children grow up, one year for every day. Some stay and some leave, on foot or by boat, and start places of their own. Left apart for long enough they build differently, dress differently and speak differently, until they are strangers to each other. The first two know everything anybody alive has worked out, and they do not die. Nobody has told them why.</p><p>Everybody is a real person: they work at what they are good at, eat what that brings in, fall ill, marry, and pass on what they were born with. Bodies that do well where they live raise more children, so whole peoples slowly change. In life that takes many thousands of years. Here it is sped up on purpose, so that you can see it within 500 to 1,000 years: open <b>The families</b> and choose <b>Change</b>. It goes fastest while life is hard, and slows down once bodies suit the place and medicine keeps nearly everybody alive.</p><p>Common sickness needs a crowd. It starts only where many people live close together, then travels to the places they visit, and whoever lives through it does not catch it again.</p><p>Skill is different: it is learned, from parents and from work. Tap anybody to see what they are thinking and whose child they are, tap a house to see the village, and open <b>The families</b> in the menu, or tap the day at the top.</p>' +
    '<h3>The sky</h3><p>You are the sky. Tap ✦ and a tray opens at the bottom with four shelves. <b>Help</b> looks after them. <b>Create</b> puts something on the land. <b>Weather</b> changes the sky at once. <b>Destroy</b> breaks things. Pick one, then tap the map, as many times as you like. The line at the top of the tray says what to do, and suggests something when it would help. ✦ glows when one of them is in trouble. If they come to believe in you, they may start to leave you gifts.</p><p>Nothing in <b>Destroy</b> goes off by accident: you have to <b>press and hold</b> on the map until the red ring fills. For a little while afterwards you can <b>Take it back</b>, and it never happened. Adam and Eve can be knocked flat, but they always survive. Everybody else is mortal. Towns clear the rubble and build again.</p><p>You can also speak to them: tap a person, then Speak.' + '</p>' +
    '<h3>Time</h3><p>A day lasts six minutes at 1×. One day is one year of a life. The seasons keep their own slower time: they take 24 days to go around, and they are there for the weather and the look of the land. Villages count one harvest for every day. Use 10× or 30× to let seasons pass. To jump much further, tap Motes at the top, choose ⏩ Skip ahead, then press and hold 100 years, 500, 1,000 or the next age: villages and peoples grow while you watch the globe, and you can stop whenever you like. At night, while they sleep and you are not touching anything, time goes by quickly. Tap anywhere to slow it down. The first time something big happens while time is fast, it slows for a few seconds so you can see it. Their world only moves while the game is open. Close it and time stops until you come back.</p>');
};
U.m_settings = function () {
  U.overlay('Settings', '<div class="menuList"><button id="subBtn">Subtitles under their words: ' + (R.subs ? 'on' : 'off') + '<small>Show what their words mean</small></button><button id="camBtn">Camera follows big moments: ' + (R.autoCam ? 'on' : 'off') + '<small>When something happens, the view goes to whoever did it</small></button><button id="nightB">Quick nights: ' + (K.Main.nights ? 'on' : 'off') + '<small>The night goes by fast while they sleep and you are not touching anything</small></button><button id="slowB">Slow down for big moments: ' + (K.Show.slow ? 'on' : 'off') + '<small>Drops to 1× for a few seconds, so you never miss one</small></button><button id="barsB">Progress bars: ' + (K.Show.bars ? 'on' : 'off') + '<small>Shows how far along their work is</small></button><button id="sndB">Sound: ' + (K.Snd.on ? 'on' : 'off') + '<small>Sea, birds, fire, and their little voices</small></button><button id="hintB">Show the tips again<small>The first-time hints</small></button><button id="newBtn">Start a new island<small>A different island and two new people</small></button></div><div id="confirmNew"></div>');
  if (K.Main.prevSave()) { $('newBtn').insertAdjacentHTML('afterend', '<button id="prevBtn">Go back to my last island<small>Swaps with this one. Both are kept</small></button>'); $('prevBtn').onclick = function () { U.closeOverlay(); K.Main.swapBack(); }; }
  $('subBtn').onclick = function () { R.subs = !R.subs; try { localStorage.setItem('kith.subs', R.subs ? '1' : '0'); } catch (e) { } U.m_settings(); };
  $('camBtn').onclick = function () { R.autoCam = !R.autoCam; try { localStorage.setItem('kith.autocam', R.autoCam ? '1' : '0'); } catch (e) { } U.m_settings(); };
  $('nightB').onclick = function () { K.Main.nights = !K.Main.nights; try { localStorage.setItem('kith.nights', K.Main.nights ? '1' : '0'); } catch (e) { } U.m_settings(); };
  $('slowB').onclick = function () { K.Show.toggle('slow'); U.m_settings(); }; $('barsB').onclick = function () { K.Show.toggle('bars'); U.m_settings(); };
  $('sndB').onclick = function () { K.Snd.set(!K.Snd.on); U.m_settings(); };
  $('hintB').onclick = function () { try { localStorage.removeItem('kith.hints'); } catch (e) { } U.closeOverlay(); K.Hints.show(); };
  $('newBtn').onclick = function () {
    K.Main.askNew($('confirmNew'), 'Keep playing this one');
  };
};

// ---- toasts
U.toast = function (text, kind, who) {
  var now = Date.now(), wait = 2200 - (now - (U._ans || 0));
  if (kind !== 'sky' && wait > 0) { if (kind === 'danger' && (U._late = U._late || []).length < 3) { U._late.push(1); setTimeout(function () { U._late.pop(); U.toast(text, kind, who); }, wait + 50 + (U._late.length - 1) * 2600); } return; } // an answer to a touch is never pushed away by passing news, but a danger still gets its turn
  if (kind === 'sky') U._ans = now; else if (kind === 'danger') U._dan = now; else if (now - (U._dan || 0) < 2500) return;
  var el = document.createElement('div');
  el.className = 'toast ' + (kind || '');
  el.textContent = text;
  el.onclick = function () { if (who != null && who >= 0 && K.W.agents[who]) K.Main.snap(who); el.remove(); };
  $('toasts').appendChild(el);
  var maxT = 1;
  while ($('toasts').children.length > maxT) $('toasts').removeChild($('toasts').firstChild);
  setTimeout(function () { el.style.transition = 'opacity .5s'; el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 600); }, 4500);
};
U.peek = function (W, x, y, sx, sy) {
  var lines = [];
  var t = K.ter(W, x, y); lines.push(K.cap(K.TNAME[t]));
  var o = K.objAt(W, x, y);
  if (o) { var n = K.OBJ_NAMES[o.k] || o.k; if (o.k.indexOf('bush') === 0 || o.k === 'tree_fruit' || o.k === 'tree_oak' || o.k === 'grain' || o.k === 'nest') n += (o.f >= 1 ? ' · ' + Math.floor(o.f) + ' ripe' : ' · none ripe'); lines.push(n); }
  var s = K.structAt(W, x, y);
  if (s) { var sn = (s.type === 'work' ? K.WORKS[s.w].name + (s.done ? '' : ' · ' + Math.round(K.workFrac(s) * 100) + '% built') : K.STRUCTS[s.type].name) + (s.fuel != null ? (s.fuel > 0 ? ' · burning' : ' · cold') : '') + (s.caught ? ' · caught something' : ''); lines.push(sn + ' · made by ' + K.nameOf(W, W.agents[s.by] || W.agents[0])); if (s.type === 'cistern') lines.push(s.water >= 1 ? 'Rainwater: ' + Math.floor(s.water) + ' drinks' : 'Waiting for rain'); if (s.roofHealth != null && s.roofHealth <= 0.68) lines.push(s.roofHealth < 0.45 ? 'Roof leaks' : 'Roof needs mending'); if (s.type === 'hut' && (W.shelf || []).length && K.isHome(W, s)) lines.push('On the shelf: ' + W.shelf.length + (W.shelf.length === 1 ? ' keepsake' : ' keepsakes')); if (s.w === 'stair' && s.lvl) lines.push(s.lvl + (s.lvl === 1 ? ' turn' : ' turns') + ' high so far'); if (s.item) lines.push(K.iname(s.item)); if (s.inv && s.inv.length) lines.push('holds ' + s.inv.length + (s.inv.length === 1 ? ' thing' : ' things')); }
  var g = K.groundAt(W, x, y); if (g.length) lines.push('On the ground: ' + K.listText(g.slice(0, 4).map(K.iname)));
  var pt = R.toWorld(sx, sy), an = null, nd = 1.1; W.animals.forEach(function (q) { var d = Math.hypot(R.wx(q.x) + 0.5 - R.wx(pt.x), q.y + 0.4 - pt.y); if (d < nd) { nd = d; an = q; } });
  if (an) { lines = [an.nm ? an.nm + ' the rabbit · ' + K.nameOf(W, W.agents[an.tame]) + '\'s friend' : K.cap(K.aOrAn(K.BEASTS[an.k] || an.k))]; var am = K.Wild && K.Wild.say(W, an); if (am) lines.push(am); }
  var el = $('peek'); el.innerHTML = U.names(lines.map(function (l) { return K.esc(l); }).join('<br>'));
  el.style.left = Math.min(window.innerWidth - 250, sx + 10) + 'px'; el.style.top = Math.max(70, sy - 60) + 'px';
  el.hidden = false; clearTimeout(U._pk); U._pk = setTimeout(function () { el.hidden = true; }, an ? 4600 : 2600);
};
