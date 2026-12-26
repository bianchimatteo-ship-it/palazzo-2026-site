// MULTIPLAYER — the «back» of the phone and of the browser, one level at a time: what is open over the page (a dialog, the menu «Altro», the talk with the opponent), then the page above this one, then out of the Multiplayer.
// While the mode is on screen the history holds one entry more than the game had: «back» consumes it, the level is closed, and the entry is put there again; whoever leaves with a button takes it away.
import { S } from './mp-state.js?v=20261226-1';

const KEY = 'mpBack', UP = { queue: 'home', rematch: 'home', report: 'friends', chat: 'friends', tournament: 'tournaments', match: 'games' };
const held = () => globalThis.history?.state?.[KEY] === true;
const hold = () => { if (!held()) globalThis.history?.pushState?.({ [KEY]: true }, '', globalThis.location.href); };

// `act(key, value)` presses a control of the page (multiplayer-page.js); true when something was closed and the Multiplayer stays.
function oneLevel(host, act) {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) { if (dialog.dispatchEvent(new Event('cancel', { cancelable: true })) && dialog.open) dialog.close(); return true; }
  if (host.querySelector('[data-r="sheet"]:not([hidden])')) { act('mpLess'); return true; }
  if (S.view === 'setup') { (host.querySelector('.career-wizard [data-wizard-action="back"]') ?? host.querySelector('.career-wizard [data-wizard-action="cancel"]'))?.click(); return true; }
  if (S.view === 'match' && S.talk) { act('mpTalk', ''); return true; }
  if (S.view === 'match' && S.tab !== 'turno' && S.match?.game) { act('mpTab', 'turno'); return true; }
  if (S.view !== 'home') { act('mpView', UP[S.view] ?? 'home'); return true; }
  return false;
}
export function watchBack(host, act) {
  let leaving = false; const page = globalThis.location.hash;
  hold();
  const onBack = () => { if (leaving || held() || globalThis.location.hash !== page) return;   // another address (a link, a page chosen by its name) is not a «back»: the game opens it
    if (oneLevel(host, act)) hold(); else { leaving = true; host.querySelector('.mpn-exit')?.click(); } };
  globalThis.addEventListener('popstate', onBack);
  return () => { globalThis.removeEventListener('popstate', onBack); if (!leaving && held() && globalThis.location.hash === page) globalThis.history.back(); };
}
