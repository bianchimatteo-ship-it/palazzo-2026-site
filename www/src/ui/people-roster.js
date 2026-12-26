// «Persone e liste»: four rooms of the same page. The politicians around the player (cards with bond, ambition and strengths; the table to compare them), the posts of the party (who holds each one, what it needs,
// what a nomination costs and does before confirming, what the last ones did), the lists of an election (a numbered ballot, moved by the secretary) and the figures of the other parties.
// Nothing here computes: it draws peopleView, appointmentsView, partyLists and figuresView, and every button is one of the store's actions.
import { avatarOf } from '../core/avatar.js?v=20261226-3';
import { avatarSvg } from './avatar-svg.js?v=20261226-3';
import { donut, radar, stackedBar } from './chart-kit.js?v=20261226-3';
import { POSITIONS, listStrength, moveOnList, rememberListMove } from '../core/people-engine.js?v=20261226-3';
import { badge, card, empty, esc, num, sectionHero, sectionTabs, signed } from './sections-kit.js?v=20261226-3';
import { emblem, glyph, resText } from './visuals.js?v=20261226-3';

// The face of a person: the avatar system of the game (stable by id, the base follows the stated gender; no gender → the neutral default), never a second engine.
let GENDERS = new Map();
const face = (id, size = 36) => `<span class="pp-face" aria-hidden="true">${avatarSvg(avatarOf({ id, gender: GENDERS.get(id) ?? null }), { size, label: '' })}</span>`;
const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const gauge = (value, tone = '') => `<span class="pp-gauge ${tone}" role="img" aria-label="${Math.round(value)}/100"><i data-grow style="width:${clamp(value)}%"></i></span>`;
const meter = (label, value, tone = '') => `<div class="ro-meter"><dt>${label}</dt><dd><b>${Math.round(value ?? 0)}</b>${gauge(value ?? 0, tone)}</dd></div>`;
const toneOf = value => value >= 60 ? '' : value < 45 ? 'is-bad' : 'is-progress';
const button = (attr, value, action) => { const tag = action.priceText ?? (action.cost ? `${action.cost} capitale politico` : 'Gratuita'); return `<button type="button" class="pp-act${tag === 'Gratuita' ? ' is-free' : ''}" ${attr}="${esc(value)}"${action.available ? '' : ' disabled'}${action.reason ? ` title="${esc(action.reason)}"` : ''}><span>${esc(action.label)}</span><small>${action.available ? resText(tag) : esc(action.reason)}</small></button>`; };
// The actions of a card: those possible now as buttons (each with its price); those blocked are not a column of grey buttons but one short line that still says why each is blocked.
const actionBlock = (attr, id, actions) => {
  const open = actions.filter(action => action.available), shut = actions.filter(action => !action.available);
  // one reason for all of them is said once
  if (!open.length && shut.length > 1 && new Set(shut.map(action => action.reason)).size === 1) return `<p class="pp-blocked is-one"><i>Non ora</i><span><b>${shut.map(action => esc(action.label)).join(', ')}</b> <small>${esc(shut[0].reason ?? '')}</small></span></p>`;
  return `<div class="pp-actions">${open.map(action => button(attr, `${id}|${action.id}`, action)).join('')}</div>${shut.length ? `<p class="pp-blocked"><i>Non ora</i>${shut.map(action => `<span><b>${esc(action.label)}</b> <small>${esc(action.reason ?? '')}</small></span>`).join('')}</p>` : ''}`;
};
const SKILL_LABELS = { leadership: 'Leadership', organizzazione: 'Organizzazione', comunicazione: 'Comunicazione', territorio: 'Territorio', amministrazione: 'Amministrazione', parlamento: 'Parlamento', negoziazione: 'Negoziazione' };
const POSITION_NAMES = { organizzazione: 'Responsabile organizzazione', comunicazione: 'Responsabile comunicazione', tesoriere: 'Tesoriere', territorio: 'Coordinatore territoriale', candidature: 'Responsabile candidature', campagna: 'Responsabile della campagna', capogruppo: 'Capogruppo' };
const SORTS = [['bond', 'Legame'], ['popularity', 'Popolarità'], ['potential', 'Potenziale'], ['skills', 'Competenze (media)'], ...Object.entries(SKILL_LABELS)];
const skillMean = person => { const values = Object.values(person.profile?.skills ?? {}); return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0; };
const sortValue = (person, key) => key === 'bond' ? person.bond : key === 'popularity' ? person.popularity ?? 0 : key === 'potential' ? person.profile?.potential ?? 0 : key === 'skills' ? skillMean(person) : person.profile?.skills?.[key] ?? 0;
// The bands of the bond with the player, the same four of the overview chart (a word and a colour, never only a colour).
export const BOND_BANDS = Object.freeze([['solido', 'Solido (70+)', value => value >= 70], ['buono', 'Buono (50–69)', value => value >= 50 && value < 70], ['fragile', 'Fragile (35–49)', value => value >= 35 && value < 50], ['teso', 'Teso (sotto 35)', value => value < 35]]);
const bandOf = value => BOND_BANDS.find(([, , test]) => test(value ?? 0))?.[0] ?? 'teso';
// The filters of the roster, shared by the table and the cards: role, office, electoral lists, band of the bond (the search narrows in place, app.js).
export function peopleFilters(people, ui = {}, { positions = [], lists = null } = {}) {
  const heldBy = new Map((positions ?? []).filter(position => position.holder).map(position => [position.holder.personId, position.label]));
  const listed = new Map();
  for (const [type, list] of Object.entries(lists?.lists ?? {})) for (const entry of list.entries ?? []) if (entry.personId) (listed.get(entry.personId) ?? listed.set(entry.personId, []).get(entry.personId)).push({ type, position: entry.position });
  const match = person => (!ui.peopleFilter || person.roleLabel === ui.peopleFilter)
    && (!ui.peopleOffice || (ui.peopleOffice === 'con' ? heldBy.has(person.id) : !heldBy.has(person.id)))
    && (!ui.peopleList || (ui.peopleList === 'in' ? listed.has(person.id) : !listed.has(person.id)))
    && (!ui.peopleBond || bandOf(person.bond) === ui.peopleBond);
  return { heldBy, listed, match, shown: people.filter(match) };
}
// the seven skills of a person as small bars (the value is written too: nothing is only a colour)
const skillGrid = profile => profile ? `<dl class="pp-skills">${Object.entries(SKILL_LABELS).map(([id, label]) => `<div><dt>${esc(label)}</dt><dd><span class="pp-gauge is-skill" role="img" aria-label="${Math.round(profile.skills[id])}/100"><i style="width:${clamp(profile.skills[id])}%"></i></span><b>${Math.round(profile.skills[id])}</b></dd></div>`).join('')}</dl><p class="pp-prof"><span>Esperienza <b>${Math.round(profile.experience)}</b></span><span>Potenziale <b>${Math.round(profile.potential)}</b></span><span>Lealtà <b>${Math.round(profile.loyalty)}</b></span><span>Affidabilità <b>${Math.round(profile.reliability)}</b></span></p>` : '';

// ---------- the posts ----------
const POST_ICON = { organizzazione: 'sections', comunicazione: 'megaphone', tesoriere: 'wallet', territorio: 'map', candidature: 'ballot', campagna: 'flag', regionale: 'pin', segreteria: 'briefcase', capogruppo: 'dome' };
const POST = Object.fromEntries(POSITIONS.map(item => [item.id, item]));
const costText = preview => preview ? `${preview.cost.money ? `${preview.cost.money.toLocaleString('it-IT')} € + ` : ''}${preview.cost.capital} cap.` : '1 capitale';
// what the post needs: the skills that make the compatibility, the heaviest first
const needs = id => Object.entries(POST[id]?.weights ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([skill]) => `<i class="pp-tag">${esc(SKILL_LABELS[skill])}</i>`).join('');
function postCard(position) {
  const holder = position.holder, candidates = position.candidates.filter(c => c.personId !== holder?.personId), first = candidates[0];
  const bonus = holder ? (Math.round(Math.max(-6, Math.min(8, (holder.fit - 50) * 0.16)) * 10) / 10) : 0;
  const staff = position.staff ? (holder ? `Bonus alle competenze dello staff (${esc(position.staff)}): ${bonus > 0 ? '+' : ''}${num(bonus)}` : 'Senza titolare: nessun bonus allo staff') : 'Incide sulla disciplina del gruppo';
  const detail = (c, hidden) => `<div class="pp-cand" data-cand="${esc(position.id)}|${esc(c.personId)}"${hidden ? ' hidden' : ''}><div class="pp-cand-head">${face(c.personId, 48)}<span><strong>${esc(c.name)}</strong><small>${esc(c.role)}${c.holds ? ` · già ${esc(POST[c.holds]?.label ?? c.holds)}` : ''}</small></span></div><div class="pp-cand-fit"><span>Compatibilità</span>${gauge(c.score, toneOf(c.score))}<b>${c.score}</b></div><p class="pp-why">${c.reasons.slice(0, 3).map(esc).join(' · ') || 'Nessun elemento particolare.'}</p>${c.preview ? `<div class="ro-effect${c.preview.blocked ? ' is-blocked' : ''}"><small>${c.preview.blocked ? 'Non si può nominare' : 'Se confermi'}</small><p class="pp-preview${c.preview.blocked ? ' is-blocked' : ''}">${esc(c.preview.blocked ?? c.preview.lines.join(' · '))}</p></div>` : ''}<p class="pp-cost"><b>Costo</b> ${costText(c.preview)}</p></div>`;
  const select = `<label class="pp-select"><span>${holder ? 'Sostituisci con' : 'Scegli il titolare'}</span><select data-appoint-select="${esc(position.id)}" aria-label="Candidato per ${esc(position.label)}">${candidates.map(c => `<option value="${esc(c.personId)}"${c.preview?.blocked ? ' data-blocked="1"' : ''}>${esc(c.name)} · ${c.score}${c.preview?.blocked ? ' (non nominabile)' : ''}</option>`).join('')}</select></label>`;
  const compare = position.candidates.map(c => `<li class="${holder?.personId === c.personId ? 'is-holder' : ''}"><div class="pp-who-row">${face(c.personId, 32)}<span><strong>${esc(c.name)}</strong><small>${esc(c.role)}</small></span></div>${gauge(c.score, toneOf(c.score))}<b>${c.score}</b><p>${c.reasons.slice(0, 3).map(esc).join(' · ')}</p></li>`).join('');
  return `<article class="pp-slot ro-post${holder ? ' is-held' : ''}" data-position="${esc(position.id)}"><header><span class="ro-post-ico">${glyph(POST_ICON[position.id] ?? 'briefcase', 20)}</span><div><h3>${esc(position.label)}</h3><p>${esc(position.note)}</p></div>${badge(holder ? holder.term.over ? 'In proroga' : 'Assegnato' : 'Vacante', holder ? holder.term.over ? 'warn' : 'good' : 'neutral')}</header>
    <section class="pp-now">${holder ? `<div class="pp-who-row">${face(holder.personId, 56)}<span><strong>${esc(holder.name)}</strong><small>${holder.term.over ? 'mandato finito: in proroga' : `mandato: ${holder.term.left === 1 ? 'manca una settimana' : `mancano ${holder.term.left} settimane`}`}</small></span></div><div class="pp-cand-fit"><span>Compatibilità</span>${gauge(holder.fit, toneOf(holder.fit))}<b>${Math.round(holder.fit)}</b></div>${holder.task ? '<p class="pp-quiet">Sta seguendo un incarico della segreteria.</p>' : ''}${holder.renew ? `<button type="button" class="secondary-button" data-appoint="${esc(position.id)}|${esc(holder.personId)}"${holder.renew.blocked ? ' disabled aria-disabled="true"' : ''}>Conferma per due anni</button><p class="pp-quiet">${holder.renew.blocked ? esc(holder.renew.blocked) : `Costo: ${costText(holder.renew)}`}</p>` : ''}` : `<div class="pp-who-row"><span class="ro-ghost" aria-hidden="true">${glyph('user', 24)}</span><span><strong class="is-vacant">Vacante</strong><small>${first ? `<span>il più adatto:</span> <b>${esc(first.name)}</b> <span>(${first.score})</span>` : 'nessun candidato disponibile'}</small></span></div>`}<p class="pp-quiet">${staff}</p></section>
    <p class="ro-needs"><span>Serve</span>${needs(position.id)}</p>
    ${candidates.length ? `<details class="ro-choose" data-remember="incarico-${esc(position.id)}"><summary>${holder ? 'Cambia o revoca' : 'Scegli e nomina'}</summary><section class="pp-next">${select}${candidates.map((c, i) => detail(c, i > 0)).join('')}<div class="ro-row"><button type="button" class="primary-button" data-appoint-from="${esc(position.id)}"${first.preview?.blocked ? ' disabled aria-disabled="true"' : ''}>${holder ? 'Sostituisci' : 'Nomina'}</button>${holder ? `<button type="button" class="secondary-button" data-appoint="${esc(position.id)}|">Lascia vacante</button>` : ''}</div>
      <details class="pp-more"><summary>Confronta tutti i candidati (${position.candidates.length})</summary><ol class="pp-cmp-list">${compare}</ol></details></section></details>` : holder ? `<button type="button" class="secondary-button" data-appoint="${esc(position.id)}|">Lascia vacante</button>` : '<p class="pp-quiet">Nessun altro candidato disponibile.</p>'}</article>`;
}
function postsPanel(appointments) {
  if (!appointments?.positions?.length) return empty('Gli incarichi si aprono quando hai un partito.');
  const log = (appointments.log ?? []).slice(0, 6).map(item => `<li><b>Settimana ${item.week}</b><span>${item.personId ? `${esc(item.name)} → ${esc(POST[item.positionId]?.label ?? item.positionId)}${item.reason === 'conferma' ? ' (confermato)' : ''}` : `${esc(POST[item.positionId]?.label ?? item.positionId)}: ${item.reason === 'cambio-partito' ? 'chiuso con l’uscita dal partito' : 'lasciato vacante'}`}</span><small>${item.effects?.length ? item.effects.map(esc).join(' · ') : 'nessun effetto immediato'}</small></li>`).join('');
  const closed = appointments.noParty ? `<p class="sx-note ro-noparty">${esc(appointments.noParty)} Le schede qui sotto restano per confrontare chi sarebbe adatto.</p>` : '';
  return `<div class="pp-positions">${closed}<p class="ro-lead">La compatibilità pesa le competenze che servono all’incarico, il rapporto con te, lealtà, affidabilità e ambizioni. Un mandato dura due anni e si conferma una volta; al massimo due incarichi a persona. Prima di confermare leggi costo ed effetti; la competenza di chi è nominato cresce con il lavoro, fino al suo potenziale.</p><div class="pp-slots ro-posts">${appointments.positions.map(postCard).join('')}</div>${log ? card({ kicker: 'DOPO LE NOMINE', title: 'Che cosa è cambiato', body: `<ul class="ro-log">${log}</ul>` }) : ''}</div>`;
}

// The roster as a table, the way a squad is read: one row per person, every skill a column, sortable, filterable by role, and two profiles can be set side by side on a radar.
const SKILL_SHORT = { leadership: 'Lead', organizzazione: 'Org', comunicazione: 'Com', territorio: 'Terr', amministrazione: 'Amm', parlamento: 'Parl', negoziazione: 'Neg' };
const heat = value => value >= 70 ? 'is-high' : value >= 50 ? 'is-mid' : value >= 35 ? 'is-low' : 'is-poor';
function rosterToolbar(people, { sortKey, ui, query = '' }) {
  const roles = [...new Set(people.map(person => person.roleLabel))];
  const sel = (key, label, options, value) => `<label class="pp-select"><span>${esc(label)}</span><select data-people-select="${esc(key)}" aria-label="${esc(label)}">${options.map(([id, text]) => `<option value="${esc(id)}"${id === (value ?? '') ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  const active = ['peopleFilter', 'peopleOffice', 'peopleList', 'peopleBond'].filter(key => ui[key]).length;
  const filters = [sel('filter', 'Ruolo', [['', 'Tutti i ruoli'], ...roles.map(role => [role, role])], ui.peopleFilter), sel('office', 'Incarico', [['', 'Con e senza incarico'], ['con', 'Con un incarico'], ['senza', 'Senza incarico']], ui.peopleOffice), sel('list', 'Liste elettorali', [['', 'In lista e fuori'], ['in', 'In una lista'], ['fuori', 'Fuori dalle liste']], ui.peopleList), sel('bond', 'Legame con te', [['', 'Tutte le fasce'], ...BOND_BANDS.map(([id, label]) => [id, label])], ui.peopleBond)].join('');
  return `<div class="pp-toolbar" data-people-toolbar><label class="pp-search"><span class="pp-sr">Cerca</span><input type="search" data-people-search aria-label="Cerca una persona" placeholder="Cerca per nome o ruolo" value="${esc(query ?? '')}" autocomplete="off"></label>${sel('sort', 'Ordina per', SORTS, sortKey)}<details class="pp-filters" data-remember="persone-filtri"><summary>Filtri${active ? ` <b>${active}</b>` : ''}</summary><div class="pp-filter-grid">${filters}${active ? '<button type="button" class="pp-act is-quiet" data-people-reset>Azzera i filtri</button>' : ''}</div></details></div>`;
}
function rosterTable(people, { sortKey, compare, filtered }) {
  const { heldBy, listed, shown } = filtered;
  const head = [['bond', 'Legame'], ['popularity', 'Pop.'], ...Object.entries(SKILL_SHORT).map(([id, label]) => [id, label]), ['potential', 'Pot.']].map(([id, label]) => `<th scope="col" class="num"><button type="button" class="pp-th${id === sortKey ? ' is-on' : ''}" data-people-sort="${esc(id)}" aria-sort="${id === sortKey ? 'descending' : 'none'}" title="${esc(SKILL_LABELS[id] ?? (id === 'potential' ? 'Potenziale' : id === 'popularity' ? 'Popolarità' : 'Legame'))}">${esc(label)}</button></th>`).join('');
  const rows = shown.map(person => { const skills = person.profile?.skills ?? {}; const on = compare.includes(person.id); const lists = listed.get(person.id) ?? []; return `<tr class="${on ? 'is-compared' : ''}" data-person-row="${esc(`${person.name} ${person.roleLabel}`.toLowerCase())}"><th scope="row"><button type="button" class="pp-pick${on ? ' is-on' : ''}" data-people-compare="${esc(person.id)}" aria-pressed="${on}" title="Confronta">${on ? '✓' : '+'}</button>${face(person.id, 34)}<span class="pp-who"><b>${esc(person.name)}</b><small>${esc(person.roleLabel)} · ${person.age} anni</small><span class="pp-tags">${heldBy.has(person.id) ? `<i class="pp-tag is-office">${esc(heldBy.get(person.id))}</i>` : ''}${lists.map(item => `<i class="pp-tag is-list">Lista ${esc(item.type)} · n. ${item.position}</i>`).join('')}${(person.grievance ?? 0) >= 40 ? `<i class="pp-tag is-bad">Rancore ${person.grievance}</i>` : ''}</span></span></th><td class="num"><span class="pp-cell ${heat(person.bond)}">${person.bond}</span></td><td class="num"><span class="pp-cell ${heat(person.popularity ?? 0)}">${Math.round(person.popularity ?? 0)}</span></td>${Object.keys(SKILL_SHORT).map(id => `<td class="num"><span class="pp-cell ${heat(skills[id] ?? 0)}">${Math.round(skills[id] ?? 0)}</span></td>`).join('')}<td class="num"><span class="pp-cell ${heat(person.profile?.potential ?? 0)}">${Math.round(person.profile?.potential ?? 0)}</span></td></tr>`; }).join('');
  return `<p class="pp-count" data-people-count>${shown.length} di ${people.length} persone</p><div class="pp-table-wrap" data-people-table tabindex="0" aria-label="Tabella delle competenze: scorre in orizzontale"><table class="pp-table"><thead><tr><th scope="col">Persona</th>${head}</tr></thead><tbody>${rows || '<tr><td colspan="11">Nessuna persona per questi filtri.</td></tr>'}</tbody></table></div><p class="pp-quiet pp-scroll-hint">Scorri la tabella di lato per vedere tutte le competenze →</p><p class="pp-quiet">Tocca un’intestazione per ordinare, «+» per confrontare due persone sul grafico. Colori: verde da 70, oro da 50, arancio da 35, rosso sotto.</p>`;
}
function comparePanel(people, compare) {
  const chosen = compare.map(id => people.find(person => person.id === id)).filter(Boolean);
  if (!chosen.length) return '<p class="pp-quiet">Scegli una o due persone nella tabella: il grafico mostra le loro competenze una sull’altra, o rispetto alla media del partito.</p>';
  const avg = id => people.reduce((sum, person) => sum + (person.profile?.skills?.[id] ?? 0), 0) / Math.max(1, people.length);
  const axes = Object.entries(SKILL_LABELS).map(([id, label]) => ({ label: SKILL_SHORT[id] ?? label, value: chosen[0].profile?.skills?.[id] ?? 0, compare: chosen[1] ? chosen[1].profile?.skills?.[id] ?? 0 : avg(id) }));
  const best = person => Object.entries(person.profile?.skills ?? {}).sort((a, b) => b[1] - a[1]);
  const points = person => { const list = best(person); return `<p class="pp-sw"><b class="tone-good">Punti di forza</b> ${list.slice(0, 2).map(([id, v]) => `${esc(SKILL_LABELS[id])} ${Math.round(v)}`).join(' · ')}</p><p class="pp-sw"><b class="tone-bad">Punti deboli</b> ${list.slice(-2).reverse().map(([id, v]) => `${esc(SKILL_LABELS[id])} ${Math.round(v)}`).join(' · ')}</p><p class="pp-sw"><i>Esperienza</i> ${Math.round(person.profile?.experience ?? 0)} · <i>Potenziale</i> ${Math.round(person.profile?.potential ?? 0)}</p>`; };
  const name = person => `<h3>${esc(person.name)}</h3><small>${esc(person.roleLabel)}</small>`;
  return `<div class="pp-compare-body">${radar(axes, { size: 260, label: chosen[0].name, compareLabel: chosen[1] ? chosen[1].name : 'Media del partito' })}<div class="pp-compare-text"><div>${name(chosen[0])}${points(chosen[0])}</div>${chosen[1] ? `<div>${name(chosen[1])}${points(chosen[1])}</div>` : ''}</div></div>`;
}
// The hero says how the group is doing at a glance: who it is made of (the ring of the roles) and five gauges, each with a small picture of the very people, posts and places it counts. The data section below it
// (groupData) goes into the detail the hero does not repeat: how the bonds are spread, the skills, the averages. Every figure is read from the state: no trend, no estimate.
const mean = list => list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0;
const pips = items => `<span class="ro-pips" aria-hidden="true">${items.map(tone => `<i class="${tone}"></i>`).join('')}</span>`;
const range = values => { const low = Math.min(...values), high = Math.max(...values); return `<span class="ro-range" aria-hidden="true"><i style="left:${clamp(low)}%;width:${Math.max(2, clamp(high) - clamp(low))}%"></i><b style="left:${clamp(mean(values))}%"></b></span>`; };
// (the same colour a role has on the edge of its cards)
const ROLE_COLOR = { mentore: '#C4A66A', alleato: '#4C9A6A', collega: '#B9C2A0', rivale: '#C4574A', dirigente: '#6FA3A0' };
function heroOf(state, view, lists, posts) {
  const people = view.people, party = state?.game?.party, total = people.length, share = count => total ? count / total * 100 : 0;
  const byRole = new Map(); for (const person of people) byRole.set(person.role, { label: person.roleLabel, color: ROLE_COLOR[person.role] ?? null, value: (byRole.get(person.role)?.value ?? 0) + 1 });
  const bonds = people.map(person => person.bond ?? 0), grievances = people.map(person => person.grievance ?? 0).sort((x, y) => y - x), potential = people.map(person => person.profile?.potential).filter(Number.isFinite);
  const filled = posts.filter(position => position.holder).length, tense = grievances.filter(value => value >= 40).length, wary = grievances.filter(value => value >= 20).length;
  const composed = Object.values(lists?.lists ?? {}), inLists = new Set(composed.flatMap(list => (list.entries ?? []).map(entry => entry.personId)).filter(Boolean)), listed = people.filter(person => inLists.has(person.id)).length, first = composed[0];
  const kpis = [
    total ? { label: 'Legame medio', value: String(Math.round(mean(bonds))), bar: mean(bonds), ring: true, title: 'Media del legame con te, su 100. La barra va dal legame più basso al più alto.', note: `<span>da ${Math.round(Math.min(...bonds))} a ${Math.round(Math.max(...bonds))}</span>${range(bonds)}` } : null,
    posts.length ? { label: 'Incarichi coperti', value: `${filled}/${posts.length}`, bar: filled / posts.length * 100, tone: filled === posts.length ? 'good' : 'warn', ring: true, note: `<span>${filled === posts.length ? 'tutti assegnati' : 'da assegnare'}</span>${pips(posts.map(position => position.holder ? 'is-on' : ''))}` } : null,
    lists ? { label: 'Candidature', value: `${listed}/${total}`, bar: share(listed), tone: first ? 'good' : 'warn', ring: true, title: 'Quante persone del gruppo sono nelle liste composte; il segno dorato è il tuo posto.', note: first ? `<span>${first.playerPosition ? `il tuo posto: n. ${first.playerPosition}` : 'non sei in lista'}</span>${pips(first.entries.map(entry => entry.player ? 'is-you' : 'is-on'))}` : '<span>nessuna lista composta</span>' } : null,
    total ? { label: 'In tensione', value: String(tense), bar: share(tense), tone: tense ? 'bad' : 'good', ring: true, title: 'Persone con un rancore verso di te da 40 in su. Un segno per persona.', note: `<span>${tense ? 'rancore da 40 in su' : wary ? `${wary} con rancore da 20 in su` : 'nessuno'}</span>${pips(grievances.map(value => value >= 40 ? 'is-bad' : value >= 20 ? 'is-warn' : ''))}` } : null,
    potential.length ? { label: 'Potenziale medio', value: String(Math.round(mean(potential))), bar: mean(potential), ring: true, title: 'Fin dove possono crescere le competenze, su 100. La barra va dal più basso al più alto.', note: `<span>da ${Math.round(Math.min(...potential))} a ${Math.round(Math.max(...potential))}</span>${range(potential)}` } : null
  ].filter(Boolean);
  return sectionHero({ kicker: 'PARTITO · PERSONE E LISTE', title: 'Le persone attorno a te', lead: party ? `Chi lavora con te in ${party.label}: ambizioni, rapporti, incarichi e candidature.` : 'Sei indipendente: queste persone restano al tuo fianco anche senza un partito.', icon: 'users', kpis,
    aside: total ? donut([...byRole.values()], { size: 132, thickness: 17, label: 'Persone per ruolo', center: { value: String(total), label: 'persone' }, unit: '' }) : '' });
}
function groupData(people) {
  if (!people.length) return '';
  const colors = { solido: '#6FAE8A', buono: '#C4A66A', fragile: '#D08A4E', teso: '#B86F52' };
  const bands = BOND_BANDS.map(([id, label, test]) => ({ label, value: people.filter(person => test(person.bond ?? 0)).length, color: colors[id] }));
  const axes = Object.entries(SKILL_LABELS).map(([id, label]) => { const values = people.map(person => person.profile?.skills?.[id] ?? 0); return { label: SKILL_SHORT[id] ?? label, value: mean(values), compare: Math.max(0, ...values) }; });
  const byBond = [...people].sort((x, y) => y.bond - x.bond), who = (label, person) => `<li>${face(person.id, 40)}<span><small>${label}</small><strong>${esc(person.name)}</strong></span><b>${Math.round(person.bond)}</b></li>`;
  const average = (label, read, tone = '') => { const values = people.map(read).filter(Number.isFinite); return values.length ? meter(label, mean(values), tone) : ''; };
  return card({ kicker: 'IL GRUPPO IN NUMERI', title: 'Legami, competenze e affidabilità', className: 'ro-data', fold: { id: 'persone-numeri', icon: 'chart', start: 'open' }, body: `<div class="ro-data-grid">
    <figure><figcaption>Quanto sono solidi i legami</figcaption>${stackedBar(bands, { label: 'Persone per solidità del legame', unit: '', height: 20 })}<ul class="ro-ends">${who('il legame più forte', byBond[0])}${byBond.length > 1 ? who('il legame più debole', byBond.at(-1)) : ''}</ul></figure>
    <figure><figcaption>Competenze: media e migliore</figcaption>${radar(axes, { size: 230, label: 'Valore medio', compareLabel: 'Valore migliore' })}</figure>
    <figure><figcaption>Le medie del gruppo, su 100</figcaption><dl class="ro-meters">${average('Rancore', person => person.grievance, 'is-bad')}${average('Popolarità', person => person.popularity)}${average('Lealtà', person => person.profile?.loyalty)}${average('Affidabilità', person => person.profile?.reliability)}${average('Esperienza', person => person.profile?.experience)}</dl></figure></div>` });
}

// ---------- the politicians ----------
function personCard(person, { heldBy, listed }) {
  const band = bandOf(person.bond), lists = listed.get(person.id) ?? [], open = person.actions.filter(action => action.available), rest = [...open.slice(2), ...person.actions.filter(action => !action.available)];
  const top = Object.entries(person.profile?.skills ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `<article class="pp-card ro-person pp-role-${esc(person.role)} pp-bond-${esc(band)}" data-person="${esc(person.id)}" data-person-row="${esc(`${person.name} ${person.roleLabel}`.toLowerCase())}">
    <header>${face(person.id, 72)}<div><span class="pp-role">${esc(person.roleLabel)}</span><h3>${esc(person.name)}</h3><p>${esc(person.post)} · ${person.age} anni</p></div></header>
    <span class="pp-tags"><i class="pp-tag is-bond-${esc(band)}">Legame ${esc(BOND_BANDS.find(([id]) => id === band)?.[1].split(' (')[0].toLowerCase() ?? '')}</i>${heldBy.has(person.id) ? `<i class="pp-tag is-office">${esc(heldBy.get(person.id))}</i>` : ''}${lists.map(item => `<i class="pp-tag is-list">Lista ${esc(item.type)} · n. ${item.position}</i>`).join('')}</span>
    <dl class="ro-meters">${meter('Legame', person.bond)}${meter('Rancore', person.grievance, 'is-bad')}${meter('Popolarità', person.popularity)}</dl>
    <div class="ro-goal"><small>Ambizione</small><strong>${esc(person.ambition)}</strong>${gauge(person.progress, 'is-progress')}</div>
    ${top.length ? `<ul class="ro-top" aria-label="Competenze migliori">${top.map(([id, value]) => `<li><span>${esc(SKILL_LABELS[id])}</span><b>${Math.round(value)}</b></li>`).join('')}</ul>` : ''}
    ${person.memory.length ? `<p class="ro-memory is-${esc(person.memory[0].tone)}">${esc(person.memory[0].text)}</p>` : '<p class="ro-memory">Non ricorda ancora nulla di te.</p>'}
    ${open.length ? `<div class="pp-actions">${open.slice(0, 2).map(action => button('data-person-act', `${person.id}|${action.id}`, action)).join('')}</div>` : ''}
    <details class="pp-more"><summary>Scheda completa e altre azioni</summary>${skillGrid(person.profile)}${person.memory.length > 1 ? `<ul class="pp-memory">${person.memory.slice(1).map(item => `<li class="is-${esc(item.tone)}">${esc(item.text)}</li>`).join('')}</ul>` : ''}${rest.length ? actionBlock('data-person-act', person.id, rest) : ''}</details></article>`;
}
function peoplePanel(view, ui, lists, appointments) {
  const sortKey = ui.peopleSort && SORTS.some(([id]) => id === ui.peopleSort) ? ui.peopleSort : 'bond', compare = ui.peopleCompare ?? [];
  const ordered = [...view.people].sort((a, b) => sortValue(b, sortKey) - sortValue(a, sortKey) || a.name.localeCompare(b.name));
  // ONE set of controls (search, sort, filters) for the cards and the table: both follow the same order and filters
  const filtered = peopleFilters(ordered, ui, { positions: appointments?.positions, lists });
  return `<p class="ro-lead">Le persone con cui lavori ogni settimana: mentore, alleati, colleghi e rivali. Non sono tutti gli iscritti, che trovi nella pagina del partito.</p>${groupData(view.people)}${rosterToolbar(view.people, { sortKey, ui, query: ui.peopleSearch ?? '' })}
    <div class="pp-grid ro-people">${filtered.shown.map(person => personCard(person, filtered)).join('') || '<p class="pp-quiet">Nessuna persona per questi filtri.</p>'}</div>
    <details class="pp-fold pp-section" data-remember="persone-organico" data-fold-default="desktop" open><summary><span class="section-kicker">CONFRONTO</span><b>Tutti in una tabella</b></summary><div class="pp-squad${compare.length ? '' : ' is-alone'}"><div class="pp-squad-main">${rosterTable(view.people, { sortKey, compare, filtered })}</div><aside class="pp-compare" aria-label="Confronto tra profili">${comparePanel(view.people, compare)}</aside></div></details>
    ${view.log.length ? card({ kicker: 'NOVITÀ', title: 'Che cosa è successo', body: `<ul class="pp-log">${view.log.map(item => `<li>${esc(item.text)}</li>`).join('')}</ul>` }) : ''}`;
}

// ---------- the lists ----------
const LIST_NAME = { politiche: 'Elezioni politiche', europee: 'Elezioni europee', regionali: 'Elezioni regionali', comunali: 'Elezioni comunali', provinciali: 'Elezioni provinciali' };
// what one move does, read from the same functions the store uses: cost, who comes down, and the strength of the first four before and after
function moveSays(list, people, entry, direction) {
  const other = list.entries[entry.position - 1 + (direction === 'su' ? -1 : 1)];
  if (!other) return '';
  const before = listStrength(list, people), after = listStrength(moveOnList(list, entry.personId, direction), rememberListMove(people, list, entry.personId, direction, {}));
  const down = direction === 'su' ? other : entry;
  return `Costa 1 di capitale politico. ${down.player ? 'Scendi tu.' : `Scende ${down.name}: legame −5, rancore +9.`} Forza dei primi quattro: da ${signed(before)} a ${signed(after)}.`;
}
function ballotCard(type, list, { canEdit, roles, people, mark }) {
  const force = listStrength(list, people), last = list.entries.length;
  const row = entry => `<li class="ro-cand${entry.player ? ' is-player' : ''}${entry.position === 1 ? ' is-head' : ''}"><b class="ro-n">${entry.position}</b>${entry.player ? `<span class="ro-ghost is-you" aria-hidden="true">${glyph('star', 18)}</span>` : face(entry.personId, 44)}<div class="ro-cand-copy"><strong>${esc(entry.name)}</strong><span class="pp-tags">${entry.position === 1 ? '<i class="pp-tag is-office">Capolista</i>' : ''}${entry.player ? (entry.name === 'Tu' ? '' : '<i class="pp-tag is-list">Tu</i>') : roles.get(entry.personId) ? `<i class="pp-tag">${esc(roles.get(entry.personId))}</i>` : ''}</span><small>${esc(entry.why)}</small></div>${entry.player ? '<span class="ro-cand-m"></span>' : `<dl class="ro-cand-m">${Number.isFinite(entry.fitSkills) ? meter('Adatto al voto', entry.fitSkills, toneOf(entry.fitSkills)) : ''}${Number.isFinite(entry.popularity) ? meter('Popolarità', entry.popularity) : ''}${Number.isFinite(entry.loyalty) ? meter('Lealtà', entry.loyalty) : ''}</dl>`}${canEdit ? `<span class="pp-move"><button type="button" class="icon-button" data-list-move="${esc(type)}|${esc(entry.personId)}|su" aria-label="Sposta su ${esc(entry.name)}" title="${esc(moveSays(list, people, entry, 'su'))}"${entry.position === 1 ? ' disabled' : ''}>↑</button><button type="button" class="icon-button" data-list-move="${esc(type)}|${esc(entry.personId)}|giu" aria-label="Sposta giù ${esc(entry.name)}" title="${esc(moveSays(list, people, entry, 'giu'))}"${entry.position === last ? ' disabled' : ''}>↓</button></span>` : ''}</li>`;
  return `<article class="pp-ballot ro-ballot" data-list="${esc(type)}"><header>${mark}<div><span class="section-kicker">LISTA</span><h3>${esc(LIST_NAME[type] ?? type)}</h3></div>${list.edited ? badge('Modificata da te', 'warn') : badge('Proposta del partito', 'neutral')}</header>
    <dl class="ro-facts"><div><dt>Candidati in lista</dt><dd>${last}</dd></div><div><dt>Il tuo posto</dt><dd>${list.playerPosition ? `n. ${list.playerPosition}` : 'fuori'}</dd></div><div><dt>Forza dei primi quattro</dt><dd class="${force > 0 ? 'tone-good' : force < 0 ? 'tone-bad' : ''}">${signed(force)}</dd></div></dl>
    <ol>${list.entries.map(row).join('')}</ol></article>`;
}
function listsPanel(state, lists, view, mark) {
  const roles = new Map(view.people.map(person => [person.id, person.roleLabel])), canEdit = Boolean(lists?.canEdit);
  const ballots = Object.entries(lists?.lists ?? {}).map(([type, list]) => ballotCard(type, list, { canEdit, roles, people: state.people, mark })).join('');
  const how = canEdit ? 'Spostare un nome costa 1 di capitale politico: chi sale ti è grato (legame +5), chi scende se lo ricorda (legame −5, rancore +9). Una lista più forte porta qualche decimo in più nei sondaggi per quattro settimane.' : 'L’ordine lo decide il segretario: pesano ambizione, legame con la dirigenza, popolarità e competenze per quel voto. Quando guiderai il partito potrai cambiarlo.';
  return `<div class="pp-lists-head"><div>${canEdit ? '<p class="ro-lead">Le ambizioni, il legame con la dirigenza, la popolarità e il peso di ciascuno decidono l’ordine; il tuo posto in lista nasce da qui.</p>' : ''}<p class="ro-lead">${how}</p></div><button type="button" class="primary-button" data-list-compose>Componi la lista per la prossima elezione</button></div>${ballots ? `<div class="pp-ballots">${ballots}</div>` : empty('Nessuna lista ancora composta.')}`;
}

// ---------- the other parties ----------
function rivalsPanel(state, figures, logoOf) {
  if (!figures?.length) return empty('Le figure degli altri partiti compaiono con la prima settimana di gioco.');
  const act = (f, id, label, tag) => `<button type="button" class="pp-act${tag === 'Gratuita' ? ' is-free' : ''}" data-figure-act="${esc(f.id)}|${id}"${f.wait ? ` disabled title="Di nuovo possibile tra ${f.wait} settimane."` : ''}><span>${label}</span><small>${tag}</small></button>`;
  const person = (f, lead) => `<li class="pp-fig${lead ? ' is-lead' : ''}"><div class="pp-who-row">${face(f.id, lead ? 64 : 44)}<span><strong>${esc(f.name)}</strong><small>${esc(f.role)}</small></span></div><dl class="ro-meters">${meter('Legame con te', f.bond)}${meter('Rancore', f.grievance, 'is-bad')}${meter('Popolarità', f.popularity)}${meter('Lealtà al partito', f.loyalty)}</dl>${f.memory[0] ? `<p class="ro-memory">${esc(f.memory[0].text)}</p>` : ''}<div class="pp-actions">${act(f, 'dialoga', 'Apri un dialogo', '1 capitale politico')}${act(f, 'attacca', 'Attaccalo in pubblico', 'Gratuita')}</div>${f.wait ? `<small class="pp-quiet">Di nuovo possibile tra ${f.wait} settimane.</small>` : ''}</li>`;
  const card = party => {
    const force = state.world?.parties?.find(item => item.id === party.partyId) ?? {}, lead = party.figures.find(item => item.role === 'Leader') ?? party.figures[0], others = party.figures.filter(item => item !== lead);
    return `<article class="pp-rival ro-rival" style="--party:${esc(force.color ?? '#8c988b')}"><header>${emblem({ label: party.label, abbreviation: party.abbreviation, color: force.color, logo: logoOf(party.partyId) }, 'lg')}<div><h3>${esc(party.label)}</h3><small>${esc([force.position, Number.isFinite(force.share) ? `${num(force.share)}% nei sondaggi` : ''].filter(Boolean).join(' · '))}</small></div></header><ul>${person(lead, true)}</ul>${others.length ? `<details class="pp-more"><summary>Altre figure (${others.length})</summary><ul>${others.map(f => person(f, false)).join('')}</ul></details>` : ''}${party.list.length ? `<details class="pp-more"><summary>La sua lista (${party.list.length} nomi)</summary><ol class="pp-rival-list">${party.list.map(item => `<li><b>${item.position}</b> ${esc(item.name)} <small>${esc(item.why)}</small></li>`).join('')}</ol></details>` : ''}</article>`;
  };
  return `<p class="ro-lead">Ai congressi l’aspirante più forte prende la guida; con una scissione chi è meno leale se ne va e guida la nuova forza. I leader dei partiti di governo che ti sono ostili indeboliscono il tuo Governo.</p><div class="pp-rivals">${figures.map(card).join('')}</div>`;
}

// ---------- the page ----------
const TABS = [['politici', 'Politici'], ['incarichi', 'Incarichi'], ['liste', 'Liste elettorali'], ['altri', 'Altri partiti']];
export function renderPeoplePage(state, view, lists, figures = [], appointments = null, { tab = null, logoOf = () => null, identity = null } = {}) {
  GENDERS = new Map((view?.people ?? []).map(person => [person.id, person.gender ?? null]));
  if (!view) return `<section class="pp-empty"><p>Le persone del partito compaiono con la prima settimana di gioco.</p></section>`;
  const ui = state?.ui ?? {}, active = TABS.some(([id]) => id === tab) ? tab : 'politici', people = view.people;
  const posts = appointments?.positions ?? [], filled = posts.filter(position => position.holder).length;
  const party = state?.game?.party, mark = party ? emblem({ label: party.label, abbreviation: identity?.abbreviation, color: identity?.color ?? identity?.accent, logo: identity?.logo ?? null }, 'lg') : '';
  const body = active === 'incarichi' ? postsPanel(appointments) : active === 'liste' ? listsPanel(state, lists, view, mark) : active === 'altri' ? rivalsPanel(state, figures, logoOf) : peoplePanel(view, ui, lists, appointments);
  const count = { politici: people.length, incarichi: posts.length ? `${filled}/${posts.length}` : 0, liste: Object.keys(lists?.lists ?? {}).length, altri: figures?.length ?? 0 };
  return `<div class="pp-page ro-page" data-no-outline>${heroOf(state, view, lists, posts)}${sectionTabs('persone', TABS.map(([id, label]) => [id, label, count[id]]), active)}<div class="sx-body" role="tabpanel">${body}</div></div>`;
}
