// One reading of the polls for EACH kind of vote (politiche, europee, regionali, provinciali, comunali), built from what the observatory already holds and never copied from the national
// reading as if it were a local poll. What this module says about every number is one of four things and the page shows which:
//   reale      — a published poll or the real result of a vote that is in the real data (the supermedia, the general election of 2022 by region)
//   simulato   — the institutes of the game (the national intention of vote, the regional offsets of the model)
//   stima      — a number the model derives for a vote the institutes do not measure (the vote for the European Parliament, a council, a mayor): said as an estimate, with its wider margin
//   proiezione — what a count of seats or a ballot would give if the readings were the result: never a result
// Nothing here changes the game: it reads the report of the observatory and writes nothing. Pure functions, deterministic for the same week and the same world.
import { hash, marginOf, unit } from './poll-observatory.js?v=20261224-12';
import { forceRegionalVote2022 } from './regional-vote.js?v=20261224-12';

const round1 = value => Math.round(value * 10) / 10;
const round2 = value => Math.round(value * 100) / 100;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

export const VOTE_TYPES = Object.freeze({
  politiche: { id: 'politiche', label: 'Politiche', full: 'Elezioni politiche', scope: 'Paese', seats: 245, seatsLabel: 'quota proporzionale della Camera', threshold: 3, turnoutShift: 0, sampleShare: 1, kind: 'simulato', rule: 'Lista proporzionale con soglia del 3%, più collegi uninominali' },
  europee: { id: 'europee', label: 'Europee', full: 'Elezioni europee', scope: 'Paese', seats: 76, seatsLabel: 'seggi italiani al Parlamento europeo', threshold: 4, turnoutShift: -13, sampleShare: 0.6, kind: 'stima', rule: 'Proporzionale puro con soglia del 4%, voto di preferenza' },
  regionali: { id: 'regionali', label: 'Regionali', full: 'Elezioni regionali', scope: 'Regione', seats: 50, seatsLabel: 'seggi del consiglio (modello)', threshold: 3, turnoutShift: -9, sampleShare: 0.12, kind: 'stima', rule: 'Presidente eletto direttamente e premio di maggioranza al suo schieramento' },
  provinciali: { id: 'provinciali', label: 'Provinciali', full: 'Elezioni provinciali', scope: 'Provincia', seats: 0, seatsLabel: '', threshold: 0, turnoutShift: 0, sampleShare: 0, kind: 'stima', rule: 'Voto di secondo livello: votano consiglieri e sindaci, con voto ponderato' },
  comunali: { id: 'comunali', label: 'Comunali', full: 'Elezioni comunali', scope: 'Comune', seats: 0, seatsLabel: '', threshold: 0, turnoutShift: 2, sampleShare: 0.03, kind: 'stima', rule: 'Sindaco eletto direttamente, ballottaggio sopra il 50% mancato' }
});
export const VOTE_TYPE_ORDER = Object.freeze(['politiche', 'europee', 'regionali', 'provinciali', 'comunali']);

// What each kind of vote does to a force, from what the force is (governing, opposition, small, local roots): a documented model, the same for every institute.
function typeFactor(type, force, week) {
  const small = force.share < 5, governing = force.governing, opposing = force.strategy === 'opposizione';
  const wobble = (unit(force.id, type, week >> 2) - 0.5) * 0.06;
  if (type === 'europee') return 1 + (governing ? -0.07 : 0) + (opposing ? 0.05 : 0) + (small ? 0.1 : 0) + (force.share > 20 ? -0.03 : 0) + wobble;
  if (type === 'provinciali') return 1 + (force.share > 12 ? 0.12 : force.share > 5 ? 0.02 : -0.22) + wobble * 0.6;
  if (type === 'comunali') return 1 + (small ? -0.12 : 0) + (force.share > 20 ? -0.06 : 0) + (Math.abs(force.axis ?? 0) <= 1 ? 0.05 : 0) + wobble;
  if (type === 'regionali') return 1 + wobble * 0.5;
  return 1;
}
function normalise(rows, total = 100) {
  const sum = rows.reduce((acc, item) => acc + Math.max(0, item.share), 0) || 1;
  return rows.map(item => ({ ...item, share: round2(Math.max(0, item.share) / sum * total) }));
}
const blocOf = force => force.isPlayer ? 'player' : (force.axis ?? 0) <= -1 ? 'sinistra' : (force.axis ?? 0) >= 1 ? 'destra' : 'centro';
const BLOC_LABEL = Object.freeze({ sinistra: 'Centrosinistra e sinistra', centro: 'Centro e civici', destra: 'Centrodestra e destra', player: 'Il tuo partito' });

// Seats by the largest remainder over the forces that pass the threshold (a projection of the readings, not a result).
export function allocateSeats(rows, seats, threshold = 0) {
  const eligible = rows.filter(item => item.share >= threshold);
  const total = eligible.reduce((sum, item) => sum + item.share, 0);
  if (!seats || !total) return rows.map(item => ({ id: item.id, seats: 0, passes: item.share >= threshold }));
  const exact = eligible.map(item => ({ id: item.id, quota: item.share / total * seats }));
  const given = exact.map(item => ({ id: item.id, seats: Math.floor(item.quota), rest: item.quota - Math.floor(item.quota) }));
  let left = seats - given.reduce((sum, item) => sum + item.seats, 0);
  for (const item of [...given].sort((a, b) => b.rest - a.rest)) { if (left <= 0) break; item.seats += 1; left -= 1; }
  const by = new Map(given.map(item => [item.id, item.seats]));
  return rows.map(item => ({ id: item.id, seats: by.get(item.id) ?? 0, passes: item.share >= threshold }));
}

// The real turnout of the general election of 2022, nationally and by region, from the districts of the real electoral geography (voters over electors).
export function realTurnout2022(geography) {
  const regions = {}; let electors = 0, voters = 0;
  for (const district of geography?.camera?.collegi ?? []) {
    const entry = regions[district.region] ??= { electors: 0, voters: 0 };
    entry.electors += district.electors ?? 0; entry.voters += district.voters ?? 0; electors += district.electors ?? 0; voters += district.voters ?? 0;
  }
  if (!electors) return null;
  return { national: round1(voters / electors * 100), regions: Object.fromEntries(Object.entries(regions).filter(([, v]) => v.electors).map(([name, v]) => [name, round1(v.voters / v.electors * 100)])) };
}

// input: { report (observatoryReport), world, society, geography, home: { region, municipality }, history (electionHistory of the career), elections (the calendar), real (the last poll is a published one), localRows (localShares of the world) }
export function voteTypeModel(type, input) {
  const spec = VOTE_TYPES[type];
  const { report, society, geography, home = {}, history = [], elections = [], real = false, localRows = null } = input;
  if (!spec || !report?.latestAverage) return null;
  const forcesById = Object.fromEntries((report.forces ?? []).map(force => [force.id, force]));
  const week = report.latestAverage.week ?? 0;
  const regionNow = home.region && report.regional?.[home.region] ? report.regional[home.region] : null;
  const nationalRows = report.latestAverage.rows.filter(row => forcesById[row.partyId]);
  // The base reading of THIS vote: national for the general and the European vote, the home region for a regional vote, the home municipality for a municipal one, the council of the
  // province (a weighted vote) for a provincial one. The base of a local vote is the local reading of the world, never the national average.
  const baseRows = type === 'regionali' && regionNow ? regionNow : type === 'comunali' && localRows ? localRows : type === 'provinciali' && regionNow ? regionNow : nationalRows;
  const rowsOf = (list, w = week) => normalise(list.filter(row => forcesById[row.partyId]).map(row => { const force = { ...forcesById[row.partyId], share: row.share }; return { id: row.partyId, label: force.label, short: force.abbreviation ?? force.label, color: force.color, isPlayer: force.isPlayer, governing: force.governing, axis: force.axis, share: row.share * typeFactor(type, force, w) }; }));
  const rows = rowsOf(baseRows).sort((a, b) => b.share - a.share);
  const previousList = type === 'regionali' || type === 'provinciali' ? (report.regionalHistory?.at(-2)?.rows?.[home.region]?.map(([partyId, share]) => ({ partyId, share })) ?? null) : report.previousAverage?.rows ?? null;
  const previous = previousList ? Object.fromEntries(rowsOf(previousList, Math.max(0, week - 1)).map(row => [row.id, row.share])) : {};
  for (const row of rows) row.delta = Number.isFinite(previous[row.id]) ? round2(row.share - previous[row.id]) : null;
  // The series of the weeks: the national average is the shape, this vote keeps its own level (a regional or local reading follows the trend of the country, as the model says).
  const ratio = list => Object.fromEntries(list.map(row => { const nat = nationalRows.find(item => item.partyId === row.partyId)?.share; return [row.partyId, nat > 0 ? row.share / nat : 1]; }));
  const level = baseRows === nationalRows ? null : ratio(baseRows);
  const series = report.average.slice(-52).map(entry => ({ week: entry.week, date: entry.date, rows: Object.fromEntries(normalise(entry.rows.filter(row => forcesById[row.partyId]).map(row => { const force = { ...forcesById[row.partyId], share: row.share }; return { id: row.partyId, share: row.share * (level?.[row.partyId] ?? 1) * typeFactor(type, force, entry.week) }; })).map(row => [row.id, row.share])) }));
  // The institutes: each one reads this vote with a smaller sample (a regional or local sample is a fraction of the national one) and so a wider margin.
  const sampleOf = sample => Math.max(0, Math.round((sample ?? 0) * spec.sampleShare));
  const institutes = (report.institutes ?? []).filter(item => item.latest).map(item => {
    const factorOf = id => (level?.[id] ?? 1) * typeFactor(type, { ...forcesById[id], share: item.latest.rows.find(row => row.partyId === id)?.share ?? 0 }, week);
    const list = normalise(item.latest.rows.filter(row => forcesById[row.partyId]).map(row => ({ id: row.partyId, share: row.share * factorOf(row.partyId) })));
    return { id: item.id, name: item.name, sample: sampleOf(item.latest.sample), margin: spec.sampleShare ? round1(marginOf(Math.max(1, sampleOf(item.latest.sample)))) : null, rows: Object.fromEntries(list.map(row => [row.id, row.share])) };
  });
  const spread = Object.fromEntries(rows.map(row => { const readings = institutes.map(item => item.rows[row.id]).filter(Number.isFinite); return [row.id, readings.length ? { low: Math.min(...readings), high: Math.max(...readings), mid: row.share } : null]; }));
  // Turnout, undecided and abstention.
  const participation = Number.isFinite(society?.participation) ? society.participation : 62;
  const real2022 = realTurnout2022(geography);
  const homeReal = real2022?.regions?.[home.region] ?? null;
  const turnoutBase = type === 'politiche' ? participation : type === 'europee' ? participation + spec.turnoutShift : type === 'regionali' ? participation + spec.turnoutShift + ((society?.regions?.[home.region]?.participation ?? participation) - participation) * 0.5 : type === 'comunali' ? participation + spec.turnoutShift : 84;
  const turnout = round1(clamp(turnoutBase + (unit(type, week >> 3) - 0.5) * 1.6, 25, 95));
  const undecidedBase = Number.isFinite(input.undecided) ? input.undecided : 27;
  const undecided = round1(clamp(undecidedBase + (type === 'europee' ? 4 : type === 'comunali' ? -6 : type === 'regionali' ? 2 : type === 'provinciali' ? -22 : 0), 3, 60));
  const abstention = round1(100 - turnout);
  // Territories: every region as the model reads it for this kind of vote (the base of a local vote is the home territory, shown against the rest).
  const top = rows.slice(0, 6);
  const territories = Object.entries(report.regional ?? {}).map(([region, list]) => ({ region, cells: Object.fromEntries(top.map(row => { const found = list.find(item => item.partyId === row.id); const force = forcesById[row.id]; return [row.id, found ? round2(found.share * typeFactor(type, { ...force, share: found.share }, week)) : null]; })) }));
  // The vote before: the real general election of 2022 for the general vote (national by force), the results the player has in the career for the others. Nothing is invented for a vote
  // the real data do not hold.
  const previousVote = type === 'politiche'
    ? { kind: 'reale', label: 'Elezioni politiche del 25 settembre 2022', turnout: real2022?.national ?? null, rows: rows.map(row => { const old = forceRegionalVote2022(geography, row.id); return { id: row.id, share: Number.isFinite(old?.national) ? round1(old.national) : null }; }), source: 'Ministero dell’Interno · Eligendo (Camera, liste proporzionali)' }
    : (() => { const mine = [...history].reverse().find(item => item.electionType === type && Number.isFinite(item.percent)); return mine ? { kind: 'simulato', label: mine.electionLabel ?? spec.full, turnout: null, rows: [{ id: rows.find(row => row.isPlayer)?.id ?? null, share: mine.percent }], source: 'Tuo risultato nella carriera (simulato)' } : null; })();
  const election = elections.find(item => item.type === (type === 'regionali' ? 'regionale' : type === 'provinciali' ? 'provinciale' : type === 'comunali' ? 'comunale' : type)) ?? null;
  // The projection: seats for the proportional vote, the ballot for a mayor, the weighted vote for a province.
  const projection = (() => {
    if (spec.seats) {
      const given = allocateSeats(rows, spec.seats, spec.threshold);
      const rowsWithSeats = rows.map((row, index) => ({ ...row, seats: given[index].seats, passes: given[index].passes })).filter(row => row.seats > 0 || row.passes);
      if (type === 'regionali') {
        // The premium: the bloc of the leading force takes at least 60% of the seats (the rule of the model for a regional council).
        const blocs = {}; for (const row of rowsWithSeats) blocs[blocOf(row)] = (blocs[blocOf(row)] ?? 0) + row.seats;
        const lead = rows[0] ? blocOf(rows[0]) : null;
        return { kind: 'proiezione', label: 'Il consiglio, se si votasse oggi', seats: spec.seats, rows: rowsWithSeats, blocs: Object.entries(blocs).map(([bloc, seats]) => ({ bloc, label: BLOC_LABEL[bloc], seats })), premium: lead ? { bloc: lead, label: BLOC_LABEL[lead], floor: Math.ceil(spec.seats * 0.6) } : null };
      }
      return { kind: 'proiezione', label: type === 'europee' ? 'I seggi italiani a Strasburgo, se si votasse oggi' : 'La quota proporzionale della Camera, se si votasse oggi', seats: spec.seats, rows: rowsWithSeats, threshold: spec.threshold, belowThreshold: rows.filter(row => row.share < spec.threshold && row.share >= 1).slice(0, 4) };
    }
    const blocs = {};
    for (const row of rows) { const bloc = blocOf(row); blocs[bloc] = (blocs[bloc] ?? 0) + row.share; }
    const ordered = Object.entries(blocs).map(([bloc, share]) => ({ bloc, label: BLOC_LABEL[bloc], share: round1(share) })).sort((a, b) => b.share - a.share);
    if (type === 'comunali') {
      const first = ordered[0], second = ordered[1];
      const ballot = first && first.share < 50;
      return { kind: 'proiezione', label: 'La corsa a sindaco, se si votasse oggi', blocs: ordered, ballot, note: ballot ? `Nessuno supera il 50%: servirebbe il ballottaggio tra ${first.label} e ${second?.label ?? 'il secondo'}.` : `${first?.label ?? 'Il primo'} supera il 50% al primo turno.` };
    }
    return { kind: 'proiezione', label: 'Il peso dei gruppi nel consiglio provinciale', blocs: ordered, note: 'Votano consiglieri e sindaci con voto ponderato: gli istituti non lo misurano e questo è un peso stimato, non un sondaggio.' };
  })();
  const player = rows.find(row => row.isPlayer) ?? null;
  const provenance = type === 'politiche' ? { kind: real ? 'reale' : 'simulato', basis: real ? 'media dei sondaggi pubblicati' : 'media degli istituti del gioco' } : type === 'europee' ? { kind: 'stima', basis: 'intenzioni di voto nazionali lette con il modello del voto europeo' } : type === 'provinciali' ? { kind: 'stima', basis: 'peso dei gruppi stimato dalla lettura della regione' } : { kind: 'stima', basis: type === 'regionali' ? 'lettura regionale del modello, non un sondaggio dedicato' : 'lettura locale del modello, non un sondaggio dedicato' };
  return {
    type, spec, week, date: report.latestAverage.date ?? null, provenance, rows, series, institutes, spread, turnout: { value: turnout, abstention, previous: type === 'politiche' ? real2022?.national ?? null : type === 'regionali' ? homeReal : null, previousKind: 'reale', note: type === 'politiche' ? 'La partecipazione di riferimento è quella reale del 2022.' : type === 'regionali' && homeReal ? `Nel 2022 alle politiche in ${home.region} votò il ${homeReal}% (dato reale, altro voto).` : 'Nessun dato reale di affluenza caricato per questo voto.' },
    undecided, territories, territoryColumns: top, previousVote, election, projection, player,
    margin: spec.sampleShare ? round1(marginOf(Math.max(1, sampleOf(report.latestAverage.sample)))) : null, sample: sampleOf(report.latestAverage.sample),
    seedKey: hash(`${type}|${week}`)
  };
}
