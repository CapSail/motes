// The app's own questions. The browser's confirm/prompt/alert are cancelled without a word by some browsers
// (embedded ones, some home-screen apps), which made a click look dead. These are ordinary buttons on the page.
function open(message, { ok = 'OK', cancel = null, value = null } = {}) {
  return new Promise(done => {
    const back = document.createElement('div'); back.className = 'ask';
    back.innerHTML = '<div class="askBox" role="dialog" aria-modal="true"><p></p>' + (value === null ? '' : '<input type="text" maxlength="28">') + '<div class="askRow"></div></div>';
    back.querySelector('p').textContent = message;
    const field = back.querySelector('input'), row = back.querySelector('.askRow');
    if (field) field.value = value;
    const close = yes => { back.remove(); done(field ? (yes ? field.value.trim() : null) : yes); };
    const button = (label, yes) => { const b = document.createElement('button'); b.textContent = label; if (yes) b.className = 'on'; b.onclick = () => close(yes); row.appendChild(b); return b; };
    if (cancel) button(cancel, false);
    const yes = button(ok, true);
    back.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(false); else if (e.key === 'Enter' && e.target === field) close(true); });
    back.addEventListener('pointerdown', e => { if (e.target === back) close(false); });      // a tap outside means no
    document.body.appendChild(back); (field || yes).focus(); if (field) field.select();
  });
}
export const ask = (message, ok = 'Yes', cancel = 'Cancel') => open(message, { ok, cancel });
export const askText = (message, value = '') => open(message, { ok: 'Save', cancel: 'Cancel', value });
export const tell = message => open(message);
