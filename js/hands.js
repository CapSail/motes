(function () {
'use strict';
// How real hands behave: the phone's back button, swiping things shut, second taps that were never meant for what just opened,
// and dragging a power off its shelf onto the land.
var K = window.K, U = K.UI, M = K.Main, P = K.Power, AT = K.Atlas, $ = function (i) { return document.getElementById(i); }, H = K.Hands = {}, now = function () { return performance.now(); };

// ---- a quick second tap lands on whatever has just appeared under the finger: it is let go
var last = { t: -1e9, s: '', x: 0, y: 0 }, ghost = 0, ghosted = 0; // a mash stays let go until the finger pauses
H.sig = function () { return [$('overlay').hidden, $('overlay').hidden ? '' : $('ovTitle').textContent, $('sheet').hidden, $('pow').hidden, AT.on ? 1 : 0].join(); };
document.addEventListener('pointerdown', function (e) {
  if (!K.W || !M.started || !e.isPrimary) return; var s = H.sig(), t = now(), d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
  ghost = t - last.t < (d < 70 ? 280 : 170) && (s !== last.s || ghosted) || (AT.on && $('globe').classList.contains('near') || t - (AT.landT || -1e9) < 600) && !!e.target.closest('#top,#fabs') ? 1 : 0; last.s = s; last.x = e.clientX; last.y = e.clientY; ghosted = ghost;
  if (ghost) { e.stopPropagation(); }
}, true);
document.addEventListener('pointerup', function (e) { if (e.isPrimary) last.t = now(); }, true);
document.addEventListener('click', function (e) { if (ghost && e.detail) { e.stopPropagation(); e.preventDefault(); } ghost = 0; }, true);

// ---- swipe a panel down to put it away
H.swipe = function (handle, panel, close, skip) {
  var y0 = null, x0 = 0, t0 = 0, dy = 0, id = null, go = false;
  var end = function (e, ok) { if (y0 == null || e.pointerId !== id) return; var v = dy / Math.max(1, now() - t0); y0 = null; panel.style.transition = ''; panel.style.transform = ''; if (go) H.moved = now(); if (ok && go && (dy > 80 || dy > 28 && v > 0.45)) close(); };
  handle.addEventListener('pointerdown', function (e) { if (e.button > 0 || y0 != null || skip && e.target.closest(skip)) return; y0 = e.clientY; x0 = e.clientX; t0 = now(); dy = 0; go = false; id = e.pointerId; });
  handle.addEventListener('pointermove', function (e) {
    if (y0 == null || e.pointerId !== id) return; dy = Math.max(0, e.clientY - y0);
    if (!go) { if (dy < 9 || Math.abs(e.clientX - x0) > dy * 1.4) return; go = true; try { handle.setPointerCapture(id); } catch (x) { } panel.style.transition = 'none'; }
    panel.style.transform = 'translateY(' + dy + 'px)';
  });
  handle.addEventListener('pointerup', function (e) { end(e, true); }); handle.addEventListener('pointercancel', function (e) { end(e, false); }); handle.addEventListener('lostpointercapture', function (e) { if (e.target === handle) end(e, false); }); // the button under the finger losing it to the panel is not letting go
};
document.addEventListener('click', function (e) { if (e.detail && now() - (H.moved || -1e9) < 60) { e.stopPropagation(); e.preventDefault(); } }, true);

// ---- drag a power from the tray to the land
H.carry = function () {
  var g = $('powGrid'), el = null, id = null, p = null, x0 = 0, y0 = 0, on = false;
  var over = function (y) { return y < $('pow').getBoundingClientRect().top - 4; };
  var end = function (e, ok) {
    if (e.pointerId !== id) return; id = null; if (el) { el.remove(); el = null; } if (!on) return; on = false; H.moved = now(); if (!ok || !p || !over(e.clientY)) return;
    var hit = document.elementFromPoint(e.clientX, e.clientY); if (hit && hit.closest('#top,#undo,#findBtn')) return;
    if (!U.mode || U.mode.id !== p.id) P.pick(p.id); if (!p.now && !p.open && U.mode && U.mode.id === p.id && p.t !== 'end') M.tap(e.clientX, e.clientY);
  };
  g.addEventListener('pointerdown', function (e) { var b = e.target.closest('button'); if (!b || e.button > 0 || id != null) return; id = e.pointerId; p = P.by[b.dataset.p]; x0 = e.clientX; y0 = e.clientY; on = false; });
  g.addEventListener('pointermove', function (e) {
    if (e.pointerId !== id || !p) return; if (!on) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 12) return; on = true; try { g.setPointerCapture(id); } catch (x) { } el = document.createElement('div'); el.className = 'carry'; el.textContent = p.i; document.body.appendChild(el); }
    el.style.transform = 'translate(' + (e.clientX - 22) + 'px,' + (e.clientY - 58) + 'px)'; el.classList.toggle('ok', over(e.clientY));
  });
  g.addEventListener('pointerup', function (e) { end(e, true); }); g.addEventListener('pointercancel', function (e) { end(e, false); }); g.addEventListener('lostpointercapture', function (e) { if (e.target === g) end(e, false); });
};

// ---- the phone's back button closes one thing at a time, and never drops you out of the game by surprise
H.back = function () { // true if there was something to close
  if (K.Skip.on) { K.Skip.stop(); return true; }
  if (!$('overlay').hidden) { if (U.fromMenu) U.menu(); else U.closeOverlay(); return true; }
  if (U.mode && P.on) { P.pick(U.mode.id); return true; } if (P.on) { P.close(); return true; }
  if (AT.on) { AT.back(); return true; } if (U.open != null) { U.closeSheet(); return true; }
  return false;
};
var arm = function () { try { if (!(history.state && history.state.motes)) history.pushState({ motes: 1 }, ''); } catch (e) { } };
if (!/claude|anthropic/.test(location.hostname)) {
  window.addEventListener('popstate', function () {
    if (!K.W || !M.started || history.state && history.state.motes) return;
    if (H.back()) { arm(); return; }
    U.toast('Press back once more to leave. Your world is saved.', 'sky'); M.saveLocal(); clearTimeout(H.bt); H.bt = setTimeout(arm, 3000);
  });
  document.addEventListener('pointerup', function () { if (K.W && M.started) { clearTimeout(H.bt); arm(); } }, true); // only a touch makes it count
}

H.swipe($('grab'), $('sheet'), U.closeSheet); H.swipe($('sheetHead'), $('sheet'), U.closeSheet, '.x');
H.swipe(document.querySelector('#overlay header'), document.querySelector('#overlay .panel'), U.closeOverlay, '.x');
H.swipe(document.querySelector('#pow header'), $('pow'), P.close, '.x'); H.swipe($('powSay'), $('pow'), P.close); H.carry();
})();
