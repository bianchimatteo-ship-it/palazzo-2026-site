// CLUBS AND TEAM CUPS in the pages of the Multiplayer: the state of the pages, the clubs one may enter, the ranking of the clubs, the cups with their bracket, and the answer to every press. The page of one's own club is drawn by ui/mp-club-page.js.
// Real data only (worker-mp-clubs.js, worker-mp-club-life.js, worker-mp-club-tours.js).
import { mpCall } from '../core/mp-client.js?v=20261227-1';
import { GAMES, MATCH_GAMES, LENGTHS } from '../data/match-rules.js?v=20261227-1';
import { localeOf } from '../core/i18n.js?v=20261227-1';
import { romeMoment } from './season-text.js?v=20261227-1';
import { chestSvg } from './prize-art.js?v=20261227-1';
import { crest, crestPictures, wantedCrests } from './club-crest.js?v=20261227-1';
import { cleanCrest, defaultCrest } from '../data/club-logo.js?v=20261227-1';
import { ACCESS, button, chests, face, fields, gameRules, guides, mineIn, ownClub, ROLE, seasonName } from './mp-club-page.js?v=20261227-1';
import { clockText, modeText } from './mp-career-view.js?v=20261227-1';
import { group, S } from './mp-state.js?v=20261227-1';
import { badge, card, empty, esc, kpiStrip, sectionHero, table } from './sections-kit.js?v=20261227-1';
const K = { data: null, cups: null, error: '', form: null, open: null, lineup: [], sent: '', panel: '', q: '', seen: null, tab: 'club', draft: {}, openList: d => openList(d) };
let redraw = () => {}, room = () => {}, open = async () => {}, enlist = () => {}, logo = null;
export const connectClubs = ({ draw, openRoom, openPage, joinTour }) => { redraw = draw; room = openRoom; open = openPage; enlist = joinTour; };
const mark = c => crest(c, 30);
export async function loadClubs() { const [a, b] = await Promise.all([mpCall('GET', `/clubs${K.q ? `?q=${encodeURIComponent(K.q)}` : ''}`, null, { fresh: true }), mpCall('GET', '/cups', null, { fresh: true })]); K.data = a; K.cups = b.cups; }
export const paintClubs = root => { for (const el of root.querySelectorAll('[data-club-color]')) el.style.setProperty('--club', el.dataset.clubColor); if (logo && K.logo) logo.paintLogo(root, K.logo); askPictures(); };
// the uploaded logos on screen are asked once each, four at a time
function askPictures() { for (const [print, id] of [...wantedCrests].slice(0, 4)) { wantedCrests.delete(print); crestPictures.set(print, ''); mpCall('GET', `/clubs/${id}/logo`).then(r => { if (r.image) { crestPictures.set(r.print, r.image); redraw(); } }).catch(() => {}); } }
const note = () => (K.error ? `<p class="mp-error" role="alert"><span>${esc(K.error)}</span></p>` : '');
const prizeList = (d, me) => `<ol class="mp-prize-list is-club">${d.season.prizes.map(r => { const here = me && me.position >= r.from && me.position <= r.to; return `<li class="${here ? 'is-you' : ''}"><b>${r.from === r.to ? `${r.from}°` : `${r.from}°–${r.to}°`}</b><span class="mp-prize-chest">${chestSvg(r.chest, { size: 74 })}<em>×${r.count}</em></span><span><strong>${chests(r.count, r.chest)}</strong><small>a ogni membro in regola</small></span>${here ? badge('Il tuo club è qui', 'good') : ''}</li>`; }).join('')}</ol><p class="mp-note">Le casse arrivano chiuse nel Deposito quando la stagione è finita, una volta sola. Si aggiungono ai premi della classifica personale e non cambiano nulla nelle partite.</p>`;
const plain = list => `<ol class="mc-rank">${list.map(x => `<li class="${x.me ? 'is-you' : ''}"><b>${x.position}</b>${crest(x, 36)}<span><button type="button" class="mc-name" data-cl-see="${esc(x.id)}" data-no-translate>${esc(x.name)}</button><small>${x.won} ${x.won === 1 ? 'vinta' : 'vinte'}, ${x.lost} ${x.lost === 1 ? 'persa' : 'perse'}</small></span><em>${x.score}</em></li>`).join('')}</ol>`;
// THE RANKING OF THE CLUBS, in one place only: the page of the club (its «Classifica»), or under the clubs one may enter for who has none.
function clubRanking() {
  const d = K.data, s = d.season, me = mineIn(d), when = s.state === 'futura' ? `Comincia il ${romeMoment(s.startsAt)}, ora italiana.` : `Finisce il ${romeMoment(s.endsAt)}, ora italiana.`;
  const past = s.history.map(h => `<li><b>${h.position}°</b><span><strong>${seasonName(h.season)}</strong><small>${h.chest ? `${chests(h.count, h.chest)} a ${h.eligible} ${h.eligible === 1 ? 'membro' : 'membri'} in regola su ${h.members}` : 'Fuori dai premi'}</small></span>${h.got ? badge(`Hai ricevuto ${chests(h.got, h.chest)}`, 'good') : h.chest ? badge(!h.was ? 'Non eri nel club' : h.why === 'trasferimento-recente' ? 'Eri entrato da troppo poco' : 'Meno di tre partite', 'neutral') : ''}</li>`).join('');
  return `${card({ title: 'Classifica dei club', body: `<p class="mc-note">${seasonName(s.number)}. ${when} Contano tutte le partite valide dei membri.</p>${s.ranking.length ? plain(s.ranking) : empty('Nessuna partita valida in questa stagione: la prima apre la classifica.')}` })}${group({ id: 'cl-prizes', title: 'I premi dei club', note: `Ai primi dieci: fino a ${chests(s.prizes[0].count, s.prizes[0].chest)} per membro`, className: 'mp-prizes', open: true, body: prizeList(d, me) })}${past ? group({ id: 'cl-past', title: 'Stagioni e premi del club', note: `Miglior posto: ${Math.min(...s.history.map(h => h.position))}°`, open: true, body: `<ol class="mc-past">${past}</ol>` }) : ''}${s.last ? group({ id: 'cl-last', title: `Com’è finita la ${seasonName(s.last.season)}`, note: `Ha vinto ${esc(s.last.ranking[0].name)}`, body: plain(s.last.ranking) }) : ''}${d.board.length ? group({ id: 'cl-ladders', title: 'Sfide a squadre fra club', note: 'Modalità, formato e squadra', body: boardOf(d.board, d.club) }) : ''}`;
}
const accessBadge = c => badge(ACCESS[c.access]?.[0] ?? '', c.access === 'aperto' ? 'good' : 'neutral');
// Another club, seen from outside: who is in it, how it is doing, how one enters. Never its messages, its code or who asked.
function wayIn(c, d) {
  const members = Array.isArray(c.members) ? c.members.length : c.members; if (d.club) return ''; if (members >= d.limits.members) return badge('Al completo', 'neutral'); if (d.invites.some(x => x.id === c.id) || c.access === 'aperto') return button('primary-button', `data-cl-join="${c.id}"${d.wait ? ' disabled' : ''}`, 'Unisciti');
  if (d.asked.some(x => x.id === c.id)) return `${badge('Richiesta inviata', 'warn')}${button('ghost-button', `data-cl-ask="${c.id}" data-cancel`, 'Annulla')}`; return c.access === 'richiesta' ? button('secondary-button', `data-cl-ask="${c.id}"${d.wait ? ' disabled' : ''}`, 'Chiedi di entrare') : badge(ACCESS.invito[0], 'neutral');
}
const seenBox = (c, d) => { const place = d.season.ranking.find(x => x.id === c.id); return card({ className: 'mc-seen', body: `<div class="mc-club-head">${crest(c, 78)}<div><h3 data-no-translate>${esc(c.name)}</h3>${c.motto ? `<p data-no-translate>${esc(c.motto)}</p>` : ''}<span class="mc-tags">${accessBadge(c)}</span></div></div>${c.about ? `<p class="mc-about" data-no-translate>${esc(c.about).replace(/\n/g, '<br />')}</p>` : ''}${kpiStrip([{ label: 'Membri', value: `${c.members.length} su ${d.limits.members}` }, { label: 'Posizione', value: place ? `${place.position}°` : '—' }, { label: 'Punti', value: place ? String(place.score) : '—' }, { label: 'Obiettivo della settimana', value: `${c.goal.total} su ${c.goal.steps.at(-1).at}` }], { label: 'I numeri del club' })}<ul class="mc-people">${c.members.slice(0, 30).map(m => `<li>${face(m, 34)}<span data-no-translate>${esc(m.name)}</span>${m.role === 'membro' ? '' : badge(...ROLE[m.role])}</li>`).join('')}</ul><div class="mc-actions">${wayIn(c, d)}${c.image ? button('ghost-button', `data-cl-flag="${c.id}"`, K.flagged === c.id ? 'Logo segnalato' : 'Segnala il logo') : ''}${button('ghost-button', 'data-cl-see=""', 'Chiudi')}</div>` }); };
const openList = d => (d.open.length ? `<div class="mc-list">${d.open.map(c => `<article>${crest(c, 38)}<div><button type="button" class="mc-name" data-cl-see="${c.id}" data-no-translate>${esc(c.name)}</button><small>${c.members} ${c.members === 1 ? 'membro' : 'membri'} su ${d.limits.members}</small><small>${ACCESS[c.access]?.[0] ?? ''}</small></div>${d.club ? '' : `<span class="mc-actions">${wayIn(c, d)}</span>`}</article>`).join('')}</div>` : empty(K.q ? 'Nessun club con questo nome.' : 'Nessun club da mostrare in questo momento: puoi crearlo tu.'));
function outside(d) {
  const wait = d.wait ? `<p class="mc-note is-warn" role="status">Hai lasciato un club da poco: puoi entrare in un altro, o crearne uno, fra ${clockText(Date.parse(d.wait) - Date.now())}.</p>` : '', panel = K.panel || (d.invites.length ? '' : 'join');
  const tab = (id, label, kind) => `<button type="button" class="${kind}" data-cl-panel="${id}" aria-expanded="${panel === id}">${label}</button>`;
  return `${d.asked.length ? card({ title: d.asked.length === 1 ? 'La tua richiesta' : 'Le tue richieste', body: `<div class="mc-list">${d.asked.map(c => `<article>${crest(c, 38)}<div><strong data-no-translate>${esc(c.name)}</strong><small>Aspetta la risposta del club</small></div><span class="mc-actions">${button('ghost-button', `data-cl-ask="${c.id}" data-cancel`, 'Annulla')}</span></article>`).join('')}</div>` }) : ''}${d.invites.length ? card({ title: 'Inviti dai club', body: `<div class="mc-list">${d.invites.map(c => `<article>${crest(c, 38)}<div><strong data-no-translate>${esc(c.name)}</strong><small data-no-translate>${esc(c.motto)}</small></div><span class="mc-actions">${button('primary-button', `data-cl-join="${c.id}"${d.wait ? ' disabled' : ''}`, 'Unisciti')}${button('ghost-button', `data-cl-refuse="${c.id}"`, 'Rifiuta')}</span></article>`).join('')}</div>` }) : ''}
  ${card({ title: 'Non fai ancora parte di un club', body: `<p class="mc-note">In un club ogni partita valida del Multiplayer vale per te e per tutti: obiettivo della settimana, sfide fra membri, tornei interni, coppe a squadre e i premi della classifica dei club.</p>${wait}<div class="mc-actions mc-club-go">${tab('create', 'Crea un club', 'primary-button is-hero')}${tab('join', 'Unisciti a un club', 'secondary-button')}</div>${panel === 'create' ? `<form class="mc-form" data-cl-form="create">${fields(K, 'create')}<button type="submit" class="primary-button is-hero"${d.wait ? ' disabled' : ''}>Crea il club</button></form>` : ''}${panel === 'join' ? `<form class="mc-write" data-cl-form="join"><input type="text" name="code" maxlength="12" autocomplete="off" autocapitalize="characters" required placeholder="Codice: ABCD-EFGH" aria-label="Codice del club" /><button type="submit" class="secondary-button"${d.wait ? ' disabled' : ''}>Entra con il codice</button></form><form class="mc-write" data-cl-form="search" role="search"><input type="search" name="q" maxlength="32" autocomplete="off" value="${esc(K.q)}" placeholder="Cerca un club per nome o sigla" aria-label="Cerca un club" /><button type="submit" class="secondary-button">Cerca</button></form>${openList(d)}` : ''}` })}`;
}
const boardOf = (list, me) => table([['club', 'Club'], ['ladder', 'Categoria'], ['rating', 'Punti'], ['played', 'Sfide'], ['won', 'Vinte'], ['lost', 'Perse']], list.map(x => ({ club: `${mark(x)} <span data-no-translate>${esc(x.name)}</span>${x.me && me ? ' (il tuo)' : ''}`, ladder: esc(x.ladder), rating: String(x.rating), played: String(x.played), won: String(x.won), lost: String(x.lost) })));
export function clubsPage() {
  const d = K.data; if (!d) return `<div class="mc-root" data-cl-root>${note()}<div class="mp-sk-row" aria-busy="true"></div></div>`; const seen = K.seen ? seenBox(K.seen, d) : '';
  if (d.club) return `<div class="mc-root mc-own" data-cl-root>${note()}${ownClub(d.club, d, K, clubRanking(), seen)}</div>`;
  return `<div class="mc-root" data-cl-root>${sectionHero({ kicker: 'MULTIPLAYER', title: 'Club', lead: 'Un gruppo stabile di giocatori con un nome, un logo e un regolamento: obiettivi, sfide, tornei, una classifica e i suoi premi.', icon: 'bridge' })}${note()}${seen}${outside(d)}${clubRanking()}${group({ id: 'cl-rules', title: 'Le regole del gioco per i club', note: 'Entrare, uscire, punti e premi', body: gameRules(d) })}</div>`;
}

// ---------- the cups ----------
const STATUS = { iscrizioni: ['Iscrizioni aperte', 'warn'], 'in-corso': ['In corso', 'good'], conclusa: ['Conclusa', 'neutral'], annullata: ['Annullata', 'neutral'] };
const WHY = { punteggio: 'ai punti', traguardo: 'per il traguardo', ritiro: 'per ritiro', assenza: 'per assenza', spareggio: 'allo spareggio', sorteggio: 'per sorteggio: nessuno si è presentato' };
const picker = size => { const members = K.data?.club?.members ?? []; return `<fieldset class="mc-lineup"><legend>La squadra: scegli ${size} giocatori</legend>${members.map(m => `<label class="mp-check"><input type="checkbox" data-cl-line="${esc(m.name)}"${K.lineup.includes(m.name) ? ' checked' : ''} /> <span data-no-translate>${esc(m.name)}</span></label>`).join('')}</fieldset>`; };
function cupCard(c) {
  const lead = guides(K.data?.club?.role), rounds = [...new Set(c.ties.map(t => t.round))];
  const tie = t => `<li class="${t.status}"><span>${[t.a, t.b].map(x => `<b class="${t.winner === x.id ? 'is-won' : t.winner ? 'is-out' : ''}">${mark(x)} <span data-no-translate>${esc(x.name)}</span></b>`).join('')}</span><small>${t.winner ? WHY[t.why] ?? '' : `da cominciare entro il ${new Date(t.due).toLocaleDateString()}`}</small>${t.status === 'attesa' && [t.a.id, t.b.id].includes(K.data?.club?.id) ? button('secondary-button', `data-cl-tie="${t.room}"`, 'Vai alla sfida') : t.room && t.status !== 'attesa' && !['assenza', 'sorteggio'].includes(t.why) ? button('ghost-button', `data-cl-watch="${t.room}"`, 'Guarda') : ''}</li>`;
  return card({ title: c.name, body: `<div class="mc-actions">${badge(...STATUS[c.status])}<span class="mc-note">${esc(modeText(c.config))}</span></div>${c.winner ? `<p${K.data?.club?.id === c.winner.id ? ` data-confetti="coppa-${esc(String(c.id))}" data-confetti-once` : ''}>Vince ${mark(c.winner)} <strong data-no-translate>${esc(c.winner.name)}</strong></p>` : ''}<div class="mc-cup-clubs">${c.clubs.map(x => `<span class="${x.out ? 'is-out' : ''}">${mark(x)} <span data-no-translate>${esc(x.name)}</span></span>`).join('')}${Array.from({ length: Math.max(0, c.size - c.clubs.length) }, () => '<span class="is-free">Posto libero</span>').join('')}</div>${rounds.length ? `<div class="mc-bracket">${rounds.map(r => `<section><h4>${esc(c.ties.find(t => t.round === r).label)}</h4><ol>${c.ties.filter(t => t.round === r).map(tie).join('')}</ol></section>`).join('')}</div>` : ''}${c.status === 'iscrizioni' && lead ? (c.entered ? button('ghost-button', `data-cl-withdraw="${c.id}"`, c.organiser ? 'Annulla la coppa' : 'Ritira il club') : K.open === c.id ? `${picker(c.config.teamSize)}${button('primary-button', `data-cl-enter="${c.id}"`, 'Iscrivi la squadra')}` : button('secondary-button', `data-cl-open="${c.id}"`, 'Iscrivi il tuo club')) : ''}` });
}
export function cupsBlock() {
  if (!K.data) return '';
  const lead = guides(K.data.club?.role), f = K.form ?? { size: 4, teamSize: 2, game: 'partito', weeks: LENGTHS.async[0].weeks };
  const select = (name, label, list) => `<label class="mc-field"><span>${label}</span><select data-cl-cup="${name}">${list.map(([id, text]) => `<option value="${id}"${String(f[name]) === String(id) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  return `<div class="mc-root" data-cl-root>${note()}${K.cups?.map(cupCard).join('') ?? ''}${group({ id: 'cup-new', title: 'Coppe a squadre', note: K.data.club ? 'Creane una per il tuo club' : 'Si giocano fra club', body: !K.data.club ? `<p class="mc-note">Le coppe a squadre si giocano fra club, 2 contro 2 o 3 contro 3.</p>${button('secondary-button', 'data-mp-view="clubs"', 'Crea un club o unisciti a un club')}` : !lead ? '<p class="mc-note">Il presidente e i vicepresidenti del club creano le coppe e scelgono le squadre.</p>' : `<form class="mc-form" data-cl-form="cup"><label class="mc-field"><span>Nome della coppa</span><input type="text" name="name" minlength="3" maxlength="50" required /></label>${select('size', 'Club', [[4, '4 club'], [8, '8 club']])}${select('teamSize', 'Squadre', [[2, '2 contro 2'], [3, '3 contro 3']])}${select('game', 'Partita', MATCH_GAMES.map(id => [id, GAMES[id].label]))}${select('weeks', 'Durata', LENGTHS.async.map(x => [x.weeks, `${x.weeks} settimane`]))}${picker(f.teamSize)}<button type="submit" class="primary-button">Crea la coppa</button></form><p class="mc-note">Ogni sfida è una carriera Multiplayer vera. Le due squadre hanno 72 ore per presentarsi: chi non c’è perde a tavolino.</p>` })}</div>`;
}

// ---------- the answers ----------
export const hub = () => { const c = K.data?.club; return c ? c.requests.length ? 'Qualcuno chiede di entrare' : `Obiettivo: ${c.goal.total} su ${c.goal.steps.at(-1).at}` : K.data?.invites.length ? 'Hai un invito' : 'Creane uno'; };
const run = async (task, sent = '', form = '') => { K.error = ''; K.sent = ''; try { await task(); if (form) delete K.draft[form]; await loadClubs(); K.sent = sent; } catch (error) { K.error = error.message; } redraw(); if (K.error) document.querySelector('.mc-root .mp-error')?.scrollIntoView({ block: 'center' }); return true; };
const post = (path, body = {}) => mpCall('POST', path, body);
export const CLUB_CONTROLS = '[data-cl-member],[data-cl-leave],[data-cl-join],[data-cl-refuse],[data-cl-open],[data-cl-enter],[data-cl-withdraw],[data-cl-tie],[data-cl-watch],[data-cl-panel],[data-cl-see],[data-cl-ask],[data-cl-answer],[data-cl-unsay],[data-cl-copy],[data-cl-tab],[data-cl-duel],[data-cl-tour],[data-cl-tour-form],[data-cl-tour-join],[data-cl-write],[data-cl-crest],[data-cl-logo],[data-cl-flag],[data-logo-edit-reset],[data-logo-edit-color]';   // asked before waiting: a press on anything else is answered at once
export async function clickClubs(event) {
  const el = event.target.closest(CLUB_CONTROLS); if (!el || el.closest('.career-wizard')) return false; const d = el.dataset;
  if ('logoEditReset' in d || 'logoEditColor' in d) { if (!K.logo) return false; logo.logoClick(event, el.closest('.mc-root'), K.logo); return true; }
  if (d.clTab) { K.tab = d.clTab; K.error = ''; K.sent = ''; K.sure = null; redraw(); const strip = document.querySelector('.mc-tabs'), on = strip?.querySelector('.active'); if (on) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2; if (el.closest('.mc-page')) document.querySelector('.mc-tabs')?.scrollIntoView({ block: 'start' }); return true; }
  if (d.clDuel) return run(() => post(`/challenges/${d.clDuel}/${d.act}`, d.act === 'respond' ? { accept: false } : {}));
  if (d.clTourForm !== undefined) { K.editing = d.clTourForm || null; K.draft = {}; K.error = ''; redraw(); return true; }
  if (d.clTourJoin) { await enlist(d.clTourJoin); return true; }
  if (d.clTour) { if (d.act === 'cancel' && K.sure !== d.clTour) { K.sure = d.clTour; setTimeout(() => { if (K.sure === d.clTour) { K.sure = null; redraw(); } }, 6000); redraw(); return true; } K.sure = null; return run(() => post(`/clubs/tours/${d.clTour}/${d.act}`, d.act === 'close' ? { closed: !('reopen' in d) } : d.act === 'remove' ? { name: d.name } : {})); }
  if (d.clWrite !== undefined) { K.writing = K.writing !== true; delete K.draft.rules; redraw(); return true; }
  if (d.clCrest) { K.crest = { ...(K.crest ?? cleanCrest(K.data.club.crest, K.data.club.color) ?? defaultCrest(K.data.club.color)), [d.clCrest]: d.value }; redraw(); return true; }
  if (d.clFlag) { try { await post('/clubs/logo/flag', { club: d.clFlag }); K.flagged = d.clFlag; } catch (error) { K.error = error.message; } redraw(); return true; }
  if (d.clLogo) {
    if (d.clLogo === 'undo') { K.crest = null; redraw(); return true; } if (d.clLogo === 'close') { logo?.closeLogo(); K.logo = null; redraw(); return true; }
    return run(async () => { if (d.clLogo === 'save') { await post('/clubs/logo', { crest: K.crest }); K.crest = null; } else if (d.clLogo === 'remove') { const c = K.data.club; await post('/clubs/logo', c.crest ? { crest: c.crest } : { remove: true }); } else { await post('/clubs/logo', { image: await logo.finishedLogo() }); logo.closeLogo(); K.logo = null; K.crest = null; } });
  }
  if (d.clPanel) { const here = S.view === 'clubs'; K.panel = here && K.panel === d.clPanel ? '' : d.clPanel; K.error = ''; if (!here) await open(); redraw(); return true; }   // (from the page of the rankings: the page of the clubs, already on that choice)
  if (d.clSee !== undefined) { if (!d.clSee) { K.seen = null; redraw(); return true; } K.error = ''; try { const { club } = await mpCall('GET', `/clubs/${d.clSee}`, null, { fresh: true }); K.seen = club.id === K.data?.club?.id ? null : club; } catch (error) { K.error = error.message; } if (S.view !== 'clubs') await open(); redraw(); document.querySelector('.mc-seen')?.scrollIntoView({ block: 'nearest' }); return true; }
  if (d.clAsk) return run(() => post('/clubs/ask', { club: d.clAsk, ...('cancel' in d ? { cancel: true } : {}) }));
  if (d.clAnswer) return run(() => post('/clubs/answer', { name: d.clAnswer, accept: 'yes' in d }));
  if (d.clUnsay) return run(() => post('/clubs/unsay', { id: Number(d.clUnsay) }));
  if (d.clCopy) { await navigator.clipboard?.writeText(d.clCopy).then(() => { K.copied = true; setTimeout(() => { K.copied = false; }, 2500); }, () => null); redraw(); return true; }
  if (d.clMember) { if (d.act === 'togli' && K.removing !== d.clMember) { K.removing = d.clMember; setTimeout(() => { K.removing = null; }, 6000); redraw(); return true; } K.removing = null; return run(() => post('/clubs/member', { name: d.clMember, act: d.act })); }
  if (d.clLeave !== undefined) { if (!K.leaving) { K.leaving = true; setTimeout(() => { K.leaving = false; }, 6000); redraw(); return true; } K.leaving = false; const heir = document.querySelector('[data-cl-heir]')?.value; return run(async () => { await post('/clubs/leave', heir ? { heir } : {}); K.tab = 'club'; K.seen = null; }); }
  if (d.clJoin || d.clRefuse) return run(() => { K.seen = null; K.tab = 'club'; return post('/clubs/join', { club: d.clJoin ?? d.clRefuse, ...(d.clRefuse ? { refuse: true } : {}) }); });
  if (d.clOpen) { K.open = d.clOpen; K.lineup = []; redraw(); return true; }
  if (d.clEnter) return run(async () => { await post(`/cups/${d.clEnter}/enter`, { lineup: K.lineup }); K.open = null; });
  if (d.clWithdraw) return run(() => post(`/cups/${d.clWithdraw}/withdraw`));
  if (d.clTie || d.clWatch) { try { await room(d.clTie ?? d.clWatch, Boolean(d.clWatch)); } catch (error) { K.error = error.message; redraw(); } }
  return true;
}
export async function submitClubs(event) {
  const form = event.target.closest('[data-cl-form]'); if (!form) return false; event.preventDefault();
  const data = Object.fromEntries(new FormData(form)), kind = form.dataset.clForm;
  if (kind === 'search') { K.q = String(data.q ?? '').trim(); return run(async () => {}); }
  if (kind === 'create') return run(async () => { await post('/clubs', data); K.tab = 'club'; }, '', 'create'); if (kind === 'update') return run(() => post('/clubs/update', data), '', 'update');
  if (kind === 'rules') return run(async () => { await post('/clubs/rules', { text: data.text, rev: K.data.club.rules.rev }); K.writing = false; }, '', 'rules');
  if (kind === 'delete') return run(async () => { await post('/clubs/delete', { confirm: data.confirm }); K.tab = 'club'; K.seen = null; });
  if (kind === 'tour' || kind === 'tour-edit') return run(async () => { await post(kind === 'tour' ? '/clubs/tours' : `/clubs/tours/${form.dataset.tour}/edit`, { ...data, starts: new Date(data.starts).toISOString() }); K.editing = null; }, '', kind);
 if (kind === 'join') return run(() => post('/clubs/join', { code: data.code }));
  if (kind === 'invite') return run(() => post('/clubs/invite', { name: data.name }), 'Invito inviato.'); if (kind === 'say') return run(() => post('/clubs/say', { text: data.text }));
  const f = K.form ?? { size: 4, teamSize: 2, game: 'partito', weeks: LENGTHS.async[0].weeks };
  return run(async () => { await post('/cups', { name: data.name, size: Number(f.size), lineup: K.lineup, config: { game: f.game, weeks: Number(f.weeks), teamSize: Number(f.teamSize) } }); K.form = null; K.lineup = []; });
}
// the files a logo may come from: what is refused here is refused by the server too
async function pickLogo(file) {
  K.error = ''; if (!file) return; if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) K.error = 'Scegli un’immagine PNG, JPEG o WebP.'; else if (file.size > 5 * 1024 * 1024) K.error = 'L’immagine pesa più di 5 MB: scegline una più leggera.';
  if (!K.error) { logo ??= await import('./mp-logo.js?v=20261227-1'); const d = { logoContext: 'catalog' }; await logo.openLogo(file, d); if (d.partyLogoError) K.error = d.partyLogoError; else K.logo = d; } redraw();
}
export const pointClubs = (event, root) => { if (K.logo) logo?.logoPointer(event, root, K.logo); };
export const joinedTour = r => { K.data = { ...K.data, ...r }; K.tab = 'tornei'; };
export function changeClubs(event) {
  const el = event.target;
  if (el.matches('[data-cl-file]')) { if (event.type === 'change') pickLogo(el.files?.[0]); return true; }
  if (el.matches('[data-logo-edit]') && el.closest('.mc-root') && K.logo) return logo.logoInput(event, el.closest('.mc-root'), K.logo);
  if (el.matches('[data-cl-tint]')) { K.crest = { ...(K.crest ?? cleanCrest(K.data.club.crest, K.data.club.color) ?? defaultCrest(K.data.club.color)), [el.dataset.clTint]: el.value }; if (event.type === 'change') redraw(); return true; }
  if (el.matches('[data-cl-heir]')) { K.heir = el.value; return true; }
  // what is being written survives a new drawing of the page
  const form = el.closest('[data-cl-form]')?.dataset.clForm; if (['create', 'update', 'rules', 'tour', 'tour-edit'].includes(form) && el.name) { (K.draft[form] ??= {})[el.name] = el.value; return true; }
  if (el.matches('[data-cl-line]')) { K.lineup = el.checked ? [...new Set([...K.lineup, el.dataset.clLine])] : K.lineup.filter(x => x !== el.dataset.clLine); return true; }
  if (el.matches('[data-cl-cup]')) { K.form = { size: 4, teamSize: 2, game: 'partito', weeks: LENGTHS.async[0].weeks, ...K.form, [el.dataset.clCup]: el.value }; if (el.dataset.clCup === 'teamSize') { const name = el.form.elements.name.value; redraw(); const again = document.querySelector('[data-cl-form="cup"]'); if (again) again.elements.name.value = name; } return true; }
  return false;
}
