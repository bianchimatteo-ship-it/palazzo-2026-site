// INSIDE A MULTIPLAYER CAREER: the pages are the ones of the career; here there is only what a match adds to them: the thin bar with the two sides, the clock and the way out, the page «La sfida»
// (<politicando-match>, ui/mp-career-view.js) and the word of the server when it corrects something.
import { act, canPlay, markRead, match, onMatch, openMatchCareer, refresh, remote, resync, serverNow, unread, waitingForOthers } from '../core/mp-career-client.js?v=20261226-1';
import { leaveMatch } from '../core/match-guest.js?v=20261226-1';
import { keepNames } from '../core/i18n.js?v=20261226-1';
import { answer, clockText, dashboard, matchStyle, submitted, tickClocks } from './mp-career-view.js?v=20261226-1';
import { esc, num } from './sections-kit.js?v=20261226-1';
import { glyph } from './visuals.js?v=20261226-1';
let talk = null, talkSeen = null; const withTalk = fn => { if (talk) return fn(talk); import('./match-talk.js?v=20261226-1').then(module => { talk = module; fn(module); }).catch(() => {}); };
let store = null, redraw = () => {}, bar = null, lastResult = false; const hosts = new Set(), ui = { tab: 'confronto', metric: 's', error: '' };
export { act, match, refresh, remote, resync };
export async function openMatch(theStore, target) {
  store = theStore; await matchStyle();
  await openMatchCareer(theStore, target, { rejected: message => { const state = store.getState(); if (state?.ui) { state.ui.toast = message; redraw(); } } });
  lastResult = match.room?.status === 'finished';
}
export function settle(draw) {
  redraw = draw;
  bar = document.createElement('div'); bar.className = 'mc-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'La partita in corso'); document.body.prepend(bar);
  bar.addEventListener('click', event => { const go = event.target.closest('[data-mc-go]')?.dataset.mcGo; if (go === 'exit') leaveMatch(); if (go === 'talk') withTalk(module => { module.openTalk(); paint(); }); if (go === 'open') openPage(event.target.closest('[data-mc-open-tab]')?.dataset.mcOpenTab); });
  onMatch(paint); paint(); setInterval(tick, 1000);
}
function openPage(tab) { if (tab) ui.tab = tab; if (location.hash === '#multiplayer') paint(); else location.hash = 'multiplayer'; }
const names = team => match.room.seats.filter(item => item.team === team).map(item => esc(item.name)).join(' e ');
function status() {
  const r = match.room; if (match.busy) return ['La settimana si chiude…', 'busy'];
  if (match.offline) return ['Senza rete: riprovo', 'bad']; if (r.status !== 'running') return ['Partita conclusa', '']; if (r.mine?.status === 'finito') return ['Le tue settimane sono finite', ''];
  if (waitingForOthers()) return ['Aspetta gli altri', 'wait']; return [`Settimana ${Math.min(r.mine.week, r.config.weeks)} di ${r.config.weeks}`, ''];
}
const timeLeft = () => { const r = match.room, until = r.clock?.endsAt ?? r.deadline; return r.status === 'running' && until ? { until, text: clockText(Date.parse(until) - serverNow()) } : null; };
function paint() {
  const r = match.room; if (!r || !bar) return;
  keepNames('partita', r.seats.flatMap(item => [item.name, item.card?.leader?.name, item.card?.party?.name]).filter(Boolean));
  const [text, tone] = status(), time = timeLeft(), news = unread(), debate = r.debates.find(item => ['aperto', 'proposto'].includes(item.status) && (item.a === r.mine?.seat || item.b === r.mine?.seat));
  const html = `<button type="button" class="mc-bar-exit" data-mc-go="exit" aria-label="Esci dalla partita: resta salvata sul server">${glyph('unlink', 16)}<span>Esci</span></button><button type="button" class="mc-bar-main" data-mc-go="open" data-mc-open-tab="confronto"><span class="is-1" data-no-translate>${names(1)}</span><b>${r.totals.map(value => num(value, 0)).join(' – ')}</b><span class="is-2" data-no-translate>${names(2)}</span></button><span class="mc-bar-state" data-tone="${tone}" role="status"><span${/^Settimana \d/.test(text) ? ` data-short="${esc(text.replace('Settimana ', '').replace(' di ', '/'))}"` : ''}>${esc(text)}</span>${time ? `<time data-mc-until="${time.until}">${time.text}</time>` : ''}</span>${r.mine && !match.watch && ['running', 'finished'].includes(r.status) ? `<button type="button" class="mc-bar-talk" data-mc-go="talk" aria-label="Reazioni e chat">${glyph('megaphone', 17)}<span>Reazioni</span></button>` : ''}<button type="button" class="mc-bar-open${debate ? ' is-hot' : ''}" data-mc-go="open" data-mc-open-tab="${debate ? 'dibattito' : 'cronaca'}">${glyph(debate ? 'mic' : 'target', 16)}<span>${debate ? 'Dibattito' : 'La sfida'}</span>${news ? `<i aria-label="${news} novità">${news}</i>` : ''}</button>`;
  if (bar.dataset.html !== html) { bar.innerHTML = html; bar.dataset.html = html; }
  document.documentElement.classList.toggle('match-waiting', waitingForOthers() || match.busy || !canPlay());
  for (const host of hosts) draw(host);
  if (talk) talk.paintTalk(); else if (talkSeen === null) talkSeen = r.talk?.at(-1)?.id ?? 0; else if ((r.talk?.at(-1)?.id ?? 0) > talkSeen) { const from = talkSeen; talkSeen = Infinity; withTalk(module => { module.startFrom(from); module.paintTalk(); }); }
  if (r.status === 'finished' && !lastResult) { lastResult = true; ui.tab = 'confronto'; openPage('confronto'); }
}
function draw(host) {
  const focus = document.activeElement?.closest?.('.mc-write input'); if (focus) ui.say = focus.value;
  const html = dashboard(match.room, ui, serverNow()); if (host.dataset.html === html) return;
  host.innerHTML = html; host.dataset.html = html; markRead();
  if (host.querySelector('[data-confetti]')) import('./confetti.js?v=20261226-1').then(module => module.cheer(host)).catch(() => {});
  const talk = host.querySelector('[data-mc-talk]'); if (talk) talk.scrollTop = talk.scrollHeight;
  if (focus) { const input = host.querySelector('.mc-write input'); input?.focus({ preventScroll: true }); input?.setSelectionRange(input.value.length, input.value.length); }
}
let asked = 0;
function tick() {
  if (document.hidden || !match.room) return; const now = serverNow(); if (bar) tickClocks(bar, now); for (const host of hosts) tickClocks(host, now);
  // a clock that has run out: the server is asked at once, not at the next turn
  const r = match.room, due = [r.clock?.endsAt, ...r.debates.filter(item => item.status === 'aperto').map(item => item.due)].filter(Boolean).some(at => Date.parse(at) < now); if (r.status === 'running' && due && Date.now() - asked > 3000) { asked = Date.now(); refresh(); }
}
class PoliticandoMatch extends HTMLElement {
  connectedCallback() {
    hosts.add(this); delete this.dataset.html; if (match.room) draw(this);
    const call = async (name, body) => { if (name === 'leave') { await act('leave'); leaveMatch(); return; } await act(name, body); };
    this.onclick = event => { if (event.target.closest('.mc-root')) { event.stopPropagation(); answer(event, match.room, ui, call, () => paint()); } };
    this.onsubmit = event => { event.stopPropagation(); submitted(event, ui, call, () => paint()); };
  }
  disconnectedCallback() { hosts.delete(this); }
}
if (!customElements.get('politicando-match')) customElements.define('politicando-match', PoliticandoMatch);
