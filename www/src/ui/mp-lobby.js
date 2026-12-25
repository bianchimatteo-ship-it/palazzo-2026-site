// THE LOBBY: who is looking for a match NOW, in every mode («tutte», the way in from the first page) or in one of them. Three real sources read by the server in one request (GET /api/mp/lobby): the open searches of the quick duels (mp_searches, the same rows the pairing uses), the public rooms of the
// whole matches (mp_rooms), and the open duels (mp_matches). Nothing is invented here: no counters that move by themselves, no players of ours. It is read again every six seconds while the page is in view; without a network the last list
// stays, dated, and the page says that it is trying again.
import { mpCall } from '../core/mp-client.js?v=20261225-9';
import { GAMES, MATCH_GAMES } from '../data/match-rules.js?v=20261225-9';
import { modeText } from './mp-career-view.js?v=20261225-9';
import { newsRow, searchRow, termsLine } from './mp-social.js?v=20261225-9';
import { playerFace } from './mp-shell.js?v=20261225-9';
import { S } from './mp-state.js?v=20261225-9';
import { card, empty, esc } from './sections-kit.js?v=20261225-9';
import { glyph } from './visuals.js?v=20261225-9';
const FORMATS = [['tutte', 'Tutte'], ['async', 'Con i propri tempi'], ['live', 'In diretta']];
const MODES = [['tutte', 'Tutte le modalità'], ...MATCH_GAMES.map(id => [id, GAMES[id].label])];
const ICON = { tutte: 'users', partito: 'scales', corsa: 'dome' };
const LEAD = { tutte: 'Chi cerca una partita adesso: scegli una sfida e leggi le regole, oppure apri la tua.', partito: 'Due partiti, lo stesso Paese e le stesse elezioni: vince chi porta il suo più in alto.', corsa: 'Vince chi arriva a Palazzo Chigi e ottiene la fiducia delle Camere.' };
const button = (kind, attrs, label) => `<button type="button" class="${kind}" ${attrs}>${label}</button>`;
const L = () => (S.lobby ??= { game: 'tutte', format: 'tutte', data: null, at: 0, failed: false });
export function openLobby(game) { const l = L(), same = l.game === game; Object.assign(l, { game: MATCH_GAMES.includes(game) ? game : 'tutte', ...(same ? {} : { data: null, at: 0, failed: false }) }); }
// A fresh answer of the server. `found`: an opponent arrived for my own search.
export async function loadLobby() {
  const l = L(), game = l.game, epoch = S.epoch;
  try {
    const data = await mpCall('GET', `/lobby?game=${game === 'tutte' ? '' : game}`, null, { fresh: true }); if (S.epoch !== epoch || L().game !== game) return null;
    const waited = Boolean(S.queue); Object.assign(l, { data, at: Date.now(), failed: false }); S.queue = data.mine; S.searchNews = data.notices ?? [];
    return data.state === 'matched' && data.id && (data.request || waited) ? data.id : null;
  } catch (error) { if (S.epoch === epoch) { l.failed = true; l.error = error.message; } return null; }
}
const since = iso => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? 'da pochi secondi' : m < 60 ? `da ${m} min` : m < 1440 ? `da ${Math.floor(m / 60)} h` : `da ${Math.floor(m / 1440)} g`; };
const seat = (name, hidden) => hidden || !name ? `<span class="mpl-face" aria-hidden="true">${glyph('lock', 20)}</span>` : playerFace(name, 46);
const line = ({ face, name, tag, terms, note, live, action }) => `<article class="mpl-row${live ? ' is-live' : ''}">${face}<div class="mpl-who"><strong${name ? ' data-no-translate' : ''}>${name ? esc(name) : 'Giocatore riservato'}</strong><small class="mpl-terms">${esc(terms)}</small><small class="mpl-note"><i>${tag}</i>${note}</small></div>${action}</article>`;
export function lobbyPage(career) {
  const l = L(), d = l.data, all = l.game === 'tutte', ofMode = config => all || config.game === l.game, wanted = config => l.format === 'tutte' || config.format === l.format;
  const mineRooms = (career?.C.data?.rooms ?? []).filter(room => room.status === 'lobby' && ofMode(room.config));
  const rows = d ? [
    ...d.rooms.filter(r => wanted(r.config)).map(r => ({ at: r.since, live: r.config.format === 'live', html: line({ face: seat(r.seats[0]?.name, r.seats[0]?.hidden), name: r.seats[0]?.hidden ? null : r.seats.map(s => s.name).join(', '), tag: r.config.ranked ? 'Partita completa, classificata' : 'Partita completa', terms: modeText(r.config), note: `${since(r.since)} · ${r.places - r.seats.length === 1 ? 'manca un giocatore' : `mancano ${r.places - r.seats.length} giocatori`}`, live: r.config.format === 'live', action: button('primary-button', `data-mc-join="${esc(r.id)}"`, 'Unisciti') }) })),
    ...d.searches.filter(q => wanted(q.config)).map(q => ({ at: q.since, live: q.live, html: line({ face: seat(q.name), name: q.name, tag: 'Duello rapido', terms: termsLine(q.config), note: since(q.since), live: q.live, action: button('primary-button', `data-mp-lobby-join="${esc(q.id)}"`, 'Unisciti') }) })),
    ...S.open.filter(o => ofMode(o.config) && wanted(o.config)).map(o => ({ at: o.created, live: o.config.format === 'live', html: line({ face: seat(o.owner), name: o.owner, tag: 'Duello aperto', terms: termsLine(o.config), note: since(o.created), live: o.config.format === 'live', action: button('primary-button', `data-mp-join-open="${esc(o.id)}"`, 'Unisciti') }) }))
  ].sort((a, b) => Number(b.live) - Number(a.live) || String(b.at).localeCompare(String(a.at))) : [];
  const total = d ? d.rooms.length + d.searches.length + S.open.filter(o => ofMode(o.config)).length : 0;
  const status = l.failed ? `<p class="mpl-status is-off" role="alert">${glyph('cross', 16)}<span>${d ? `Rete assente: questo elenco è delle ${new Date(l.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}. Riprovo da solo.` : 'Non riesco a leggere chi cerca una partita.'}</span>${button('ghost-button', 'data-mp-lobby-retry', 'Riprova')}</p>` : d ? `<p class="mpl-status" role="status"><i class="mpl-dot${total ? ' is-on' : ''}" aria-hidden="true"></i><span>${total ? `<b>${total}</b> ${total === 1 ? 'giocatore aspetta un avversario' : 'giocatori aspettano un avversario'}` : 'Nessuno aspetta in questo momento'} · <b>${d.online}</b> online</span></p>` : '';
  const list = !d ? (l.failed ? '' : '<div aria-busy="true"><div class="mp-sk-row"></div><div class="mp-sk-row"></div><span class="visually-hidden">Leggo chi cerca una partita…</span></div>') : rows.length ? `<div class="mpl-list">${rows.map(item => item.html).join('')}</div>` : empty(total ? 'Nessuno con questo formato: prova «Tutte».' : 'Apri tu la prima partita: resta sul server e ti avvisiamo appena arriva qualcuno, anche a gioco chiuso.');
  const own = [...S.searchNews.map(newsRow), ...(S.queue ? [searchRow(S.queue, true)] : []), ...mineRooms.map(room => `<article class="mp-match"><span class="mp-match-marks"><span class="mp-spinner" aria-hidden="true"></span></span><div><strong>La tua partita aspetta giocatori</strong><small>${esc(modeText(room.config))}</small></div>${button('secondary-button', `data-mc-room="${esc(room.id)}"`, 'Sala d’attesa')}</article>`)];
  const problem = career?.C.error ? `<p class="mp-error" role="alert"><span>${esc(career.C.error)}</span></p>` : '';
  return `${problem}<section class="mpl is-${l.game}"><header class="mpl-head"><span class="mpl-ico">${glyph(ICON[l.game], 34)}</span><div><h1>${esc(all ? 'Sfide aperte' : GAMES[l.game].label)}</h1><p>${LEAD[l.game]}</p></div></header>${status}<div class="mpl-modes" role="group" aria-label="Modalità">${MODES.map(([id, label]) => `<button type="button" class="mp-chip-btn${l.game === id ? ' active' : ''}" data-mp-lobby-game="${id}" aria-pressed="${l.game === id}">${label}</button>`).join('')}</div></section>
  ${own.length ? card({ title: 'La tua ricerca', className: 'mp-now', body: own.join('') }) : ''}
  ${card({ title: 'Chi cerca una partita', action: `<span class="mpl-filter" role="group" aria-label="Formato">${FORMATS.map(([id, label]) => `<button type="button" class="mp-chip-btn${l.format === id ? ' active' : ''}" data-mp-lobby-format="${id}" aria-pressed="${l.format === id}">${label}</button>`).join('')}${button('mp-chip-btn mpl-refresh', 'data-mp-lobby-retry', 'Aggiorna')}</span>`, body: `${list}<p class="mp-note">Gli altri vedono il tuo nome pubblico e le regole che hai scelto. Se nascondi la presenza dalla Privacy compari come «Giocatore riservato».</p>` })}
  <section class="mpl-ways" aria-label="Crea la tua ricerca"><article><h2>Partita completa</h2><p>Tutte le pagine della carriera, da soli o in squadra. Sette giorni per ogni settimana di gioco, oppure in diretta.</p>${button('primary-button', `data-mc-new="${all ? 'partito' : l.game}"`, 'Crea una partita')}</article><article><h2>Duello rapido</h2><p>Una sola plancia, uno contro uno: poche decisioni a settimana.</p>${button('secondary-button', `data-mp-new="" data-mp-game="${all ? 'partito' : l.game}"`, 'Cerca un duello')}</article></section>`;
}
