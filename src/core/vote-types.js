// One reading of the polls for EACH kind of vote (politiche, europee, regionali, provinciali, comunali), built from what the observatory already holds and never copied from the national
// reading as if it were a local poll. What this module says about every number is one of four things and the page shows which:
//   reale      — a published poll or the real result of a vote that is in the real data (the supermedia, the general election of 2022 by region)
//   simulato   — the institutes of the game (the national intention of vote, the regional offsets of the model)
//   stima      — a number the model derives for a vote the institutes do not measure (the vote for the European Parliament, a turnout): said as an estimate, with its wider margin
//   proiezione — what a count of seats or a ballot would give if the readings were the result: never a result
// A LOCAL vote (region, province, comune) is a race between candidacies, not a small copy of the national poll: its reading comes from the campaign of that vote (store.localRaceView: the one being
// fought, or the one that would open today), so the candidates, the lists, the coalitions registered for that vote, the runoff and the council are the same ones the campaign and the count know.
// Nothing here changes the game: it reads the report of the observatory and writes nothing. Pure functions, deterministic for the same week and the same world.
import { hash, marginOf, unit } from './poll-observatory.js?v=20261226-2';
import { partyPulls } from './campaign-engine.js?v=20261226-2';
import { localCouncil } from './election-engine.js?v=20261226-2';
import { forceRegionalVote2022 } from './regional-vote.js?v=20261226-2';

const round1 = value => Math.round(value * 10) / 10;
const round2 = value => Math.round(value * 100) / 100;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

export const VOTE_TYPES = Object.freeze({
  politiche: { id: 'politiche', label: 'Politiche', full: 'Elezioni politiche', scope: 'Paese', seats: 245, seatsLabel: 'quota proporzionale della Camera', threshold: 3, turnoutShift: 0, sampleShare: 1, kind: 'simulato', rule: 'Lista proporzionale con soglia del 3%, più collegi uninominali' },
  europee: { id: 'europee', label: 'Europee', full: 'Elezioni europee', scope: 'Paese', seats: 76, seatsLabel: 'seggi italiani al Parlamento europeo', threshold: 4, turnoutShift: -13, sampleShare: 0.6, kind: 'stima', rule: 'Proporzionale puro con soglia del 4%, voto di preferenza' },
  regionali: { id: 'regionali', label: 'Regionali', full: 'Elezioni regionali', scope: 'Regione', seats: 50, seatsLabel: 'seggi del consiglio (modello)', threshold: 3, turnoutShift: -9, sampleShare: 0.12, kind: 'simulato', local: 'regionale', rule: 'Presidente eletto direttamente, con un premio di maggioranza alle liste che lo sostengono' },
  provinciali: { id: 'provinciali', label: 'Provinciali', full: 'Elezioni provinciali', scope: 'Provincia', seats: 0, seatsLabel: '', threshold: 0, turnoutShift: 0, sampleShare: 0, kind: 'simulato', local: 'provinciale', rule: 'Voto di secondo livello: votano sindaci e consiglieri comunali, con un peso che cresce con gli abitanti del loro comune' },
  comunali: { id: 'comunali', label: 'Comunali', full: 'Elezioni comunali', scope: 'Comune', seats: 0, seatsLabel: '', threshold: 0, turnoutShift: 2, sampleShare: 0.03, kind: 'simulato', local: 'comunale', rule: 'Sindaco eletto direttamente' }
});
export const VOTE_TYPE_ORDER = Object.freeze(['politiche', 'europee', 'regionali', 'provinciali', 'comunali']);

// What each kind of vote does to a force, from what the force is (governing, opposition, small, local roots): a documented model, the same for every institute.
function typeFactor(type, force, week) {
  const small = force.share < 5, governing = force.governing, opposing = force.strategy === 'opposizione';
  const wobble = (unit(force.id, type, week >> 2) - 0.5) * 0.06;
  if (type === 'europee') return 1 + (governing ? -0.07 : 0) + (opposing ? 0.05 : 0) + (small ? 0.1 : 0) + (force.share > 20 ? -0.03 : 0) + wobble;
  return 1;
}
function normalise(rows, total = 100) {
  const sum = rows.reduce((acc, item) => acc + Math.max(0, item.share), 0) || 1;
  return rows.map(item => ({ ...item, share: round2(Math.max(0, item.share) / sum * total) }));
}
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
  const { report, society, geography, home = {}, history = [], elections = [], real = false } = input;
  if (!spec || !report?.latestAverage) return null;
  if (spec.local) return input.race?.campaign ? localVoteModel(type, spec, input) : null;
  const forcesById = Object.fromEntries((report.forces ?? []).map(force => [force.id, force]));
  const week = report.latestAverage.week ?? 0;
  const nationalRows = report.latestAverage.rows.filter(row => forcesById[row.partyId]);
  const baseRows = nationalRows;   // the general and the European vote are national: the average of the institutes, read with the model of each
  const rowsOf = (list, w = week) => normalise(list.filter(row => forcesById[row.partyId]).map(row => { const force = { ...forcesById[row.partyId], share: row.share }; return { id: row.partyId, label: force.label, short: force.abbreviation ?? force.label, color: force.color, isPlayer: force.isPlayer, governing: force.governing, axis: force.axis, share: row.share * typeFactor(type, force, w) }; }));
  const rows = rowsOf(baseRows).sort((a, b) => b.share - a.share);
  const previousList = report.previousAverage?.rows ?? null;
  const previous = previousList ? Object.fromEntries(rowsOf(previousList, Math.max(0, week - 1)).map(row => [row.id, row.share])) : {};
  for (const row of rows) row.delta = Number.isFinite(previous[row.id]) ? round2(row.share - previous[row.id]) : null;
  // The series of the weeks: the average of the institutes, read for this vote.
  const series = report.average.slice(-52).map(entry => ({ week: entry.week, date: entry.date, rows: Object.fromEntries(normalise(entry.rows.filter(row => forcesById[row.partyId]).map(row => { const force = { ...forcesById[row.partyId], share: row.share }; return { id: row.partyId, share: row.share * typeFactor(type, force, entry.week) }; })).map(row => [row.id, row.share])) }));
  // The institutes: each one reads this vote with a smaller sample and so a wider margin.
  const sampleOf = sample => Math.max(0, Math.round((sample ?? 0) * spec.sampleShare));
  const institutes = (report.institutes ?? []).filter(item => item.latest).map(item => {
    const factorOf = id => typeFactor(type, { ...forcesById[id], share: item.latest.rows.find(row => row.partyId === id)?.share ?? 0 }, week);
    const list = normalise(item.latest.rows.filter(row => forcesById[row.partyId]).map(row => ({ id: row.partyId, share: row.share * factorOf(row.partyId) })));
    return { id: item.id, name: item.name, sample: sampleOf(item.latest.sample), margin: spec.sampleShare ? round1(marginOf(Math.max(1, sampleOf(item.latest.sample)))) : null, rows: Object.fromEntries(list.map(row => [row.id, row.share])) };
  });
  const spread = Object.fromEntries(rows.map(row => { const readings = institutes.map(item => item.rows[row.id]).filter(Number.isFinite); return [row.id, readings.length ? { low: Math.min(...readings), high: Math.max(...readings), mid: row.share } : null]; }));
  // Turnout, undecided and abstention.
  const participation = Number.isFinite(society?.participation) ? society.participation : 62;
  const real2022 = realTurnout2022(geography);
  const turnoutBase = participation + spec.turnoutShift;
  const turnout = round1(clamp(turnoutBase + (unit(type, week >> 3) - 0.5) * 1.6, 25, 95));
  const undecidedBase = Number.isFinite(input.undecided) ? input.undecided : 27;
  const undecided = round1(clamp(undecidedBase + (type === 'europee' ? 4 : 0), 3, 60));
  const abstention = round1(100 - turnout);
  // Territories: every region as the model reads it for this kind of vote (the base of a local vote is the home territory, shown against the rest).
  const top = rows.slice(0, 6);
  const territories = Object.entries(report.regional ?? {}).map(([region, list]) => ({ region, cells: Object.fromEntries(top.map(row => { const found = list.find(item => item.partyId === row.id); const force = forcesById[row.id]; return [row.id, found ? round2(found.share * typeFactor(type, { ...force, share: found.share }, week)) : null]; })) }));
  // The vote before: the real general election of 2022 for the general vote (national by force), the results the player has in the career for the others. Nothing is invented for a vote
  // the real data do not hold.
  const previousVote = type === 'politiche'
    ? { kind: 'reale', label: 'Elezioni politiche del 25 settembre 2022', turnout: real2022?.national ?? null, rows: rows.map(row => { const old = forceRegionalVote2022(geography, row.id); return { id: row.id, share: Number.isFinite(old?.national) ? round1(old.national) : null }; }), source: 'Ministero dell’Interno · Eligendo (Camera, liste proporzionali)' }
    : (() => { const mine = [...history].reverse().find(item => item.electionType === type && Number.isFinite(item.percent)); return mine ? { kind: 'simulato', label: mine.electionLabel ?? spec.full, turnout: null, rows: [{ id: rows.find(row => row.isPlayer)?.id ?? null, share: mine.percent }], source: 'Tuo risultato nella carriera (simulato)' } : null; })();
  const election = elections.find(item => item.type === type && item.status !== 'held') ?? null;
  // The projection: seats for the proportional vote, the ballot for a mayor, the weighted vote for a province.
  const projection = (() => {
    if (spec.seats) {
      const given = allocateSeats(rows, spec.seats, spec.threshold);
      const rowsWithSeats = rows.map((row, index) => ({ ...row, seats: given[index].seats, passes: given[index].passes })).filter(row => row.seats > 0 || row.passes);
      return { kind: 'proiezione', label: type === 'europee' ? 'I seggi italiani a Strasburgo, se si votasse oggi' : 'La quota proporzionale della Camera, se si votasse oggi', seats: spec.seats, rows: rowsWithSeats, threshold: spec.threshold, belowThreshold: rows.filter(row => row.share < spec.threshold && row.share >= 1).slice(0, 4) };
    }
    return null;
  })();
  const player = rows.find(row => row.isPlayer) ?? null;
  const provenance = type === 'politiche' ? { kind: real ? 'reale' : 'simulato', basis: real ? 'media dei sondaggi pubblicati' : 'media degli istituti del gioco' } : { kind: 'stima', basis: 'intenzioni di voto nazionali lette con il modello del voto europeo' };
  return {
    type, spec, week, date: report.latestAverage.date ?? null, provenance, rows, series, institutes, spread, turnout: { value: turnout, abstention, previous: type === 'politiche' ? real2022?.national ?? null : null, previousKind: 'reale', note: type === 'politiche' ? 'La partecipazione di riferimento è quella reale del 2022.' : 'Nessun dato reale di affluenza caricato per questo voto.' },
    undecided, territories, territoryColumns: top, previousVote, election, projection, player,
    margin: spec.sampleShare ? round1(marginOf(Math.max(1, sampleOf(report.latestAverage.sample)))) : null, sample: sampleOf(report.latestAverage.sample),
    seedKey: hash(`${type}|${week}`)
  };
}

// ---------- a local vote: the race of that place ----------
const CIVIC_COLOR = '#B5BDA9';
export function localVoteModel(type, spec, input) {
  const { report, society, geography, history = [], race } = input;
  const { campaign, live, weights = {}, council, place } = race;
  const forcesById = Object.fromEntries((report.forces ?? []).map(force => [force.id, force]));
  const waves = campaign.pollObservatory?.waves ?? [], wave = waves.at(-1);
  if (!wave?.average?.length) return null;
  const byId = new Map(campaign.candidates.map(item => [item.id, item]));
  const members = new Map((wave.groups ?? []).map(group => [group.id, group.members]));
  const forceOf = candidate => candidate?.isPlayer ? (report.forces ?? []).find(item => item.isPlayer) ?? null : forcesById[candidate?.partyId] ?? null;
  const listOf = candidate => { const force = forceOf(candidate); return { id: candidate.partyId ?? candidate.id, label: force?.label ?? candidate.partyLabel ?? (candidate.partyId ? candidate.partyId : 'Lista civica'), short: force?.abbreviation ?? candidate.partyAbbreviation ?? force?.label ?? candidate.partyLabel ?? 'Civica', color: force?.color ?? null, civic: !candidate.partyId, surveyed: candidate.partyId ? Number(weights[candidate.partyId] ?? 0) > 0 : false }; };
  const rowOf = ([id, share, delta]) => {
    const head = byId.get(id), lists = (members.get(id) ?? [id]).map(member => byId.get(member)).filter(Boolean).map(listOf), own = listOf(head);
    return { id, label: head.realReference?.fullName ?? head.displayName, short: head.realReference?.fullName ?? head.displayName, party: own.label, partyShort: own.short, civic: own.civic, lists, color: own.color ?? CIVIC_COLOR, isPlayer: Boolean(head.isPlayer), incumbent: Boolean(head.incumbent || (head.isPlayer && campaign.incumbency?.governing)), share: round2(share), delta: Number.isFinite(delta) ? round2(delta) : null };
  };
  const rows = wave.average.map(rowOf).sort((a, b) => b.share - a.share);
  // The weeks before. In a campaign they are its own polls; before it, the reading of today carried back with the weight each list had in the national average of that week (the same pull a campaign gives the parties).
  const series = live
    ? waves.filter(item => item.stage === wave.stage).map(item => ({ week: item.day, tag: `G${item.day}`, date: item.date, rows: Object.fromEntries(item.average.map(([id, share]) => [id, round2(share)])) }))
    : (() => {
      const now = Object.fromEntries((report.average.at(-1)?.rows ?? []).map(row => [row.partyId, row.share]));
      const fielded = campaign.candidates.filter(item => item.partyId && !(item.coalitionLeaderId && byId.get(item.coalitionLeaderId)?.partyId && item.pactLeader));
      // (a rival coalition is one candidacy with the weight of its lists, as in the campaign)
      const together = table => { const out = { ...table }; for (const item of campaign.candidates.filter(entry => entry.pactLeader)) out[item.pactLeader] = Number(out[item.pactLeader] ?? 0) + 0.7 * Number(table[item.partyId] ?? 0); return out; };
      const pullsAt = entry => { const then = Object.fromEntries(entry.rows.map(row => [row.partyId, row.share])); return partyPulls(fielded, together(Object.fromEntries(Object.entries(weights).map(([id, value]) => [id, now[id] > 0 && Number.isFinite(then[id]) ? value * then[id] / now[id] : value]))), campaign.electionType); };
      const today = partyPulls(fielded, together(weights), campaign.electionType);
      return report.average.slice(-52).map(entry => { const pulls = pullsAt(entry); return { week: entry.week, tag: `S${entry.week}`, date: entry.date, rows: Object.fromEntries(normalise(rows.map(row => { const ids = (members.get(row.id) ?? [row.id]).filter(id => !byId.get(id)?.pactLeader); const sum = table => ids.reduce((acc, id) => acc + Number(table[id] ?? 1), 0); return { id: row.id, share: row.share * sum(pulls) / (sum(today) || 1) }; }), rows.reduce((acc, row) => acc + row.share, 0)).map(row => [row.id, row.share])) }; });
    })();
  if (!live || waves.length < 2) for (const row of rows) { const before = series.at(-2)?.rows?.[row.id]; row.delta = Number.isFinite(before) ? round2(row.share - before) : null; }
  const names = Object.fromEntries((report.institutes ?? []).map(item => [item.id, item.name]));
  const institutes = Object.entries(wave.institutes ?? {}).map(([id, item]) => ({ id, name: names[id] ?? id, sample: item.sample, margin: item.margin, rows: Object.fromEntries((item.rows ?? []).map(([key, share]) => [key, round2(share)])) }));
  const spread = Object.fromEntries(rows.map(row => { const readings = institutes.map(item => item.rows[row.id]).filter(Number.isFinite); return [row.id, readings.length ? { low: Math.min(...readings, row.share), high: Math.max(...readings, row.share), mid: row.share } : null]; }));
  const sample = institutes.reduce((sum, item) => sum + item.sample, 0);
  // Turnout and undecided: estimates of the model for this vote. A second-level vote has an electorate of its own (mayors and councillors): no citizen abstains from it.
  const participation = Number.isFinite(society?.participation) ? society.participation : 62;
  const real2022 = realTurnout2022(geography), homeReal = real2022?.regions?.[place.region] ?? null;
  const turnout = round1(clamp((type === 'provinciali' ? 84 : participation + spec.turnoutShift + ((society?.regions?.[place.region]?.participation ?? participation) - participation) * 0.5) + (unit(type, (report.latestAverage.week ?? 0) >> 3) - 0.5) * 1.6, 25, 95));
  const undecided = round1(clamp((Number.isFinite(input.undecided) ? input.undecided : 27) + (type === 'comunali' ? -6 : type === 'regionali' ? 2 : -22), 3, 60));
  // The projection with the rules of the count: a mayor of a big comune needs more than half of the votes, else the two leading candidates go to the runoff; everywhere else the first is elected.
  const big = type === 'comunali' && campaign.municipalityBand === 'oltre-15000', runoffStage = campaign.stage === 'ballottaggio';
  const [first, second] = rows, ballot = big && !runoffStage && rows.length > 1 && first.share <= 50;
  const seats = ballot ? null : localCouncil(campaign, rows.map(row => ({ id: row.id, share: row.share })), first.id);
  const projection = { kind: 'proiezione', local: true, ballot, runoffStage, rows: rows.map(row => ({ ...row, seats: seats?.find(item => item.id === row.id)?.seats ?? null })), seats: seats ? seats.reduce((sum, item) => sum + item.seats, 0) : null, first, second, big };
  const absent = (report.forces ?? []).filter(force => force.share >= 2 && !force.isPlayer && !campaign.candidates.some(item => item.partyId === force.id)).sort((a, b) => b.share - a.share).map(force => ({ id: force.id, label: force.label, short: force.abbreviation ?? force.label, share: force.share }));
  const mine = [...history].reverse().find(item => item.electionType === spec.local && Number.isFinite(item.percent)) ?? null;
  const strength = rows.map(row => ({ row, here: round1(row.lists.reduce((sum, list) => sum + Number(weights[list.id] ?? 0), 0)), region: round1(row.lists.reduce((sum, list) => sum + Number((report.regional?.[place.region] ?? []).find(item => item.partyId === list.id)?.share ?? 0), 0)), country: round1(row.lists.reduce((sum, list) => sum + Number(report.latestAverage.rows.find(item => item.partyId === list.id)?.share ?? 0), 0)) }));
  const areas = campaign.territories.length > 1 ? campaign.territories.map(area => { const list = rows.map(row => ({ id: row.id, share: (members.get(row.id) ?? [row.id]).reduce((sum, id) => sum + Number(area.supportByCandidate?.[id] ?? 0), 0) })); return { name: area.name, weight: area.weight, cells: Object.fromEntries(normalise(list).map(item => [item.id, item.share])) }; }) : [];
  return {
    type, spec, local: true, live, stage: campaign.stage, day: campaign.day, week: report.latestAverage.week ?? 0, date: wave.date, place, council, absent, strength, areas, big, rows, series, institutes, spread, projection,
    provenance: { kind: 'simulato', basis: live ? 'sondaggi della campagna in corso' : 'sondaggio simulato sulle candidature di questo voto' },
    turnout: { value: turnout, abstention: round1(100 - turnout), previous: type === 'regionali' ? homeReal : null, previousKind: 'reale', note: type === 'regionali' && homeReal ? `Nel 2022 alle politiche in ${place.region} votò il ${homeReal}% (dato reale, altro voto).` : type === 'provinciali' ? 'Qui votano solo sindaci e consiglieri comunali: la stima riguarda loro, non i cittadini.' : 'Nessun dato reale di affluenza caricato per questo voto.' },
    undecided, previousVote: mine ? { kind: 'simulato', label: mine.electionLabel ?? spec.full, percent: mine.percent, seats: mine.seats ?? null, source: 'Tuo risultato nella carriera (simulato)' } : null,
    election: race.election, player: rows.find(row => row.isPlayer) ?? rows.find(row => (members.get(row.id) ?? []).some(id => byId.get(id)?.isPlayer)) ?? null, margin: sample ? round1(marginOf(sample)) : null, sample, seedKey: hash(`${type}|${wave.date}`)
  };
}
