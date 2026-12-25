// The full report of a vote, shared by the electoral centre and the campaign page.
import { formatDate } from '../core/time.js?v=20261225-7';
import { glyph, resText } from './visuals.js?v=20261225-7';
import { arrow, badge, bar, card, empty, esc, kpi, num, pct, shareButton, signed, table } from './sections-kit.js?v=20261225-7';

const EVENT_LABELS = { 'dopo-voto-vittoria': 'Le prime mosse dopo il voto', 'dopo-voto-sconfitta': 'Come ripartire dopo il voto', 'giunta-offerta': 'La giunta valuta il tuo nome', 'giunta-composizione': 'La scelta della tua giunta', 'capogruppo-opposizione': 'Chi guida l’opposizione', 'ricorso-elettorale': 'Un possibile ricorso', 'resa-dei-conti': 'Resa dei conti nel partito', 'consultazioni-governo': 'La squadra di governo', 'impegni-elettorali': 'Gli impegni presi in campagna' };
const STAT_NAMES = { reputation: 'Reputazione', influence: 'Influenza', notoriety: 'Notorietà', popularity: 'Popolarità' };
const toneOf = value => value > 0 ? 'good' : value < 0 ? 'bad' : 'neutral';

// Where a mandate won is played while the term is open: the council (Territori page) or the Chambers.
const PLACES = { comunale: ['comune', 'Vai al consiglio comunale'], provinciale: ['provincia', 'Vai al consiglio provinciale'], regionale: ['regione', 'Vai al consiglio regionale'], europee: ['europa', 'Vai al Parlamento europeo'] };
// The four numbers of the count, kept apart: residents, simulated or registered electors, voters, valid votes (and the rest of the ballots).
function countLine(report) {
  const count = report.count;
  if (!count) return '';
  if (count.normalized) return `<p class="sx-note eh-count" data-count="scala">${esc(count.basis ?? 'Dati demografici non disponibili: percentuali su una scala di 100.000 schede.')}</p>`;
  const n = value => Number(value).toLocaleString('it-IT');
  return `<p class="sx-note eh-count" data-count="completo"><b>Residenti</b> ${count.residents ? n(count.residents) : 'n.d.'} · <b>${count.electorsSource === 'simulato' ? 'Elettorato simulato' : 'Iscritti'}</b> ${n(count.electors)} · <b>Votanti</b> ${n(count.voters)} (${(count.turnoutActual ?? count.turnout) !== null && (count.turnoutActual ?? count.turnout) !== undefined ? `${Number(count.turnoutActual ?? count.turnout).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%${Number.isFinite(count.turnoutActual) && Number.isFinite(count.turnoutRequested) && Math.abs(count.turnoutActual - count.turnoutRequested) >= 0.05 ? ` · richiesta ${Number(count.turnoutRequested).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%` : ''}` : 'n.d.'}) · <b>Voti validi</b> ${n(count.ballots ?? count.valid)} · <b>Schede non valide</b> ${n(count.invalid ?? 0)}</p>`;
}
export function mandatePlace(state, report) {
  if (!report?.personalMandate) return null;
  if (report.electionType === 'politiche') return state?.parliament?.player || state?.career?.parliamentContext ? { nav: 'parlamento', label: 'Vai al Parlamento' } : null;
  const [kind, label] = PLACES[report.electionType] ?? [];
  // the mandate just won is the latest of its kind (a new council is added last); each institution has its own anchor
  const seat = kind ? [...(state?.local?.institutions ?? [])].reverse().find(item => item.kind === kind && item.status === 'active') : null;
  return seat ? { nav: 'territori', label, scroll: `istituzione-${seat.id}` } : null;
}

// The full report of a vote: outcome, numbers, territory, runoff and what it changes for the career.
// Why the turnout was what it was: the parts the model adds up (the participation of the territory, the climate, the mobilisation of the machines, the apathy of a cold climate, the rare circumstances that line up, the drop
// of the runoff), each with its points, so that the figure is never a mystery. The parts are those the simulation used on the day of the vote.
const TURNOUT_PART_LABELS = { base: 'Partecipazione di base', place: 'Partecipazione del territorio', climate: 'Clima del Paese', mobilization: 'Mobilitazione delle macchine', apathy: 'Apatia di un clima freddo', exceptional: 'Circostanze eccezionali allineate', runoff: 'Calo del ballottaggio' };
function turnoutWhy(report) {
  const parts = report.turnoutParts;
  if (!parts || typeof parts !== 'object') return '';
  const rows = Object.entries(TURNOUT_PART_LABELS).filter(([key]) => Number.isFinite(parts[key]) && (key === 'base' || Math.abs(parts[key]) >= 0.05)).map(([key, label]) => `<li><span>${esc(label)}</span><b>${key === 'base' ? '' : parts[key] > 0 ? '+' : '−'}${num(Math.abs(parts[key]), 1)}</b></li>`).join('');
  return rows ? `<details class="eh-turnout-why" data-turnout-why><summary>Perché questa affluenza</summary><ul>${rows}</ul><small>Somma delle parti, poi una curva che rende sempre meno ogni punto oltre il 68%: il 90% richiede che tutto si allinei insieme.</small></details>` : '';
}
export function renderElectionReport(report, { compact = false, place = null } = {}) {
  if (!report) return empty('Nessun risultato ancora: il resoconto completo comparirà qui dopo il primo voto.');
  const outcome = report.outcome ?? {};
  const tone = outcome.tone === 'good' ? 'good' : outcome.tone === 'neutral' ? 'warn' : 'bad';
  const personal = [];
  if (outcome.preference) personal.push(kpi({ label: 'Preferenze', value: num(outcome.preference.votes, 0), note: `${outcome.preference.rank}º nella lista su ${outcome.preference.listCandidates} · seggi della lista ${outcome.preference.seats}` }));
  if (outcome.district) personal.push(kpi({ label: 'Collegio uninominale', value: outcome.district.position ? `${outcome.district.position}º posto` : '—', note: `${esc(outcome.district.name ?? '')} · ${pct(outcome.district.share)}${outcome.district.position === 1 ? ` · margine ${num(outcome.district.margin)} punti` : ''}`, tone: outcome.district.position === 1 ? 'good' : 'bad' }));
  if (outcome.constituency) personal.push(kpi({ label: 'Seggi nella tua circoscrizione', value: num(outcome.constituency.seats, 0), note: `${esc(outcome.constituency.name ?? '')} · lista bloccata: conta la posizione` }));
  if (outcome.threshold) personal.push(kpi({ label: 'Soglia di sbarramento', value: `${num(outcome.threshold)}%`, tone: outcome.belowThreshold ? 'bad' : 'good', note: outcome.belowThreshold ? 'non superata: nessun seggio' : 'superata' }));
  // «Altre liste» is the residual of the votes: listed last, with no position (never ranked as a party)
  const ranked = [...(report.groups ?? []).filter(row => !row.others && row.label !== 'Altre liste'), ...(report.groups ?? []).filter(row => row.others || row.label === 'Altre liste')];
  const groups = ranked.map((row, index) => ({ _class: row.player ? 'is-player' : row.others || row.label === 'Altre liste' ? 'is-others' : '', pos: row.others || row.label === 'Altre liste' ? '—' : `${index + 1}ª`, name: `<strong>${esc(row.label)}</strong>${row.person ? ` <small>${esc(row.person)}</small>` : ''}${row.partyIds?.length > 1 ? ` <small>${row.partyIds.length} liste in accordo</small>` : ''}`, share: `<span class="eh-share"><b>${pct(row.percent)}</b>${bar(row.percent, row.player ? 'good' : '')}</span>`, votes: num(row.votes, 0), seats: num(row.seats, 0), runoff: row.runoffPercent !== null && row.runoffPercent !== undefined ? pct(row.runoffPercent) : '—' }));
  const hasRunoff = (report.runoff ?? []).length > 0;
  const territories = (report.territories ?? []).map(area => ({ area: `<strong>${esc(area.name)}</strong>`, share: `<span class="eh-share"><b>${pct(area.percent)}</b>${bar(area.percent, area.position === 1 ? 'good' : '')}</span>`, position: area.position ? `${area.position}ª` : '—', winner: area.position === 1 ? '<span class="tone-good">Tu</span>' : `${esc(area.winner ?? '—')} ${area.winnerPercent !== null ? `(${pct(area.winnerPercent)})` : ''}` }));
  const consequences = report.consequences ?? {};
  const statChips = Object.entries(consequences.stats ?? {}).filter(([, value]) => value).map(([metric, value]) => `<li class="tone-${toneOf(value)}"><span>${esc(STAT_NAMES[metric] ?? metric)}</span><b>${signed(value)}</b></li>`).join('');
  const partyChips = consequences.party ? `<li class="tone-${toneOf(consequences.party.support)}"><span>Sostegno nel partito</span><b>${signed(consequences.party.support)}</b></li><li class="tone-${toneOf(consequences.party.leadership)}"><span>Rapporto con la leadership</span><b>${signed(consequences.party.leadership)}</b></li>${consequences.party.currents ? `<li class="tone-${toneOf(consequences.party.currents.aligned)}"><span>La tua area interna</span><b>${signed(consequences.party.currents.aligned)}</b></li><li class="tone-${toneOf(consequences.party.currents.others)}"><span>Le altre aree</span><b>${signed(consequences.party.currents.others)}</b></li>` : ''}` : '';
  const capital = consequences.capital ? `<li class="tone-${toneOf(consequences.capital)}"><span>${resText('Capitale politico')}</span><b>${signed(consequences.capital, 0)}</b></li>` : '';
  const office = consequences.office ? `<div class="eh-office">${glyph('star', 18)}<span><strong>${esc(consequences.office.title)}</strong><small>${consequences.office.side === 'maggioranza' ? 'In maggioranza' : consequences.office.side === 'opposizione' ? 'All’opposizione' : 'Nuovo mandato'}${consequences.office.via ? ` · ${esc({ diretto: 'eletto direttamente', ballottaggio: 'eletto al ballottaggio', lista: 'eletto con la lista', coalizione: 'eletto grazie alla coalizione', proporzionale: 'eletto nel proporzionale', collegio: 'eletto nel collegio', opposizione: 'seggio da candidato sconfitto' }[consequences.office.via] ?? consequences.office.via)}` : ''}</small></span>${place ? `<button class="text-link" data-nav="${esc(place.nav)}"${place.scroll ? ` data-scroll="${esc(place.scroll)}"` : ''}>${esc(place.label)} ${arrow}</button>` : ''}</div>` : `<div class="eh-office is-none">${glyph('route', 18)}<span><strong>Nessun nuovo incarico</strong><small>La carriera continua: il risultato resta nella memoria politica e prepara la prossima occasione.</small></span></div>`;
  const nextMoves = (consequences.events ?? []).map(id => `<li>${glyph('clock', 14)}<span>${esc(EVENT_LABELS[id] ?? id)}</span></li>`).join('');
  return `<div class="eh-report">
    <section class="eh-result-hero tone-${tone}"><div><span class="section-kicker">SCRUTINIO · ${esc(report.electionLabel ?? report.electionType ?? '')} · ${esc(formatDate(report.date))} · RISULTATO SIMULATO</span><h3>${esc(outcome.label ?? (report.personalMandate ? 'Eletto' : 'Non eletto'))}</h3><p>${esc(outcome.positionLabel ?? '')}${outcome.margin !== null && outcome.margin !== undefined ? ` · ${outcome.margin >= 0 ? `vantaggio di ${num(outcome.margin)} punti sul secondo` : `${num(Math.abs(outcome.margin))} punti dal primo`}` : ''}</p></div><div class="eh-result-badges">${badge(outcome.expectationLabel ?? 'In linea con le attese', outcome.expectation === 'sopra' ? 'good' : outcome.expectation === 'sotto' ? 'bad' : 'neutral')}${report.personalMandate ? `${badge('Mandato conquistato', 'good')}${shareButton('ultima:elezione')}` : badge('Nessun mandato', 'bad')}</div></section>
    <div class="sx-kpis eh-score">${kpi({ label: 'Voti', value: num(report.playerVotes, 0), note: report.count && !report.count.normalized ? `su ${num(report.count.ballots ?? report.count.valid, 0)} voti validi` : 'scala di 100.000 schede (non sono elettori)' })}${kpi({ label: hasRunoff ? 'Voto al ballottaggio' : 'Percentuale', value: pct(report.playerShare) })}${kpi({ label: 'Posizione', value: outcome.position ? `${outcome.position}ª` : '—' })}${kpi({ label: 'Seggi della lista', value: num(report.playerSeats, 0) })}${kpi({ label: 'Affluenza', value: report.turnout ? pct(report.turnout) : '—' })}${kpi({ label: 'Attese e sondaggi', value: outcome.expected !== null && outcome.expected !== undefined ? pct(outcome.expected) : '—', note: `${report.pollShare !== null && report.pollShare !== undefined ? `${report.poll?.source==='simulation'?'ultimo sondaggio di campagna':'sondaggio di partenza'} ${pct(report.pollShare)}${Number.isFinite(report.poll?.margin)?` ±${report.poll.margin.toFixed(1).replace('.',',')}`:''} · ` : ''}scarto ${signed((hasRunoff ? (report.groups ?? []).find(row => row.player)?.percent ?? report.playerShare : report.playerShare) - (outcome.expected ?? report.playerShare))} punti` })}</div>
    ${countLine(report)}
    ${turnoutWhy(report)}
    ${personal.length ? `<div class="sx-kpis eh-personal">${personal.join('')}</div>` : ''}
    ${compact ? '' : `<div class="sx-grid two">
      ${card({ kicker: 'LISTE E COALIZIONI', title: 'Il risultato', body: table([['pos', 'Pos.'], ['name', 'Lista o candidatura'], ['share', '%', 'num'], ['votes', 'Voti', 'num'], ['seats', 'Seggi', 'num'], ...(hasRunoff ? [['runoff', 'Ballottaggio', 'num']] : [])], groups) })}
      ${card({ kicker: 'DISTRIBUZIONE TERRITORIALE', title: 'Dove hai preso i voti', body: table([['area', 'Area'], ['share', 'Il tuo voto', 'num'], ['position', 'Pos.', 'num'], ['winner', 'Primo']], territories) })}
    </div>`}
    ${report.runoffDetail ? card({ kicker: 'BALLOTTAGGIO', title: 'Dove sono andati i voti degli esclusi', body: `${table([['name', 'Escluso'], ['share', 'Voti al primo turno', 'num'], ['stance', 'Indicazione'], ['rates', 'Chi li ha seguiti']], report.runoffDetail.transfers.map(row => ({ name: `<strong>${esc(row.label)}</strong>`, share: pct(row.share), stance: row.pact ? `apparentato con ${esc(row.backs ?? '—')}` : row.backs ? `sostiene ${esc(row.backs)}` : 'libertà di voto', rates: `${row.rates.map(item => `${Math.round(item.rate * 100)}% ${esc(item.label)}`).join(' · ')} · ${Math.round(row.abstain * 100)}% a casa` })))}<p class="sx-note">Gli elettori degli esclusi seguono l’indicazione solo in parte e molti non votano: non basta normalizzare le percentuali.</p>` }) : ''}
    <div class="sx-grid two">
      ${card({ kicker: 'CONSEGUENZE SULLA CARRIERA', title: 'Cosa cambia', body: `${office}<ul class="eh-deltas">${statChips}${capital}${partyChips}</ul>${(consequences.lines ?? []).length ? `<ul class="eh-lines">${consequences.lines.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}${consequences.government ? `<p class="sx-note">${glyph('ministry', 14)} ${esc(consequences.government)}</p>` : ''}` })}
      ${card({ kicker: 'PROSSIME MOSSE', title: 'Cosa succede ora', body: `${nextMoves ? `<ul class="eh-next">${nextMoves}</ul><p class="sx-note">Le decisioni sono in agenda: nessuna è automatica, ognuna può andare bene o male.</p><button class="secondary-button" data-nav="calendario">Apri l’agenda ${arrow}</button>` : '<p class="sx-note">Nessuna decisione in sospeso.</p>'}${report.seatRule ? `<p class="sx-note">${esc(report.seatRule)}</p>` : ''}` })}
    </div>
  </div>`;
}
