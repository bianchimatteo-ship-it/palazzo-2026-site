// The political agenda: every dated commitment of the career in one calendar — votes and candidacy windows,
// candidate selection, congresses, promises to verify, pending consequences, decrees to convert, allies' demands,
// investments that expire and decisions held until a date. Read-only: it derives everything from the state.
import { advanceDays, formatDate } from './time.js?v=20261226-1';
import { crownText, formAllows, formHasPresident, formOf } from './game-modes.js?v=20261226-1';
import { isSecretary, upcomingElections, upcomingRounds } from './career-engine.js?v=20261226-1';
import { SELECTION_LEAD_DAYS } from '../data/simulation/organization-rules.js?v=20261226-1';
import { presidencySchedule, termEndOf, whiteSemester } from './presidency-engine.js?v=20261226-1';

export const AGENDA_KINDS = Object.freeze({
  elezione: { label: 'Elezioni', icon: 'ballot' },
  candidature: { label: 'Candidature', icon: 'ballot' },
  campagna: { label: 'Campagna', icon: 'megaphone' },
  selezione: { label: 'Selezione dei candidati', icon: 'users' },
  congresso: { label: 'Congresso', icon: 'crown' },
  promessa: { label: 'Promessa', icon: 'target' },
  conseguenza: { label: 'Conseguenza', icon: 'route' },
  decreto: { label: 'Decreto-legge', icon: 'law' },
  alleato: { label: 'Richiesta di un alleato', icon: 'link' },
  investimento: { label: 'Investimento', icon: 'money' },
  decisione: { label: 'Decisione', icon: 'alert' },
  legislatura: { label: 'Legislatura e governo', icon: 'dome' },
  quirinale: { label: 'Quirinale', icon: 'dome' }
});
const CLOSED = ['approved', 'rejected', 'lapsed'];
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86400000);
// The date a future week of the career begins (weeks last seven days from the start of the current one).
export function weekDate(game, week) {
  const start = game?.week?.startedAt;
  if (!start || !Number.isFinite(week)) return null;
  return advanceDays(start, (week - (game.week.index ?? 0)) * 7);
}

// agendaCalendar(state) → [{ id, date, kind, title, detail, tone, urgent, days, action }] sorted by date.
export function agendaCalendar(state, { horizonDays = 730 } = {}) {
  const game = state?.game;
  if (!game) return [];
  const today = state.clock?.currentDate ?? game.week?.startedAt;
  const items = [];
  const add = item => {
    if (!item.date) return;
    const days = daysBetween(today, item.date);
    if (days < 0 || days > horizonDays) return;
    items.push({ tone: 'neutral', urgent: false, action: null, ...item, days });
  };
  const campaign = state.campaign;
  const party = game.party;
  // the consultation a «regime autoritario» calls: the day of the vote and the deposit of the lists, from the same clock the regime reads
  const ballot = state.regime && !state.regime.ended ? state.regime.ballot : null;
  if (ballot) {
    const left = ballot.week - game.week.index, filing = left - 12;
    if (filing > 0) add({ id: `consultazione-${ballot.week}-liste`, date: advanceDays(today, filing * 7), kind: 'candidature', title: 'Si apre il deposito delle liste della consultazione', detail: 'Il consiglio di vigilanza decide chi è ammesso.' });
    if (left > 0) add({ id: `consultazione-${ballot.week}`, date: advanceDays(today, left * 7), kind: 'elezione', title: 'Consultazione del regime', detail: ballot.admitted === false ? 'La lista dell’opposizione è esclusa.' : ballot.admitted ? 'La lista dell’opposizione è ammessa.' : 'Il voto è fissato e sorvegliato dal regime.' });
  }
  // Votes: when the candidacy window opens and closes, and the day of the vote.
  for (const entry of upcomingElections(game)) {
    if (entry.status === 'upcoming') {
      add({ id: `${entry.id}-apertura`, date: entry.windowOpensAt, kind: 'candidature', title: `Si aprono le candidature: ${entry.label}`, detail: `Finestra fino al ${formatDate(entry.windowClosesAt)}${entry.early ? ' · elezioni anticipate' : ''}.`, action: { type: 'fastforward', election: entry } });
      if (party?.affiliation === 'member' && !party.org?.selections?.[entry.id]) add({ id: `${entry.id}-selezione`, date: advanceDays(entry.windowOpensAt, -SELECTION_LEAD_DAYS), kind: 'selezione', title: `Il partito sceglie i candidati: ${entry.label}`, detail: 'Il metodo di selezione pesa sulla tua candidatura: arrivaci con sostegno interno alto.' });
    }
    if (entry.status === 'open') add({ id: `${entry.id}-chiusura`, date: entry.windowClosesAt, kind: 'candidature', title: `Ultimo giorno per candidarti: ${entry.label}`, detail: 'Se non ti candidi, un mandato dello stesso tipo si conclude.', tone: 'warn', urgent: true, action: { type: 'tab', section: 'elezioni', tab: 'campagna' } });
    if (entry.status !== 'missed') add({ id: `${entry.id}-voto`, date: entry.electionDate, kind: 'elezione', title: `Si vota: ${entry.label}`, detail: entry.status === 'running' ? 'Sei in campagna.' : entry.status === 'open' ? 'Candidature aperte.' : 'In calendario.', tone: entry.status === 'running' ? 'warn' : 'neutral', action: { type: 'nav', page: 'elezioni' } });
  }
  // The races of the party in other comuni, provinces and regions (state.races): the windows open and close, the candidate has to be chosen and confirmed, and the vote comes — all of it where the player
  // sees it, not only in the page of the candidacies. A decision with a deadline (the secretary must name the candidate) is told apart from the news (a window that opens, a vote that is held).
  {
    const secretary = Boolean(party) && isSecretary(party);
    const own = new Set(upcomingElections(game).map(entry => `${entry.type}|${entry.electionDate}`));
    const races = (state.races?.items ?? []).filter(race => !['held', 'missed'].includes(race.status) && race.windowClosesAt && race.electionDate >= today)
      .filter(race => !(race.candidacy?.kind === 'player' && own.has(`${race.level}|${race.electionDate}`)));
    const open = race => today >= race.windowOpensAt && today <= race.windowClosesAt;
    const needs = race => secretary && open(race) && !race.candidacy;
    // the nearest ones, with the ones waiting for the secretary first: a calendar of hundreds of comuni would hide what is due
    const shown = [...races].sort((a, b) => Number(needs(b)) - Number(needs(a)) || a.windowOpensAt.localeCompare(b.windowOpensAt)).slice(0, 10);
    for (const race of shown) {
      const place = race.territory?.name ?? race.label;
      if (today < race.windowOpensAt) add({ id: `${race.id}-apertura`, date: race.windowOpensAt, kind: 'candidature', title: `Si aprono le candidature: ${race.label}`, detail: `Finestra fino al ${formatDate(race.windowClosesAt)}${secretary ? ': tocca a te indicare chi corre per il partito' : ''}.`, action: { type: 'nav', page: 'elezioni' } });
      if (needs(race)) add({ id: `${race.id}-scelta`, date: race.windowClosesAt, kind: 'candidature', title: `Scegli il candidato del partito: ${place}`, detail: `Ultimo giorno per indicare chi corre a ${place} (${race.label}). Senza una scelta il partito non presenta il suo candidato.`, tone: 'warn', urgent: daysBetween(today, race.windowClosesAt) <= 7, action: { type: 'tab', section: 'elezioni', tab: 'candidatura' }, decision: true });
      else if (open(race) && race.candidacy) add({ id: `${race.id}-chiusura`, date: race.windowClosesAt, kind: 'candidature', title: `Si chiudono le candidature: ${place}`, detail: `Candidato del partito: ${race.candidacy.label ?? 'confermato'}.`, tone: 'good' });
      add({ id: `${race.id}-voto`, date: race.electionDate, kind: 'elezione', title: `Si vota: ${race.label}`, detail: race.candidacy ? `Candidato: ${race.candidacy.label ?? 'confermato'}${race.candidacy.kind === 'player' ? ' (tu)' : ''}.` : 'Il partito non ha un candidato.', tone: race.candidacy?.kind === 'player' ? 'warn' : 'neutral', action: { type: 'nav', page: 'elezioni' } });
    }
  }
  // Parliament: the votes of the Chamber the player sits in that wait for how he votes (the seat follows the line of the group if he does not decide), and the confidence of the Government.
  if (state.parliament?.player?.chamber) {
    const mine = state.parliament.player.chamber;
    const due = advanceDays(game.week?.startedAt ?? today, 6);
    const votes = (state.parliament.laws ?? []).filter(law => ['final-vote', 'other-chamber'].includes(law.stage) && law.currentChamber === mine && !CLOSED.includes(law.stage) && !law.pendingPlayerVote).slice(0, 3);
    for (const law of votes) add({ id: `voto-${law.id}-${law.stage}`, date: due >= today ? due : today, kind: 'decisione', title: `Voto in Aula: «${law.title}»`, detail: 'Decidi come votare prima della chiusura della settimana; senza una scelta il tuo seggio segue la linea del gruppo.', tone: 'warn', urgent: true, action: { type: 'nav', page: 'leggi' }, decision: true });
    const government = state.parliament.government;
    if (government?.status === 'awaiting-confidence') add({ id: `fiducia-${government.id}`, date: due >= today ? due : today, kind: 'legislatura', title: `Voto di fiducia: ${government.name ?? 'il nuovo governo'}`, detail: 'Il governo chiede la fiducia alle Camere: puoi decidere come vota il tuo seggio.', tone: 'warn', urgent: true, action: { type: 'nav', page: 'governo' }, decision: true });
  }
  // The yearly round (a year without a vote of the player's own): the campaign in the comuni at the polls.
  for (const round of upcomingRounds(game)) {
    if (round.status === 'upcoming') add({ id: `${round.id}-campagna`, date: round.windowOpensAt, kind: 'campagna', title: `${round.label}: ${party ? 'il partito chiede' : 'le liste civiche chiedono'} il tuo impegno`, detail: 'Nessun voto tuo quest’anno: si vota nei comuni e puoi fare campagna per i candidati.' });
    add({ id: `${round.id}-voto`, date: round.electionDate, kind: 'elezione', title: `Si vota: ${round.label}`, detail: `${round.comuni ? `${round.comuni} comuni al voto` : 'Comuni al voto'} · non sei candidato.`, action: { type: 'nav', page: 'elezioni' } });
  }
  // The campaign in progress: the internal nomination deadline and the vote (with the runoff, if any).
  if (campaign?.status === 'active') {
    const start = advanceDays(campaign.currentDate ?? today, -(campaign.day ?? 0));
    if (campaign.nomination?.status === 'pending') add({ id: `${campaign.id}-nomina`, date: advanceDays(start, campaign.nomination.deadlineDay ?? 0), kind: 'campagna', title: 'Il partito decide la tua candidatura', detail: `Sostegno interno ${campaign.nomination.internalSupport}/10 su una soglia di ${campaign.nomination.requiredSupport}: superarla non basta, contano anche i rivali interni.`, tone: 'warn', urgent: true, action: { type: 'tab', section: 'elezioni', tab: 'candidatura' } });
    if (campaign.electionDate && !upcomingElections(game).some(entry => entry.status === 'running' && entry.electionDate === campaign.electionDate)) add({ id: `${campaign.id}-voto`, date: campaign.electionDate, kind: 'elezione', title: `Si vota: ${campaign.electionLabel}`, detail: 'Sei in campagna.', tone: 'warn', action: { type: 'tab', section: 'elezioni', tab: 'campagna' } });
    if (campaign.stage === 'ballottaggio') add({ id: `${campaign.id}-ballottaggio`, date: advanceDays(start, campaign.totalDays ?? 0), kind: 'elezione', title: 'Ballottaggio', detail: 'Due candidati: conta chi convince gli elettori degli esclusi.', tone: 'warn', urgent: true, action: { type: 'tab', section: 'elezioni', tab: 'campagna' } });
  }
  // The party: congresses and the internal selection of candidates.
  if (party?.org && !party.org.founder && Number.isFinite(party.org.congress?.nextWeek)) {
    const date = weekDate(game, party.org.congress.nextWeek);
    add({ id: `congresso-${party.org.congress.nextWeek}`, date, kind: 'congresso', title: 'Congresso del partito', detail: party.alignedCurrentId ? 'La tua area si gioca la guida del partito: sostegno e rapporti contano al voto degli iscritti.' : 'Schierati con un’area prima del voto: chi resta neutrale conta meno.', tone: 'neutral', action: { type: 'tab', section: 'partito', tab: 'ruoli' } });
  }
  // Promises made to citizens, verified on the due week.
  for (const promise of (game.promises ?? []).filter(item => item.status === 'open')) add({ id: promise.id, date: weekDate(game, promise.dueWeek), kind: 'promessa', title: `Verifica della promessa: ${promise.topic} in ${promise.region}`, detail: 'Serve una legge sul tema o un miglioramento reale dell’indicatore promesso.', tone: 'warn', urgent: promise.dueWeek - game.week.index <= 4, action: { type: 'nav', page: 'territori' } });
  // Consequences of past choices, due in the coming weeks.
  for (const item of game.pending ?? []) add({ id: item.id, date: weekDate(game, item.dueWeek), kind: 'conseguenza', title: item.hint, detail: `Da “${item.origin}”${item.chance < 1 ? ` · probabilità ${Math.round(item.chance * 100)}%` : ''}.` });
  // Parliament and government: decrees to convert and allies' demands with a deadline.
  // under a form without a Parliament or a Government that answers to a majority (absolute monarchy, dictatorship, junta) there are no decrees to convert nor allies' accords
  const parliament = formAllows(formOf(state), 'parliament') && formAllows(formOf(state), 'government') ? state.parliament : null;
  for (const law of (parliament?.laws ?? []).filter(item => item.kind === 'decreto' && item.deadline && !CLOSED.includes(item.stage))) add({ id: `decreto-${law.id}`, date: law.deadline, kind: 'decreto', title: `Conversione del decreto “${law.title}”`, detail: 'Se il Parlamento non lo converte entro 60 giorni, decade.', tone: 'bad', urgent: daysBetween(today, law.deadline) <= 14, action: { type: 'nav', page: 'leggi' } });
  const partners = parliament?.government?.partners ?? {};
  for (const [groupId, partner] of Object.entries(partners)) {
    if (!partner?.demand?.deadline) continue;
    const group = Object.values(parliament.chambers ?? {}).flatMap(chamber => chamber.groups ?? []).find(item => item.groupId === groupId);
    add({ id: `richiesta-${groupId}-${partner.demand.deadline}`, date: partner.demand.deadline, kind: 'alleato', title: `${group?.officialName ?? 'Un alleato'} chiede ${partner.demand.label}`, detail: 'Se la richiesta resta senza risposta, il sostegno al governo vacilla.', tone: 'warn', action: { type: 'nav', page: 'governo' } });
  }
  // The commitments of the coalition accord with a term: kept or postponed (once) or betrayed when it passes.
  for (const c of (parliament?.government?.accord?.commitments ?? []).filter(item => ['aperto', 'rinviato'].includes(item.status) && item.due)) {
    const group = Object.values(parliament.chambers ?? {}).flatMap(chamber => chamber.groups ?? []).find(item => item.groupId === c.groupId);
    add({ id: `impegno-${c.id}`, date: c.due, kind: 'alleato', title: `Accordo di governo — ${group?.officialName ?? 'un alleato'}: ${c.label}`, detail: c.status === 'rinviato' ? 'Già rinviato una volta: se non viene mantenuto è un tradimento.' : 'Se la scadenza passa senza il provvedimento, l’impegno viene rinviato una volta e poi tradito.' });
  }
  // The national cycle: lists filed for the general election, the steps of the formation of the Government, the end
  // of the legislature.
  const national = state.national;
  if (national?.campaign && !national.campaign.fixed) add({ id: `liste-${national.campaign.electionId}`, date: national.campaign.filingDate, kind: 'legislatura', title: 'Deposito delle liste per le politiche', detail: 'Da quel giorno le coalizioni sono fissate fino al voto.', tone: 'warn', action: { type: 'tab', section: 'elezioni', tab: 'nazionali' } });
  const formation = national?.formation;
  if (formation && !['completata', 'fallita'].includes(formation.phase)) {
    const step = formation.phase === 'insediamento' ? [formation.firstSitting, formation.crisis ? crownText('Consultazioni al Quirinale', formOf(state)) : 'Prima seduta delle nuove Camere', 'Poi si aprono le consultazioni.']
      : formation.phase === 'consultazioni' ? [formation.consultationsEnd, 'Si chiudono le consultazioni', crownText('Il Presidente della Repubblica affida l’incarico.', formOf(state))]
      : formation.phase === 'incarico' ? [formation.playerAccepted ? formation.confidenceAt : formation.mandateEnd, formation.playerAccepted ? 'Il tuo governo davanti alle Camere' : 'Scade l’incarico', formation.playerAccepted ? 'Entro questa data chiedi la fiducia (sezione Governo).' : 'Accetta o rinuncia all’incarico.']
      : [formation.confidenceAt, 'Voto di fiducia al nuovo governo', 'Camera e Senato votano la fiducia.'];
    add({ id: `formazione-${formation.resultId}-${formation.phase}`, date: step[0], kind: 'legislatura', title: step[1], detail: step[2], tone: formation.phase === 'incarico' ? 'warn' : 'neutral', action: { type: 'tab', section: 'elezioni', tab: 'nazionali' } });
    if (formation.deadline) add({ id: `formazione-${formation.resultId}-scadenza`, date: formation.deadline, kind: 'legislatura', title: 'Termine per formare il governo', detail: 'Senza una maggioranza le Camere vengono sciolte.' });
  }
  if (national?.legislature?.naturalEnd) add({ id: `fine-legislatura-${national.legislature.number}`, date: national.legislature.naturalEnd, kind: 'legislatura', title: `Scadenza della ${national.legislature.label}`, detail: 'Le Camere scadono cinque anni dopo la prima seduta.' });
  // The Quirinale: the election of the President (negotiations, first ballot, end of the term), the white semester.
  const presidency = state.presidency;
  if (presidency?.incumbent && formHasPresident(formOf(state))) {
    const schedule = presidencySchedule(presidency.incumbent);
    const mine = presidency.incumbent.kind === 'giocatore';
    if (presidency.election && presidency.election.phase !== 'conclusa') {
      if (presidency.election.phase === 'trattative') add({ id: `quirinale-${presidency.election.id}-scrutinio`, date: presidency.election.firstBallot, kind: 'quirinale', title: 'Primo scrutinio per il Presidente della Repubblica', detail: `Parlamento in seduta comune e delegati regionali: ${presidency.election.assembly.twoThirds} voti nei primi tre scrutini, poi ${presidency.election.assembly.absolute}.`, tone: 'warn', action: { type: 'tab', section: 'elezioni', tab: 'quirinale' } });
    } else {
      add({ id: `quirinale-trattative-${presidency.incumbent.number}`, date: schedule.opensAt, kind: 'quirinale', title: mine ? 'Si apre la corsa al tuo successore (o alla tua rielezione)' : 'Si apre la corsa al Quirinale', detail: `Il mandato del Presidente scade il ${formatDate(schedule.termEnds)}: il Parlamento in seduta comune elegge il successore a scrutinio segreto.`, action: { type: 'tab', section: 'elezioni', tab: 'quirinale' } });
      add({ id: `quirinale-scadenza-${presidency.incumbent.number}`, date: schedule.termEnds, kind: 'quirinale', title: mine ? 'Scade il tuo mandato da Presidente della Repubblica' : 'Scade il mandato del Presidente della Repubblica', detail: 'Sette anni dal giuramento.', action: { type: 'tab', section: 'elezioni', tab: 'quirinale' } });
    }
    if (mine) { const semester = whiteSemester(presidency.incumbent, today, state.national?.legislature?.naturalEnd ?? null); if (!semester.active) add({ id: `quirinale-semestre-${presidency.incumbent.number}`, date: semester.since, kind: 'quirinale', title: 'Inizia il semestre bianco', detail: 'Negli ultimi sei mesi del mandato il Presidente non può sciogliere le Camere.', action: { type: 'tab', section: 'elezioni', tab: 'quirinale' } }); }
  }
  // Money: investments that expire.
  for (const asset of (game.finance?.assets ?? []).filter(item => item.untilWeek)) add({ id: `asset-${asset.id}-${asset.untilWeek}`, date: weekDate(game, asset.untilWeek + 1), kind: 'investimento', title: `Scade: ${asset.label}`, detail: 'Dopo la scadenza l’effetto si esaurisce.', action: { type: 'nav', page: 'finanze' } });
  for (const investment of (party?.org?.investments ?? []).filter(item => item.untilWeek && item.untilWeek >= game.week.index)) add({ id: `partito-${investment.id}-${investment.untilWeek}`, date: weekDate(game, investment.untilWeek + 1), kind: 'investimento', title: `Scade l’investimento del partito: ${investment.label ?? investment.id}`, detail: 'Tesoreria del partito.', action: { type: 'nav', page: 'finanze' } });
  // Decisions on the desk: the ones held until a date (after a vote) and the ones due at the end of the week.
  const weekEnd = advanceDays(game.week.startedAt ?? today, 6);
  for (const item of game.inbox ?? []) add({ id: `decisione-${item.id}`, date: item.holdUntilDate && item.holdUntilDate > weekEnd ? item.holdUntilDate : Number.isInteger(item.day) ? (advanceDays(game.week.startedAt ?? today, item.day) > today ? advanceDays(game.week.startedAt ?? today, item.day) : today) : weekEnd > today ? weekEnd : today, kind: 'decisione', title: item.title, detail: item.holdUntilDate && item.holdUntilDate > weekEnd ? 'In attesa: la decisione si chiude dopo questa data.' : `Entro fine settimana, altrimenti: “${item.choices?.find(choice => choice.id === item.defaultChoice)?.label ?? 'scelta predefinita'}”.`, tone: ['urgente', 'situazione'].includes(item.kind) ? 'bad' : 'neutral', urgent: ['urgente', 'situazione'].includes(item.kind), action: { type: 'tab', section: 'agenda', tab: 'settimana' } });
  // Referendums (referendum-engine.js): the dates the Constitution and the procedure set.
  for (const ref of game.referendums ?? []) {
    if (ref.status !== 'in-corso') continue;
    const name = ref.kind === 'abrogativo' ? ref.target?.title : ref.title;
    const go = { type: 'nav', page: 'referendum' };
    if (ref.voteDate && ref.phase === 'campagna') add({ id: `${ref.id}-voto`, date: ref.voteDate, kind: 'referendum', title: `Si vota il referendum ${ref.kind === 'abrogativo' ? 'abrogativo' : 'costituzionale'}: ${name}`, detail: ref.kind === 'abrogativo' ? 'Serve più del 50% degli aventi diritto e la maggioranza dei SÌ.' : 'Nessun quorum: vince la maggioranza dei voti validi.', tone: 'warn', action: go });
    if (ref.phase === 'cassazione' && ref.cassationAt) add({ id: `${ref.id}-cassazione`, date: ref.cassationAt, kind: 'referendum', title: `Cassazione: verifica del referendum su ${name}`, detail: 'L’Ufficio centrale controlla firme e quesito.', action: go });
    if (ref.phase === 'corte' && ref.courtAt) add({ id: `${ref.id}-corte`, date: ref.courtAt, kind: 'referendum', title: `Corte costituzionale: ammissibilità del referendum su ${name}`, detail: 'Il giudizio sul quesito.', action: go });
    if (ref.phase === 'prima' && ref.firstAt) add({ id: `${ref.id}-prima`, date: ref.firstAt, kind: 'referendum', title: `Prima deliberazione della riforma costituzionale: ${name}`, detail: 'Camera e Senato votano a maggioranza assoluta.', action: go });
    if (ref.phase === 'pausa' && ref.secondAt) add({ id: `${ref.id}-seconda`, date: ref.secondAt, kind: 'referendum', title: `Seconda deliberazione della riforma costituzionale: ${name}`, detail: 'Con i due terzi non c’è referendum.', action: go });
    if (ref.phase === 'richiesta' && ref.requestUntil && !ref.request) add({ id: `${ref.id}-richiesta`, date: ref.requestUntil, kind: 'referendum', title: `Ultimo giorno per chiedere il referendum: ${name}`, detail: 'Un quinto dei membri di una Camera, 500.000 elettori o cinque Consigli regionali; oltre la scadenza la riforma entra in vigore.', tone: 'warn', urgent: true, action: go });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || Number(b.urgent) - Number(a.urgent) || a.title.localeCompare(b.title));
}

// The calendar grouped by month, for the interface.
export function agendaByMonth(items) {
  const months = new Map();
  for (const item of items) { const key = item.date.slice(0, 7); months.set(key, [...(months.get(key) ?? []), item]); }
  return [...months.entries()].map(([month, entries]) => ({ month, entries }));
}
