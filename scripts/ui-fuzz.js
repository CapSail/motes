// Random-tap stress test for the controls. Run it on localhost in the browser:
//   const { fuzz } = await import('/scripts/ui-fuzz.js'); await fuzz(300, 1)
// It only touches what a person could touch (visible things), checks the screen and the app agree after every tap,
// and reports anything odd plus any errors thrown.
export async function fuzz(count = 200, seedIn = 1, only = null) {
  const X = window.__x; if (!X || !X.state) return 'needs localhost (window.__x)';
  window.confirm = () => false; window.alert = () => {}; window.prompt = () => null; window.open = () => null;
  const errs = (window.__fzErrs ||= []);
  if (!window.__fzHooked) { window.__fzHooked = true; addEventListener('error', e => errs.push('ERR ' + e.message)); addEventListener('unhandledrejection', e => errs.push('REJ ' + e.reason)); const ce = console.error; console.error = (...a) => { errs.push('CE ' + a.join(' ').slice(0, 200)); ce(...a); }; }
  const $ = id => document.getElementById(id);
  const vis = el => { if (!el) return false; const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0' && r.width > 0 && r.height > 0; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let seed = seedIn; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = a => a[(rnd() * a.length) | 0];
  const canvas = [...document.querySelectorAll('canvas')].find(c => c.id !== 'gl' && getComputedStyle(c).pointerEvents !== 'none');
  const PE = (type, id, x, y) => new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: id === 1 });
  const W_ = () => innerWidth, H_ = () => innerHeight, log = [];
  const skip = b => /new world|reset|erase|delete|clear|wipe|start over|install/i.test(b.textContent);
  const clickIn = (root, sel = 'button') => { const bs = [...$(root).querySelectorAll(sel)].filter(b => vis(b) && !skip(b)); const b = pick(bs); if (b) { b.click(); return (b.textContent || b.dataset.t || '').trim().slice(0, 14); } return 'none'; };
  const real = id => vis($(id)) ? $(id) : null;
  const A = {
    dock: () => { const b = pick([...$('dock').children].filter(vis)); if (!b) return 'nodock'; b.click(); return 'dock ' + b.dataset.t; },
    top: () => { const b = pick(['bPause', 'bSpeed', 'bSpeed', 'bMenu', 'pill'].map(real).filter(Boolean)); if (!b) return 'notop'; b.click(); return 'top ' + b.id; },
    page: () => { if (!vis($('page'))) return 'nopage'; const r = rnd(); if (r < 0.2) { $('pBack').click(); return 'pBack'; } if (r < 0.35) { $('pClose').click(); return 'pClose'; } return 'page ' + clickIn('body'); },
    sheet: () => vis($('sheet')) ? 'sheet ' + clickIn('sheet') : 'nosheet',
    card: () => vis($('card')) ? 'card ' + clickIn('card') : 'nocard',
    words: () => vis($('words')) ? 'words ' + clickIn('words') : 'nowords',
    mind: () => { if (!vis($('mind'))) return 'nomind'; if (rnd() < 0.3) { $('mClose').click(); return 'mClose'; } return 'mind ' + clickIn('mind'); },
    cap: () => { if (!vis($('cap'))) return 'nocap'; if (rnd() < 0.5) { $('capNext').click(); return 'capNext'; } $('capStop').click(); return 'capStop'; },
    tap: async () => { const x = 30 + rnd() * (W_() - 60), y = 80 + rnd() * (H_() - 220); canvas.dispatchEvent(PE('pointerdown', 1, x, y)); await sleep(30); canvas.dispatchEvent(PE('pointerup', 1, x, y)); return 'tap'; },
    tapPerson: async () => { const m = pick(X.w.people.slice(0, 80)); const q = X.screenOf ? X.screenOf(m) : null; if (!q) return 'noscreen'; canvas.dispatchEvent(PE('pointerdown', 1, q[0], q[1])); await sleep(30); canvas.dispatchEvent(PE('pointerup', 1, q[0], q[1])); return 'tapPerson'; },
    drag: async () => { const x = 60 + rnd() * (W_() - 120), y = 100 + rnd() * (H_() - 260), dx = (rnd() - 0.5) * 200, dy = (rnd() - 0.5) * 200; canvas.dispatchEvent(PE('pointerdown', 1, x, y)); for (let i = 1; i <= 6; i++) { await sleep(16); canvas.dispatchEvent(PE('pointermove', 1, x + dx * i / 6, y + dy * i / 6)); } canvas.dispatchEvent(PE('pointerup', 1, x + dx, y + dy)); return 'drag'; },
    hold: async () => { const x = 40 + rnd() * (W_() - 80), y = 100 + rnd() * (H_() - 260); canvas.dispatchEvent(PE('pointerdown', 1, x, y)); await sleep(380); for (let i = 1; i <= 4; i++) { await sleep(16); canvas.dispatchEvent(PE('pointermove', 1, x + i * 15, y + i * 8)); } canvas.dispatchEvent(PE(rnd() < 0.2 ? 'pointercancel' : 'pointerup', 1, x + 60, y + 32)); return 'hold'; },
    pinch: async () => { const cx = W_() / 2, cy = H_() / 2, d = 40 + rnd() * 80, e = 40 + rnd() * 200; canvas.dispatchEvent(PE('pointerdown', 1, cx - d, cy)); canvas.dispatchEvent(PE('pointerdown', 2, cx + d, cy)); for (let i = 1; i <= 5; i++) { await sleep(16); canvas.dispatchEvent(PE('pointermove', 1, cx - d - (e - d) * i / 5, cy)); canvas.dispatchEvent(PE('pointermove', 2, cx + d + (e - d) * i / 5, cy)); } canvas.dispatchEvent(PE('pointerup', 2, cx + e, cy)); canvas.dispatchEvent(PE('pointerup', 1, cx - e, cy)); return 'pinch'; },
    wheel: () => { canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: (rnd() - 0.5) * 900, bubbles: true, cancelable: true })); return 'wheel'; },
    key: () => { const k = pick(['w', 'a', 's', 'd', 'ArrowUp', 'ArrowLeft', 'Escape', ' ', 'e', 'Enter']); dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })), 60); return 'key ' + k; },
    back: () => { history.back(); return 'back'; },
    drive: async () => {
      if (!vis($('drive'))) return 'nodrive'; const st = $('stick'), r = st.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, rr = rnd();
      if (rr < 0.5) { st.dispatchEvent(PE('pointerdown', 7, x, y)); for (let i = 1; i <= 4; i++) { await sleep(20); st.dispatchEvent(PE('pointermove', 7, x + (rnd() - 0.5) * 70, y + (rnd() - 0.5) * 70)); } st.dispatchEvent(PE('pointerup', 7, x, y)); return 'stick'; }
      if (rr < 0.85) { const b = pick([...$('dActs').querySelectorAll('[data-k]')].filter(vis)); if (b) { b.dispatchEvent(PE('pointerdown', 8, 5, 5)); return 'act ' + b.dataset.k; } return 'noacts'; }
      $('dStop').click(); return 'dStop';
    },
  };
  const names = only || Object.keys(A);
  const check = () => {
    const s = X.state(), v = [];
    const on = [...$('dock').children].filter(b => b.classList.contains('on')).map(b => b.dataset.t);
    const want = (s.sheetOpen || s.touch) ? 'powers' : s.tool === 'globe' ? 'look' : s.tool;
    if (vis($('dock')) && (on.length !== 1 || on[0] !== want)) v.push(`dock lit ${on} but state ${want}`);
    const sh = vis($('sheet')), mi = vis($('mind')), pg = vis($('page'));
    if (sh !== !!s.sheetOpen) v.push('sheet visible ' + sh + ' state ' + s.sheetOpen);
    if (pg !== !!s.page) v.push('page visible ' + pg + ' state ' + s.page);
    if (mi !== !!s.mindOpen) v.push('mind visible ' + mi + ' state ' + s.mindOpen);
    if ([sh, mi, pg].filter(Boolean).length > 1) v.push('two big panels ' + [sh, mi, pg]);
    if (!!s.drive !== vis($('drive'))) v.push('drive state ' + s.drive + ' ui ' + vis($('drive')));
    if (!!s.dir !== vis($('cap'))) v.push('director state ' + s.dir + ' cap ' + vis($('cap')));
    if (s.drive && s.dir) v.push('driving and directing');
    if (s.drive && (s.sheetOpen || s.mindOpen || s.page)) v.push('drive with panel open');
    if ($('bPause').textContent !== (s.paused ? '▶' : '⏸')) v.push('pause label');
    if ($('bSpeed').textContent !== s.speed + '×') v.push('speed label');
    if (s.drag && !s.down) v.push('drag without pointer');
    if (!s.sheetOpen && !s.page && vis($('reticle'))) v.push('reticle with no sheet');
    // every visible button should be big enough to hit
    for (const b of document.querySelectorAll('button')) if (vis(b) && !b.closest('#install') && (b.getBoundingClientRect().width < 30 || b.getBoundingClientRect().height < 30) && !b.closest('#sheet .tabs')) { v.push('tiny button ' + (b.textContent || b.id).trim().slice(0, 12) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)); break; }
    return v;
  };
  const bad = [];
  for (let i = 0; i < count; i++) {
    const k = rnd() < 0.5 ? pick(['dock', 'dock', 'top', 'tap', 'tapPerson', 'sheet', 'card', 'page', 'words'].filter(n => names.includes(n)).concat(names)) : pick(names);
    let r; try { r = await A[k](); } catch (e) { r = 'THROW ' + e.message; errs.push('THROW ' + k + ' ' + e.message); }
    log.push(r); if (log.length > 12) log.shift();
    await sleep(45);
    const v = check(); if (v.length) bad.push({ i, after: log.slice(-5), v });
  }
  const seen = new Map(); for (const b of bad) for (const v of b.v) if (!seen.has(v)) seen.set(v, b);
  return { ran: count, badCount: bad.length, distinct: [...seen].slice(0, 8).map(([v, b]) => ({ v, after: b.after })), errs: errs.slice(-6), state: X.state() };
}
