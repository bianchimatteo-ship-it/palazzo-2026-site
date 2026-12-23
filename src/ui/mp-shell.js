// MULTIPLAYER — the frame of the mode: it is the frame of the career (sidebar, bar of the phone, «Altro» sheet, band, top bar, row of the pages, container of the page), with the same classes and therefore the same
// look, sizes, breakpoints and motion. What changes is only what the places contain: the destinations of the mode, and in a match its pages, the week of the match, its deadline and the link with the server.
// Every region is redrawn on its own and only when its text changes: a poll that moves one figure does not touch the sidebar, the scroll or what the player is writing.
import { esc } from './sections-kit.js?v=20261222-7';
import { glyph, emblem } from './visuals.js?v=20261222-7';
import { identityMark, identityVars, partyIdentity, topbarParty } from './party-identity.js?v=20261222-7';
import { partyLogoDataUrl } from './party-logo.js?v=20261222-7';
import { avatarSvg } from './avatar-svg.js?v=20261222-7';
import { avatarForGender } from '../core/avatar.js?v=20261222-7';
import { realLogoOf } from './mp-parties.js?v=20261222-7';
import { mpLink } from '../core/mp-client.js?v=20261222-7';
import { modeLine } from './multiplayer-v2.js?v=20261222-7';
import { S, WEEK_DAYS, planCost, planOver, planState, timer } from './mp-state.js?v=20261222-7';
import { itemInfo, portrait } from './profile-items.js?v=20261222-7';

const line = d => (size = 17) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const home = line('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>');
const more = line('<path d="M4 6h16M4 12h16M4 18h16"/>');
export const arrow = line('<path d="M5 12h14M13 6l6 6-6 6"/>');

// ---------- who plays: the party and the politician of a seat, as every screen of the mode shows them ----------
// `p` is a player as the server gives him (party, abbr, color, logo, ref, leader, avatar, gender) or the party of the game (name, abbr, color, logo, leader{}).
export function identityOf(p) {
  if (!p) return null;
  const name = p.party ?? p.name ?? '', logo = p.logo ? partyLogoDataUrl({ ...p.logo, primary: p.color, text: p.abbr }) : realLogoOf(p.ref);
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
const PLACES = [['home', 'Gioca', 'target', 'Gioca'], ['games', 'Le mie partite', 'flag', 'Partite'], ['friends', 'Amici', 'users', 'Amici'], ['invites', 'Inviti e codici', 'link', 'Inviti'], ['tournaments', 'Tornei', 'trophy', 'Tornei'], ['stats', 'Classifiche', 'chart', 'Classifiche'], ['settings', 'Privacy', 'shield', 'Privacy']];
const OWNER = { queue: 'home', rematch: 'home', setup: 'home', report: 'friends', chat: 'friends', tournament: 'tournaments' };
export const matchPages = m => {
  const deals = m.game?.negotiations?.some(n => n.status === 'proposta' && n.to === m.me);
  return [['turno', 'Turno', 'clock', 'Turno'], ['partito', 'Il tuo partito', 'flag', 'Partito'], ['trattative', 'Trattative', 'link', 'Trattative', deals ? 1 : 0], ['classifica', m.race ? 'Il tuo percorso' : 'Classifica', 'chart', m.race ? 'Percorso' : 'Classifica'], ['cronaca', 'Cronaca', 'news', 'Cronaca']];
};
const inbox = () => { const c = S.hub ?? {}, f = S.friends; return { friends: (c.friendRequests ?? f?.incoming?.length ?? 0) + (c.chatUnread ?? 0), invites: c.challenges ?? f?.challenges?.incoming?.length ?? 0, tournaments: c.tournamentInvites ?? 0, games: c.turnsToPlay ?? 0 }; };
const dot = n => n ? `<i class="mp-count" aria-label="${n} ${n === 1 ? 'novità' : 'novità'}">${n}</i>` : '';
// a match is played (its pages are there) only once the server has made its world
export const playing = () => { const m = S.match; return S.view === 'match' && m?.game && m.status === 'running' && m.result?.kind !== 'tracks' && !(m.race?.mine && m.race.mine.status !== 'running') ? m : null; };

function sidebar(ctx) {
  const m = playing(), at = OWNER[S.view] ?? S.view, news = inbox(), me = S.view === 'match' && S.match ? S.match.players.find(p => p.seat === S.match.me) : null;
  const chip = me ? `<div class="party-identity mp-side-chip" data-kind="partito">${identityMark(identityOf(me))}<span><strong>${esc(me.abbr || me.party)}</strong><small>${esc(me.leader ?? me.name ?? '')}</small></span></div>`
    : ctx.user ? `<div class="party-identity mp-side-chip" data-kind="indipendente">${playerFace(ctx.user, 34)}<span><strong>${esc(ctx.user)}</strong><small>Il tuo profilo</small></span></div>` : '';
  const match = S.view === 'match' && S.match ? `<div class="nav-section is-open"><button type="button" class="nav-item active" data-mp-tab="turno" aria-current="page"${m ? ' aria-expanded="true"' : ''}>${glyph('target', 19)}<span>La partita</span>${m ? `<i class="nav-caret" aria-hidden="true">${glyph('steady', 14)}</i>` : ''}</button>${m ? `<div class="nav-sub" role="group" aria-label="La partita">${matchPages(m).map(([id, label, , , n]) => `<button type="button" class="nav-sub-item ${S.tab === id ? 'active' : ''}" data-mp-tab="${id}">${esc(label)}${dot(n)}</button>`).join('')}</div>` : ''}</div>` : '';
  const items = PLACES.filter(([id]) => id !== 'settings').map(([id, label, icon]) => `<div class="nav-section"><button type="button" class="nav-item ${at === id ? 'active' : ''}" data-mp-view="${id}" title="${label}" aria-label="${label}" aria-current="${at === id ? 'page' : 'false'}">${glyph(icon, 19)}<span>${label}</span>${at === id ? '' : dot(news[id])}</button></div>`).join('');
  return `<button type="button" class="brand" data-mp-view="home" aria-label="Multiplayer, pagina iniziale"><img class="brand-logo side-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="112px" width="112" height="112" alt="" decoding="async" /></button><div class="brand-subtitle">Due partiti,<br/>un solo traguardo</div>${chip}
    <nav class="main-nav" aria-label="Navigazione del Multiplayer">${match}${items}</nav>
    <div class="sidebar-bottom"><button type="button" class="nav-item sidebar-account ${at === 'settings' ? 'active' : ''}" data-mp-view="settings" title="Privacy" aria-label="Privacy">${glyph('shield', 19)}<span>Privacy</span></button><button type="button" class="nav-item sidebar-account" ${ctx.exit.attrs} title="${esc(ctx.exit.label)}" aria-label="${esc(ctx.exit.label)}">${home(19)}<span>${esc(ctx.exit.label)}</span></button>${link()}</div>`;
}
// the bar of the phone keeps four places one tap away; «Altro» holds the others, the hub and the way out
function phone(ctx) {
  const m = playing(), at = OWNER[S.view] ?? S.view, news = inbox();
  const bar = m ? matchPages(m).slice(0, 4).map(([id, , icon, short, n]) => [S.tab === id, `data-mp-tab="${id}"`, icon, short, n]) : ['home', 'games', 'friends', 'stats'].map(id => { const p = PLACES.find(x => x[0] === id); return [S.view !== 'match' && at === id, `data-mp-view="${id}"`, p[2], p[3], news[id]]; });
  const rest = [...(m ? matchPages(m).slice(4).map(([id, label, icon]) => [S.tab === id, `data-mp-tab="${id}"`, icon, label]) : []), ...PLACES.filter(([id]) => m || ['invites', 'tournaments', 'settings'].includes(id)).map(([id, label, icon]) => [S.view !== 'match' && at === id, `data-mp-view="${id}"`, icon, label, news[id]])];
  const button = ([on, attrs, icon, label, n]) => `<button type="button" class="mobile-tab ${on ? 'active' : ''}" ${attrs} aria-current="${on ? 'page' : 'false'}">${glyph(icon, 21)}<span>${esc(label)}</span>${on ? '' : dot(n)}</button>`;
  const item = ([on, attrs, icon, label, n]) => `<div class="sheet-group is-direct"><button type="button" class="sheet-item sheet-direct ${on ? 'active' : ''}" ${attrs}><span class="sheet-group-icon">${typeof icon === 'string' ? glyph(icon, 18) : icon(18)}</span><strong>${esc(label)}</strong>${dot(n)}</button></div>`;
  return {
    bar: `${bar.map(button).join('')}<button type="button" class="mobile-tab ${bar.some(x => x[0]) ? '' : 'active'}" data-mp-more aria-expanded="false" aria-controls="mobile-sheet">${more(21)}<span>Altro</span></button>`,
    sheet: `<div class="mobile-sheet-panel" role="dialog" aria-modal="true" aria-label="Altro: tutte le sezioni"><div class="mobile-sheet-head"><strong>Altro</strong><button type="button" class="icon-button" data-mp-less aria-label="Chiudi">×</button></div>${rest.map(item).join('')}${item([false, ctx.exit.attrs, home, ctx.exit.label])}<div class="mobile-sheet-status">${link()}</div></div>`
  };
}

// ---------- the band and the top bar ----------
// connection and state of the week, where the career says that it is saved: the link with the server and what is still to be confirmed
const LINK = { online: ['Collegato al server', 'good'], unknown: ['Connessione…', 'neutral'], slow: ['Servizio lento', 'warn'], error: ['Servizio in errore', 'bad'], offline: ['Offline', 'bad'] };
const linkNow = () => LINK[typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : mpLink().state] ?? LINK.unknown;
function link() { const [text, tone] = linkNow(); return `<div class="save-status mp-link tone-${tone}" data-mp-sync role="status"><span class="save-dot"></span><span>${text}</span></div>`; }
const over = m => ['finished', 'abandoned'].includes(m.status);
export function band() {
  const m = S.view === 'match' ? S.match : null;
  if (!m) { const online = S.hub?.online ?? 0; return [`Multiplayer`, online > 1 ? `<span>${online} giocatori online ora</span>` : S.hub?.searching ? `<span>${S.hub.searching} in cerca di una partita</span>` : `<span>${linkNow()[0]}</span>`]; }
  const left = esc(m.config.game ? modeLine(m.config, S.rules) : S.rules.scenarios.find(x => x.id === m.config.scenario)?.label ?? 'Multiplayer');
  return [left, over(m) ? '<span>Partita conclusa</span>' : m.deadline ? `<span>${m.config.format === 'live' ? 'Tempo del turno' : m.race?.clock === 'turn' ? m.race.mine?.status === 'running' ? 'Tempo per la settimana' : 'Turno dell’avversario' : 'Scadenza'}</span> <b>${timer(m.deadline)}</b>` : `<span>${linkNow()[0]}</span>`];
}
function topbar(ctx) {
  const brand = '<img class="topbar-brand" src="icons/logo-politicando-240.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="96px" width="96" height="96" alt="POLITICANDO 2026" decoding="async" />';
  const m = S.view === 'match' ? S.match : null, me = m?.players.find(p => p.seat === m.me);
  const tools = `<div class="top-tools"><button type="button" class="icon-button menu-button" ${m ? 'data-mp-view="home" aria-label="Torna al Multiplayer" title="Torna al Multiplayer"' : `${ctx.exit.attrs} aria-label="${esc(ctx.exit.label)}" title="${esc(ctx.exit.label)}"`}>${home()}</button>${m ? '' : `<button type="button" class="icon-button" data-mp-view="settings" aria-label="Privacy" title="Privacy">${glyph('shield', 17)}</button>`}</div>`;
  let time = '';
  if (m?.game && !over(m)) {
    const g = m.game, playable = Boolean(m.options) && !m.turn?.confirmed, left = playable ? Math.max(0, WEEK_DAYS - planCost(m, S.plan).ap) : 0, [text, tone] = planState(m);
    time = `<div class="top-time"><span class="date-chip" title="Settimana di gioco">${glyph('clock', 16)}<span>${g.endless ? `Settimana ${g.week}` : `Settimana ${Math.min(g.week, g.weeks)} di ${g.weeks}`}</span></span><span class="week-chip">${left}/${WEEK_DAYS} giorni</span><span class="visually-hidden" role="status" data-mp-plan-state data-tone="${tone}">${esc(text)}</span><button type="button" class="advance-button" data-mp-confirm${!playable || planOver(m) || S.busy ? ' disabled' : ''}${S.busy === 'turn' ? ' aria-busy="true"' : ''}>${S.busy === 'turn' ? 'Invio…' : m.turn?.confirmed ? 'In attesa' : 'Chiudi settimana'} ${arrow()}</button></div>`;
  } else if (!m && S.rules && !['home', 'setup', 'queue', 'rematch', 'chat', 'report'].includes(S.view)) time = `<div class="top-time"><button type="button" class="advance-button" data-mp-new="">Nuova partita ${arrow()}</button></div>`;
  return `<div class="topbar-title"><span class="topbar-brands">${brand}${me ? topbarParty(identityOf(me)) : ''}</span><strong>${esc(ctx.title)}</strong></div><div class="top-actions">${tools}${time}</div>`;
}
function subnav() {
  const m = playing(); if (!m) return '';   // outside a match the places are in the sidebar and in the bar of the phone, never listed twice
  const items = matchPages(m).map(([id, label, , , n]) => [S.tab === id, `data-mp-tab="${id}" role="tab" aria-selected="${S.tab === id}"`, label, n]);
  return `<nav class="section-subnav" role="tablist" aria-label="Pagine della partita">${items.map(([on, attrs, label, n]) => `<button type="button" class="subnav-tab ${on ? 'active' : ''}" ${attrs}>${esc(label)}${on ? '' : dot(n)}</button>`).join('')}</nav>`;
}

// ---------- drawing ----------
const FRAME = '<div class="app-shell mp-shell"><aside class="sidebar" data-r="side"></aside><nav class="mobile-tabbar" data-r="bar" aria-label="Navigazione rapida"></nav><div class="mobile-sheet" id="mobile-sheet" data-mobile-sheet data-r="sheet" hidden></div><main class="main-area"><div class="top-band" data-r="band"></div><header class="topbar" data-r="top"></header><div class="page-wrap" data-r="page"></div></main><div data-r="wizard"></div></div>';
const SCROLLERS = '.wizard-body,.wizard-main,.main-nav,.section-subnav,.wizard-chips,.mp-bracket,.mobile-sheet-panel,[data-keep-scroll]';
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
const showActive = region => { for (const strip of region.querySelectorAll('.section-subnav')) { const on = strip.querySelector('.active,[aria-current="page"]'); if (!on || strip.scrollWidth <= strip.clientWidth) continue; const at = on.getBoundingClientRect(), box = strip.getBoundingClientRect(); if (at.left < box.left || at.right > box.right) strip.scrollLeft += at.left - box.left - (box.width - at.width) / 2; } };
// the same when the phone is turned or the window changes width
if (typeof window !== 'undefined') window.addEventListener('resize', () => { const host = document.querySelector('politicando-multiplayer'); if (host) requestAnimationFrame(() => showActive(host)); });
const put = (region, html, attrs = '') => {
  if (region.__html === html) return false;
  const where = mark(region), scrolls = [...region.querySelectorAll(SCROLLERS)].map(el => [el.scrollTop, el.scrollLeft]), kept = region.__page === attrs ? typed(region) : [];
  region.innerHTML = html; region.__html = html; region.__page = attrs;
  region.querySelectorAll(SCROLLERS).forEach((el, i) => { const [y, x] = scrolls[i] ?? []; if (y) el.scrollTop = y; if (x) el.scrollLeft = x; });
  // on a phone the tabs scroll sideways: the one that is open is always in sight
  showActive(region);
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
  const { bar, sheet } = phone(ctx), [left, right] = band();
  put(r('side'), sidebar(ctx)); put(r('bar'), bar); put(r('sheet'), sheet);
  put(r('band'), `<span class="top-band-left">${left}</span><span class="top-band-right"><i class="top-band-dot"></i>${right}</span>`);
  put(r('top'), topbar(ctx));
  const page = r('page'), fresh = host.__page !== ctx.page;
  put(page, `<div class="mp-root">${subnav()}${ctx.body}</div>`, ctx.page);
  put(r('wizard'), ctx.wizard ?? '');
  for (const name of ['side', 'bar', 'sheet']) r(name).inert = Boolean(ctx.wizard); root.querySelector('.main-area').inert = Boolean(ctx.wizard);
  if (ctx.top) root.querySelectorAll('.wizard-body,.wizard-main').forEach(el => { el.scrollTop = 0; });
  if (fresh) {
    if (host.__page !== null) { closeSheet(host); if (!ctx.wizard) globalThis.scrollTo?.({ top: 0, behavior: 'instant' }); }
    host.__page = ctx.page;
    // the entry of a page is the one of the career: once for each real change, never on a redraw, with the preference of motion of the game
    if (document.documentElement.dataset.uiMotion !== 'off') { page.classList.remove('is-entering'); void page.offsetWidth; page.classList.add('is-entering'); const done = event => { if (event && event.target !== page) return; page.classList.remove('is-entering'); page.removeEventListener('animationend', done); }; page.addEventListener('animationend', done); setTimeout(() => { if (!page.getAnimations?.().length) done(); }, 120); }
    root.querySelector('.section-subnav .active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}
