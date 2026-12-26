'use strict';
// Motes — everyone who comes after the first two. Children, families, villages, and in the end whole peoples who have
// forgotten that they were ever one family. No drawing here: this runs in the browser and in tests alike.
// A day in the world is a year in a life. The first two were made to last; each generation after them lasts less long.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K;
var F = K.Folk = { STEP: 120, ADULT: 18, NAMED: 24, ALL: 320 };
var dt = F.STEP / K.DAY, V = 'aeiou';
var stride = F.STEP; F.coarse = function (n) { stride = n || F.STEP; dt = stride / K.DAY; }; F.dt = function () { return dt; }; // bigger strides, for when centuries are skipped

// ---- names and sounds
F.HE = ['Cain', 'Abel', 'Seth', 'Enosh', 'Kenan', 'Jared', 'Enoch', 'Lamech', 'Noah', 'Jabal', 'Jubal', 'Tubal', 'Shem', 'Asher', 'Boaz', 'Eber', 'Peleg', 'Reu', 'Serug', 'Nahor', 'Haran', 'Omar', 'Zerah', 'Uri'];
F.SHE = ['Awan', 'Azura', 'Naamah', 'Adah', 'Zillah', 'Edna', 'Tirzah', 'Noa', 'Leah', 'Dinah', 'Keturah', 'Milcah', 'Hagar', 'Yemima', 'Keziah', 'Orpah', 'Rizpah', 'Shiphrah', 'Puah', 'Mara', 'Atara', 'Serah', 'Hodesh', 'Iscah'];
F.SOUND = [
  { c: ['m', 'n', 'l', 's', 'r', 'y'], v: ['a', 'e', 'i', 'o'], e: ['', '', 'n', 'l'] }, { c: ['k', 't', 'g', 'r', 'd', 'br'], v: ['a', 'o', 'u'], e: ['k', 'r', 'g', ''] },
  { c: ['sh', 'v', 'z', 'l', 'th', 's'], v: ['e', 'i', 'a'], e: ['', 'sh', 'n'] }, { c: ['p', 'k', 'l', 'h', 'm', 'n'], v: ['a', 'i', 'o', 'u'], e: ['', '', ''] },
  { c: ['h', 'f', 'st', 'n', 'v', 'gr'], v: ['o', 'e', 'i', 'a'], e: ['r', 'd', 'ld', 'n'] }, { c: ['t', 'x', 'ch', 'tl', 'q', 'n'], v: ['a', 'e', 'i', 'o'], e: ['', 'c', 'tl', 'n'] }];
F.syl = function (T, n) { return K.unreal(function () { return F.syl1(T, n); }); }; F.syl1 = function (T, n) { var S = F.SOUND[T.snd], o = ''; for (var i = 0; i < n; i++) o += K.pick(S.c) + K.pick(S.v); return o + K.pick(S.e); };
F.nameFor = function (W, T, fem) {
  var used = {}, P = W.folk.p, i; for (i = 0; i < P.length; i++) if (!P[i].d) used[P[i].n] = 1;
  if (T.id === 0) { var L = (fem ? F.SHE : F.HE).filter(function (n) { return !used[n]; }); if (L.length > 6 || L.length && K.chance(0.5)) return W.folk.born < 12 ? L[0] : K.pick(L); }
  for (i = 0; i < 12; i++) { var n = K.cap(F.syl(T, K.ri(1, 2)) + (fem ? K.pick(['a', 'i', 'e']) : '')); if (n.length > 2 && n.length < 10 && !used[n] && !K.REAL.test(n)) return n; } return n;
};
F.WORDS = ['water', 'fire', 'mother', 'sea', 'sky', 'home', 'child', 'bread'];
F.shift = function (w, T) { // how a word wears down in other mouths, one sound at a time
  var S = F.SOUND[T.snd], q = w.match(/[aeiou]+|[^aeiou]+/g) || [w], i = K.ri(0, q.length - 1), vow = V.indexOf(q[i][0]) >= 0;
  if (q.length > 4 && K.chance(0.25)) q.pop(); else if (q.length < 4 && K.chance(0.2)) q.push(V.indexOf(q[q.length - 1][0]) >= 0 ? K.pick(S.c) : K.pick(S.v)); else q[i] = vow ? K.pick(S.v) : i && i === q.length - 1 ? K.pick(S.e.filter(function (e) { return e; }).concat(S.c[0])) : K.pick(S.c);
  return q.join('').slice(0, 9);
};
F.alike = function (A, B) { var s = 0; F.WORDS.forEach(function (k) { var a = A.w[k], b = B.w[k], n = 0; for (var i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) n++; s += n / Math.max(a.length, b.length); }); return s / F.WORDS.length; }; // 1 the same tongue, 0 not a sound in common

// ---- the beginning, for a new world and for an old one
F.COLS = [['#7a5a3c', '#c9a15a'], ['#7c3b30', '#d8a24a'], ['#2f5a66', '#d9c9a0'], ['#4f5f35', '#c98a4a'], ['#5b4470', '#c9b27a'], ['#8a6a28', '#3f4f5a'], ['#33475f', '#c8703a'], ['#6a3348', '#a9b48a'], ['#3d6652', '#e0c080'], ['#59504a', '#b8563a'], ['#2f4b3c', '#b9a0c0'], ['#80502c', '#7fa0a8']];
F.VALS = ['patient', 'proud', 'restless', 'devout', 'curious', 'hard'];
K.folkInit = function (W) {
  if (W.folk) return W.folk; var O = W.folk = { p: [], pl: [], tr: [], sail: [], nid: 1, born: 0, died: 0, wash: 0, hist: [], peak: 2 };
  var T = { id: 0, n: 'the First Family', snd: 0, c: F.COLS[0], gl: 0, val: 'patient', par: -1, t: W.t, k: 0, lv: 0, rel: {}, w: {}, dr: 0 }; O.tr.push(T);
  K.withSeed((W.seed || 1) + 71, function () { F.WORDS.forEach(function (k) { T.w[k] = F.syl(T, 2); }); });
  W.agents.forEach(function (a, i) { var p = { id: O.nid++, n: K.nameOf(W, a), f: a.look.fem ? 1 : 0, b: W.t < K.DAY * 3 ? -20 * K.DAY : -20 * K.DAY, mo: 0, fa: 0, g: 0, sp: 0, pl: 0, tr: 0, life: 880 + Math.floor(K.hash2(W.seed || 1, i) * 70), look: a.look, ag: i }; O.p.push(p); a.pid = p.id; });
  O.p[0].sp = O.p[1].id; O.p[1].sp = O.p[0].id; return O;
};
F.by = function (W, id) { var c = F._ix; if (!c || c.O !== W.folk || c.n !== W.folk.p.length || c.nid !== W.folk.nid) { c = F._ix = { O: W.folk, n: W.folk.p.length, nid: W.folk.nid, m: {} }; W.folk.p.forEach(function (p) { c.m[p.id] = p; }); } return c.m[id] || null; };
F.age = function (W, p) { return Math.floor(((p.d || W.t) - p.b) / K.DAY); };
F.place = function (W, id) { return W.folk.pl.find(function (q) { return q.id === id; }) || null; };
F.tribe = function (W, id) { return W.folk.tr[id]; };
F.at = function (W, pl) { return W.folk.p.filter(function (p) { return !p.d && p.pl === pl.id && !p.sea; }); };
F.pop = function (W, pl) { return (pl.nn || 0) + Math.floor(pl.more); };
F.total = function (W) { var O = W.folk; if (!O) return 2; var n = 0; O.p.forEach(function (p) { if (!p.d) n++; }); O.pl.forEach(function (q) { n += Math.floor(q.more); }); O.sail.forEach(function (s) { n += s.more; }); return n; };
F.tribePop = function (W, T) { var n = 0; W.folk.pl.forEach(function (q) { if (q.tr === T.id) n += F.pop(W, q); }); return n; };
F.LV = ['stone', 'clay', 'copper', 'bronze', 'iron', 'the wheel and the wall', 'sail and star', 'crowns and castles', 'tall ships and trade', 'steam and iron rails'];
F.SPREAD = [5, 10, 16, 23, 31, 38, 44, 50, 56, 60]; // how many places the world holds, by the best anybody knows: the earth fills slowly
F.NEED = [0, 530, 5000, 14500, 31000, 52000, 84000, 122000, 172000, 230000];
F.cap = function (W, pl) { var T = F.tribe(W, pl.tr), L = W.lands[pl.l]; return Math.round([13, 22, 40, 74, 130, 240, 480, 760, 980, 1200][T.lv] * K.clamp((L ? L.n : 600) / 900, 0.55, 1.5)); };
F.hist = function (W, text, kind) { var H = W.folk.hist; H.push({ t: W.t, x: text, k: kind || 'folk' }); if (H.length > 260) { var i = H.findIndex(function (h) { return h.k === 'folk'; }); H.splice(i < 0 || i > 200 ? 12 : i, 1); } }; // small news is forgotten first
F.tell = function (W, text, kind) { F.hist(W, text, kind); if (kind && kind !== 'folk') K.log(W, text, kind); };
F.kin = function (W, a, b) { return a.id === b.mo || a.id === b.fa || b.id === a.mo || b.id === a.fa || a.mo && a.mo === b.mo || a.fa && a.fa === b.fa; };
F.close = function (W, a, b) { // an uncle, an aunt, a cousin
  var up = function (p) { return [p.mo, p.fa].filter(Boolean).map(function (i) { return F.by(W, i); }).filter(Boolean); }, g = function (p) { var o = []; up(p).forEach(function (q) { o.push(q.mo, q.fa); }); return o.filter(Boolean); }, A = g(a), B = g(b), pa = [a.mo, a.fa], pb = [b.mo, b.fa];
  if (A.some(function (i) { return i === b.id || pb.indexOf(i) >= 0; }) || B.some(function (i) { return i === a.id || pa.indexOf(i) >= 0; })) return 2; return A.some(function (i) { return B.indexOf(i) >= 0; }) ? 1 : 0;
};
F.ours = function (W, p) { return p.g > 0 && p.g < 3; }; // close enough to the first two that they grieve

// ---- people
F.mix = function (a, b) { var A = K.hexs(a), B = K.hexs(b), k = K.rf(0.15, 0.85); return '#' + A.map(function (v, i) { return ('0' + Math.round(K.clamp(K.lerp(v, B[i], k) + K.rf(-7, 7), 12, 250)).toString(16)).slice(-2); }).join(''); };
K.hexs = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
F.DYE = ['#7b6248', '#6b6f52', '#8a7355', '#5d5a55', '#7a4f3a', '#56656b', '#8c8064', '#675066'];
F.person = function (W, o) {
  var O = W.folk, g = o.g || 0, p = Object.assign({ id: O.nid++, b: W.t, mo: 0, fa: 0, sp: 0, g: g }, o);
  p.life = p.life || Math.round(66 + 640 * Math.pow(0.52, g) + K.rf(-9, 16)); p.q = K.chance(0.04) ? 1 : 0; O.p.push(p); return p;
};
F.skin = function (a, b) { // between the two of them, and always a colour skin can be
  var lum = function (h) { var c = K.hexs(h); return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }, R0 = K.SKINS.slice().sort(function (p, q) { return lum(p) - lum(q); }), l = K.lerp(lum(a), lum(b), K.rf(0.1, 0.9)) + K.rf(-9, 9);
  for (var i = 1; i < R0.length - 1 && lum(R0[i]) < l; i++); var A = K.hexs(R0[i - 1]), B = K.hexs(R0[i]), k = K.clamp((l - lum(R0[i - 1])) / (lum(R0[i]) - lum(R0[i - 1])), 0, 1);
  return '#' + A.map(function (v, j) { return ('0' + Math.round(K.lerp(v, B[j], k)).toString(16)).slice(-2); }).join('');
};
F.lookOf = function (m, f, fem) {
  var h = K.chance(0.5) ? m.hair : f.hair; return { skin: F.skin(m.skin, f.skin), hair: K.chance(0.7) ? h : F.mix(m.hair, f.hair), style: fem ? K.pick([1, 1, 4]) : K.pick([0, 0, 2, 3, m.fem ? f.style : m.style].filter(function (s) { return s !== 1 && s !== 4; })), fem: !!fem, shirt: K.pick(F.DYE), h: K.rf(0.93, 1.07) };
};
F.child = function (W, mo, fa, pl) {
  if (!mo || !fa || !mo.f || fa.f) return null; // a child has a mother and a father
  var fem = K.chance(0.5), T = F.tribe(W, pl.tr), g = Math.max(mo.g, fa.g) + 1;
  var p = F.person(W, { n: F.nameFor(W, T, fem), f: fem ? 1 : 0, mo: mo.id, fa: fa.id, g: g, pl: pl.id, tr: pl.tr, look: F.lookOf(mo.look, fa.look, fem) }); p.dg = Math.min(mo.wash ? 99 : mo.dg || mo.g, fa.wash ? 99 : fa.dg || fa.g) + 1; if (p.dg > 98) delete p.dg; W.folk.born++; return p;
};
F.die = function (W, p, why) {
  var O = W.folk, pl = F.place(W, p.pl), age = F.age(W, p); p.d = W.t; p.why = why; O.died++; var s = p.sp && F.by(W, p.sp); if (s && !s.d) { s.sp = 0; s.wid = W.t; }
  if (pl) { pl.dead = (pl.dead || 0) + 1; }
  if (F.ours(W, p) || O.died <= 6) {
    F.tell(W, p.n + ' has died, ' + why + ', at ' + age + '.', 'danger');
    W.agents.forEach(function (a) { if (!a.pid || p.mo !== a.pid && p.fa !== a.pid) return; K.feel(a, 'sad', 0.95); K.remember(W, a, 'loss', 'We buried ' + p.n + ' today. No one should have to dig that hole.', -0.8, 1, { core: 1, subj: 'losing ' + p.n }); });
  }
};
// the dead are kept for as long as somebody living could still be asked about them
F.prune = function (W) {
  var O = W.folk, dead = O.p.filter(function (p) { return p.d; }); if (dead.length < 260) return; var keep = {}; O.p.forEach(function (p) { if (!p.d) { keep[p.mo] = keep[p.fa] = 1; if (p.pf) keep[p.pf] = 1; } });
  dead.filter(function (p) { return p.g > 1 && !keep[p.id]; }).sort(function (a, b) { return a.d - b.d; }).slice(0, dead.length - 200).forEach(function (p) { p.cut = 1; }); O.p = O.p.filter(function (p) { return !p.cut; }); F._ix = null;
};

// ---- places: where houses may stand, without ever shutting anybody in
F.blocks = function (W) { var c = F._fb; if (!c || c.W !== W) { c = F._fb = { W: W, S: new Uint8Array(W.w * W.h) }; if (W.folk) W.folk.pl.forEach(function (q) { q.b.forEach(function (b) { if (b[2] !== 'field') c.S[b[1] * W.w + b[0]] = 1; }); }); } return c.S; };
var walk0 = K.walkable, room0 = K.roomy, build0 = K.buildable;
K.walkable = function (W, x, y) { return walk0(W, x, y) && !(W.folk && F.blocks(W)[y * W.w + x]); };
K.roomy = function (W, x, y) { return room0(W, x, y) && !(W.folk && F.blocks(W)[y * W.w + x]); };
K.buildable = function (W, x, y, t) { if (!build0(W, x, y, t)) return false; if (!W.folk) return true; for (var i = 0; i < W.folk.pl.length; i++) { var q = W.folk.pl[i]; if (Math.abs(q.x - x) > 22 || Math.abs(q.y - y) > 22) continue; for (var j = 0; j < q.b.length; j++) { var b = q.b[j]; if (b[0] === x && b[1] === y || b[0] === x && b[1] + 1 === y) return false; } } return true; };
F.flat = function (W, x, y) { if (!K.inb(W, x, y)) return false; var t = W.ter[y * W.w + x], T = K.T; return t === T.GRASS || t === T.MEADOW || t === T.SAND || t === T.PLAIN || t === T.SNOW || t === T.DUNE || t === T.FOREST || t === T.JUNGLE || t === T.PATH || t === T.SOIL || t === T.ASH || t === T.CLAY; };
F.near = function (W, x, y) { for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) { var o = K.inb(W, x + dx, y + dy) && W.obj[(y + dy) * W.w + x + dx]; if (o && /^(lm_|rich_|ruin)/.test(o.k)) return true; } return false; }; // keep off the great stones and the strange things
F.around = function (W, pl, r) { var a = []; W.folk.pl.forEach(function (q) { if (q === pl || Math.abs(q.x - pl.x) < r + 4 && Math.abs(q.y - pl.y) < r) q.b.forEach(function (b) { a.push(b); }); }); return a; }; // everything standing near here, the neighbours' too
F.lot = function (W, pl, k) { // the next good spot, going outward from the fire
  var fld = k === 'field', ml = k === 'mill' || k === 'power' || k === 'cinema' || k === 'mast' || k === 'hospital' || k === 'park' || k === 'pad', far = ml ? 17 : 12, best = null, bs = 1e9, S = K.solids ? K.solids(W) : null, all = F.around(W, pl, 34);
  for (var dy = -far; dy <= far; dy++) for (var dx = -far - 2; dx <= far + 2; dx++) {
    var d = Math.hypot(dx, dy * 1.15), x = pl.x + dx, y = pl.y + dy; if (d < (fld ? 5.5 : 2.9) || fld && pl.out && d < 8 || d > (fld ? pl.out ? 14 : 12 : ml ? 18 : 10.5) || !F.flat(W, x, y) || !F.flat(W, x, y + 1) || W.land[y * W.w + x] !== pl.l) continue;
    var s = d + K.hash2(x * 3, y * 7) * 3.4 + (K.Road ? K.Road.busy(W, x, y, fld) : 0); if (s >= bs) continue; if (F.near(W, x, y) || K.isWater(W, x - 1, y) || K.isWater(W, x + 1, y) || K.isWater(W, x, y - 1) || !fld && (K.isWater(W, x - 1, y - 1) || K.isWater(W, x + 1, y - 1))) continue; if (fld && !/3|4|10|17|5/.test(String(W.ter[y * W.w + x]))) continue;
    if (k === 'mill' && (d < 6 || all.some(function (b) { return b[2] !== 'field' && Math.abs(b[0] - x) < 4 && Math.abs(b[1] - y) < 5; }))) continue;
    if (W.structs.some(function (q) { return Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 3; }) || all.some(function (b) { return Math.abs(b[0] - x) < (b[2] === 'castle' ? 5 : 3) && Math.abs(b[1] - y) < (b[2] === 'castle' ? 4 : b[2] === 'field' && fld ? 2 : 3); })) continue;
    if (W.agents.some(function (a) { return Math.round(a.x) === x && Math.round(a.y) === y; }) || S && S[y * W.w + x] || !fld && K.sparesWay && !K.sparesWay(W, x, y, F.blocks(W), 0, 1)) continue; bs = s; best = [x, y];
  }
  return best;
};
F.clear = function (W, x, y, r) { for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { if (Math.hypot(dx, dy) > r + 0.3 || !K.inb(W, x + dx, y + dy)) continue; var i = (y + dy) * W.w + x + dx, o = W.obj[i]; if (o && !/^(lm_|rich_|ruin|bush_|tree_fruit|grain)/.test(o.k) || o && !dx && !dy && !/^(lm_|rich_)/.test(o.k)) W.obj[i] = null; } };
F.raise = function (W, pl, k) { var s = F.lot(W, pl, k); if (!s) return false; pl.b.push([s[0], s[1], k, W.t]); F.clear(W, s[0], s[1], 1); if (k !== 'field') F.blocks(W)[s[1] * W.w + s[0]] = 1; return true; };
F.found = function (W, x, y, tr, name, lead) {
  var O = W.folk, l = K.landAt(W, x, y), pl = { id: O.nid++, n: name, x: x, y: y, l: l, tr: tr, t: W.t, more: 0, food: 0.75, b: [], yr: 1, nn: 0, by: lead ? lead.id : 0 }; O.pl.push(pl);
  if (O.pl.length > 1) { K.wakeLand(W, x, y, 14); F.clear(W, x, y, 3); F.see(W, x, y, 9); } return pl;
};
F.fresh = function (W, T) { for (var i = 0; i < 30; i++) { var n = K.cap(F.syl(T, i > 14 ? 3 : 2)); if (!W.folk.pl.some(function (q) { return q.n === n; })) return n; } return n; };
F.see = function (W, x, y, r) { var s = W.agents[0].seen; for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r && K.inb(W, x + dx, y + dy)) s[(y + dy) * W.w + x + dx] = 1; };
F.site = function (W, L, from) { // somewhere flat, near drinking water, well away from everybody else
  var best = null, bs = -1e9, O = W.folk; for (var n = 0; n < 260; n++) {
    var x = K.ri(L.x0 + 2, L.x1 - 2), y = K.ri(L.y0 + 2, L.y1 - 2); if (y < 12 || y > W.h - 13 || !K.inb(W, x, y) || W.land[y * W.w + x] !== L.id || W.cdist[y * W.w + x] < 3 || !F.flat(W, x, y) || K.structAt(W, x, y)) continue;
    var near = 1e9; O.pl.forEach(function (q) { near = Math.min(near, K.gdist(W, x, y, q.x, q.y)); }); if (near < 19) continue;
    var ok = 0; for (var i = 0; i < 24; i++) if (F.flat(W, x + (i * 5) % 9 - 4, y + (i * 3) % 7 - 3)) ok++; if (ok < 17) continue;
    var w = 99; (L.water || []).forEach(function (q) { w = Math.min(w, K.dist(x, y, q[0], q[1])); }); var s = ok - Math.min(w, 20) * 0.35 - near * (from ? 0.05 : 0); if (s > bs) { bs = s; best = { x: x, y: y }; }
  }
  return best;
};
F.newLand = function (W, pl) { // the nearest shore with nobody on it, that these people could live on
  var T = F.tribe(W, pl.tr), best = null, bs = 1e9, taken = {}; W.folk.pl.forEach(function (q) { taken[q.l] = (taken[q.l] || 0) + 1; }); W.folk.sail.forEach(function (s) { taken[s.l] = 9; });
  W.lands.forEach(function (L) { if (!L || L.n < 200 || L.id === pl.l || taken[L.id] >= Math.ceil(L.n / 1300)) return; var c = K.latTemp(W, L.y); if (L.ice || c < -9 - T.lv * 2 || L.hot && T.lv < 2) return; var d = K.gdist(W, pl.x, pl.y, L.x, L.y) + (taken[L.id] ? 40 : 0) + (c < -4 ? 25 : 0) + K.rf(0, 45); if (d < bs) { bs = d; best = L; } }); return best && { L: best, d: bs };
};
F.STYLE = { green: 'thatch', wood: 'long', sand: 'mud', jungle: 'stilt', plain: 'hide', ice: 'turf', fire: 'stone', isle: 'stilt' };
F.styleOf = function (W, pl) { var L = W.lands[pl.l]; return pl.l === W.homeLand ? 'thatch' : F.STYLE[L && L.kind] || 'thatch'; };

// ---- leaving, and becoming somebody else
F.leave = function (W, pl) {
  var O = W.folk, A = F.at(W, pl).filter(function (p) { return p.ag == null && F.age(W, p) >= F.ADULT && F.age(W, p) < 50 && !p.pg; }), go = [], more = 0, T = F.tribe(W, pl.tr); if (O.sail.length > 5) return;
  K.shuffle(A).forEach(function (p) { if (go.length > Math.min(10, pl.nn * 0.45) || go.indexOf(p) >= 0) return; var s = p.sp && F.by(W, p.sp); if (s && (s.ag != null || s.d || s.pg)) return; go.push(p); if (s && s.pl === pl.id) { go.push(s); F.at(W, pl).forEach(function (c) { if (c.ag == null && F.age(W, c) < 14 && (c.mo === p.id || c.fa === p.id) && go.indexOf(c) < 0) go.push(c); }); } });
  more = Math.min(Math.floor(pl.more * 0.18), 40); if (go.length + more < 4 || go.length < 2) return; var lead = go[0], here = W.lands[pl.l], s0 = here && here.n > 900 ? F.site(W, here, pl) : null, L = here, d = 0, to = s0;
  if (!to) { var N = F.newLand(W, pl); if (!N) return; L = N.L; d = N.d; to = F.site(W, L); if (!to) return; }
  go.forEach(function (p) { p.sea = 1; }); pl.more -= more; O.sail.push({ ids: go.map(function (p) { return p.id; }), more: more, x0: pl.x, y0: pl.y, x: to.x, y: to.y, l: L.id, tr: pl.tr, from: pl.id, t: W.t, dur: Math.round(K.DAY * (0.4 + d / (55 + T.lv * 25))), lead: lead.id, sea: L !== here ? 1 : 0 });
  var n = go.length + more; F.tell(W, lead.n + ' leads ' + (n - 1) + ' others out of ' + pl.n + (L === here ? ', to start again further inland.' : ', out onto the open sea. Nobody knows if there is anything there.'), O.pl.length < 6 ? 'hope' : 'folk');
};
F.landfall = function (W, s) {
  var O = W.folk, lead = F.by(W, s.lead), T = F.tribe(W, s.tr), old = F.place(W, s.from), crew = s.ids.map(function (i) { return F.by(W, i); }).filter(function (p) { return p && !p.d; });
  if (s.sea && T.lv < 2 && O.pl.length > 2 && K.chance(0.09)) { crew.forEach(function (p) { p.sea = 0; F.die(W, p, 'lost at sea'); }); F.tell(W, 'The boats that left ' + (old ? old.n : 'home') + ' with ' + (lead ? lead.n : 'their people') + ' were never seen again.', 'danger'); return; }
  var pl = F.found(W, s.x, s.y, s.tr, F.fresh(W, T), lead); pl.more = s.more; pl.from = s.from; pl.sea = s.sea; crew.forEach(function (p) { p.sea = 0; p.pl = pl.id; }); pl.nn = crew.length; F.raise(W, pl, 'house'); F.raise(W, pl, 'house');
  F.tell(W, (lead ? lead.n + '\'s people' : 'They') + ' light a fire on ' + (s.sea ? K.LAND_DESC[W.lands[s.l].kind] || 'a new shore' : 'new ground') + '. They call the place ' + pl.n + '.', O.pl.length < 6 ? 'wonder' : 'folk');
};
F.split = function (W, pl) { // long enough apart, and 'we' stops meaning the same thing
  var O = W.folk, P = F.tribe(W, pl.tr), used = O.tr.map(function (t) { return t.c[0]; }), free = F.COLS.filter(function (c) { return used.indexOf(c[0]) < 0; });
  var T = { id: O.tr.length, n: '', snd: (P.snd + K.ri(1, F.SOUND.length - 1)) % F.SOUND.length, c: free.length ? K.pick(free) : ['#' + F.mix(K.pick(F.COLS)[0], K.pick(F.COLS)[0]).slice(1), K.pick(F.COLS)[1]], gl: O.tr.length, val: K.pick(F.VALS), par: P.id, t: W.t, k: P.k * 0.92, lv: P.lv, rel: {}, w: Object.assign({}, P.w), dr: 0 };
  for (var i = 0; i < 7; i++) F.drift(T); for (i = 0; i < 20 && T.w.water === P.w.water; i++) T.w.water = F.shift(T.w.water, T); T.n = 'the ' + K.cap(F.syl(T, 1) + K.pick(['i', 'an', 'ari', 'en', 'u'])); while (O.tr.some(function (q) { return q.n === T.n; })) T.n = 'the ' + K.cap(F.syl(T, 2));
  O.tr.push(T); O.pl.forEach(function (q) { if (q === pl || q.tr === pl.tr && q.l === pl.l && pl.l !== W.homeLand) { q.tr = T.id; F.at(W, q).forEach(function (p) { if (p.ag == null) p.tr = T.id; }); } });
  F.tell(W, 'In ' + pl.n + ' the word for water is "' + T.w.water + '" now. Their grandparents said "' + P.w.water + '". They call themselves ' + T.n + '.', O.tr.length < 8 ? 'wonder' : 'folk'); if (K.onBig && O.tr.length < 8) K.onBig('people', null, T.n); return T;
};
F.drift = function (T) { var k = K.pick(F.WORDS); T.w[k] = F.shift(T.w[k], T); T.dr++; };
// what each people still say about the first two. The further away, the less it looks like what happened
F.tale = function (W, T) {
  var A = W.folk.p[0].n, E = W.folk.p[1].n, far = 0, t = T; while (t.par >= 0) { far++; t = F.tribe(W, t.par); } var d = Math.min(3, far + Math.floor(T.dr / 30)), a = d ? F.worn(A, T, d) : A, e = d ? F.worn(E, T, d) : E, h = K.hash2(T.id * 7, W.seed || 1);
  if (T.id === 0) return A + ' and ' + E + ' are not a story here. They are down by the fire, older than anybody can count, asking who your mother is.';
  if (d < 2) return 'They tell of ' + a + ' and ' + e + ', who came first and were stubborn and lived for hundreds of years.';
  if (d < 3) return h < 0.5 ? 'They say ' + a + ' was a giant who dug the sea, and ' + e + ' taught him fire so that he would sit still.' : 'They swear by ' + a + ' when they are angry, and by ' + e + ' when they mean it.';
  return h < 0.34 ? 'Two mountains are called ' + a + ' and ' + e + '. Nobody remembers why.' : h < 0.67 ? '"' + a + '-' + e + '" is what children shout before they jump into cold water. It does not mean anything.' : 'They believe they were always here, and that nobody came before them.';
};
F.worn = function (n, T, d) { return K.withSeed(T.id * 97 + n.length * 13 + d, function () { var w = n.toLowerCase(); for (var i = 0; i < d + 1; i++) w = F.shift(w, T); return K.cap(w); }); };

// ---- peoples meeting
F.VIEW = { hard: -0.35, proud: -0.25, restless: -0.05, curious: 0.35, patient: 0.25, devout: 0 };
F.meet = function (W) {
  var O = W.folk, L = O.tr.filter(function (T) { return F.tribePop(W, T) > 7; }); if (L.length < 2) return; var A = K.pick(L), B = null, bd = 1e9, pa, pb;
  O.pl.forEach(function (p) { if (p.tr !== A.id) return; O.pl.forEach(function (q) { if (q.tr === A.id || F.pop(W, q) < 8) return; var d = K.gdist(W, p.x, p.y, q.x, q.y) * K.rf(0.7, 1.3); if (d < bd) { bd = d; B = F.tribe(W, q.tr); pa = p; pb = q; } }); }); if (!B || bd > 45 + A.lv * 30) return;
  var key = Math.min(A.id, B.id) + '_' + Math.max(A.id, B.id), R = O.rel = O.rel || {}, r = R[key];
  if (r == null) {
    r = R[key] = K.clamp((F.VIEW[A.val] + F.VIEW[B.val]) / 2 + K.rf(-0.3, 0.3), -0.8, 0.8); var s = F.alike(A, B);
    F.tell(W, 'Boats from ' + pa.n + ' reach ' + pb.n + '. ' + K.cap(A.n) + ' and ' + B.n + ' come from the same two people, and ' + (s > 0.6 ? 'they can just about follow each other.' : s > 0.35 ? 'they catch one word in three.' : 'neither side knows it. They have not one word in common.'), (O.metN = (O.metN || 0) + 1) < 6 ? 'wonder' : 'folk'); if (O.metN < 6 && K.onBig) K.onBig('people', null, key); return;
  }
  var x = K.rand(), big = O.tr.length < 7 ? 'hope' : 'folk';
  if (r > -0.15 && x < 0.55) { R[key] = Math.min(1, r + 0.07); A.k += 10 + A.lv * 25; B.k += 10 + B.lv * 25; pa.food = Math.min(1.4, pa.food + 0.12); pb.food = Math.min(1.4, pb.food + 0.12); if (K.chance(0.4)) F.tell(W, pa.n + ' and ' + pb.n + ' trade ' + K.pick(['salt for hides', 'copper for grain', 'pots for dried fish', 'seed for cloth', 'songs, mostly', 'obsidian for wool']) + '.', 'folk'); }
  else if (r > 0.25 && x < 0.75) { var c = F.at(W, pa).filter(function (p) { return !p.sp && p.ag == null && F.age(W, p) >= 18 && F.age(W, p) < 40; })[0], e = c && F.at(W, pb).filter(function (p) { return !p.sp && p.ag == null && p.f !== c.f && F.age(W, p) >= 18 && F.age(W, p) < 40; })[0]; if (e) { c.sp = e.id; e.sp = c.id; c.pl = e.pl; R[key] = Math.min(1, r + 0.15); F.tell(W, c.n + ' of ' + A.n + ' marries ' + e.n + ' of ' + B.n + '. Neither family approves of the food.', big); } }
  else if (r < -0.1 && x < 0.6) { // a raid: it costs lives on both sides
    var n = 0; [pa, pb].forEach(function (q) { var lost = K.rf(0.02, 0.07); q.more *= 1 - lost; q.food = Math.max(0.05, q.food - 0.18); F.at(W, q).forEach(function (p) { var ag = F.age(W, p); if (p.ag == null && ag > 17 && ag < 60 && K.chance(lost * 1.2)) { F.die(W, p, 'in the fighting'); n++; } }); });
    R[key] = Math.max(-1, r - 0.12); var war = R[key] < -0.7 && !(O.war && O.war[key]); if (war) { O.war = O.war || {}; O.war[key] = W.t; } F.tell(W, war ? K.cap(A.n) + ' and ' + B.n + ' are at war. It started over ' + K.pick(['a well', 'a stolen goat', 'an insult nobody can translate', 'fishing water', 'a boundary stone']) + '.' : 'Men from ' + pa.n + ' attack ' + pb.n + ' before dawn.' + (n ? n === 1 ? ' One of the people you know by name is dead.' : ' ' + n + ' of the people you know by name are dead.' : ''), 'danger'); }
  else if (r < 0 && x > 0.8) { R[key] = Math.min(0.2, r + 0.5); if (O.war) delete O.war[key]; F.tell(W, K.cap(A.n) + ' and ' + B.n + ' bury their dead on the same hill, and agree to stop.', big); }
};

// ---- one place, one little stretch of time
F.PROD = [0.105, 0.15, 0.2, 0.005];
F.WEED = /^(tallgrass|mushroom|mushroom_spot|glowcap|vines|flowers|sapling|stones|herb_mint|herb_yarrow|stump|driftwood|grain|bush_red|bush_blue|bush_gold|tree_oak|tree_pine|beehive|nest)$/;
F.weed = function (W, pl, pop) { // many feet and many hands: the middle of a village is kept clear, a little at a time
  var by = {}, L = [], keep = { bush_red: 2, bush_blue: 2, bush_gold: 2, grain: 2, flowers: 1, tree_oak: 4, tree_pine: 3, herb_mint: 1, herb_yarrow: 1, beehive: 1, nest: 1 };
  for (var dy = -8; dy <= 8; dy++) for (var dx = -8; dx <= 8; dx++) { var x = pl.x + dx, y = pl.y + dy; if (Math.hypot(dx, dy) > Math.min(8, 3 + pop * 0.25) || !K.inb(W, x, y)) continue; var i = y * W.w + x, o = W.obj[i]; if (!o || !F.WEED.test(o.k) || W.agents.some(function (a) { return a.act && Math.abs(a.x - x) + Math.abs(a.y - y) < 2.5; })) continue; by[o.k] = (by[o.k] || 0) + 1; if (by[o.k] > (keep[o.k] || 0)) L.push(i); }
  for (var n = 0; n < 3 && L.length; n++) W.obj[L.splice(K.ri(0, L.length - 1), 1)[0]] = null;
};
F.court = function (W, p, pl, ag) { // nobody here to marry: ask at the other fires, near ones first
  var O = W.folk, L = O.pl.filter(function (q) { return q !== pl && !q.gone; }).sort(function (a, b) { return K.gdist(W, pl.x, pl.y, a.x, a.y) - K.gdist(W, pl.x, pl.y, b.x, b.y); }).slice(0, 5);
  for (var i = 0; i < L.length; i++) { var q = L[i], c = F.at(W, q).filter(function (o) { var a = F.age(W, o); return o.ag == null && !o.d && !o.sp && !o.q && o.f !== p.f && a >= F.ADULT && a < o.life * 0.6 && Math.abs(a - ag) < Math.max(14, ag * 0.5) && !F.kin(W, p, o) && F.close(W, p, o) < 2; })[0]; if (!c) continue;
    p.sp = c.id; c.sp = p.id; var big = F.pop(W, pl) < F.pop(W, q), mv = big ? c : p, to = big ? pl : q; mv.pl = to.id; mv.tr = to.tr; F.hist(W, mv.n + ' leaves for ' + to.n + ', to live with ' + (big ? p : c).n + '.'); return true; }
  return false;
};
F.live = function (W, pl) {
  var O = W.folk, T = F.tribe(W, pl.tr), P = F.at(W, pl), s = K.seasonAt(W, pl.y), t = W.t, i, p, cap = F.cap(W, pl); pl.nn = P.length; var pop = F.pop(W, pl), home = pl.l === W.homeLand && O.pl[0] === pl;
  if (!pop) { pl.gone = 1; F.tell(W, 'Nobody lives in ' + pl.n + ' any more. The roofs will last a few winters.', 'danger'); return; }
  if (!home && pop < 5 && t - pl.t > K.DAY * 30 && K.chance(dt * 0.12)) { // too few to keep a place going: they walk or row to their kin
    var kin = O.pl.filter(function (q) { return q !== pl && !q.gone && F.pop(W, q) > 4 && F.pop(W, q) < F.cap(W, q) * 1.1; }).sort(function (a, b) { return (a.tr === pl.tr ? 0 : 60) + K.gdist(W, pl.x, pl.y, a.x, a.y) - (b.tr === pl.tr ? 0 : 60) - K.gdist(W, pl.x, pl.y, b.x, b.y); })[0];
    if (kin) { P.forEach(function (q) { if (q.ag == null) { q.pl = kin.id; q.tr = kin.tr; } }); kin.more += Math.floor(pl.more); pl.more = 0; pl.gone = 1; F.hist(W, 'The last few in ' + pl.n + ' bank their fire and go to live in ' + kin.n + '.'); return; }
  }
  if (pl.sy !== Math.floor(t / (K.DAY * 24))) { pl.sy = Math.floor(t / (K.DAY * 24)); pl.yr = K.rf(0.62, 1.3); }
  pl.food = K.clamp(pl.food + dt * (F.PROD[s] * pl.yr * (1 + T.lv * 0.05) - 0.105 * (0.35 + 0.65 * pop / cap)), 0, 1.4);
  pl.b.forEach(function (b) { var bi = b[1] * W.w + b[0]; if (W.obj[bi] && b[2] !== 'field') W.obj[bi] = null; });
  if (pop > 5) F.weed(W, pl, pop);
  var hungry = pl.food < 0.04; if (hungry && !(pl.fam > t)) { pl.fam = t + K.DAY * 9; if (home || O.pl.length < 5) F.tell(W, 'There is nothing left in the stores at ' + pl.n + '.', 'danger'); else F.hist(W, 'A hungry season in ' + pl.n + '.'); }
  if (!(pl.sick > t) && pop > 14 && K.chance(dt * 0.0035 * Math.sqrt(pop / 20))) { pl.sick = t + K.DAY * 5; F.tell(W, 'A sickness goes from house to house in ' + pl.n + '.', home || O.pl.length < 5 ? 'danger' : 'folk'); }
  var hz = (hungry ? 0.012 : 0) + (pl.sick > t ? 0.008 : 0) + 0.0007;
  for (i = 0; i < P.length; i++) {
    p = P[i]; if (p.d || p.ag != null) continue; var ag = (t - p.b) / K.DAY, old = ag / p.life;
    if (ag > p.life) { F.die(W, p, 'of old age'); continue; }
    if (ag > 14 && K.chance(dt * hz * (old > 0.75 ? 3 : 1))) { F.die(W, p, hungry ? 'in the hungry season' : pl.sick > t ? 'of the sickness' : K.pick(p.f ? ['after a fall', 'of a fever', 'in the cold'] : ['after a fall', 'of a fever', 'in the cold', 'while fishing', 'hunting'])); continue; }
    if (p.sp || ag < F.ADULT || ag > p.life * 0.7 || !K.chance(dt * 0.3)) continue; // looking for somebody
    var c = P.filter(function (q) { var a2 = (t - q.b) / K.DAY; return q !== p && !q.d && !q.sp && q.ag == null && a2 >= F.ADULT && Math.abs(a2 - ag) < Math.max(10, ag * 0.4) && (p.q ? q.f === p.f && q.q : q.f !== p.f && !q.q) && !F.kin(W, p, q); }).map(function (q) { return [q, F.close(W, p, q)]; }); var far = c.filter(function (q) { return !q[1]; }); c = (far.length ? far : ag > 27 ? c.filter(function (q) { return q[1] === 1; }) : []).map(function (q) { return q[0]; }); // the least related there is; cousins only when there is nobody else
    if (c.length) { c = K.pick(c); p.sp = c.id; c.sp = p.id; if (F.ours(W, p) || F.ours(W, c)) F.tell(W, p.n + ' and ' + c.n + ' put up a roof together.', O.born < 30 ? 'hope' : 'folk'); }
    else if (!p.q && ag > 21 && (O.live < 160 || pop < 18) && O.pl.length > 1 && F.court(W, p, pl, ag)) continue;
    else if (!p.q && (O.wash < 7 || O.live < 40) && home && t - (O.washT || 0) > K.DAY * 9 && ag > 19) F.strangers(W, pl, p);
  }
  for (i = 0; i < P.length; i++) { // children
    p = P[i]; if (p.d || p.ag != null) continue; if (p.pg) { if (t > p.pg) { p.pg = 0; var fa = F.by(W, p.pf); if (!fa || fa.f) continue; if (pl.nn < F.NAMED && (home || O.live < F.ALL)) { if (F.child(W, p, fa, pl)) pl.nn++; } else pl.more++; } continue; }
    var a3 = (t - p.b) / K.DAY, prime = Math.min(p.life * 0.5, 44 + p.life * 0.08), late = p.life < 110 ? p.life * 0.64 : prime; if (!p.f || !p.sp || a3 < F.ADULT || a3 > late || p.nx > t || pl.food < 0.2 || pop > cap * 1.08) continue; var h = F.by(W, p.sp); if (!h || h.d || h.pl !== pl.id || h.f) continue;
    p.pg = t + K.DAY * 0.75; p.pf = h.id; p.nx = t + K.DAY * K.rf(5, 9) * (pop < cap * 0.75 ? 0.6 : 1) * (a3 > prime ? 1 + 2.5 * (a3 - prime) / (late - prime) : 1); // where there is room, families are large. After about 35 the gaps grow, until about 45
  }
  if (pl.more > 0) { var gr = 0.03 * (1 - pop / cap) * (pl.food > 0.2 ? 1 : 0) - (hungry ? 0.03 : 0) - (pl.sick > t ? 0.014 : 0); pl.more = Math.max(0, pl.more * (1 + gr * dt)); }
  if (pl.more >= 1 && (pl.nn < 7 || pl.nn < F.NAMED && (home || O.live < F.ALL)) && K.chance(dt * 2)) { // another face to know
    var fm = K.chance(0.5), like = P.length ? K.pick(P).look : null, hr = K.pick(K.HAIRS), me = like || { skin: K.pick(K.SKINS), hair: hr.c }, gn = Math.max(4, Math.round(W.t / K.DAY / 27)); pl.more--; pl.nn++;
    F.person(W, { n: F.nameFor(W, T, fm), f: fm ? 1 : 0, b: t - K.DAY * K.rf(1, 34), g: gn, life: K.ri(62, 98), pl: pl.id, tr: pl.tr, look: F.lookOf(me, me, fm) });
  }
  if (pop < 16 && (pl.from || home) && K.chance(dt * 0.12)) { var old1 = home ? O.pl.filter(function (q) { return q !== pl && F.pop(W, q) > 20; })[0] : F.place(W, pl.from), mv = old1 && F.pop(W, old1) > 20 && F.at(W, old1).filter(function (q) { var a4 = (t - q.b) / K.DAY; return q.ag == null && !q.sp && a4 >= F.ADULT && a4 < 40; }).slice(0, 2); if (mv && mv.length) { mv.forEach(function (q) { q.pl = pl.id; q.tr = pl.tr; }); var who = K.listText(mv.map(function (q) { return q.n; })), one = mv.length < 2; F.hist(W, home ? who + (one ? ' comes' : ' come') + ' back to ' + pl.n + ' to see if the stories are true, and ' + (one ? 'stays.' : 'stay.') : who + (one ? ' follows' : ' follow') + ' the others to ' + pl.n + '.'); } }
  // building, a piece at a time
  if (K.chance(dt * 0.9)) {
    var n = {}, B = pl.b; B.forEach(function (b) { n[b[2]] = (n[b[2]] || 0) + 1; }); var room = home ? 8 : 15, want = Math.min(room, Math.ceil((pop - (home ? 2 : 0)) / (pop > 60 ? 11 : 4.5)));
    if ((n.house || 0) > want + 1) { var ei = B.findIndex(function (b) { return b[2] === 'house'; }), eb = B.splice(ei, 1)[0]; F.blocks(W)[eb[1] * W.w + eb[0]] = 0; F.hist(W, 'An empty house in ' + pl.n + ' is taken down, and the good timber kept.'); }
    else if ((n.house || 0) < want) F.raise(W, pl, 'house'); else if (pop > 7 && (n.field || 0) < Math.min(home ? 3 : 7, Math.ceil(pop / 11))) F.raise(W, pl, 'field'); else if (pop > 12 && !n.store) F.raise(W, pl, 'store'); else if (T.lv > 0 && pop > 18 && !n.kiln) F.raise(W, pl, 'kiln');
    else if (T.lv > 2 && pop > 45 && !n.hall) { if (F.raise(W, pl, 'hall')) F.tell(W, pl.n + ' has finished its great house. You can see it from the sea.', 'folk'); }
  }
  if (pl.b.length > 3 && K.chance(dt * 0.0022)) { var bi = pl.b.findIndex(function (b) { return b[2] === 'house'; }); if (bi >= 0) { var fb = pl.b.splice(bi, 1)[0]; F.blocks(W)[fb[1] * W.w + fb[0]] = 0; F.tell(W, 'A house burns down in ' + pl.n + '.' , home ? 'danger' : 'folk'); } }
  // too many mouths: somebody goes
  if (pop > cap * 0.78 && O.pl.length + O.sail.length < F.SPREAD[O.top || 0] && pop > 11 && t - (pl.lv || pl.t) > K.DAY * 14 && K.chance(dt * 0.22)) { pl.lv = t; F.leave(W, pl); }
  // apart for long enough
  if (pl.sea && !pl.own && t - pl.t > K.DAY * 32 && pop > 6 && K.chance(dt * 0.07 / (1 + Math.pow(O.tr.filter(function (q) { return q.n0; }).length / 7, 3)))) { pl.own = 1; if (W.folk.pl.some(function (q) { return q.tr === pl.tr && q !== pl && q.l !== pl.l; })) F.split(W, pl); }
};
F.strangers = function (W, pl, p) { // the first two were not the only ones ever set down on this world
  var O = W.folk, n = K.ri(2, 3), T = F.tribe(W, pl.tr), out = []; O.wash++; O.washT = W.t;
  for (var i = 0; i < n; i++) { var fem = i === 0 ? !p.f : i % 2 === (p.f ? 1 : 0), hr = K.pick(K.HAIRS); out.push(F.person(W, { n: F.nameFor(W, { id: -1, snd: K.ri(1, 5) }, fem), f: fem ? 1 : 0, b: W.t - K.DAY * K.rf(18, 27), g: 3, life: K.ri(66, 95), pl: pl.id, tr: pl.tr, wash: 1, look: { skin: K.pick(K.SKINS), hair: hr.c, style: fem ? 1 : K.pick([0, 2, 3]), fem: fem, shirt: K.pick(F.DYE), h: K.rf(0.93, 1.07) } })); }
  F.tell(W, 'A broken raft washes in with ' + n + ' people on it, half dead. ' + K.listText(out.map(function (q) { return q.n; })) + '. They cannot say where they are from. They stay.', 'wonder');
};

// ---- the first two, and whoever comes to stand in their place
F.first = function (W) {
  var O = W.folk, A = W.agents[0], B = W.agents[1], pa = F.by(W, A.pid), pb = F.by(W, B.pid), t = W.t, home = O.pl[0]; if (!pa || !pb) return; if (pa.f && !pb.f) { var sw = pa; pa = pb; pb = sw; } var pair = pb.f && !pa.f;
  var hut = W.structs.find(function (s) { return K.STRUCTS[s.type].roof && s.type !== 'tent' && K.isHome(W, s); }), both = K.isHome(W, A) && K.isHome(W, B) && !A.down && !B.down, ok = K.bondLv(W) >= 3 || O.born > 0;
  var few = F.few(W), kids = O.p.filter(function (p) { return p.mo === pb.id || p.fa === pa.id && pa.id; }).length;
  if (O.due) { if (t > O.due && both) { O.due = 0; if (!home) { var c = hut || A.home || W.spawn; home = F.found(W, c.x, c.y, 0, 'Home', pa); pa.pl = pb.pl = home.id; home.nn = 2; } var kid = F.child(W, pb, pa, home); if (kid) F.arrival(W, kid, kids); } }
  else if (pair && both && ok && (hut || few && K.Skip && K.Skip.on) && t > (O.nextC || 0) && t > K.DAY * 7 && Math.min(A.needs.food, B.needs.food) > 0.3 && (kids < 13 && !(K.Founders && K.Founders.years(W, B) > K.Founders.REST) || few) && (!home || F.pop(W, home) < F.cap(W, home)) && K.chance(dt * 1.6)) {
    O.due = t + K.DAY * 0.75; O.nextC = t + K.DAY * (few || kids < 5 ? K.rf(7, 10) : K.rf(14, 30)); if (kids < 4) F.tell(W, pb.n + ' is going to have a child.', kids ? 'folk' : 'hope'); else if (few && O.peak > 20 && !(t - (O.agT || 0) < K.DAY * 40) && (O.agT = t)) F.tell(W, 'There are not many left. ' + pa.n + ' and ' + pb.n + ' begin again.', 'hope');
  }
};
F.arrival = function (W, kid, n) {
  var A = W.agents[0]; F.tell(W, n || W.folk.born > 1 ? kid.n + ' is born.' + (n ? ' That makes ' + (n + 1) + ' children.' : '') : kid.n + ' is born, before dawn, after a long night. There are three of them now.', n < 5 ? 'wonder' : 'hope');
  W.agents.forEach(function (a) { K.feel(a, 'wonder', 0.5); K.feel(a, 'joy', 0.4); K.feel(a, 'fear', 0.2); a.needs.energy = Math.max(0.2, a.needs.energy - 0.12); K.remember(W, a, 'child', n ? kid.n + ' was born. Another mouth, another pair of hands.' : 'We have a child. I did not know I could be this tired, or this afraid of losing something.', 0.6, 1, { core: 1, subj: kid.n }); }); if (K.onBig) K.onBig('birth', A, kid.n);
};
// the first two do not die. In worlds where they already had, they come back, and whoever kept their fire goes home to the village
F.comeBack = function (W) {
  var O = W.folk; if (!O || !O.elders || !O.elders.length) return false; var E = O.elders[0].slice(0, 2).map(function (i) { return F.by(W, i); }), home = O.pl[0]; if (!E[0] || !E[1]) return false; if (E[0].f && !E[1].f) E.reverse();
  W.agents.forEach(function (a) { var p = F.by(W, a.pid); if (!p) return; p.look = Object.assign({}, a.look); delete p.ag; if (home) { p.pl = home.id; p.tr = home.tr; } });
  E.forEach(function (p, i) {
    var a = W.agents[i]; delete p.d; delete p.why; p.ag = i; p.f = i; p.n = i ? 'Eve' : 'Adam'; p.sp = E[1 - i].id; p.wid = 0; if (home) p.pl = home.id;
    var L = a.look = Object.assign({}, p.look); L.fem = !!i; if (i && L.style !== 1 && L.style !== 4) L.style = 1; if (!i && (L.style === 1 || L.style === 4)) L.style = 0; p.look = L; a.pid = p.id; a.tempName = p.n; a.eps = a.eps.filter(function (e) { return e.subj !== 'the ones before us'; });
    K.remember(W, a, 'wake', 'We were gone, and then we were not. The children of our children have grey hair.', 0.8, 1, { core: 1, subj: 'coming back' });
  });
  O.died = Math.max(0, O.died - 2); if (home) { home.dead = Math.max(0, (home.dead || 0) - 2); home.dirty = 1; } delete O.elders; O.due = 0; W.names = {}; W.convo = null; F._ix = null;
  F.tell(W, 'Adam and Eve walk back into the firelight as if they had only been for water. Nobody asks. They are not going to leave again.', 'wonder'); return true;
};
F.few = function (W) { var h = W.folk.pl[0]; return F.total(W) < 14 || !!h && F.pop(W, h) < 7; }; // so few that the first two start again

K.folkTick = function (W) {
  var O = K.folkInit(W), i; O.live = 0; O.p.forEach(function (p) { if (!p.d) O.live++; }); F.first(W);
  for (i = O.sail.length - 1; i >= 0; i--) if (W.t - O.sail[i].t > O.sail[i].dur) { var s = O.sail.splice(i, 1)[0]; F.landfall(W, s); }
  O.pl.slice().forEach(function (q) { F.live(W, q); }); if (O.pl.some(function (q) { return q.gone; })) { O.pl = O.pl.filter(function (q) { return !q.gone; }); F._fb = null; }
  O.tr.forEach(function (T) { var n = F.tribePop(W, T); T.n0 = n; if (!n) return; T.k += dt * Math.sqrt(n) * (T.val === 'curious' ? 1.25 : 1); var lv = T.lv; while (T.lv < F.LV.length - 1 && T.k > F.NEED[T.lv + 1]) T.lv++; if (T.lv > lv) F.tell(W, F.LEARN[T.lv].replace('{t}', K.cap(T.n)), O.tr.length < 4 ? 'hope' : 'folk'); if (T.id && K.chance(dt * 0.11)) F.drift(T); });
  O.top = O.tr.reduce(function (m, T) { return Math.max(m, T.n0 ? T.lv : 0); }, 0);
  if (O.tr.length > 1 && K.chance(dt * Math.min(0.5, 0.09 * O.tr.length))) F.meet(W);
  if (W.t % (F.STEP * 60) < stride) { F.prune(W); O.pl.forEach(function (q) { F.see(W, q.x, q.y, Math.min(20, 8 + F.tribe(W, q.tr).lv * 2)); }); }
  var n = F.total(W); O.peak = Math.max(O.peak, n); [10, 50, 100, 500, 1000, 5000, 10000, 100000, 1000000].forEach(function (m) { if (n >= m && !(O.m >= m)) { O.m = m; F.tell(W, 'There are ' + m.toLocaleString('en') + ' people alive in the world.', 'hope'); } });
};
F.LEARN = ['', '{t} learn to fire clay. Nothing leaks any more.', '{t} pull copper out of a green stone.', '{t} mix two metals and get a better one.', '{t} smelt iron. It is ugly, and it cuts everything.', '{t} raise walls, and carts go in and out through a gate.', '{t} cross the open sea by the stars.', '{t} cut stone square, and stack it higher than any tree.', '{t} build ships with three masts, and stop being afraid of the horizon.', '{t} boil water in an iron belly. It pulls like forty horses, and never once asks for hay.'];
var step0 = K.step;
K.step = function (W) { step0(W); if (W.t % F.STEP === 60) K.folkTick(W); };
K.fixPair = function (W) { // the first two are a man and a woman, in worlds that began differently too
  var A = W.agents[0], B = W.agents[1], first = !W.folk || !W.folk.elders; if (first) { if (A.look.fem == null) A.look.fem = false; if (B.look.fem == null) { B.look.fem = true; B.look.style = 1; } }
  if (first && !A.look.fem === !B.look.fem) {
    A.look.fem = false; if (A.look.style === 1 || A.look.style === 4) A.look.style = 0; B.look.fem = true; B.look.style = 1; B.tempName = 'Eve'; var p = W.folk && F.by(W, B.pid); if (p) { p.f = 1; p.n = 'Eve'; }
    var walk = function (o) { if (o && typeof o === 'object') for (var k in o) { if (typeof o[k] === 'string') { if (o[k].indexOf('Steve') >= 0) o[k] = o[k].replace(/\bSteve\b/g, 'Eve'); } else walk(o[k]); } };
    [W.log, W.miles, W.convo, W.folk && W.folk.hist, W.shelf].forEach(walk); W.agents.forEach(function (a) { for (var k in a) if (k !== 'seen') { if (typeof a[k] === 'object') walk(a[k]); } });
  }
  delete W.steve;
};
var load0 = K.deserialize; K.deserialize = function (s) { var W = load0(s); F._ix = F._fb = null; if (!W.thinned) K.thin(W); K.fixPair(W); K.folkInit(W); F.comeBack(W); W.agents.forEach(function (a) { var p = F.by(W, a.pid); if (p) p.f = a.look.fem ? 1 : 0; }); W.agents.forEach(function (a) { var p = F.by(W, a.pid); if (p) p.look = a.look; }); return W; };
})();
