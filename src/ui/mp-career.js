// THE MULTIPLAYER CAREERS in the pages of the mode: the choice of a match, its rules, the creator of the character (the one of the career), the room that waits for its players, the matches in progress, the
// invitations, the ladders, the matches one may watch. Once a match runs it is played inside the career (core/match-guest.js).
import { mpCall } from '../core/mp-client.js?v=20261228-2';
import { enterMatch } from '../core/match-guest.js?v=20261228-2';
import { MODE_PRODUCTS, modeOfScenario } from '../data/mode-access.js?v=20261228-2';
import { FORMATS, GAMES, LENGTHS, MATCH_DAYS, MATCH_GAMES, MATCH_PLACE, MATCH_START, SCENARIOS, TURN_DAYS } from '../data/match-rules.js?v=20261228-2';
import { answer, clockText, dashboard, face, historyChart, matchStyle, modeText, submitted, tickClocks } from './mp-career-view.js?v=20261228-2';
import { group, S } from './mp-state.js?v=20261228-2';
import { boardHtml, setBoard } from './mp-board.js?v=20261228-2';
import { playerFace } from './mp-shell.js?v=20261228-2';
import { badge, card, empty, esc, kpiStrip, num, sectionHero, table } from './sections-kit.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
const KEEP = 'politicando.mp.person.v1';
export const C = { data: null, at: 0, form: null, room: null, code: '', preview: null, ladder: null, ladderId: '', ladderScope: 'season', stats: null, error: '', busy: '', ui: { tab: 'confronto', metric: 's', error: '' }, watch: false };
// where the page goes back to: the lobby of the mode when the player came from there
const before = () => (S.lobby?.data ? 'lobby' : 'home');
let redraw = () => {}; let go = () => {}; let timer = null;
export const connect = ({ draw, show }) => { redraw = draw; go = show; return matchStyle(); };
const person = () => { try { return JSON.parse(localStorage.getItem(KEEP) ?? 'null'); } catch { return null; } };
const button = (kind, attrs, label, off = false) => `<button type="button" class="${kind}" ${attrs}${off ? ' disabled' : ''}>${label}</button>`;
// A scenario that is a mode of its own is closed without its right: the server says which rights the account has (GET /careers), and it checks them again whatever this page shows. Until it answers, the scenario stays closed.
const lockOf = scenario => { const mode = modeOfScenario(scenario); return mode && !C.data?.modes?.[mode] ? MODE_PRODUCTS.find(item => item.id === mode) : null; };
const lockBadge = () => `<span class="mc-lock">${glyph('lock', 14)}Da sbloccare</span>`;
const lockNote = scenario => { const lock = lockOf(scenario); return lock ? `<p class="mc-note is-locked">${glyph('lock', 16)}<span>Serve la modalità «${esc(lock.title)}», e serve a ogni giocatore: un invito non la sblocca.</span></p>` : ''; };
const note = () => (C.error ? `<p class="mp-error" role="alert"><span>${esc(C.error)}</span></p>` : '');
export async function load(force = false) { if (!force && C.data && Date.now() - C.at < 8000) return; C.data = await mpCall('GET', '/careers'); C.at = Date.now(); }
const ladderRow = r => ({ position: r.position, name: r.name, reserved: r.name === 'Giocatore riservato', me: r.me, score: r.rating, played: r.played, note: `${r.won} vinte, ${r.lost} perse${r.best ? `, migliore ${r.best}` : ''}` });
export async function loadLadder(id = C.ladderId, scope = C.ladderScope) {
  const ask = (ladder, more = '') => mpCall('GET', `/careers/ladders?scope=${scope}${ladder ? `&ladder=${encodeURIComponent(ladder)}` : ''}${more}`), page = l => ({ rows: l.rows.map(ladderRow), total: l.total ?? l.rows.length, own: l.own ? ladderRow(l.own) : null });
  const [ladder, mine] = await Promise.all([ask(id), mpCall('GET', '/careers/stats').catch(() => null)]); C.ladder = ladder; C.ladderId = ladder.ladder; C.ladderScope = scope; C.stats = mine?.careers ?? C.stats ?? null;
  setBoard('complete', { key: `${scope}:${ladder.ladder}`, first: page(ladder), unit: 'rating', face: (row, how) => (row.reserved ? '<span class="mp-mono is-nobody" style="--s:32px" aria-hidden="true">–</span>' : playerFace(row.name, 32, how)), fetchPage: async (from, limit) => page(await ask(ladder.ladder, `&from=${from}&limit=${limit}`)) });
}

// ---------- on the page «Gioca» ----------
// the invitations and the matches in progress; the two modes are drawn by the page (ui/mp-social.js hubPage)
export function entry() {
  const rooms = (C.data?.rooms ?? []).filter(item => ['running', 'lobby'].includes(item.status)), invites = C.data?.invites ?? [];
  return `${invites.length ? `<div class="mc-list">${invites.map(inviteRow).join('')}</div>` : ''}${rooms.length ? `<div class="mc-list">${[...rooms].sort((a, b) => Number(b.toPlay) - Number(a.toPlay)).slice(0, 3).map(row).join('')}</div>` : ''}`;
}
const people = room => { const names = team => room.seats.filter(item => item.team === team).map(item => esc(item.name)).join(' e ') || 'un posto libero'; return `<span data-no-translate>${names(1)}</span> contro <span data-no-translate>${names(2)}</span>`; };
function state(room) {
  if (room.status === 'lobby') return ['In attesa di giocatori', 'warn'];
  if (room.status === 'running') return room.toPlay ? ['Tocca a te', 'good'] : ['In attesa degli altri', 'neutral'];
  if (room.status !== 'finished') return ['Scaduta', 'neutral'];
  return room.result?.winner === null ? ['Parità', 'neutral'] : room.team ? (room.result.winner === room.team ? ['Vittoria', 'good'] : ['Sconfitta', 'bad']) : ['Conclusa', 'neutral'];
}
function row(room) {
  const [label, tone] = state(room), mine = room.seats.find(item => item.seat === room.seat), left = room.status !== 'running' ? '' : room.turnDue ? `il tuo turno scade fra ${clockText(Date.parse(room.turnDue) - Date.now())}` : room.deadline ? `scade fra ${clockText(Date.parse(room.deadline) - Date.now())}` : '';
  return `<article data-mc-room-row="${room.id}">${face(mine ?? room.seats[0], 44)}<div><strong>${people(room)}</strong><small>${esc(modeText(room.config))}</small><small>${[mine && room.status === 'running' ? `Settimana ${Math.min(mine.week, room.config.weeks)} di ${room.config.weeks}` : '', room.status !== 'lobby' && mine ? `${mine.score} punti` : '', left].filter(Boolean).join(' · ')}</small></div>${badge(label, tone)}<span class="mc-actions">${room.status === 'running' ? button('primary-button', `data-mc-enter="${room.id}"`, 'Gioca') : button('secondary-button', `data-mc-room="${room.id}"`, room.status === 'lobby' ? 'Apri la stanza' : 'Rivedi')}</span></article>`;
}
const inviteRow = room => `<article>${face(room.seats[0], 44)}<div><strong><span data-no-translate>${esc(room.from)}</span> ti invita</strong><small>${esc(modeText(room.config))}</small>${room.substitute ? '<small>Prendi il posto di chi ha lasciato, con la carriera com’è</small>' : ''}${lockNote(room.config.scenario)}</div><span class="mc-actions">${button(lockOf(room.config.scenario) ? 'secondary-button' : 'primary-button cta-main', `data-mc-accept="${room.id}"${room.substitute ? ' data-substitute' : ''}`, lockOf(room.config.scenario) ? 'Leggi le regole' : 'Accetta', Boolean(room.substitute && lockOf(room.config.scenario)))}</span></article>`;
const openRow = room => `<article>${face(room.seats[0], 44)}<div><strong data-no-translate>${esc(room.seats.map(item => item.name).join(', '))}</strong><small>${esc(modeText(room.config))}</small><small>${room.places - room.seats.length} ${room.places - room.seats.length === 1 ? 'posto libero' : 'posti liberi'}</small>${lockNote(room.config.scenario)}</div><span class="mc-actions">${button('secondary-button', `data-mc-join="${room.id}"`, lockOf(room.config.scenario) ? 'Leggi le regole' : 'Unisciti')}</span></article>`;
const watchRow = room => `<article>${face(room.seats[0], 44)}<div><strong>${people(room)}</strong><small>${esc(modeText(room.config))}</small></div><span class="mc-actions">${button('ghost-button', `data-mc-watch="${room.id}"`, 'Guarda')}</span></article>`;

// ---------- my matches ----------
export function gamesBlock() {
  const rooms = C.data?.rooms ?? [], open = rooms.filter(item => ['running', 'lobby'].includes(item.status)), over = rooms.filter(item => item.status === 'finished'), won = over.filter(item => item.team && item.result?.winner === item.team).length, played = over.filter(item => item.result?.winner !== null && item.team), due = item => item.turnDue ?? item.deadline, soon = open.filter(due).sort((a, b) => due(a).localeCompare(due(b)))[0];
  let streak = 0; for (const item of over) { if (item.result?.winner === item.team) streak++; else break; }
  return `${card({ title: 'Partite complete', body: `${kpiStrip([{ label: 'Tocca a te', value: String(open.filter(item => item.toPlay).length) }, { label: 'In corso', value: String(open.length) }, { label: 'Prossima scadenza', value: soon ? clockText(Date.parse(due(soon)) - Date.now()) : '—' }, { label: 'Concluse', value: String(over.length) }, { label: 'Vittorie', value: played.length ? `${num(won / played.length * 100, 0)}%` : '—', note: played.length ? `${won} su ${played.length}` : '' }, { label: 'Vittorie di fila', value: String(streak) }], { label: 'Le tue partite complete' })}${open.length ? `<div class="mc-list">${open.map(row).join('')}</div>` : empty('Nessuna partita completa aperta.', button('primary-button', 'data-mc-new="partito"', 'Comincia una partita'))}` })}${over.length ? group({ id: 'mc-over', title: 'Partite complete concluse', note: `${over.length} ${over.length === 1 ? 'risultato' : 'risultati'}`, body: `<div class="mc-list">${over.map(row).join('')}</div>` }) : ''}`;
}
export function invitesBlock() {
  const d = C.data ?? {};
  return `${note()}${card({ title: 'Entra con un codice in una partita completa', body: `<form class="mc-write" data-mc-hub="code"><input type="text" name="code" maxlength="12" autocomplete="off" autocapitalize="characters" value="${esc(C.code)}" placeholder="ABCD-EFGH" aria-label="Codice della partita" /><button type="submit" class="primary-button">Leggi le regole</button></form>` })}${card({ title: 'Inviti a una partita completa', body: d.invites?.length ? `<div class="mc-list">${d.invites.map(inviteRow).join('')}</div>` : empty('Nessun invito in attesa.') })}${group({ id: 'mc-open', title: 'Partite aperte a tutti', note: d.open?.length ? `${d.open.length} da completare` : 'Nessuna in questo momento', open: Boolean(d.open?.length), body: d.open?.length ? `<div class="mc-list">${d.open.map(openRow).join('')}</div>` : empty('Nessuna partita aperta in questo momento.', button('secondary-button', 'data-mc-new="partito"', 'Aprine una')) })}${group({ id: 'mc-watch', title: 'Partite da guardare', note: d.watch?.length ? `${d.watch.length} in corso` : 'Nessuna in questo momento', body: d.watch?.length ? `<div class="mc-list">${d.watch.map(watchRow).join('')}</div>` : empty('Nessuna partita pubblica in corso.') })}`;
}
// The complete careers in the player's own numbers: they are a book of their own, next to the matches of two.
function mineBlock() {
  const c = C.stats; if (!c?.played) return '';
  return group({ id: 'rk-careers', title: 'Le tue partite complete', note: `${c.won} vinte, ${c.lost} perse`, body: `${kpiStrip([{ label: 'Giocate', value: num(c.played, 0) }, { label: 'Vinte', value: num(c.won, 0) }, { label: 'Perse', value: num(c.lost, 0), note: c.drawn ? `${c.drawn} in parità` : '' }, { label: 'Valide per la classifica', value: num(c.ranked, 0) }, { label: 'Serie di vittorie', value: num(c.bestStreak, 0) }], { label: 'I tuoi numeri nelle partite complete' })}<h4>Per modalità</h4><ul class="mp-list">${c.byMode.map(row => `<li><span><strong>${esc(row.label)}</strong><small>${row.lost} perse${row.drawn ? `, ${row.drawn} in parità` : ''}</small></span><b>${row.won} su ${row.played}</b></li>`).join('')}</ul><h4>Le ultime</h4><ul class="mp-list">${c.recent.map(row => `<li><span><strong>${esc(row.label)}</strong><small>${row.counted ? `${row.delta >= 0 ? '+' : '−'}${Math.abs(row.delta)} rating` : 'non vale per la classifica'}</small></span>${badge(row.drawn ? 'Pareggio' : row.won ? 'Vittoria' : 'Sconfitta', row.drawn ? 'neutral' : row.won ? 'good' : 'bad')}</li>`).join('')}</ul>` });
}
export function laddersBlock() {
  const l = C.ladder; if (!l) return '';
  const m = l.mine, trend = { seats: [{ team: 1, history: l.trend.reduce((list, item) => [...list, { w: list.length + 1, s: list.at(-1).s + item.delta }], [{ w: 1, s: (m?.rating ?? 1000) - l.trend.reduce((sum, item) => sum + item.delta, 0) }]) }] };
  return mineBlock() + group({ id: 'rk-ladders', title: 'Classifiche delle partite complete', note: m?.position ? `Sei ${m.position}° in «${esc(l.ladders.find(item => item.id === l.ladder)?.label ?? '')}»` : 'Una per modalità, formato e squadra', body: `<div class="mc-ladder-pick"><label class="mc-field"><span>Periodo</span><select data-mc-ladder-scope><option value="season"${C.ladderScope === 'season' ? ' selected' : ''}>Stagione</option><option value="world"${C.ladderScope === 'world' ? ' selected' : ''}>Mondiale, non si azzera</option></select></label><label class="mc-field"><span>Classifica</span><select data-mc-ladder>${l.ladders.map(item => `<option value="${esc(item.id)}"${item.id === l.ladder ? ' selected' : ''}>${esc(item.label)}${item.players ? ` (${item.players})` : ''}</option>`).join('')}</select></label></div>${kpiStrip([{ label: 'La tua posizione', value: m?.position ? `${m.position}ª` : '—' }, { label: 'Rating', value: m ? String(m.rating) : '—' }, { label: 'Partite', value: String(m?.played ?? 0) }, { label: 'Vittorie', value: m?.played ? `${num(m.won / m.played * 100, 0)}%` : '—' }, { label: 'Punteggio migliore', value: m?.best ? String(m.best) : '—' }], { label: 'I tuoi numeri' })}${l.trend.length > 1 ? `<h4>Le tue ultime partite</h4>${historyChart(trend, 's', { height: 120 })}` : ''}${l.rows.length ? boardHtml('complete', { label: `Classifica ${l.label}`, outside: m ? '' : 'Non sei ancora in questa classifica: basta una partita classificata.' }) : empty(C.ladderScope === 'world' ? 'Nessuna partita classificata: la prima apre la classifica.' : 'Nessuna partita classificata in questa stagione: la prima apre la classifica.')}<p class="mc-note">Ogni modalità, formato e squadra ha la sua classifica: i punti di regole diverse non si mescolano. Le partite contro il computer e quelle amichevoli non contano.</p>` });
}

// ---------- the rules of a new match ----------
export function newForm(game = 'partito') { C.error = ''; C.form = { game: MATCH_GAMES.includes(game) ? game : 'partito', scenario: 'repubblica', format: 'async', weeks: 26, teamSize: 1, ranked: true, watch: true, opponent: 'quick', friend: '' }; if (!C.data?.modes) load(true).then(() => redraw()).catch(() => null); go('career-new'); }
const pick = (name, items, value, off = () => false, lock = () => null) => `<div class="mc-options" role="group">${items.map(([id, label, text]) => `<button type="button" class="mc-option${String(value) === String(id) ? ' is-on' : ''}${lock(id) ? ' is-locked' : ''}" data-mc-set="${name}" data-value="${esc(id)}" aria-pressed="${String(value) === String(id)}"${lock(id) ? ' aria-disabled="true"' : off(id) ? ' disabled' : ''}><strong>${esc(label)}</strong>${lock(id) ? lockBadge() : ''}${text ? `<small>${esc(text)}</small>` : ''}</button>`).join('')}</div>`;
const lengthLabel = (f, item) => [item.weeks, `${item.weeks} settimane`, f === 'live' ? `${item.seconds} secondi l’una, ${Math.round((item.weeks * item.seconds + 60) / 60)} minuti al massimo` : `fino a ${TURN_DAYS} giorni per ognuna`];
export function newPage() {
  const f = C.form, p = person(), usable = p && p.scenario === 'repubblica' && ['existing', 'new'].includes(p.draft?.partyMode);
  const section = (title, body, text = '') => `<section class="mc-step"><h3>${title}</h3>${text ? `<p class="mc-note">${text}</p>` : ''}${body}</section>`;
  const part = (id, title, note, body, text = '') => group({ id: `new-${id}`, title, note: esc(note), body: `${text ? `<p class="mc-note">${text}</p>` : ''}${body}` });
  return `<div class="mc-root">${sectionHero({ kicker: 'MULTIPLAYER', title: 'Le regole della partita', lead: 'Valgono per tutti i giocatori. Poi crei il personaggio, come in una carriera.', icon: 'target', actions: button('ghost-button', 'data-mc-back', 'Annulla') })}${note()}
  ${section('Modalità', pick('game', MATCH_GAMES.map(id => [id, GAMES[id].label, GAMES[id].goal]), f.game), 'Scenario Classica realistica, uguale per tutti.')}
  ${section('Contro chi', pick('opponent', [['quick', 'Chi vuole le stesse regole', 'Entri nella prima partita uguale, o ne apri una'], ['private', 'Chi ha il codice', 'Ti diamo un codice da inviare'], ['friend', 'Un amico', 'Riceve l’invito nel gioco'], ['computer', 'Il computer', 'Per allenarti, fuori classifica']], f.opponent) + (f.opponent === 'friend' ? `<label class="mc-field"><span>Nome pubblico dell’amico</span><input type="text" data-mc-friend maxlength="40" autocomplete="off" value="${esc(f.friend)}" /></label>` : ''))}
  ${part('same', 'Uguale per tutti', 'Consiglio comunale, stesso comune, stesse risorse', `<div class="mc-fixed"><ul>${[['pin', 'Si parte dal Consiglio comunale'], ['dome', 'Il comune lo estrae il server: lo stesso per ogni giocatore'], ['scales', 'Stesse risorse, stessa data, stessi obiettivi e stesso peso dei partiti']].map(([icon, text]) => `<li>${glyph(icon, 18)}<span>${text}</span></li>`).join('')}</ul></div>`)}
  ${part('time', 'Con quali tempi', `${FORMATS[f.format].label}, ${f.weeks} settimane${f.format === 'live' ? '' : `: fino a ${TURN_DAYS} giorni per ognuna, ${MATCH_DAYS} giorni in tutto`}`, pick('format', Object.values(FORMATS).map(x => [x.id, x.label, x.text]), f.format) + pick('weeks', LENGTHS[f.format].map(item => lengthLabel(f.format, item)), f.weeks), f.format === 'live' ? 'Una partita live comincia quando si aprono le candidature per le politiche: campagna, voto e insediamento stanno tutti nella partita. La settimana si chiude da sola allo scadere, anche se qualcuno non c’è.' : `Hai fino a ${TURN_DAYS} giorni per ogni settimana di gioco, poi la chiude lo staff. Chi finisce prima non blocca nessuno. La partita si conclude comunque entro ${MATCH_DAYS} giorni, pause comprese.`)}
  ${part('size', 'In quanti', `${f.teamSize} contro ${f.teamSize}`, pick('teamSize', [[1, '1 contro 1'], [2, '2 contro 2', 'Guida politica e organizzazione'], [3, '3 contro 3', 'Anche un responsabile delle istituzioni']], f.teamSize))}
  ${f.opponent === 'computer' ? '' : part('more', 'Classifica e spettatori', [f.ranked ? 'Vale per la classifica' : 'Amichevole', f.watch ? 'si può guardare' : 'non si può guardare'].join(', '), `<label class="mp-check"><input type="checkbox" data-mc-flag="ranked"${f.ranked ? ' checked' : ''} /> Partita classificata</label><label class="mp-check"><input type="checkbox" data-mc-flag="watch"${f.watch ? ' checked' : ''} /> Altri giocatori possono guardare i dati pubblici</label>`)}
  <div class="mc-foot">${usable ? button('primary-button', 'data-mc-create="same"', `Gioca con ${esc(p.draft.firstName)} ${esc(p.draft.lastName)}`, Boolean(C.busy)) : ''}${button(usable ? 'secondary-button' : 'primary-button', 'data-mc-create="new"', usable ? 'Crea un altro personaggio' : 'Crea il personaggio', Boolean(C.busy))}</div></div>`;
}
// The creator of the career, with the choices the match has already made.
function creator(config, done) {
  const then = Object.assign(draft => done(draft), { place: config.place ?? null });
  const republic = config.scenario === 'repubblica', saved = person()?.draft, before = saved, place = then.place ?? null;
  const preset = { gameMode: 'realistica', step: 1, ...(republic ? { modeFamily: 'classica', family: 'classica', scenario: null, initialLevel: MATCH_START } : { modeFamily: 'alternativa', family: 'alternativa', scenario: config.scenario }), ...(before ? { firstName: before.firstName, lastName: before.lastName, birthDate: before.birthDate, gender: before.gender, avatar: before.avatar, previousProfession: before.previousProfession, ...(['existing', 'new'].includes(before.partyMode) ? Object.fromEntries(Object.entries(before).filter(([key]) => key.startsWith('party'))) : { partyMode: 'existing', partyId: '' }) } : { partyMode: 'existing', partyId: '' }), ...(place ?? MATCH_PLACE) };
  dispatchEvent(new CustomEvent('politicando:match-wizard', { detail: { preset, place, cancel: () => redraw(), done: async draft => { await then(draft); try { localStorage.setItem(KEEP, JSON.stringify({ scenario: config.scenario, initialLevel: draft.initialLevel, draft })); } catch { /* the character is not kept */ } } } }));
}
const configOf = f => ({ game: f.game, scenario: f.scenario, format: f.format, weeks: Number(f.weeks), teamSize: Number(f.teamSize), ranked: f.ranked, watch: f.watch });
async function afterEntry(room) { C.at = 0; if (room.status === 'running') { enterMatch(room.id); return; } C.room = room; C.watch = false; go('career-room'); }
async function create(draft) {
  const f = C.form, body = { config: configOf(f), draft, ...(f.opponent === 'friend' && f.friend.trim() ? { invite: [f.friend.trim()] } : {}), ...(f.opponent === 'computer' ? { computer: true } : {}) };
  await afterEntry((await mpCall('POST', f.opponent === 'quick' ? '/careers/quick' : '/careers', body, { timeout: 40000 })).room);
}
async function join(target, config, draft) { await afterEntry((await mpCall('POST', '/careers/join', { ...target, draft }, { timeout: 40000 })).room); }

// ---------- the room ----------
export function previewPage() {
  const { room } = C.preview;
  return `<div class="mc-root">${sectionHero({ kicker: 'MULTIPLAYER', title: 'Leggi le regole prima di entrare', lead: modeText(room.config), icon: 'target', actions: button('ghost-button', 'data-mc-back', 'Annulla') })}${note()}${card({ title: 'Chi c’è già', body: `<div class="mc-list">${room.seats.map(seat => `<article>${face(seat, 44)}<div><strong data-no-translate>${esc(seat.name)}</strong><small>${seat.team === 1 ? 'Prima squadra' : 'Seconda squadra'}</small></div></article>`).join('')}</div><p class="mc-note">${esc(GAMES[room.config.game].text)} ${esc(SCENARIOS[room.config.scenario].win)}</p>${room.config.place ? `<p class="mc-note">Si gioca nel comune di ${esc(room.config.place.municipality)}, uguale per tutti come le risorse, il peso dei partiti e il calendario.</p>` : ''}${room.locked ? lockNote(room.config.scenario) : ''}` })}<div class="mc-foot">${button('primary-button', 'data-mc-enter-preview', 'Crea il personaggio ed entra', Boolean(C.busy) || Boolean(room.locked))}</div></div>`;
}
export function roomPage() {
  const room = C.room; if (!room) return '';
  if (C.watch || room.status !== 'lobby') { C.ui.actions = `${room.status === 'running' && room.mine ? button('primary-button', `data-mc-enter="${room.id}"`, 'Gioca') : ''}${button('ghost-button', 'data-mc-back', C.watch ? 'Smetti di guardare' : 'Torna alle partite')}`; return dashboard(room, C.ui, Date.now()); }
  const free = room.places - room.seats.length;
  return `<div class="mc-root">${sectionHero({ kicker: 'MULTIPLAYER', title: 'La stanza della partita', lead: modeText(room.config), icon: 'target', actions: button('ghost-button', 'data-mc-back', 'Torna alle partite') })}${note()}
  ${room.code ? card({ title: 'Il codice da inviare', body: `<div class="mc-code"><strong data-no-translate>${esc(room.code)}</strong>${button('secondary-button', `data-mc-copy="${esc(room.code)}"`, C.copied ? 'Copiato' : 'Copia')}</div>` }) : ''}
  ${card({ title: free ? `${free === 1 ? 'Manca un giocatore' : `Mancano ${free} giocatori`}` : 'Ci siete tutti', body: `<div class="mc-list">${room.seats.map(seat => `<article>${face(seat, 44)}<div><strong data-no-translate>${esc(seat.name)}</strong><small>${seat.team === 1 ? 'Prima squadra' : 'Seconda squadra'}</small></div>${badge(seat.ready ? 'Pronto' : 'Sta scegliendo', seat.ready ? 'good' : 'warn')}</article>`).join('')}</div><form class="mc-write" data-mc-hub="invite"><input type="text" name="name" maxlength="40" autocomplete="off" placeholder="Invita un giocatore con il suo nome" aria-label="Nome del giocatore da invitare" /><button type="submit" class="secondary-button">Invita</button></form>${room.config.place ? `<p class="mc-note">Si gioca nel comune di ${esc(room.config.place.municipality)}, uguale per tutti.</p>` : ''}<p class="mc-note">La partita comincia da sola appena i posti sono pieni. Puoi chiudere il gioco: ti avvisiamo.</p>` })}
  <div class="mc-foot">${button('ghost-button danger', `data-mc-quit="${room.id}"`, room.owner ? 'Chiudi la stanza' : 'Lascia la stanza')}</div></div>`;
}
// the tie of a cup: whoever is in the line-up reads the rules and brings a character; whoever is already in finds the room
export async function openTie(id) { try { await openRoom(id); } catch { C.preview = { target: { room: id }, room: (await mpCall('POST', '/careers/join', { room: id, preview: true })).preview }; go('career-preview'); } }
export async function openRoom(id, { watch = false } = {}) { C.watch = watch; C.ui = { tab: 'confronto', metric: 's', error: '' }; C.room = (await mpCall('GET', `/careers/${id}${watch ? '/watch' : ''}`, null, { fresh: true })).room; go('career-room'); follow(); }
function follow() {
  clearTimeout(timer); const id = C.room?.id;
  timer = setTimeout(async () => { if (!C.room || C.room.id !== id || !document.querySelector('.mc-root')) return; try { const { room } = await mpCall('GET', `/careers/${id}${C.watch ? '/watch' : ''}`, null, { fresh: true }); if (C.room?.id !== id) return; const started = C.room.status === 'lobby' && room.status === 'running'; C.room = room; if (started && !C.watch) return enterMatch(id); redraw(); } catch { /* the next turn tries again */ } follow(); }, C.room.status === 'lobby' ? 5000 : C.watch && C.room.config.format === 'live' ? 5000 : 20000);
}

// ---------- the answers ----------
const SEL = '[data-mc-new],[data-mc-set],[data-mc-back],[data-mc-create],[data-mc-enter],[data-mc-room],[data-mc-accept],[data-mc-join],[data-mc-watch],[data-mc-copy],[data-mc-quit],[data-mc-enter-preview]';
export async function click(event) {
  const el = event.target.closest(SEL);
  if (!el) { const room = C.room; return room && event.target.closest('.mc-root') ? answer(event, room, C.ui, async (name, body) => { const out = await mpCall('POST', `/careers/${room.id}/${name}`, body ?? {}); if (out.room) C.room = out.room; }, redraw) : false; }
  const d = el.dataset; C.error = '';
  try {
    if (d.mcNew) newForm(d.mcNew);
    else if (d.mcSet) { const f = C.form; f[d.mcSet] = d.value; if (d.mcSet === 'format') f.weeks = LENGTHS[f.format][0].weeks; redraw(); }
    else if (d.mcBack !== undefined) { const watching = C.watch && C.room; if (watching) mpCall('POST', `/careers/${C.room.id}/watch`, {}).catch(() => {}); C.room = null; C.preview = null; C.watch = false; clearTimeout(timer); await load(true); go(watching ? 'invites' : before()); }
    else if (d.mcEnter) enterMatch(d.mcEnter);
    else if (d.mcRoom) await openRoom(d.mcRoom); else if (d.mcWatch) await openRoom(d.mcWatch, { watch: true });
    else if (d.mcAccept || d.mcJoin) { const id = d.mcAccept ?? d.mcJoin; if (d.substitute !== undefined) await afterEntry((await mpCall('POST', '/careers/join', { room: id }, { timeout: 40000 })).room); else { C.preview = { target: { room: id }, room: (await mpCall('POST', '/careers/join', { room: id, preview: true })).preview }; go('career-preview'); } }
    else if (d.mcEnterPreview !== undefined) { const { target, room } = C.preview; creator(room.config, draft => join(target, room.config, draft)); }
    else if (d.mcCreate) { const config = configOf(C.form); if (d.mcCreate === 'same') { C.busy = 'create'; redraw(); try { await create(person().draft); } finally { C.busy = ''; } } else creator(config, create); }
    else if (d.mcCopy) { await navigator.clipboard?.writeText(d.mcCopy); C.copied = true; redraw(); setTimeout(() => { C.copied = false; }, 2500); }
    else if (d.mcQuit) { await mpCall('POST', `/careers/${d.mcQuit}/leave`, {}); C.room = null; await load(true); go(before()); }
  } catch (error) { C.error = error.message; redraw(); }
  return true;
}
export async function submit(event) {
  const form = event.target.closest('[data-mc-hub]');
  if (!form) return C.room && event.target.closest('[data-mc-form]') ? submitted(event, C.ui, async (name, body) => { C.room = (await mpCall('POST', `/careers/${C.room.id}/${name}`, body)).room; }, redraw) : false;
  event.preventDefault(); C.error = ''; const data = new FormData(form);
  try {
    if (form.dataset.mcHub === 'code') { C.code = String(data.get('code') ?? ''); C.preview = { target: { code: C.code }, room: (await mpCall('POST', '/careers/join', { code: C.code, preview: true })).preview }; go('career-preview'); }
    else { C.room = (await mpCall('POST', `/careers/${C.room.id}/invite`, { name: String(data.get('name') ?? '').trim() })).room; redraw(); }
  } catch (error) { C.error = error.message; redraw(); }
  return true;
}
export async function change(event) {
  const el = event.target;
  if (el.matches('[data-mc-flag]')) { C.form[el.dataset.mcFlag] = el.checked; redraw(); return true; }
  if (el.matches('[data-mc-friend]')) { C.form.friend = el.value; return true; }
  if (el.matches('[data-mc-ladder-scope]')) { await loadLadder(C.ladderId, el.value); redraw(); return true; }
  if (el.matches('[data-mc-ladder]')) { await loadLadder(el.value); redraw(); return true; }
  return false;
}
export const tick = root => tickClocks(root, Date.now());
