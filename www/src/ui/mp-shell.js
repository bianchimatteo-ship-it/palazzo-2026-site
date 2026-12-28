// MULTIPLAYER — the frame of the mode: its own, not the one of the career. A header across the whole width (the mark of the mode, its six places, who is playing, the way back to the game); in a match a scoreboard with the two
// parties, the week and its clock, and the pages of the match right under it. On a phone the places are the bar at the bottom and its «Altro». The pages inside keep the cards, tables and KPIs of the career.
// Every region is redrawn on its own and only when its text changes: a poll that moves one figure does not touch the header, the scroll or what the player is writing.
import { sameDrawing } from './reaction-play.js?v=20261228-1';
import { esc } from './sections-kit.js?v=20261228-1';
import { glyph, emblem } from './visuals.js?v=20261228-1';
import { identityVars, partyIdentity } from './party-identity.js?v=20261228-1';
import { partyLogoDataUrl } from './party-logo.js?v=20261228-1';
import { avatarSvg } from './avatar-svg.js?v=20261228-1';
import { avatarForGender } from '../core/avatar.js?v=20261228-1';
import { realLogoOf } from './mp-parties.js?v=20261228-1';
import { mpLink } from '../core/mp-client.js?v=20261228-1';
import { modeLine } from './multiplayer-v2.js?v=20261228-1';
import { S, WEEK_DAYS, daysLeft, planState, timer } from './mp-state.js?v=20261228-1';
import { itemInfo, portrait } from './profile-items.js?v=20261228-1';
import { watchStrips } from './strips.js?v=20261228-1';

const line = d => (size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const home = line('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>');
const back_ = line('<path d="M19 12H5M11 18l-6-6 6-6"/>');
const more = line('<path d="M4 6h16M4 12h16M4 18h16"/>');
export const arrow = line('<path d="M5 12h14M13 6l6 6-6 6"/>');

// ---------- who plays: the party and the politician of a seat, as every screen of the mode shows them ----------
// `p` is a player as the server gives him (party, abbr, color, logo, ref, leader, avatar, gender) or the party of the game (name, abbr, color, logo, leader{}).
// the logo of a party of one's own: the uploaded picture when it is here (the page asks for it once, `wantedLogos`), else the one drawn with shapes and symbols; of a real party, its own
export const wantedLogos = new Set();
export function logoOf(p) {
  if (!p.logo) return realLogoOf(p.ref);
  const id = p.logo.image; if (id && S.logos[id] === undefined) wantedLogos.add(id);
  return (id && S.logos[id]) || partyLogoDataUrl({ ...p.logo, primary: p.color, text: p.abbr });
}
export function identityOf(p) {
  if (!p) return null;
  const name = p.party ?? p.name ?? '', logo = logoOf(p);
  return { ...partyIdentity({ party: { id: null, name, abbreviation: p.abbr, color: p.color }, logo }), name, abbreviation: p.abbr };
}
export const partyEmblem = (p, size = 'md') => { const x = identityOf(p); return x ? emblem({ label: x.name, abbreviation: x.abbreviation, color: x.accent, logo: x.logo }, size) : `<span class="emblem emblem-${size} emblem-ghost" aria-hidden="true">${glyph('user', 17)}</span>`; };
const initials = text => String(text ?? '?').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase() || '?';
const hue = name => [...String(name)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 360, 7);
// a person the server gives no avatar for (a friend, the computer) is a monogram, never an invented face
export const monogram = (name, size = 48) => `<span class="mp-mono" style="--h:${hue(name)};--s:${size}px" aria-hidden="true">${esc(initials(name))}</span>`;
// a PLAYER: the portrait of the public profile when its owner shows it (POST /api/mp/cards, asked once for all the names of a page: multiplayer-page.js), else the monogram; a press opens the profile. `still`: inside another control.
export const wantedCards = new Set();
export function playerFace(name, size = 48, { still = false } = {}) {
  const card = S.cards[name]; if (name && card === undefined) wantedCards.add(name);
  const picture = card?.open ? portrait(card.avatar, card.frame, { size: Math.round(size * 1.18), preview: true }) : monogram(name, size);
  return still || !name ? picture : `<button type="button" class="mp-who" data-mp-who="${esc(name)}" aria-label="Apri il profilo di ${esc(name)}">${picture}</button>`;
}
// the line under a name: the title and the level of the season
export const playerNote = name => { const card = S.cards[name]; return card?.open ? `<small class="mp-who-note">${esc([itemInfo(card.title)?.name, card.level != null ? `livello ${card.level}` : ''].filter(Boolean).join(' · '))}</small>` : ''; };
export const accountLine = p => (S.match?.mode === 'human' && p?.name ? `<span class="mp-person mp-account">${playerFace(p.name, 36)}<span><strong>${esc(p.name)}</strong>${playerNote(p.name)}</span></span>` : '');
export const faceOf = (p, size = 64) => p?.avatar ? `<div class="hero-avatar has-avatar mp-face-pic" style="--s:${size}px">${avatarSvg(avatarForGender(p.avatar, p.gender), { size, label: '' })}</div>` : monogram(p?.leader ?? p?.name ?? '?', size);

// ---------- the destinations ----------
const PLACES = [['home', 'Gioca', 'target', 'Gioca'], ['games', 'Le mie partite', 'flag', 'Partite'], ['friends', 'Amici e chat', 'users', 'Amici'], ['clubs', 'Club', 'bridge', 'Club'], ['invites', 'Inviti e codici', 'link', 'Inviti'], ['tournaments', 'Tornei', 'trophy', 'Tornei'], ['stats', 'Classifiche', 'chart', 'Classifiche'], ['settings', 'Privacy', 'shield', 'Privacy']];
const OWNER = { 'career-new': 'home', 'career-room': 'games', 'career-preview': 'invites', queue: 'home', rematch: 'home', setup: 'home', report: 'friends', chat: 'friends', tournament: 'tournaments' };
export const matchPages = m => {
  const deals = m.game?.negotiations?.some(n => n.status === 'proposta' && n.to === m.me);
  const govern = m.game && (m.game.govt || m.game.endless || m.game.objective?.id === 'governo');
  return [['turno', 'La settimana', 'clock', 'Settimana'], ['sondaggi', 'Sondaggi', 'chart', 'Sondaggi'], ['elezioni', 'Elezioni', 'ballot', 'Elezioni'], ['partito', 'Il tuo partito', 'flag', 'Partito'], ['programma', 'Programma', 'book', 'Programma'], ['parlamento', 'Parlamento', 'dome', 'Parlamento'], ...(govern ? [['governo', 'Governo', 'ministry', 'Governo']] : []), ['trattative', 'Trattative', 'link', 'Trattative', deals ? 1 : 0], ['classifica', m.race ? 'Il tuo percorso' : 'Classifica', 'trophy', m.race ? 'Percorso' : 'Classifica'], ['cronaca', 'Cronaca', 'news', 'Cronaca']];
};
const PROFILE = ['data-hub-open="profilo"', 'user', 'Il tuo profilo'];
const inbox = () => { const c = S.hub ?? {}, f = S.friends; return { friends: (c.friendRequests ?? f?.incoming?.length ?? 0) + (c.chatUnread ?? 0), invites: c.challenges ?? f?.challenges?.incoming?.length ?? 0, tournaments: c.tournamentInvites ?? 0, games: c.turnsToPlay ?? 0 }; };
const dot = n => n ? `<i class="mp-count" aria-label="${n} ${n === 1 ? 'novità' : 'novità'}">${n}</i>` : '';
// a match is played (its pages are there) only once the server has made its world
export const playing = () => { const m = S.match; return S.view === 'match' && m?.game && m.status === 'running' && m.result?.kind !== 'tracks' && !(m.race?.mine && m.race.mine.status !== 'running') ? m : null; };

const people = () => { const m = S.view === 'match' ? S.match : null; return m ? { m, me: m.players.find(p => p.seat === m.me), rival: m.players.find(p => p.seat !== m.me) } : null; };
// the colour of the mode one is in: blue «Partito contro partito», red «Corsa a Palazzo Chigi», gold where the two are together
const modeOf = () => (S.view === 'match' ? S.match?.config?.game : S.view === 'setup' ? S.draft?.game : S.view === 'queue' ? S.queue?.config?.game : null) ?? 'tutte';
function header(ctx) {
  const m = playing(), at = S.view === 'match' ? '' : OWNER[S.view] ?? S.view, news = inbox();
  const places = PLACES.filter(([id]) => id !== 'settings').map(([id, label, icon, short]) => `<button type="button" class="mpn-place${at === id ? ' is-on' : ''}" data-mp-view="${id}" aria-label="${label}" aria-current="${at === id ? 'page' : 'false'}">${glyph(icon, 18)}<span${short === label ? '' : ' class="mpn-long"'}>${label}</span>${short === label ? '' : `<span class="mpn-short">${short}</span>`}${at === id ? '' : dot(news[id])}</button>`).join('');
  const who = ctx.user ? `<button type="button" class="mpn-who" data-hub-open="profilo" aria-label="Il tuo profilo: ${esc(ctx.user)}">${playerFace(ctx.user, 34, { still: true })}<strong data-no-translate>${esc(ctx.user)}</strong></button>` : '';
  return `<button type="button" class="mpn-brand" data-mp-view="home" aria-label="${m || S.view === 'match' ? 'Torna al Multiplayer' : 'Multiplayer, pagina iniziale'}"><img src="icons/logo-politicando-240.webp" width="46" height="46" alt="" decoding="async" /><span><b>Multiplayer</b><small>Due partiti, un solo traguardo</small></span></button>
    <nav class="mpn-places" aria-label="Navigazione del Multiplayer">${places}</nav>
    <div class="mpn-side">${link()}${who}<button type="button" class="mpn-gear${at === 'settings' ? ' is-on' : ''}" data-mp-view="settings" aria-label="Privacy" title="Privacy" aria-current="${at === 'settings' ? 'page' : 'false'}">${glyph('shield', 18)}</button><button type="button" class="mpn-exit" ${ctx.exit.attrs} aria-label="Torna al gioco" title="${esc(ctx.exit.note)}">${back_(17)}<span>Torna al gioco</span></button></div>`;
}
// the bar of the phone keeps four places one tap away; «Altro» holds the others, the hub and the way out
function phone(ctx) {
  const m = playing(), at = OWNER[S.view] ?? S.view, news = inbox();
  const bar = m ? matchPages(m).slice(0, 4).map(([id, , icon, short, n]) => [S.tab === id, `data-mp-tab="${id}"`, icon, short, n]) : ['home', 'games', 'friends', 'stats'].map(id => { const p = PLACES.find(x => x[0] === id); return [S.view !== 'match' && at === id, `data-mp-view="${id}"`, p[2], p[3], news[id]]; });
  const rest = [...(m ? matchPages(m).slice(4).map(([id, label, icon]) => [S.tab === id, `data-mp-tab="${id}"`, icon, label]) : []), ...PLACES.filter(([id]) => m || ['clubs', 'invites', 'tournaments', 'settings'].includes(id)).map(([id, label, icon]) => [S.view !== 'match' && at === id, `data-mp-view="${id}"`, icon, label, news[id]])];
  const button = ([on, attrs, icon, label, n]) => `<button type="button" class="mobile-tab ${on ? 'active' : ''}" ${attrs} aria-current="${on ? 'page' : 'false'}">${glyph(icon, 21)}<span>${esc(label)}</span>${on ? '' : dot(n)}</button>`;
  const item = ([on, attrs, icon, label, n]) => `<div class="sheet-group is-direct"><button type="button" class="sheet-item sheet-direct ${on ? 'active' : ''}" ${attrs}><span class="sheet-group-icon">${typeof icon === 'string' ? glyph(icon, 18) : icon(18)}</span><strong>${esc(label)}</strong>${dot(n)}</button></div>`;
  return {
    bar: `${bar.map(button).join('')}<button type="button" class="mobile-tab ${bar.some(x => x[0]) ? '' : 'active'}" data-mp-more aria-expanded="false" aria-controls="mobile-sheet">${more(21)}<span>Altro</span></button>`,
    sheet: `<div class="mobile-sheet-panel" role="dialog" aria-modal="true" aria-label="Altro: le sezioni del Multiplayer"><div class="mobile-sheet-head"><strong>Altro</strong><button type="button" class="icon-button" data-mp-less aria-label="Chiudi">×</button></div>${rest.map(item).join('')}${ctx.user ? item([false, ...PROFILE]) : ''}${item([false, ctx.exit.attrs, home, 'Torna al gioco'])}<div class="mobile-sheet-status">${link()}</div></div>`
  };
}

// ---------- the band and the top bar ----------
// connection and state of the week, where the career says that it is saved: the link with the server and what is still to be confirmed
const LINK = { online: ['Collegato al server', 'good'], unknown: ['Connessione…', 'neutral'], slow: ['Servizio lento', 'warn'], error: ['Servizio in errore', 'bad'], offline: ['Offline', 'bad'] };
const linkNow = () => LINK[typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : mpLink().state] ?? LINK.unknown;
function link() { const [text, tone] = linkNow(); return `<div class="save-status mp-link tone-${tone}" data-mp-sync role="status"><span class="save-dot"></span><span>${text}</span></div>`; }
const over = m => ['finished', 'abandoned'].includes(m.status);
// the scoreboard of a match: the two parties one against the other, the week between them with its clock, and the one thing to do. Outside a match there is none: the header is enough.
function scoreboard(ctx) {
  const at = people(); if (!at) return '';
  const { m, me, rival } = at, g = m.game, run = m.config.game === 'corsa' && me?.leader && rival?.leader;   // the race is between two people of the same party: their faces, not twice the same mark
  const side = (p, cls) => `<span class="mps-side ${cls}">${run ? faceOf(p, 44) : partyEmblem(p ?? null, 'md')}<span>${p ? `<b data-no-translate>${esc(run ? p.leader : p.party)}</b><small data-no-translate>${esc(run ? p.party : p.leader ?? p.name ?? '')}</small>` : '<b>In attesa</b><small>Il posto è libero</small>'}</span></span>`;
  const mode = esc(m.config.game ? modeLine(m.config, S.rules) : S.rules.scenarios.find(x => x.id === m.config.scenario)?.label ?? 'Multiplayer');
  const week = g && !over(m) ? (g.endless ? `Settimana ${g.week}` : `Settimana ${Math.min(g.week, g.weeks)} di ${g.weeks}`) : ctx.title;
  const clock = over(m) ? 'Partita conclusa' : m.deadline ? `<span>${m.config.format === 'live' ? 'Tempo del turno' : m.race?.clock === 'turn' ? m.race.mine?.status === 'running' ? 'Tempo per la settimana' : 'Turno dell’avversario' : 'Scadenza'}</span> <b>${timer(m.deadline)}</b>` : `<span>${linkNow()[0]}</span>`;
  let act = '';
  if (g && !over(m)) {
    const playable = Boolean(m.options) && !m.turn?.confirmed, left = daysLeft(m), [text, tone] = planState(m);
    act = `<div class="mps-act"><span class="mps-days" title="Giorni ancora liberi">${glyph('clock', 15)}<b>${left}/${WEEK_DAYS}</b> giorni</span><span class="visually-hidden" role="status" data-mp-plan-state data-tone="${tone}">${esc(text)}</span><button type="button" class="advance-button" data-mp-confirm${!playable || S.busy ? ' disabled' : ''}${S.busy === 'turn' ? ' aria-busy="true"' : ''}>${S.busy === 'turn' ? 'Invio…' : m.turn?.confirmed ? 'In attesa' : 'Chiudi settimana'} ${arrow()}</button></div>`;
  }
  return `<div class="mps-board">${side(me, 'is-me')}<div class="mps-mid"><small>${mode}</small><strong>${esc(week)}</strong><span class="mps-clock">${clock}</span></div>${side(rival, 'is-rival')}</div>${act || ctx.talkButton ? `<div class="mps-do">${ctx.talkButton ?? ''}${act}</div>` : ''}`;
}
function subnav() {
  const m = playing(); if (!m) return '';   // outside a match the places are in the sidebar and in the bar of the phone, never listed twice
  const items = matchPages(m).map(([id, label, , , n]) => [S.tab === id, `data-mp-tab="${id}" role="tab" aria-selected="${S.tab === id}"`, label, n]);
  return `<nav class="section-subnav" role="tablist" aria-label="Pagine della partita">${items.map(([on, attrs, label, n]) => `<button type="button" class="subnav-tab ${on ? 'active' : ''}" ${attrs}>${esc(label)}${on ? '' : dot(n)}</button>`).join('')}</nav>`;
}

// ---------- drawing ----------
const FRAME = '<div class="app-shell mp-shell"><header class="mpn" data-r="side"></header><nav class="mobile-tabbar mpn-bar" data-r="bar" aria-label="Navigazione del Multiplayer"></nav><div class="mobile-sheet" id="mobile-sheet" data-mobile-sheet data-r="sheet" hidden></div><main class="main-area"><div class="mps" data-r="top"></div><div class="page-wrap" data-r="page"></div></main><aside class="mpt" id="mp-talk" data-r="talk" aria-label="Reazioni e chat con l’avversario" hidden></aside><div data-r="wizard"></div></div>';
const SCROLLERS = '.wizard-body,.wizard-main,.mpn-places,.section-subnav,.wizard-chips,.mp-bracket,.mobile-sheet-panel,[data-keep-scroll]';
// where the keyboard is: the same control is found again after a redraw (by its name, value and data attributes), with the caret where it was
function mark(root) {
  const el = root.ownerDocument.activeElement; if (!el || el === root || !root.contains(el)) return null;
  const attrs = [...el.attributes].filter(a => (a.name === 'id' || a.name === 'name' || a.name.startsWith('data-') || (a.name === 'value' && /radio|checkbox/.test(el.type))) && a.value.length < 80);
  const sel = el.tagName.toLowerCase() + attrs.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(''); if (!attrs.length) return null;
  let caret = null; try { caret = [el.selectionStart, el.selectionEnd]; } catch { /* a control without a caret */ }
  return { sel, at: [...root.querySelectorAll(sel)].indexOf(el), caret };
}
function back(root, where) {
  const el = where && root.querySelectorAll(where.sel)[where.at]; if (!el || el === root.ownerDocument.activeElement) return;
  el.focus({ preventScroll: true }); if (where.caret?.[0] != null) try { el.setSelectionRange(...where.caret); } catch { /* not a text field */ }
}
// what the player has typed in the small forms (a code, a name to search) is not in the state: it survives the redraw of the same page
const typed = root => [...root.querySelectorAll('form:not([data-mp-chat-form]) :is(input,textarea,select)[name]')].filter(el => el.type !== 'checkbox' && el.type !== 'radio' && el.value !== (el.tagName === 'SELECT' ? el.querySelector('option[selected]')?.value ?? el.options[0]?.value : el.defaultValue)).map(el => [el.closest('form').getAttributeNames().find(x => x.startsWith('data-mp-')), el.name, el.value]);
const showActive = region => { for (const strip of region.querySelectorAll('.section-subnav, .mpn-places')) { const on = strip.querySelector('.active,[aria-current="page"]'); if (!on || strip.scrollWidth <= strip.clientWidth) continue; const at = on.getBoundingClientRect(), box = strip.getBoundingClientRect(); if (at.left < box.left || at.right > box.right) strip.scrollLeft += at.left - box.left - (box.width - at.width) / 2; } };
// the same when the phone is turned or the window changes width
if (typeof window !== 'undefined') window.addEventListener('resize', () => { const host = document.querySelector('politicando-multiplayer'); if (host) requestAnimationFrame(() => showActive(host)); });
const put = (region, html, attrs = '') => {
  const drawing = sameDrawing(html); if (region.__html === drawing) return false;
  const where = mark(region), scrolls = [...region.querySelectorAll(SCROLLERS)].map(el => [el.scrollTop, el.scrollLeft]), kept = region.__page === attrs ? typed(region) : [];
  region.innerHTML = html; region.__html = drawing; region.__page = attrs;
  region.querySelectorAll(SCROLLERS).forEach((el, i) => { const [y, x] = scrolls[i] ?? []; if (y) el.scrollTop = y; if (x) el.scrollLeft = x; });
  // on a phone the tabs scroll sideways: the one that is open is always in sight
  showActive(region); watchStrips();
  for (const [form, name, value] of kept) { const el = region.querySelector(`form[${form}] [name="${name}"]`); if (el) el.value = value; }
  back(region, where); return true;
};
export function closeSheet(host) { const sheet = host.querySelector('[data-r="sheet"]'); if (!sheet || sheet.hidden) return; sheet.hidden = true; host.querySelector('[data-mp-more]')?.setAttribute('aria-expanded', 'false'); }
export function openSheet(host) { const sheet = host.querySelector('[data-r="sheet"]'); sheet.hidden = !sheet.hidden; host.querySelector('[data-mp-more]')?.setAttribute('aria-expanded', String(!sheet.hidden)); if (!sheet.hidden) sheet.querySelector('.sheet-item.active, .sheet-item')?.focus(); }
// `ctx`: { title, body, wizard, exit: { label, attrs }, user, page (the name of the page: a new one starts from the top and has its entry), top (the wizard starts from the top) }
export function drawShell(host, ctx) {
  if (!host.querySelector(':scope > .mp-shell')) { host.innerHTML = FRAME; host.__page = null; }
  const root = host.firstElementChild, r = name => root.querySelector(`:scope [data-r="${name}"]`);
  const me = S.view === 'match' && S.match ? S.match.players.find(p => p.seat === S.match.me) : null, look = identityOf(me);
  const style = identityVars(look ?? { ...partyIdentity(), accent: '#c4a66a', accentText: '#d9c38f', accentInk: '#16130c', accent2: null });
  if (root.getAttribute('style') !== style) root.setAttribute('style', style);
  root.dataset.identity = look ? 'partito' : 'indipendente'; root.classList.toggle('wizard-open', Boolean(ctx.wizard));
  const { bar, sheet } = phone(ctx); root.dataset.mode = modeOf(); r('top').hidden = S.view !== 'match' || !S.match;
  put(r('side'), header(ctx)); put(r('bar'), bar); put(r('sheet'), sheet);
  put(r('top'), scoreboard(ctx)); { const talk = r('talk'); put(talk, ctx.talk ?? '', S.talk ?? ''); talk.hidden = !ctx.talk; root.classList.toggle('is-talking', Boolean(ctx.talk)); }
  const page = r('page'), fresh = host.__page !== ctx.page;
  put(page, `<div class="mp-root">${subnav()}${ctx.body}</div>`, ctx.page);
  put(r('wizard'), ctx.wizard ?? '');
  for (const name of ['side', 'bar', 'sheet']) r(name).inert = Boolean(ctx.wizard); root.querySelector('.main-area').inert = Boolean(ctx.wizard);
  if (root.querySelector('[data-confetti]')) import('./confetti.js?v=20261228-1').then(module => module.cheer(root)).catch(() => {});   // the match just won (once for each match on this device)
  if (ctx.top) root.querySelectorAll('.wizard-body,.wizard-main').forEach(el => { el.scrollTop = 0; });
  if (fresh) {
    if (host.__page !== null) { closeSheet(host); if (!ctx.wizard) globalThis.scrollTo?.({ top: 0, behavior: 'instant' }); }
    host.__page = ctx.page;
    // the entry of a page is the one of the career: once for each real change, never on a redraw, with the preference of motion of the game
    if (document.documentElement.dataset.uiMotion !== 'off') { page.classList.remove('is-entering'); void page.offsetWidth; page.classList.add('is-entering'); const done = event => { if (event && event.target !== page) return; page.classList.remove('is-entering'); page.removeEventListener('animationend', done); }; page.addEventListener('animationend', done); setTimeout(() => { if (!page.getAnimations?.().length) done(); }, 120); }
    root.querySelector('.section-subnav .active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}
