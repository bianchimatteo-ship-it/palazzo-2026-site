// The interactive hemicycle of the Parlamento section: Camera and Senato apart, one marker per seat (real
// parliamentarians in office, the player's seat), colours by group or by party, filters by party, group and
// committee, a card for every parliamentarian and, for a simulated vote, the vote of every seat.
import { toneEdge } from '../data/party-brand.js?v=20261224-11';
import { chamberRoster, committeesOf, forceColorResolver, partyColors, seatColor, UNKNOWN_COLOR } from '../core/hemicycle.js?v=20261224-11';
import { individualVotes, VOTE_CHOICES, voteCatalog, voteSummary } from '../core/vote-engine.js?v=20261224-11';
import { BASIS_LABELS, electionListOf, groupAffiliation, groupLabel, politicianAffiliation } from '../data/repositories/party-links.js?v=20261224-11';
import { formatDate } from '../core/time.js?v=20261224-11';
import { placeholderPerson } from '../core/seat-roster.js?v=20261224-11';
import { glyph } from './visuals.js?v=20261224-11';
import { badge, esc, num, table } from './sections-kit.js?v=20261224-11';

import { HEMICYCLE_DEFAULTS } from './hemicycle-defaults.js?v=20261224-11';
export { HEMICYCLE_DEFAULTS };
export const ROSTER_PAGE = 40;
const CHAMBER_LABELS = { camera: 'Camera dei deputati', senato: 'Senato della Repubblica' };
const KIND_LABELS = { legge: 'Proposta di legge', decreto: 'Decreto-legge', manovra: 'Legge di bilancio', fiducia: 'Fiducia al governo' };
const LINE_LABELS = { favorevole: 'Favorevole', contrario: 'Contrario', astenuto: 'Astensione' };
const seatKey = seat => seat.player ? 'giocatore' : seat.person ? seat.person.id : `posto:${seat.groupId}:${seat.placeholderIndex}`;
const shortDate = date => date ? formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const personName = person => person?.fullName ?? person?.displayName ?? `${person?.firstName ?? ''} ${person?.lastName ?? ''}`.trim();
const plain = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const KIND_BADGES = { player: ['Tu', 'good'], real: ['Dato reale', 'good'], simulated: ['Simulato', 'warn'], free: ['Non attribuito', 'neutral'] };

// Everything the view needs, computed once per render.
export function hemicycleModel(state, { politicians = [], db = {}, view = {} } = {}) {
  const parliament = state.parliament;
  if (!parliament) return null;
  // A legislature born from a vote of the game: its members are not real people (no archive, no committees).
  const simulated = parliament.legislature?.reference === 'simulation';
  if (simulated) { politicians = []; db = {}; }
  const chamber = ['camera', 'senato'].includes(view.chamber) ? view.chamber : parliament.player?.chamber ?? 'camera';
  // The colour of a group or a party is the main colour of its force in the game (the world's, with the owner's corrections); a party merged into another takes the colour of the force that absorbed it.
  const forceColor = forceColorResolver(state.world);
  const people = simulated ? new Map((state.dataset?.politicians ?? []).map(item => [item.id, item])) : null;
  const roster = chamberRoster(parliament, chamber, { politicians, db, forceColor, people });
  // A seat of the scenario without a member in the verified archive has a person of the simulation, the same every time (full name, persistent id).
  if (!simulated) for (const seat of roster.seats) if (seat.placeholder) seat.ghost = placeholderPerson({ chamber, groupId: seat.groupId, index: seat.placeholderIndex });
  const forces = new Map((state.world?.parties ?? []).flatMap(force => [force.id, ...(force.mergedFrom ?? [])].map(id => [id, force])));
  const parties = partyColors(politicians, db, null, forceColor);
  // Only the votes of the Chambers in office (after a general election the old ones belong to the past legislature).
  const since = parliament.legislature?.firstSitting ?? parliament.legislature?.since ?? null;
  const votes = voteCatalog(parliament).filter(vote => vote.chamber === chamber && (!since || !vote.date || vote.date >= since));
  const vote = votes.find(item => item.id === view.vote) ?? null;
  const summary = vote ? voteSummary(vote) : null;
  const law = vote?.lawId ? (parliament.laws ?? []).find(item => item.id === vote.lawId) : null;
  const individual = summary ? individualVotes(summary, roster.seats, { playerBill: Boolean(law && !law.auto && law.origin !== 'governo') }) : null;
  const committees = (db.committees ?? []).filter(item => item.chamber === chamber);
  const committee = committees.find(item => item.id === view.committee) ?? null;
  const committeeIds = committee ? new Set((db.committeeMemberships ?? []).filter(row => row.committeeId === committee.id).map(row => row.politicianId)) : null;
  // The party of a seat: a real parliamentarian's documented party; in the Chambers of the game, the force of the person on the seat.
  const entityOf = seat => simulated ? (seat.partyId ? { id: seat.partyId } : null) : seat.person ? politicianAffiliation(seat.person, db)?.entity ?? null : null;
  const groupIds = new Set(roster.groups.map(group => group.groupId));
  const group = groupIds.has(view.group) ? view.group : '';
  const byGroup = new Map(roster.groups.map(item => [item.groupId, item]));
  // What the list, the search and the card say about a seat: who sits there (the player, a real parliamentarian, a person of the simulation), the id, the party, the territory.
  const factsCache = new Map();
  const factsOf = seat => {
    const key = seatKey(seat);
    let facts = factsCache.get(key);
    if (facts) return facts;
    const own = byGroup.get(seat.groupId);
    if (seat.player) { const me = state.dataset?.politicians?.find(item => item.id === state.career?.playerId); facts = { key, kind: 'player', name: me?.displayName ?? 'Il tuo politico', id: state.career?.playerId ?? null, party: forces.get(state.career?.partyId)?.label ?? null, territory: me?.region ?? null }; }
    else if (seat.person && simulated) facts = { key, kind: 'simulated', name: personName(seat.person), id: seat.person.id, party: seat.partyId ? forces.get(seat.partyId)?.label ?? null : null, territory: seat.person.region ?? seat.person.municipality ?? null };
    else if (seat.person) facts = { key, kind: 'real', name: personName(seat.person), id: seat.person.id, party: entityOf(seat)?.officialName ?? null, territory: seat.person.circoscription ?? null };
    else if (seat.ghost) facts = { key, kind: 'simulated', ghost: true, name: seat.ghost.fullName, id: seat.ghost.id, party: null, territory: null };
    else facts = { key, kind: 'free', name: 'Seggio del gruppo (eletto simulato)', id: null, party: null, territory: null };
    facts.groupName = own?.shortName ?? '';
    facts.search = plain([facts.name, facts.id, facts.groupName, own?.name, facts.party, facts.territory, seat.person?.constituency].filter(Boolean).join(' '));
    factsCache.set(key, facts);
    return facts;
  };
  const tokens = plain(view.q).split(/\s+/).filter(Boolean);
  const matches = seat => {
    if (tokens.length && !tokens.every(token => factsOf(seat).search.includes(token))) return false;
    if (view.territory && (view.territory === 'nessuno' ? factsOf(seat).territory : factsOf(seat).territory !== view.territory)) return false;
    if (group && seat.groupId !== group) return false;
    if (view.party) { const entity = entityOf(seat); if (view.party === 'nessuno' ? Boolean(entity) || !seat.person : entity?.id !== view.party) return false; }
    if (committeeIds && !(seat.person && committeeIds.has(seat.person.id))) return false;
    return true;
  };
  const playerParty = state.career?.partyId ?? null;
  const colorOf = (seat, index) => individual ? VOTE_CHOICES[individual.choices[index]].color
    : simulated && 'partyId' in seat ? seatColor(seat, { forceColor, groupColor: byGroup.get(seat.groupId)?.color })
    : seat.placeholder ? (simulated ? byGroup.get(seat.groupId)?.color ?? UNKNOWN_COLOR : UNKNOWN_COLOR)
    : view.colorBy === 'partito' ? (seat.player ? parties.get(playerParty)?.color ?? UNKNOWN_COLOR : parties.get(entityOf(seat)?.id)?.color ?? UNKNOWN_COLOR)
    : byGroup.get(seat.groupId)?.color ?? UNKNOWN_COLOR;
  const visible = roster.seats.filter(matches).length;
  const selected = view.selected ? roster.seats.find(seat => seatKey(seat) === view.selected) ?? null : null;
  const territories = new Map();
  for (const seat of roster.seats) { const territory = factsOf(seat).territory; if (territory) territories.set(territory, (territories.get(territory) ?? 0) + 1); }
  return { parliament, simulated, chamber, roster, parties, votes, vote, summary, law, individual, committees, committee, group, matches, colorOf, entityOf, byGroup, visible, selected, forces, forceColor, factsOf, territories: [...territories.entries()].sort((a, b) => a[0].localeCompare(b[0], 'it')), people: people ?? new Map() };
}

function svg(model, view) {
  const { roster } = model;
  const { layout } = roster;
  const circles = roster.seats.map((seat, index) => {
    const facts = model.factsOf(seat);
    const name = seat.player ? 'Il tuo seggio' : `${facts.name}${facts.kind === 'simulated' ? ' (persona simulata)' : ''}`;
    const label = `${name} · ${model.byGroup.get(seat.groupId)?.shortName ?? ''}${model.individual ? ` · ${VOTE_CHOICES[model.individual.choices[index]].label}` : ''}`;
    const edge = toneEdge(model.colorOf(seat, index));
    const classes = ['hemi-seat', edge ? `edge-${edge}` : '', model.matches(seat) ? '' : 'is-dim', seat.player ? 'is-player' : '', seat.placeholder ? 'is-placeholder' : '', model.selected && seatKey(model.selected) === seatKey(seat) ? 'is-selected' : ''].filter(Boolean).join(' ');
    return `<circle class="${classes}" cx="${seat.x}" cy="${seat.y}" r="${layout.radius.toFixed(1)}" fill="${model.colorOf(seat, index)}" data-hemi-seat="${esc(seatKey(seat))}"><title>${esc(label)}</title></circle>`;
  }).join('');
  const caption = model.summary ? `${num(model.summary.yes, 0)} sì · ${num(model.summary.against, 0)} no` : `${num(roster.total, 0)} seggi`;
  return `<svg class="hemi-svg" viewBox="0 0 ${layout.width} ${Math.round(layout.height)}" role="img" aria-label="${esc(`${CHAMBER_LABELS[model.chamber]}: ${roster.total} seggi${model.summary ? `, votazione simulata: ${model.summary.yes} favorevoli, ${model.summary.against} contrari, ${model.summary.abstain} astenuti` : ''}`)}">
    <g class="hemi-seats">${circles}</g>
    <text class="hemi-total" x="${layout.cx}" y="${Math.round(layout.cy - layout.cy * 0.12)}" text-anchor="middle">${esc(caption)}</text>
    <text class="hemi-sub" x="${layout.cx}" y="${Math.round(layout.cy - layout.cy * 0.12 + 26)}" text-anchor="middle">${esc(model.summary ? 'VOTAZIONE SIMULATA' : model.chamber === 'camera' ? 'CAMERA' : 'SENATO')}</text>
  </svg>`;
}

// The Chambers of the game: the colours are the forces' (not the groups'): one entry per force, with its seats, that filters the seats like a party does.
function forceLegend(model, view) {
  const counts = new Map();
  const first = new Map();
  model.roster.seats.forEach((seat, index) => { const key = seat.partyId ?? 'nessuno'; counts.set(key, (counts.get(key) ?? 0) + 1); if (!first.has(key)) first.set(key, index); });
  const groups = model.parliament.chambers?.[model.chamber]?.groups ?? [];
  const labelOf = id => id === 'nessuno' ? 'Senza forza (liste e indipendenti)' : model.forces.get(id)?.abbreviation || model.forces.get(id)?.label || groups.find(group => group.partyId === id)?.officialName || id;
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id, count]) => `<li><button type="button" class="${view.party === id ? 'active' : ''}" data-hemi-filter-party="${esc(id)}" aria-pressed="${view.party === id}"><i style="background:${model.colorOf(model.roster.seats[first.get(id)], first.get(id))}"></i><span>${esc(labelOf(id))}</span><b>${count}</b></button></li>`).join('');
  return `<ul class="hemi-legend">${rows}</ul><p class="sx-note">Ogni punto è una persona e ha il colore della sua forza; i gruppi del Misto restano distinti per forza. Durante una votazione i colori indicano il voto.</p>`;
}
function legend(model, view) {
  if (model.summary) return `<ul class="hemi-legend is-vote">${['favorevole', 'contrario', 'astenuto'].map(choice => `<li><i style="background:${VOTE_CHOICES[choice].color}"></i><span>${VOTE_CHOICES[choice].label}</span><b>${num(model.summary[{ favorevole: 'yes', contrario: 'against', astenuto: 'abstain' }[choice]], 0)}</b></li>`).join('')}${model.summary.secret ? `<li><i style="background:${VOTE_CHOICES.segreto.color}"></i><span>Voto segreto: singoli non noti</span></li>` : ''}</ul>`;
  if (model.simulated && model.roster.sitting) return forceLegend(model, view);
  if (view.colorBy === 'partito') {
    const counts = new Map();
    let unknown = 0;
    for (const seat of model.roster.seats) { const entity = model.entityOf(seat); if (entity) counts.set(entity.id, (counts.get(entity.id) ?? 0) + 1); else if (seat.person) unknown++; }
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => { const item = model.parties.get(id); return `<li><button type="button" class="${view.party === id ? 'active' : ''}" data-hemi-filter-party="${esc(id)}" aria-pressed="${view.party === id}"><i style="background:${item?.color ?? UNKNOWN_COLOR}"></i><span>${esc(item?.entity.abbreviation || item?.entity.officialName || id)}</span><b>${count}</b></button></li>`; }).join('');
    return `<ul class="hemi-legend">${rows}<li><button type="button" class="${view.party === 'nessuno' ? 'active' : ''}" data-hemi-filter-party="nessuno" aria-pressed="${view.party === 'nessuno'}"><i style="background:${UNKNOWN_COLOR}"></i><span>Partito non documentato</span><b>${unknown}</b></button></li></ul><p class="sx-note">Il partito è solo quello documentato (iscrizione con fonte o collegamento dell’amministratore): lista d’elezione e gruppo non sono il partito.</p>`;
  }
  return `<ul class="hemi-legend">${model.roster.groups.map(group => `<li><button type="button" class="${model.group === group.groupId ? 'active' : ''}" data-hemi-filter-group="${esc(group.groupId)}" aria-pressed="${model.group === group.groupId}"><i style="background:${group.color}"></i><span>${esc(group.shortName)}</span><b>${group.seats}</b></button></li>`).join('')}</ul>`;
}

// Search by name, id, group, party or territory, and the territory filter: the seats that do not match fade in the drawing, the list below shows only the ones that do.
function searchControls(model, view) {
  return `<label class="hemi-search">Cerca nella Camera<input type="search" data-hemi-filter="q" value="${esc(view.q)}" placeholder="Nome, gruppo, partito o territorio" autocomplete="off" maxlength="60" /></label>
    <label>Territorio<select data-hemi-filter="territory"><option value="">Tutti</option>${model.territories.map(([name, count]) => `<option value="${esc(name)}" ${view.territory === name ? 'selected' : ''}>${esc(name)} · ${count}</option>`).join('')}<option value="nessuno" ${view.territory === 'nessuno' ? 'selected' : ''}>Territorio non indicato</option></select></label>`;
}
function controls(model, view, counts) {
  if (model.simulated) return `<div class="hemi-controls">
    <div class="hemi-switch" role="group" aria-label="Camera">${['camera', 'senato'].map(chamber => `<button type="button" class="${model.chamber === chamber ? 'active' : ''}" data-hemi-chamber="${chamber}" aria-pressed="${model.chamber === chamber}">${chamber === 'camera' ? 'Camera' : 'Senato'} <small>${counts[chamber]}</small></button>`).join('')}</div>
    ${searchControls(model, view)}
    <label>Gruppo<select data-hemi-filter="group"><option value="">Tutti</option>${model.roster.groups.map(group => `<option value="${esc(group.groupId)}" ${model.group === group.groupId ? 'selected' : ''}>${esc(group.shortName)} · ${group.seats}</option>`).join('')}</select></label>
    <label>Votazione<select data-hemi-filter="vote" style="max-width:100%;text-overflow:ellipsis"><option value="">Composizione (nessuna)</option>${model.votes.map(item => `<option value="${esc(item.id)}" ${model.vote?.id === item.id ? 'selected' : ''}>${esc(`${shortDate(item.date)} · ${KIND_LABELS[item.kind] ?? 'Votazione'}: ${item.label ?? ''}`)}</option>`).join('')}</select></label>
    <button type="button" class="text-link" data-hemi-reset ${view.party || model.group || model.vote || view.q || view.territory ? '' : 'disabled'}>Azzera filtri</button>
  </div>`;
  const partyOptions = [...model.parties.values()].map(item => `<option value="${esc(item.entity.id)}" ${view.party === item.entity.id ? 'selected' : ''}>${esc(item.entity.officialName)} · ${item.count}</option>`).join('');
  return `<div class="hemi-controls">
    <div class="hemi-switch" role="group" aria-label="Camera">${['camera', 'senato'].map(chamber => `<button type="button" class="${model.chamber === chamber ? 'active' : ''}" data-hemi-chamber="${chamber}" aria-pressed="${model.chamber === chamber}">${chamber === 'camera' ? 'Camera' : 'Senato'} <small>${counts[chamber]}</small></button>`).join('')}</div>
    ${searchControls(model, view)}
    <div class="hemi-switch" role="group" aria-label="Colori">${[['gruppo', 'Per gruppo'], ['partito', 'Per partito']].map(([id, label]) => `<button type="button" class="${view.colorBy === id ? 'active' : ''}" data-hemi-color="${id}" aria-pressed="${view.colorBy === id}" ${model.summary ? 'disabled title="Durante una votazione i colori indicano il voto"' : ''}>${label}</button>`).join('')}</div>
    <label>Partito<select data-hemi-filter="party"><option value="">Tutti</option>${partyOptions}<option value="nessuno" ${view.party === 'nessuno' ? 'selected' : ''}>Partito non documentato</option></select></label>
    <label>Gruppo<select data-hemi-filter="group"><option value="">Tutti</option>${model.roster.groups.map(group => `<option value="${esc(group.groupId)}" ${model.group === group.groupId ? 'selected' : ''}>${esc(group.shortName)} · ${group.seats}</option>`).join('')}</select></label>
    <label>Commissione<select data-hemi-filter="committee"><option value="">Tutte</option>${model.committees.map(item => `<option value="${esc(item.id)}" ${model.committee?.id === item.id ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>
    <label>Votazione<select data-hemi-filter="vote" style="max-width:100%;text-overflow:ellipsis"><option value="">Composizione (nessuna)</option>${model.votes.map(item => `<option value="${esc(item.id)}" ${model.vote?.id === item.id ? 'selected' : ''}>${esc(`${shortDate(item.date)} · ${KIND_LABELS[item.kind] ?? 'Votazione'}: ${item.label ?? ''}`)}</option>`).join('')}</select></label>
    <button type="button" class="text-link" data-hemi-reset ${view.party || model.group || model.committee || model.vote || view.q || view.territory ? '' : 'disabled'}>Azzera filtri</button>
  </div>`;
}

// The card of the selected seat: identity from the verified dataset, the game's relation and the simulated vote.
function card(model, state, db, logoFor) {
  const seat = model.selected;
  if (!seat) return `<div class="hemi-card is-empty">${glyph('user', 22)}<p>Tocca un seggio per la scheda del parlamentare: partito, gruppo, ruolo, commissioni, collegio e, in una votazione, il voto simulato.</p></div>`;
  const index = model.roster.seats.indexOf(seat);
  const group = model.byGroup.get(seat.groupId);
  const choice = model.individual?.choices[index];
  const dissent = model.individual?.dissenters.find(item => item.index === index);
  const voteRow = choice ? `<div class="hemi-vote-row"><span class="section-kicker">VOTAZIONE SIMULATA</span>${choice === 'segreto' ? '<strong>Voto segreto: non noto</strong>' : `<strong style="--vote:${VOTE_CHOICES[choice].color}"><i></i>${VOTE_CHOICES[choice].label}</strong>`}${dissent ? `<small>Nella simulazione vota diversamente dal suo gruppo (${esc(LINE_LABELS[dissent.line].toLowerCase())}).</small>` : ''}${seat.person ? '<em>Voto generato dal gioco: non è un voto reale di questa persona.</em>' : ''}</div>` : '';
  const close = '<button type="button" class="hemi-close" data-hemi-close aria-label="Chiudi la scheda">×</button>';
  const locate = '<button type="button" class="text-link hemi-locate" data-hemi-locate>Mostra nell’elenco ↓</button>';
  if (seat.player) {
    const player = state.dataset?.politicians?.find(item => item.id === state.career?.playerId);
    const role = state.parliament?.careerStanding?.committeeRole?.title ?? 'Componente del gruppo';
    return `<div class="hemi-card is-player">${close}<span class="section-kicker">IL TUO SEGGIO · SIMULAZIONE</span><h3>${esc(player?.displayName ?? 'Il tuo politico')}</h3><p class="hemi-badges">${badge('TU', 'good')}</p><dl class="hemi-facts"><div><dt>Gruppo</dt><dd>${esc(group?.name ?? '—')}</dd></div><div><dt>Ruolo</dt><dd>${esc(role)}</dd></div><div><dt>Camera</dt><dd>${esc(CHAMBER_LABELS[model.chamber])}</dd></div></dl>${voteRow}<button class="text-link" data-section-tab="carriera" data-section-tab-value="progressione">Incarichi e probabilità ${glyph('route', 14)}</button>${locate}</div>`;
  }
  if (seat.person && model.simulated) {
    const person = seat.person;
    const roster = model.parliament.chambers?.[model.chamber]?.roster;
    const force = seat.partyId ? model.forces.get(seat.partyId)?.label ?? group?.name ?? null : null;
    const terms = (person.terms ?? []).map(term => `${esc(term.assembly)} · ${esc(shortDate(term.since))} – ${esc(shortDate(term.until))}`);
    return `<div class="hemi-card">${close}<header><span class="hemi-card-mark" style="background:${model.colorOf(seat, index)}"></span><div><span class="section-kicker">${model.chamber === 'camera' ? 'DEPUTATO' : 'SENATORE'} · PERSONA DELLA SIMULAZIONE</span><h3>${esc(personName(person))}</h3></div></header>
      <p class="hemi-badges">${badge('SIMULATO', 'warn')}</p>
      <dl class="hemi-facts">
        <div><dt>Identificativo</dt><dd><code>${esc(person.id)}</code><small>sempre lo stesso per tutto il mandato</small></dd></div>
        <div><dt>Partito</dt><dd>${force ? esc(force) : 'Nessuna forza: lista territoriale o indipendente'}</dd></div>
        <div><dt>Gruppo</dt><dd>${esc(group?.name ?? '—')}</dd></div>
        <div><dt>Ruolo</dt><dd>${model.chamber === 'camera' ? 'Deputato' : 'Senatore'}${seat.origin === 'existing' ? ' · già noto al gioco' : ''}</dd></div>
        <div><dt>Eletto</dt><dd>${esc(roster?.label ?? 'Legislatura simulata')}<small>${esc(shortDate(roster?.date))}</small></dd></div>
        ${terms.length ? `<div><dt>Mandati precedenti</dt><dd>${terms.join('<br>')}</dd></div>` : ''}
        ${person.member ? `<div><dt>Rapporto con te</dt><dd>${num(person.member.relation, 0)}/100<small>legame con il gruppo ${num(person.member.loyalty, 0)}/100 · in questa collocazione dal ${esc(shortDate(person.member.since))}</small></dd></div>` : ''}
        ${person.member?.history?.length ? `<div><dt>Percorso</dt><dd>${person.member.history.slice(-3).map(item => `${esc(shortDate(item.date))} · ${esc(item.text)}`).join('<br>')}</dd></div>` : ''}
      </dl>${voteRow}
      <p class="sx-note">Persona della simulazione: non esiste nei dati reali, la crea il gioco per questo seggio e la tiene finché dura il mandato.</p>${locate}</div>`;
  }
  if (!seat.person && model.simulated) return `<div class="hemi-card">${close}<span class="section-kicker">SEGGIO DEL GRUPPO · LEGISLATURA SIMULATA</span><h3>${esc(group?.shortName ?? 'Gruppo')}</h3><p class="sx-note">Un eletto della partita: le Camere nate dal voto simulato non hanno parlamentari reali. Il gruppo ha ${num(group?.seats ?? 0, 0)} seggi.</p>${voteRow}</div>`;
  if (seat.ghost) return `<div class="hemi-card">${close}<header><span class="hemi-card-mark" style="background:${model.colorOf(seat, index)}"></span><div><span class="section-kicker">${model.chamber === 'camera' ? 'DEPUTATO' : 'SENATORE'} · PERSONA DELLA SIMULAZIONE</span><h3>${esc(seat.ghost.fullName)}</h3></div></header><p class="hemi-badges">${badge('SIMULATO', 'warn')}</p>
    <dl class="hemi-facts"><div><dt>Identificativo</dt><dd><code>${esc(seat.ghost.id)}</code><small>sempre lo stesso per questo seggio</small></dd></div><div><dt>Gruppo</dt><dd>${esc(group?.name ?? '—')}</dd></div><div><dt>Ruolo</dt><dd>${model.chamber === 'camera' ? 'Deputato' : 'Senatore'}</dd></div></dl>${voteRow}
    <p class="sx-note">Nello scenario il gruppo ha più seggi dei componenti presenti nell’archivio verificato: questo seggio è affidato a una persona della simulazione, che non esiste nei dati reali e non sostituisce nessun parlamentare reale.</p>${locate}</div>`;
  if (!seat.person) return `<div class="hemi-card">${close}<span class="section-kicker">SEGGIO DEL GRUPPO · SCENARIO</span><h3>${esc(group?.shortName ?? 'Gruppo')}</h3><p class="sx-note">Nello scenario il gruppo ha più seggi dei componenti presenti nell’archivio verificato: questo seggio non è attribuito a nessuna persona reale.</p>${voteRow}</div>`;
  const person = seat.person;
  const affiliation = politicianAffiliation(person, db);
  const logo = affiliation?.entity ? logoFor(affiliation.entity) : null;
  const groupInfo = groupAffiliation(person, db);
  const list = electionListOf(person, db);
  const offices = (db.offices ?? []).filter(item => item.politicianId === person.id && !item.endDate && !/mandate$/.test(item.id)).map(item => item.title);
  const committees = committeesOf(person.id, db);
  const contact = (state.game?.contacts ?? []).find(item => item.person?.id === person.id);
  const busy = !state.game || state.game.status === 'ended' || state.game.week.ap < 1 || state.game.resources.politicalCapital < 1 || state.campaign?.status === 'active';
  return `<div class="hemi-card">${close}
    <header>${logo ? `<img src="${esc(logo)}" alt="${esc(`Logo di ${affiliation.entity.officialName}`)}" loading="lazy" />` : `<span class="hemi-card-mark" style="background:${model.colorOf(seat, index)}"></span>`}<div><span class="section-kicker">${esc(model.chamber === 'camera' ? 'DEPUTATO · DATO REALE' : 'SENATORE · DATO REALE')}</span><h3>${esc(personName(person))}</h3></div></header>
    <dl class="hemi-facts">
      <div><dt>Partito</dt><dd>${affiliation ? `${esc(affiliation.entity.officialName)}<small>${esc(BASIS_LABELS[affiliation.basis] ?? affiliation.detail ?? '')}</small>` : 'Non documentato nell’archivio'}</dd></div>
      <div><dt>Gruppo</dt><dd>${esc(groupLabel(groupInfo) ?? group?.name ?? '—')}</dd></div>
      <div><dt>Ruolo</dt><dd>${offices.length ? offices.map(esc).join('<br>') : model.chamber === 'camera' ? 'Deputato' : 'Senatore'}</dd></div>
      <div><dt>${model.chamber === 'camera' ? 'Collegio e circoscrizione' : 'Circoscrizione'}</dt><dd>${esc([person.constituency, person.circoscription].filter(Boolean).join(' · ') || 'Non indicata nella fonte')}</dd></div>
      ${list ? `<div><dt>Eletto nel 2022 con</dt><dd>${esc(list.label)}<small>lista d’elezione, non il partito attuale</small></dd></div>` : ''}
      <div><dt>Commissioni</dt><dd>${committees.length ? committees.map(row => `${esc(row.committee.name)}${row.role !== 'Componente' ? ` · <b>${esc(row.role.toLowerCase())}</b>` : ''}${row.groupLeader ? ' · capogruppo in commissione' : ''}`).join('<br>') : 'Nessuna commissione permanente nella fonte'}</dd></div>
      <div><dt>In carica dal</dt><dd>${esc(shortDate(person.termStart))}</dd></div>
    </dl>
    ${voteRow}
    <p class="hemi-badges">${badge('DATO REALE VERIFICATO', 'good')}</p>
    ${contact ? `<div class="hemi-relation"><span>Rapporto con te (simulato)</span><b>${num(contact.relation, 0)}/100</b><button class="secondary-button" data-game-activity="incontro-parlamentare" data-activity-target-value="${esc(person.id)}" ${busy ? 'disabled' : ''}>Incontra · 1 giorno</button></div>` : ''}
    <p class="sx-note">Identità, gruppo, incarichi e commissioni dal dataset verificato${person.verifiedAt ? ` (${esc(shortDate(person.verifiedAt))})` : ''}.${person.sourceUrl ? ` <a href="${esc(person.sourceUrl)}" target="_blank" rel="noopener noreferrer">Scheda ufficiale ↗</a>` : ''}</p>${locate}
  </div>`;
}

function votePanel(model, db) {
  const summary = model.summary;
  if (!summary) return '';
  const outcome = summary.kind === 'fiducia' ? (summary.passed ? ['Fiducia ottenuta', 'good'] : ['Fiducia negata', 'bad']) : summary.passed ? ['Approvata', 'good'] : ['Respinta', 'bad'];
  const rows = summary.groups.map(row => {
    const group = model.byGroup.get(row.groupId);
    return { _class: '', group: `<span class="hemi-group-cell"><i style="background:${group?.color ?? UNKNOWN_COLOR}"></i>${esc(group?.shortName ?? row.groupId)}</span>`, seats: num(row.seats, 0), yes: num(row.yes, 0), no: num(row.no, 0), abstain: num(row.abstain, 0), line: esc(LINE_LABELS[row.line] ?? row.line), dissent: summary.secret ? '—' : num(row.dissent, 0), snipers: summary.secret ? num(row.snipers, 0) : '—' };
  });
  const people = model.simulated ? model.people : new Map((db.politicians ?? []).map(person => [person.id, person]));
  const dissenters = model.individual?.dissenters ?? [];
  const names = dissenters.slice(0, 16).map(item => `<li><span>${item.player ? '<b>Tu</b>' : esc(personName(people.get(item.personId)) || 'Seggio non attribuito')}</span><small>${esc(model.byGroup.get(item.groupId)?.shortName ?? '')} · ${esc(VOTE_CHOICES[item.choice].label.toLowerCase())} (linea: ${esc(LINE_LABELS[item.line].toLowerCase())})</small></li>`).join('');
  const bar = summary.total ? `<div class="hemi-vote-bar" role="img" aria-label="${esc(`${summary.yes} favorevoli, ${summary.against} contrari, ${summary.abstain} astenuti su ${summary.total}`)}"><i style="width:${summary.yes / summary.total * 100}%;background:${VOTE_CHOICES.favorevole.color}"></i><i style="width:${summary.against / summary.total * 100}%;background:${VOTE_CHOICES.contrario.color}"></i><i style="width:${summary.abstain / summary.total * 100}%;background:${VOTE_CHOICES.astenuto.color}"></i>${summary.needed ? `<b style="left:${summary.needed / summary.total * 100}%" title="Maggioranza richiesta"></b>` : ''}</div>` : '';
  return `<section class="hemi-vote">
    <header><div>${badge('VOTAZIONE SIMULATA', 'warn')} ${badge(outcome[0], outcome[1])}${summary.secret ? ` ${badge('Voto segreto')}` : ''}</div><h3>${esc(summary.label ?? KIND_LABELS[summary.kind])}</h3><small>${esc(KIND_LABELS[summary.kind] ?? 'Votazione')} · ${esc(CHAMBER_LABELS[summary.chamber])} · ${esc(shortDate(summary.date))}</small></header>
    <div class="hemi-vote-totals"><div><small>Favorevoli</small><strong>${num(summary.yes, 0)}</strong></div><div><small>Contrari</small><strong>${num(summary.against, 0)}</strong></div><div><small>Astenuti</small><strong>${num(summary.abstain, 0)}</strong></div><div><small>Maggioranza richiesta</small><strong>${summary.needed ? num(summary.needed, 0) : '—'}</strong></div><div><small>${summary.secret ? 'Franchi tiratori stimati' : 'Voti discordanti'}</small><strong>${num(summary.secret ? summary.snipers : summary.dissent, 0)}</strong></div></div>
    ${bar}
    ${summary.groups.length ? table([['group', 'Gruppo'], ['seats', 'Seggi', 'num'], ['yes', 'Sì', 'num'], ['no', 'No', 'num'], ['abstain', 'Astenuti', 'num'], ['line', 'Linea', 'nowrap'], ['dissent', 'Discordanti', 'num'], ['snipers', 'Franchi tiratori', 'num']], rows) : '<p class="sx-empty">Dettaglio per gruppo non disponibile per questa votazione (registrata prima dell’aggiornamento).</p>'}
    ${summary.secret ? '<p class="sx-note">Nel voto segreto nessuno sa chi ha votato cosa: i franchi tiratori sono una stima (voti mancati alla maggioranza rispetto a un gruppo compatto), mai attribuita a una persona.</p>' : dissenters.length ? `<div class="hemi-dissent"><span class="section-kicker">VOTI DIVERSI DALLA LINEA DEL GRUPPO · SIMULATI</span><ul>${names}</ul>${dissenters.length > 16 ? `<p class="sx-note">e altri ${dissenters.length - 16}.</p>` : ''}</div>` : '<p class="sx-note">Tutti i gruppi hanno votato compatti.</p>'}
    <p class="sx-note"><b>VOTAZIONE SIMULATA</b>: il gioco decide i voti di ogni gruppo; i voti dei singoli parlamentari reali sono ricostruiti da quei totali e non corrispondono a votazioni reali.</p>
  </section>`;
}

function committeePanel(model, db) {
  const committee = model.committee;
  if (!committee) return '';
  const people = new Map((db.politicians ?? []).map(person => [person.id, person]));
  const rows = (db.committeeMemberships ?? []).filter(row => row.committeeId === committee.id);
  const officers = ['Presidente', 'Vicepresidente', 'Segretario'].map(role => [role, rows.filter(row => row.role === role).map(row => personName(people.get(row.politicianId)))]);
  return `<section class="hemi-committee"><span class="section-kicker">COMMISSIONE PERMANENTE · DATO REALE</span><h3>${esc(committee.name)}</h3><dl class="hemi-facts">${officers.map(([role, names]) => `<div><dt>${role === 'Presidente' ? 'Presidenza' : role === 'Vicepresidente' ? 'Vicepresidenti' : 'Segretari'}</dt><dd>${names.length ? names.map(esc).join(', ') : role === 'Presidente' ? 'Vacante secondo la fonte' : '—'}</dd></div>`).join('')}<div><dt>Componenti in carica</dt><dd>${rows.length}</dd></div></dl><p class="sx-note">Fonte: ${esc(committee.sourceName)} · verificata il ${esc(shortDate(committee.verifiedAt))}. <a href="${esc(committee.sourceUrl)}" target="_blank" rel="noopener noreferrer">Dati ufficiali ↗</a></p></section>`;
}

// The members of the Chamber as a searchable list (alphabetical), the same seats as the drawing: the filters and the search above fade the dots that do not match and shorten this list, a row selects
// the seat (card and highlighted dot), and the card finds its row again. Also the accessible alternative to the drawing (keyboard, screen readers).
function rosterList(model, view) {
  const rows = model.roster.seats.filter(model.matches).map(seat => ({ seat, facts: model.factsOf(seat) })).sort((a, b) => a.facts.name.localeCompare(b.facts.name, 'it') || a.facts.key.localeCompare(b.facts.key));
  const selectedKey = model.selected ? seatKey(model.selected) : null;
  const at = selectedKey ? rows.findIndex(item => item.facts.key === selectedKey) : -1;
  // The page grows to show the selected seat (the card's "Mostra nell’elenco").
  const limit = Math.max(Number(view.limit) || ROSTER_PAGE, at >= 0 ? Math.ceil((at + 1) / ROSTER_PAGE) * ROSTER_PAGE : 0);
  const items = rows.slice(0, limit).map(({ seat, facts }) => {
    const [label, tone] = KIND_BADGES[facts.kind];
    const detail = [model.byGroup.get(seat.groupId)?.shortName, facts.party, facts.territory].filter(Boolean).join(' · ');
    return `<li><button type="button" class="${facts.key === selectedKey ? 'active' : ''}" data-hemi-seat="${esc(facts.key)}" data-hemi-scroll="card" aria-pressed="${facts.key === selectedKey}"><i style="background:${model.colorOf(seat, model.roster.seats.indexOf(seat))}"></i><span><strong>${esc(facts.name)}</strong><small>${esc(detail)}</small></span>${badge(label, tone)}</button></li>`;
  }).join('');
  const filtered = Boolean(view.q || view.territory || view.party || model.group || model.committee);
  const head = `<div class="hemi-roster-head"><span class="section-kicker">ELENCO DEI COMPONENTI</span><b>${num(rows.length, 0)}${filtered ? ` di ${num(model.roster.total, 0)}` : ''} ${rows.length === 1 ? 'seggio' : 'seggi'}</b></div>`;
  const open = filtered || Boolean(model.selected) ? ' open' : '';
  if (!rows.length) return `<details class="hemi-roster" data-remember="hemi-roster"${open}><summary>${head}</summary><p class="sx-empty">Nessun seggio corrisponde alla ricerca: prova con meno parole o azzera i filtri.</p></details>`;
  return `<details class="hemi-roster" data-remember="hemi-roster"${open}><summary>${head}</summary><ul class="hemi-members hemi-roster-list">${items}</ul>${rows.length > limit ? `<div class="catalog-pagination"><span>Mostrati ${num(limit, 0)} di ${num(rows.length, 0)}</span><button type="button" class="secondary-button" data-hemi-more>Mostra altri ${ROSTER_PAGE}</button></div>` : ''}</details>`;
}

export function renderHemicycle(state, { politicians = [], db = {}, view = {}, logoFor = () => null } = {}) {
  const settings = { ...HEMICYCLE_DEFAULTS, ...view };
  const model = hemicycleModel(state, { politicians, db, view: settings });
  if (!model) return '';
  if (!politicians.length && !model.simulated) return `<section class="hemicycle sx-card" id="hemicycle"><span class="section-kicker">EMICICLO INTERATTIVO</span><p class="sx-empty">Carico i parlamentari in carica…</p></section>`;
  const counts = Object.fromEntries(['camera', 'senato'].map(chamber => [chamber, (state.parliament.chambers?.[chamber]?.groups ?? []).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0)]));
  const placeholders = model.simulated ? 0 : model.roster.groups.reduce((sum, group) => sum + group.placeholders, 0);
  const intro = model.simulated
    ? `Ogni punto è un seggio della ${esc(state.parliament.legislature?.label ?? 'legislatura simulata')} e ha la sua persona: i gruppi nati dal voto della partita, il tuo seggio, gli eletti già noti al gioco e persone della simulazione, ognuna con il colore della sua forza. Nessun parlamentare reale siede in queste Camere. La disposizione è grafica; i gruppi vanno da sinistra a destra secondo la collocazione dei partiti.`
    : 'Ogni punto è un seggio: parlamentari reali in carica (dati verificati) e il tuo seggio nella partita. La disposizione è grafica, non la posizione fisica in Aula; i gruppi vanno da sinistra a destra secondo la collocazione dei loro componenti.';
  return `<section class="hemicycle" id="hemicycle">
    <header class="hemi-head"><div><span class="section-kicker">EMICICLO INTERATTIVO · RAPPRESENTAZIONE GRAFICA</span><h2>${esc(CHAMBER_LABELS[model.chamber])}</h2><p>${intro}</p></div>${model.votes.length ? `<button type="button" class="primary-button aula-enter" data-aula-open="${esc((model.vote ?? model.votes[0]).id)}" data-aula-chamber="${esc(model.chamber)}">RIVEDI L’ESITO IN AULA</button>` : ''}<span class="hemi-count">${model.visible === model.roster.total ? `${num(model.roster.total, 0)} seggi` : `${num(model.visible, 0)} di ${num(model.roster.total, 0)}`}</span></header>
    ${controls(model, settings, counts)}
    <div class="hemi-layout">
      <div class="hemi-stage">${svg(model, settings)}<details class="hemi-legend-fold" data-remember="hemi-legend" open><summary>${model.simulated ? 'Gruppi e forze' : settings.colorBy === 'partito' ? 'Partiti' : 'Gruppi parlamentari'}</summary>${legend(model, settings)}</details>${placeholders ? `<p class="sx-note">${placeholders} ${placeholders === 1 ? 'seggio' : 'seggi'} dello scenario senza un componente nell’archivio verificato: sono in grigio e non sono attribuiti a nessuno.</p>` : ''}</div>
      <aside class="hemi-side">${card(model, state, db, logoFor)}${model.simulated ? '' : committeePanel(model, db)}${rosterList(model, settings)}</aside>
    </div>
    ${votePanel(model, db)}
  </section>`;
}
