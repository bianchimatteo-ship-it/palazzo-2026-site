// CLUBS AND TEAM CUPS in the pages of the Multiplayer: the club of the player (members, roles, messages, results), the clubs one may enter, the ladder of the clubs, the cups with their bracket. Real data only (worker-mp-clubs.js).
import { mpCall } from '../core/mp-client.js?v=20261225-6';
import { GAMES, MATCH_GAMES, LENGTHS } from '../data/match-rules.js?v=20261225-6';
import { modeText } from './mp-career-view.js?v=20261225-6';
import { badge, card, empty, esc, kpiStrip, num, sectionHero, table } from './sections-kit.js?v=20261225-6';
const K = { data: null, cups: null, error: '', form: null, open: null, lineup: [], sent: '' };
let redraw = () => {}, room = () => {};
export const connectClubs = ({ draw, openRoom }) => { redraw = draw; room = openRoom; };
const button = (kind, attrs, label) => `<button type="button" class="${kind}" ${attrs}>${label}</button>`;
const mark = c => `<span class="mc-club" data-club-color="${esc(c.color)}" data-no-translate>${esc(c.abbr)}</span>`;
const ROLE = { capitano: ['Capitano', 'good'], vice: ['Vice', 'accent'], membro: ['Membro', 'neutral'] };
export async function loadClubs() { const [a, b] = await Promise.all([mpCall('GET', '/clubs', null, { fresh: true }), mpCall('GET', '/cups', null, { fresh: true })]); K.data = a; K.cups = b.cups; }
export const paintClubs = root => { for (const el of root.querySelectorAll('[data-club-color]')) el.style.setProperty('--club', el.dataset.clubColor); };
const note = () => (K.error ? `<p class="mp-error" role="alert"><span>${esc(K.error)}</span></p>` : '');
const fields = c => `<label class="mc-field"><span>Nome</span><input type="text" name="name" minlength="3" maxlength="32" required value="${esc(c?.name ?? '')}" /></label><label class="mc-field"><span>Sigla</span><input type="text" name="abbr" minlength="2" maxlength="4" required value="${esc(c?.abbr ?? '')}" /></label><label class="mc-field"><span>Colore</span><input type="color" name="color" value="${esc(c?.color ?? '#3d78c9')}" /></label><label class="mc-field"><span>Motto</span><input type="text" name="motto" maxlength="90" value="${esc(c?.motto ?? '')}" /></label><label class="mp-check"><input type="checkbox" name="open"${c?.open ? ' checked' : ''} /> Chiunque può entrare senza invito</label>`;
function own(c) {
  const lead = ['capitano', 'vice'].includes(c.role), captain = c.role === 'capitano';
  const member = m => `<article><div><strong data-no-translate>${esc(m.name)}</strong></div>${badge(...ROLE[m.role])}${m.me || !lead ? '' : `<span class="mc-actions">${captain ? button('ghost-button', `data-cl-member="${esc(m.name)}" data-act="${m.role === 'vice' ? 'membro' : 'vice'}"`, m.role === 'vice' ? 'Togli l’incarico' : 'Nomina vice') + (m.role === 'vice' ? button('ghost-button', `data-cl-member="${esc(m.name)}" data-act="capitano"`, 'Passa la guida') : '') : ''}${m.role === 'capitano' ? '' : button('ghost-button danger', `data-cl-member="${esc(m.name)}" data-act="togli"`, 'Togli dal club')}</span>`}</article>`;
  return `${card({ title: 'Il tuo club', body: `<div class="mc-club-head">${mark(c)}<div><strong data-no-translate>${esc(c.name)}</strong>${c.motto ? `<p data-no-translate>${esc(c.motto)}</p>` : ''}</div></div>${kpiStrip([{ label: 'Rating', value: c.rating ? String(c.rating.rating) : '—' }, { label: 'Sfide', value: String(c.rating?.played ?? 0) }, { label: 'Vittorie', value: c.rating?.played ? `${num(c.rating.won / c.rating.played * 100, 0)}%` : '—' }, { label: 'Membri', value: `${c.members.length} su ${K.data.limits.members}` }], { label: 'I numeri del club' })}${c.code ? `<div class="mc-code"><strong data-no-translate>${esc(c.code)}</strong><span class="mc-note">Il codice per entrare nel club</span></div>` : ''}` })}
  ${card({ title: 'Membri', body: `<div class="mc-list">${c.members.map(member).join('')}</div>${lead ? `<form class="mc-write" data-cl-form="invite"><input type="text" name="name" maxlength="40" autocomplete="off" required placeholder="Invita un giocatore con il suo nome" aria-label="Nome del giocatore da invitare" /><button type="submit" class="secondary-button">Invita</button></form>${K.sent ? `<p class="mc-note" role="status">${esc(K.sent)}</p>` : ''}` : ''}` })}
  ${card({ title: 'Messaggi del club', body: `${c.messages.length ? `<div class="mc-talk">${c.messages.map(m => `<p class="${m.mine ? 'is-mine' : ''}"><small data-no-translate>${esc(m.name)}</small><span data-no-translate>${esc(m.text)}</span></p>`).join('')}</div>` : empty('Nessun messaggio ancora.')}<form class="mc-write" data-cl-form="say"><input type="text" name="text" maxlength="400" autocomplete="off" required placeholder="Scrivi al club" aria-label="Messaggio al club" /><button type="submit" class="secondary-button">Invia</button></form>` })}
  ${c.matches.length ? card({ title: 'Le ultime sfide fra club', body: table(['Data', 'Classifica', 'Punti'], c.matches.map(m => [new Date(m.at).toLocaleDateString(), esc(m.ladder), `${m.delta > 0 ? '+' : ''}${m.delta}`])) }) : ''}
  ${captain ? card({ title: 'Dati del club', body: `<form class="mc-form" data-cl-form="update">${fields(c)}<button type="submit" class="secondary-button">Salva i dati</button></form>` }) : ''}
  <div class="mc-actions">${button('ghost-button danger', 'data-cl-leave', K.leaving ? 'Conferma: lascia il club' : 'Lascia il club')}</div>`;
}
const outside = d => `${d.invites.length ? card({ title: 'Inviti dai club', body: `<div class="mc-list">${d.invites.map(c => `<article>${mark(c)}<div><strong data-no-translate>${esc(c.name)}</strong><small data-no-translate>${esc(c.motto)}</small></div><span class="mc-actions">${button('primary-button', `data-cl-join="${c.id}"`, 'Unisciti')}${button('ghost-button', `data-cl-refuse="${c.id}"`, 'Rifiuta')}</span></article>`).join('')}</div>` }) : ''}${card({ title: 'Fonda un club', body: `<form class="mc-form" data-cl-form="create">${fields()}<button type="submit" class="primary-button">Fonda il club</button></form>` })}${card({ title: 'Entra con il codice di un club', body: '<form class="mc-write" data-cl-form="join"><input type="text" name="code" maxlength="12" autocomplete="off" autocapitalize="characters" required placeholder="ABCD-EFGH" aria-label="Codice del club" /><button type="submit" class="secondary-button">Unisciti</button></form>' })}`;
const boardOf = (list, me) => (list.length ? table(['', 'Club', 'Classifica', 'Rating', 'Sfide', 'Vinte', 'Perse'], list.map((x, i) => [String(i + 1), `${mark(x)} <span data-no-translate>${esc(x.name)}</span>${x.me && me ? ' (il tuo)' : ''}`, esc(x.ladder), String(x.rating), String(x.played), String(x.won), String(x.lost)])) : empty('Nessuna sfida fra club in questa stagione: la prima apre la classifica.'));
export function clubsPage() {
  const d = K.data;
  return `<div class="mc-root" data-cl-root>${sectionHero({ kicker: 'MULTIPLAYER', title: 'Club', lead: 'Un gruppo stabile di giocatori: sfide 2 contro 2 e 3 contro 3, coppe a squadre e una classifica propria.', icon: 'bridge' })}${note()}${!d ? '<div class="mp-sk-row" aria-busy="true"></div>' : `${d.club ? own(d.club) : outside(d)}${card({ title: 'Classifica dei club', body: boardOf(d.board, d.club) })}${card({ title: 'Club aperti a tutti', body: d.open.length ? `<div class="mc-list">${d.open.map(c => `<article>${mark(c)}<div><strong data-no-translate>${esc(c.name)}</strong><small>${c.members} ${c.members === 1 ? 'membro' : 'membri'}</small></div>${d.club ? '' : `<span class="mc-actions">${button('secondary-button', `data-cl-join="${c.id}"`, 'Unisciti')}</span>`}</article>`).join('')}</div>` : empty('Nessun club aperto in questo momento.') })}`}</div>`;
}
export const clubLadder = () => (K.data ? card({ title: 'Classifica dei club', body: boardOf(K.data.board, K.data.club) }) : '');

// ---------- the cups ----------
const STATUS = { iscrizioni: ['Iscrizioni aperte', 'warn'], 'in-corso': ['In corso', 'good'], conclusa: ['Conclusa', 'neutral'], annullata: ['Annullata', 'neutral'] };
const WHY = { punteggio: 'ai punti', traguardo: 'per il traguardo', ritiro: 'per ritiro', assenza: 'per assenza', spareggio: 'allo spareggio', sorteggio: 'per sorteggio: nessuno si è presentato' };
const picker = size => { const members = K.data?.club?.members ?? []; return `<fieldset class="mc-lineup"><legend>La squadra: scegli ${size} giocatori</legend>${members.map(m => `<label class="mp-check"><input type="checkbox" data-cl-line="${esc(m.name)}"${K.lineup.includes(m.name) ? ' checked' : ''} /> <span data-no-translate>${esc(m.name)}</span></label>`).join('')}</fieldset>`; };
function cupCard(c) {
  const lead = ['capitano', 'vice'].includes(K.data?.club?.role), rounds = [...new Set(c.ties.map(t => t.round))];
  const tie = t => `<li class="${t.status}"><span>${[t.a, t.b].map(x => `<b class="${t.winner === x.id ? 'is-won' : t.winner ? 'is-out' : ''}">${mark(x)} <span data-no-translate>${esc(x.name)}</span></b>`).join('')}</span><small>${t.winner ? WHY[t.why] ?? '' : `da cominciare entro il ${new Date(t.due).toLocaleDateString()}`}</small>${t.status === 'attesa' && [t.a.id, t.b.id].includes(K.data?.club?.id) ? button('secondary-button', `data-cl-tie="${t.room}"`, 'Vai alla sfida') : t.room && t.status !== 'attesa' && !['assenza', 'sorteggio'].includes(t.why) ? button('ghost-button', `data-cl-watch="${t.room}"`, 'Guarda') : ''}</li>`;
  return card({ title: c.name, body: `<div class="mc-actions">${badge(...STATUS[c.status])}<span class="mc-note">${esc(modeText(c.config))}</span></div>${c.winner ? `<p>Vince ${mark(c.winner)} <strong data-no-translate>${esc(c.winner.name)}</strong></p>` : ''}<div class="mc-cup-clubs">${c.clubs.map(x => `<span class="${x.out ? 'is-out' : ''}">${mark(x)} <span data-no-translate>${esc(x.name)}</span></span>`).join('')}${Array.from({ length: Math.max(0, c.size - c.clubs.length) }, () => '<span class="is-free">Posto libero</span>').join('')}</div>${rounds.length ? `<div class="mc-bracket">${rounds.map(r => `<section><h4>${esc(c.ties.find(t => t.round === r).label)}</h4><ol>${c.ties.filter(t => t.round === r).map(tie).join('')}</ol></section>`).join('')}</div>` : ''}${c.status === 'iscrizioni' && lead ? (c.entered ? button('ghost-button', `data-cl-withdraw="${c.id}"`, c.organiser ? 'Annulla la coppa' : 'Ritira il club') : K.open === c.id ? `${picker(c.config.teamSize)}${button('primary-button', `data-cl-enter="${c.id}"`, 'Iscrivi la squadra')}` : button('secondary-button', `data-cl-open="${c.id}"`, 'Iscrivi il tuo club')) : ''}` });
}
export function cupsBlock() {
  if (!K.data) return '';
  const lead = ['capitano', 'vice'].includes(K.data.club?.role), f = K.form ?? { size: 4, teamSize: 2, game: 'partito', weeks: LENGTHS.async[0].weeks };
  const select = (name, label, list) => `<label class="mc-field"><span>${label}</span><select data-cl-cup="${name}">${list.map(([id, text]) => `<option value="${id}"${String(f[name]) === String(id) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  return `<div class="mc-root" data-cl-root>${note()}${K.cups?.map(cupCard).join('') ?? ''}${card({ title: 'Coppe a squadre', body: !K.data.club ? `<p class="mc-note">Le coppe a squadre si giocano fra club, 2 contro 2 o 3 contro 3.</p>${button('secondary-button', 'data-mp-view="clubs"', 'Entra in un club o fondane uno')}` : !lead ? '<p class="mc-note">Il capitano e i vice del club creano le coppe e scelgono le squadre.</p>' : `<form class="mc-form" data-cl-form="cup"><label class="mc-field"><span>Nome della coppa</span><input type="text" name="name" minlength="3" maxlength="50" required /></label>${select('size', 'Club', [[4, '4 club'], [8, '8 club']])}${select('teamSize', 'Squadre', [[2, '2 contro 2'], [3, '3 contro 3']])}${select('game', 'Partita', MATCH_GAMES.map(id => [id, GAMES[id].label]))}${select('weeks', 'Durata', LENGTHS.async.map(x => [x.weeks, `${x.weeks} settimane`]))}${picker(f.teamSize)}<button type="submit" class="primary-button">Crea la coppa</button></form><p class="mc-note">Ogni sfida è una carriera Multiplayer vera. Le due squadre hanno 72 ore per presentarsi: chi non c’è perde a tavolino.</p>` })}</div>`;
}

// ---------- the answers ----------
export const hub = () => { const c = K.data?.club; return c ? `${c.members.length} ${c.members.length === 1 ? 'membro' : 'membri'}` : K.data?.invites.length ? 'Hai un invito' : 'Fondane uno'; };
const run = async (task, sent = '') => { K.error = ''; K.sent = ''; try { await task(); await loadClubs(); K.sent = sent; } catch (error) { K.error = error.message; } redraw(); return true; };
const post = (path, body = {}) => mpCall('POST', path, body);
export const CLUB_CONTROLS = '[data-cl-member],[data-cl-leave],[data-cl-join],[data-cl-refuse],[data-cl-open],[data-cl-enter],[data-cl-withdraw],[data-cl-tie],[data-cl-watch]';   // asked before waiting: a press on anything else is answered at once
export async function clickClubs(event) {
  const el = event.target.closest(CLUB_CONTROLS); if (!el) return false; const d = el.dataset;
  if (d.clMember) return run(() => post('/clubs/member', { name: d.clMember, act: d.act }));
  if (d.clLeave !== undefined) { if (!K.leaving) { K.leaving = true; setTimeout(() => { K.leaving = false; }, 6000); redraw(); return true; } K.leaving = false; return run(() => post('/clubs/leave')); }
  if (d.clJoin || d.clRefuse) return run(() => post('/clubs/join', { club: d.clJoin ?? d.clRefuse, ...(d.clRefuse ? { refuse: true } : {}) }));
  if (d.clOpen) { K.open = d.clOpen; K.lineup = []; redraw(); return true; }
  if (d.clEnter) return run(async () => { await post(`/cups/${d.clEnter}/enter`, { lineup: K.lineup }); K.open = null; });
  if (d.clWithdraw) return run(() => post(`/cups/${d.clWithdraw}/withdraw`));
  if (d.clTie || d.clWatch) { try { await room(d.clTie ?? d.clWatch, Boolean(d.clWatch)); } catch (error) { K.error = error.message; redraw(); } }
  return true;
}
export async function submitClubs(event) {
  const form = event.target.closest('[data-cl-form]'); if (!form) return false; event.preventDefault();
  const data = Object.fromEntries(new FormData(form)), kind = form.dataset.clForm;
  if (kind === 'create') return run(() => post('/clubs', data)); if (kind === 'update') return run(() => post('/clubs/update', data)); if (kind === 'join') return run(() => post('/clubs/join', { code: data.code }));
  if (kind === 'invite') return run(() => post('/clubs/invite', { name: data.name }), 'Invito inviato.'); if (kind === 'say') return run(() => post('/clubs/say', { text: data.text }));
  const f = K.form ?? { size: 4, teamSize: 2, game: 'partito', weeks: LENGTHS.async[0].weeks };
  return run(async () => { await post('/cups', { name: data.name, size: Number(f.size), lineup: K.lineup, config: { game: f.game, weeks: Number(f.weeks), teamSize: Number(f.teamSize), start: 'comunale' } }); K.form = null; K.lineup = []; });
}
export function changeClubs(event) {
  const el = event.target;
  if (el.matches('[data-cl-line]')) { K.lineup = el.checked ? [...new Set([...K.lineup, el.dataset.clLine])] : K.lineup.filter(x => x !== el.dataset.clLine); return true; }
  if (el.matches('[data-cl-cup]')) { K.form = { size: 4, teamSize: 2, game: 'partito', weeks: LENGTHS.async[0].weeks, ...K.form, [el.dataset.clCup]: el.value }; if (el.dataset.clCup === 'teamSize') { const name = el.form.elements.name.value; redraw(); const again = document.querySelector('[data-cl-form="cup"]'); if (again) again.elements.name.value = name; } return true; }
  return false;
}
