// Continuity between terms: a mayor re-elected in the same comune keeps the budget, the services, the works and the effects of the territory; what belongs to the term is renewed.
// The council, the majority, the programme and the dates are new; the promises pass only with the same leader and only the open ones; nothing is counted twice; a return after a pause
// and a change of leader are told apart; a province and a region follow the same rule; a career saved before this rule is left as it is.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const module = path => import(new URL(`../${path}${build ? `?v=${build}` : ''}`, import.meta.url).href);
const E = await module('src/core/local-engine.js');
const { institutionOps } = await module('src/core/store.js');
const lines = [];

const run = await startCareer({ seed: 'continuita', level: 'comunale', fast: true, territorial: true });
const base = run.store.getState();
const first = base.local.institutions.find(item => item.kind === 'comune' && item.status === 'active');
assert.ok(first, 'Il giocatore siede in un consiglio comunale.');
// a patrimony that is recognisable
const rich = structuredClone(first);
rich.executive = { ...rich.executive, leader: 'player' };
rich.budget = { ...rich.budget, margin: 71, localTax: 'alta', failures: 2 };
rich.indicators = Object.fromEntries(Object.keys(rich.indicators).map((key, index) => [key, 40 + index]));
rich.works = [{ id: 'w-1', title: 'Ponte sul fiume', status: 'in-corso', progress: 40 }];
rich.worksArchive = [{ id: 'w-0', title: 'Scuola nuova', status: 'completata' }];
rich.effects = [{ id: 'e-1', area: 'scuola', weeks: 20 }];
rich.commitments = [{ id: 'c-open', status: 'aperto', area: 'trasporti' }, { id: 'c-kept', status: 'rispettato', area: 'scuola' }];
rich.life = { ...(rich.life ?? {}), sat: 62, satStart: 50, debt: 12, counters: { atti: 9 }, snaps: [{ d: '2026-01-01', sat: 50 }] };
rich.worksRecord = { ...rich.worksRecord, completed: 3 };
const withRich = { ...structuredClone(base), local: { institutions: base.local.institutions.map(item => item.id === first.id ? rich : item) } };

// ---------- 1. same leader, same place: the territory continues ----------
const fresh = E.createInstitution({ kind: 'comune', name: rich.name, place: rich.place, region: rich.region, date: '2031-06-01', until: '2036-06-01', role: 'sindaco', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
const next = institutionOps.withInstitution(structuredClone(withRich), { ...fresh, place: rich.place });
const active = next.local.institutions.find(item => item.kind === 'comune' && item.status === 'active' && E.sameTerritory(item, rich));
const closed = next.local.institutions.find(item => item.id === rich.id && item.status !== 'active');
assert.ok(active && closed, 'Il nuovo mandato è attivo e il vecchio è nello storico.');
assert.equal(active.budget.margin, 71, 'Il margine di bilancio passa al nuovo mandato.');
assert.equal(active.budget.localTax, 'alta', 'L’aliquota locale non torna al valore iniziale.');
assert.equal(active.budget.failures, 2, 'I fallimenti di bilancio restano nella memoria del territorio.');
assert.deepEqual(active.indicators, rich.indicators, 'I servizi restano dove la precedente amministrazione li ha portati.');
assert.equal(active.baseline.services, Math.round(Object.values(rich.indicators).reduce((a, b) => a + b, 0) / Object.keys(rich.indicators).length * 10) / 10, 'Il punto di partenza del nuovo mandato è lo stato attuale.');
assert.equal(active.works.length, 1, 'Il cantiere in corso continua.');
assert.equal(active.worksArchive.length, 1, 'Le opere concluse restano nell’archivio.');
assert.equal(active.worksRecord.completed, 3, 'Il registro delle opere è cumulativo.');
assert.equal(active.effects.length, 1, 'Gli effetti già applicati restano in vigore.');
assert.deepEqual(active.commitments.map(item => item.id), ['c-open'], 'Passa soltanto l’impegno ancora aperto: quello giudicato resta al mandato che lo ha fatto.');
assert.ok(active.archive.some(item => item.id === 'c-kept'), 'L’impegno mantenuto è nell’archivio.');
assert.equal(active.life.debt, 12, 'Il debito del comune non si azzera.');
assert.equal(active.life.satStart, 62, 'Il nuovo mandato misura il gradimento dal punto in cui lo trova.');
assert.deepEqual(active.life.counters, {}, 'I contatori del mandato ripartono.');
assert.equal(active.life.snaps.length, 1, 'Lo storico del gradimento non si perde.');
assert.equal(active.since, '2031-06-01', 'Le date del mandato sono nuove.');
assert.equal(active.termNo, 2, 'Il mandato è il secondo.');
assert.equal(active.carriedFrom, rich.id);
assert.deepEqual([closed.works.length, closed.effects.length, closed.cofin.length], [0, 0, 0], 'Opere ed effetti esistono una volta sola: nel mandato nuovo.');
assert.equal(closed.carriedTo, active.id);
assert.ok(active.history.length > 1 && /nuovo mandato nello stesso territorio/.test(active.history.at(-1).text), 'La storia dice che il territorio continua.');
// idempotent: applying the same renewal again changes nothing more
const twice = institutionOps.withInstitution(structuredClone(next), { ...structuredClone(active), id: `${active.id}-x` });
assert.equal(twice.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich)).works.length, 1, 'Rinnovare ancora non duplica le opere.');
lines.push('stesso territorio: bilancio, servizi, opere, effetti, debito e storia restano; mandato, date e contatori ripartono');

// ---------- 2. another leader: the territory continues, the promises of the leader do not ----------
const other = E.createInstitution({ kind: 'comune', name: rich.name, place: rich.place, region: rich.region, date: '2031-06-01', until: '2036-06-01', role: 'consigliere', side: 'opposizione', leaderIsPlayer: false, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
const changed = institutionOps.withInstitution(structuredClone(withRich), { ...other, place: rich.place });
const act2 = changed.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich));
assert.equal(act2.budget.margin, 71, 'Cambia chi governa, il bilancio del territorio resta.');
assert.equal(act2.commitments.length, 0, 'Le promesse del sindaco uscente non passano a un altro.');
assert.ok(act2.archive.some(item => item.id === 'c-open'), 'La promessa aperta resta nell’archivio del mandato uscente.');
lines.push('cambio di amministratore: territorio conservato, promesse personali no');

// ---------- 3. a return after a pause: the years between are lived by the place, once, with another administration ----------
const closedOf = (state, date) => institutionOps.closeInstitution(structuredClone(state), 'comune', date, 'concluso', { id: rich.id }), backIn = (state, date, patch = {}) => institutionOps.withInstitution(structuredClone(state), { ...E.createInstitution({ kind: 'comune', name: rich.name, place: rich.place, region: rich.region, date, until: `${Number(date.slice(0, 4)) + 5}${date.slice(4)}`, role: 'sindaco', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) }), ...patch });
const here = state => state.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich));
{
  // a place with a real site, so that something can go on without the player
  const site = structuredClone(withRich), spot = site.local.institutions.find(item => item.id === rich.id); spot.effects = []; spot.worksArchive = []; spot.worksRecord = structuredClone(first.worksRecord); spot.works = []; spot.life = { ...spot.life, snaps: [] };
  const paused = closedOf(site, '2029-06-01'); assert.equal(paused.local.institutions.some(item => item.id === rich.id && item.status === 'active'), false);
  const t0 = performance.now(), back = backIn(paused, '2037-06-01'), ms = performance.now() - t0, now = here(back), text = JSON.stringify(now);
  assert.ok(ms < 1500, `Otto anni di assenza in ${Math.round(ms)} ms.`);
  assert.equal(JSON.stringify(here(backIn(paused, '2037-06-01'))), text, 'Gli stessi anni danno lo stesso Comune: ricaricare non cambia nulla.');
  assert.notDeepEqual([now.budget.margin, now.indicators], [71, rich.indicators], 'In otto anni il Comune è andato avanti.');
  for (const [key, value] of Object.entries(now.indicators)) assert.ok(value >= 0 && value <= 100, `${key} resta nella scala.`);
  const short = here(backIn(paused, '2029-08-01')), drift = inst => Object.keys(rich.indicators).reduce((sum, key) => sum + Math.abs(inst.indicators[key] - rich.indicators[key]), 0); assert.ok(drift(short) < drift(now), `Due mesi pesano meno di otto anni (${drift(short).toFixed(1)} contro ${drift(now).toFixed(1)}).`);
  assert.equal(here(backIn(paused, '2029-06-15')).budget.margin, 71, 'Due settimane non cambiano nulla.');
  const admin = now.administrations.slice(-2); assert.deepEqual(admin.map(item => [item.leaderId === 'player', item.since, item.until]), [[true, rich.since, '2029-06-01'], [false, '2029-06-01', '2037-06-01']], 'Il Comune sa che in mezzo ha governato un’altra persona.'); assert.ok(admin[1].leader && !/^Tu/.test(admin[1].leader));
  assert.ok(now.history.some(item => /Mentre non sedevi qui \(2029-2037\)/.test(item.text)), 'E lo racconta nella cronologia.');
  assert.ok(now.worksArchive.length + now.works.length > 0 && now.worksRecord.started > 0, `Altri cantieri sono partiti (${now.worksRecord.started}).`);
  assert.equal(new Set([...now.works, ...now.worksArchive].map(item => item.id)).size, now.works.length + now.worksArchive.length, 'Nessuna opera doppia.');
  assert.equal(E.mandateRecord(now, { date: '2037-07-01' }).works.completed, 0, 'Quello che è successo in assenza non è merito di chi torna.'); assert.equal(E.mandateRecord(now, { date: '2037-07-01' }).failures, 0);
  assert.equal(now.commitments.length, 0, 'Le promesse di chi se n’è andato restano al suo mandato.'); assert.ok(now.archive.some(item => item.id === 'c-open') || now.archive.length >= 40);
  assert.equal(back.local.institutions.filter(item => (item.works ?? []).some(work => now.works.some(own => own.id === work.id))).length, now.works.length ? 1 : 0, 'I cantieri aperti esistono una volta sola.');
  assert.equal(now.life.satStart, now.life.sat, 'Il gradimento di chi torna si misura da oggi.');
  lines.push(`ritorno dopo otto anni: un’altra amministrazione, ${now.worksRecord.started} opere avviate e ${now.worksRecord.completed} finite, servizi mossi di ${drift(now).toFixed(1)} punti in tutto, calcolati in ${Math.round(ms)} ms`);
}

// ---------- 4. another place / a new career: nothing is carried ----------
const elsewhere = E.createInstitution({ kind: 'comune', name: 'Comune di Altrove', place: { region: rich.region, municipalityCode: '999999', municipality: 'Altrove' }, region: rich.region, date: '2031-06-01', until: '2036-06-01', role: 'sindaco', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
const far = institutionOps.withInstitution(structuredClone(withRich), elsewhere);
const farInst = far.local.institutions.find(item => item.id === elsewhere.id);
assert.notEqual(farInst.budget.margin, 71, 'Un altro comune non eredita il patrimonio.');
assert.equal(farInst.carriedFrom, undefined);
assert.equal(far.local.institutions.find(item => item.id === rich.id).status, 'active', 'Il mandato di un altro luogo non viene toccato.');
lines.push('altro luogo: nessuna eredità');

// ---------- 5. all the kinds, and an older save ----------
for (const kind of ['provincia', 'regione']) {
  const a = E.createInstitution({ kind, name: `${kind} prova`, place: { region: 'Toscana' }, region: 'Toscana', territory: { sanita: 50 }, date: '2026-01-01', until: '2031-01-01', role: 'presidente', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
  const b = E.createInstitution({ kind, name: a.name, place: { region: 'Toscana' }, region: 'Toscana', territory: { sanita: 50 }, date: '2031-01-01', until: '2036-01-01', role: 'presidente', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
  const marked = { ...a, budget: { ...a.budget, margin: 77 }, works: [{ id: 'k', status: 'in-corso' }] };
  const out = E.carryOverTerm(marked, b);
  assert.equal(out.next.budget.margin, 77, `${kind}: il bilancio continua.`);
  assert.equal(out.next.works.length, 1, `${kind}: le opere continuano.`);
  assert.equal(out.prev.works.length, 0, `${kind}: e non si duplicano.`);
}
const oldSave = E.carryOverTerm({ ...rich, budget: undefined, effects: undefined, works: undefined, worksArchive: undefined, cofin: undefined, worksRecord: undefined, commitments: undefined, life: undefined }, fresh);
assert.ok(oldSave.next.budget && Array.isArray(oldSave.next.works), 'Un salvataggio precedente (campi mancanti) non rompe il rinnovo.');
assert.deepEqual(E.carryOverTerm(null, fresh), { prev: null, next: fresh }, 'Senza mandato precedente non cambia nulla.');
const europe = E.createInstitution({ kind: 'europa', name: 'Parlamento europeo', date: '2024-07-01', role: 'eurodeputato', side: 'maggioranza', playerGroupId: 'ni', groups: [{ id: 'ni', label: 'NI', seats: 10, side: 'maggioranza', axis: 0 }] });
assert.equal(E.carryOverTerm(europe, europe).next, europe, 'Il Parlamento europeo non porta patrimonio.');
lines.push('Province e Regioni; vecchio salvataggio; Parlamento europeo escluso');

// ====================================================================================================================================================================
// The register of the mandates (src/core/mandate-register.js): the person, the office, the institution and the results are told apart, by stable ids, across every change of office.
// ====================================================================================================================================================================
const M = await module('src/core/mandate-register.js'), W = await module('src/core/ministry-engine.js');
const rows = state => state.career.mandates.list, live = state => rows(state).filter(item => !item.end), at = (state, date) => ({ ...state, clock: { ...state.clock, currentDate: date } });
const clean = state => ({ ...state, career: { ...state.career, mandates: undefined } });
const council = (state, patch, date) => { const inst = E.createInstitution({ kind: 'comune', name: rich.name, place: rich.place, region: rich.region, date, until: `${Number(date.slice(0, 4)) + 5}${date.slice(4)}`, groups: structuredClone(rich.groups).map(group => ({ ...group })), playerGroupId: rich.playerGroupId, ...patch }); return M.syncMandates(at(institutionOps.withInstitution(structuredClone(state), inst), date)); };
const MAYOR = { role: 'sindaco', side: 'maggioranza', leaderIsPlayer: true }, MAJ = { role: 'consigliere', side: 'maggioranza', leaderIsPlayer: false }, OPP = { role: 'consigliere', side: 'opposizione', leaderIsPlayer: false };
const mine = state => state.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich));
const mayor = M.syncMandates(clean(withRich)), player = base.career.playerId;

// ---------- 6. mayor → councillor of the same comune ----------
{
  const s = council(mayor, MAJ, '2031-06-01'), [was, is] = rows(s);
  assert.deepEqual([was.office, was.end, is.office, is.start, is.end], ['sindaco', '2031-06-01', 'consigliere-comunale', '2031-06-01', null], 'Due mandati, uno dopo l’altro.');
  assert.ok(was.personId === player && is.personId === player && was.entity === is.entity, 'La stessa persona, lo stesso Comune.');
  assert.equal(was.result.to.services, M.administrationsOf(mine(s)).at(-1).services[1], 'I risultati del mandato da sindaco restano consultabili.');
  assert.ok(!('services' in is.now) && !('satisfaction' in is.now) && 'acts' in is.now, 'Da consigliere non risponde dei servizi: contano atti e voti.');
  assert.deepEqual(mine(s).indicators, rich.indicators, 'Il Comune resta com’era.'); assert.equal(mine(s).executive.leader, 'simulato', 'Il potere di sindaco passa ad altri.');
}
// ---------- 7. mayor re-elected ----------
{
  const s = council(mayor, MAYOR, '2031-06-01'), [was, is] = rows(s);
  assert.deepEqual([was.reason, is.term, is.start], ['rielezione', 2, '2031-06-01'], 'Il secondo mandato ha date e numero propri.');
  assert.equal(is.now.worksDone, 0, 'Le opere finite nel primo mandato non si contano nel secondo.'); assert.equal(E.mandateRecord(mine(s), { date: '2031-07-01' }).works.completed, 0, 'Nemmeno nel giudizio sull’amministrazione.');
  assert.equal(E.mandateRecord(mine(s), { date: '2031-07-01' }).failures, 0, 'I bilanci bocciati prima non pesano sul nuovo mandato.'); assert.equal(mine(s).budget.failures, 2, 'Ma restano nella storia dell’ente.');
  assert.equal(is.from.satisfaction, was.result.to.satisfaction, 'La soddisfazione riparte da dov’era.');
}
// ---------- 8. mayor beaten → opposition; 9. councillor → mayor ----------
{
  const s = council(mayor, OPP, '2031-06-01'), is = live(s).at(-1); assert.deepEqual([is.kind, is.side], ['consiglio-opposizione', 'opposizione'], 'All’opposizione contano controllo e proposte.');
  assert.equal(mine(s).commitments.length, 0); const filed = mine(s).archive.find(item => item.id === 'c-open'); assert.ok(filed.reason && filed.fromTerm === rich.id, 'La promessa aperta è agli atti con il motivo.');
  const back = council(s, MAYOR, '2036-06-01'); assert.deepEqual(rows(back).map(item => [item.office, item.term]), [['sindaco', 1], ['consigliere-comunale', 1], ['sindaco', 2]], 'Consigliere e poi di nuovo sindaco.');
  assert.deepEqual(M.administrationsOf(mine(back)).map(item => item.leaderId === 'player'), [true, false], 'Il Comune sa chi lo ha guidato, mandato per mandato.');
}
// ---------- 10. another mayor; 11. two people with the same name ----------
{
  const s = council(mayor, MAJ, '2031-06-01'), inst = mine(s), heir = inst.leaderPersonId; assert.ok(heir && heir !== player, 'Il nuovo sindaco è una persona con un id proprio.');
  const own = s.dataset.politicians.find(item => item.id === player).displayName, twin = { ...s, dataset: { ...s.dataset, politicians: s.dataset.politicians.map(item => item.id === heir ? { ...item, displayName: own } : item) }, local: { institutions: s.local.institutions.map(item => item.id === inst.id ? { ...item, executive: { ...item.executive, label: own } } : item) } };
  const again = M.syncMandates(at(twin, '2031-07-01')); assert.equal(rows(again).length, 2, 'Un omonimo del giocatore non gli apre un mandato.'); assert.ok(rows(again).every(item => item.personId === player) && live(again)[0].office === 'consigliere-comunale', 'I mandati seguono l’id, mai il nome.');
  const line = E.administrationSummary(mine(again), '2036-06-01'); assert.deepEqual([line.leaderId, line.leader], [heir, own], 'Stesso nome, altra persona.');
}
// ---------- 12. the delega of an assessore changes, then only the seat stays ----------
{
  const withDelega = (state, portfolio, areas, date) => M.syncMandates(at({ ...state, local: { institutions: state.local.institutions.map(item => item.status === 'active' && E.sameTerritory(item, rich) ? { ...item, playerRole: portfolio ? 'assessore' : 'consigliere', playerDelega: portfolio ? { portfolio, areas } : null, executive: { ...item.executive, members: item.executive.members.map(member => ({ ...member, holder: portfolio && member.portfolio === portfolio ? 'player' : 'simulato' })) } } : item) } }, date));
  let s = council(clean(mayor), MAJ, '2031-06-01'); const [a, b] = mine(s).executive.members.map(item => item.portfolio);
  s = withDelega(s, a, ['scuola'], '2031-09-01'); s = withDelega(s, b, ['strade'], '2032-09-01'); s = withDelega(s, null, [], '2033-09-01');
  const list = rows(s).slice(-4); assert.deepEqual(list.map(item => [item.kind, item.delega ?? null]), [['consiglio-maggioranza', null], ['delega', a], ['delega', b], ['consiglio-maggioranza', null]], 'Ogni delega è un incarico a sé.');
  assert.ok('delegaServices' in list[1].result.to && !('services' in list[1].result.to), 'L’assessore risponde della delega, non di tutto il Comune.'); assert.equal(list[1].reason, 'cambio di ruolo');
}
// ---------- 13. comune → regione → Parliament: the person goes on, the data of an institution never enter another ----------
{
  const region = E.createInstitution({ kind: 'regione', name: 'Regione Toscana', place: { region: 'Toscana' }, region: 'Toscana', territory: { sanita: 50 }, date: '2031-06-01', until: '2036-06-01', ...OPP, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
  let s = institutionOps.closeInstitution(structuredClone(mayor), 'comune', '2031-06-01', 'concluso', { id: rich.id }); s = M.syncMandates(at(institutionOps.withInstitution(s, region), '2031-06-01'));
  const reg = s.local.institutions.find(item => item.kind === 'regione'); assert.ok(reg.budget.margin === 50 && !reg.works.length && !reg.administrations && reg.life.debt === 0, 'La Regione non riceve bilancio, opere o debito del Comune.');
  s = M.syncMandates(at({ ...institutionOps.closeInstitution(s, 'regione', '2033-01-01', 'concluso', { id: region.id }), parliament: { ...(s.parliament ?? {}), laws: [], player: { groupId: 'g1', chamber: 'camera', mandateStartedAt: '2033-01-01' } } }, '2033-01-01'));
  assert.deepEqual(rows(s).map(item => [item.office, item.entity.split(':')[0]]), [['sindaco', 'comune'], ['consigliere-regionale', 'regione'], ['deputato', 'parlamento']], 'La storia personale continua.'); assert.deepEqual(Object.keys(live(s)[0].now).filter(key => ['services', 'satisfaction', 'debt', 'margin'].includes(key)), [], 'Il deputato non porta con sé i servizi di un ente.');
}
// ---------- 14. deputy → minister → opposition; the Prime Minister and the minister change with files and laws open ----------
{
  const gov = (id, portfolio, extra = {}) => ({ id, name: `Governo ${id}`, status: 'active', primeMinister: 'altro', coalitionGroupIds: ['g1'], supportingGroupIds: [], ministers: portfolio ? [{ id: `n-${id}`, portfolio, playerAppointed: true, status: 'active', appointedAt: '2030-01-01' }] : [], ...extra });
  const law = { id: 'l-1', title: 'Riforma della scuola', stage: 'committee', origin: 'governo', introducedAt: '2030-03-01', votes: [{ date: '2030-04-01', chamber: 'camera', playerChoice: 'favorevole', playerLine: 'favorevole' }] };
  const seat = { groupId: 'g1', chamber: 'camera', mandateStartedAt: '2029-01-01' }, start = { ...clean(base), local: { institutions: [] }, parliament: { ...(base.parliament ?? {}), player: seat, laws: [law], government: gov('A') } };
  let s = M.syncMandates(at(start, '2029-06-01')); const desk = { ...W.newMinistry('Istruzione', '2030-01-01'), proposals: [{ id: 'p-1', title: 'Tempo pieno', status: 'pronta', preparedAt: '2030-02-01' }] };
  s = M.syncMandates(at({ ...s, parliament: { ...s.parliament, government: gov('A', 'Istruzione') }, game: { ...s.game, ministry: desk } }, '2030-06-01')); assert.deepEqual(live(s).map(item => item.kind).sort(), ['ministero', 'parlamento'], 'Il ministro resta parlamentare.'); assert.equal(live(s).find(item => item.kind === 'parlamento').votes.favorevole, 1, 'Il voto espresso è contato.'); assert.ok(!('services' in live(s).find(item => item.kind === 'ministero').now), 'Il ministro risponde del suo dicastero.');
  // another Government, without the player: the mandate ends, the file stays with the department, the law goes on
  s = M.syncMandates(at({ ...s, parliament: { ...s.parliament, government: { ...gov('B'), coalitionGroupIds: ['g2'] } } }, '2031-06-01')); s = { ...s, game: M.settleMinistry(s.game, null, '2031-06-01') };
  const minister = rows(s).find(item => item.kind === 'ministero'); assert.deepEqual([minister.end, minister.reason, minister.result.to.proposals], ['2031-06-01', 'fine del Governo', 1], 'Il mandato si chiude con esito e motivo.'); assert.equal(live(s)[0].side, 'opposizione', 'E da parlamentare passa all’opposizione.');
  assert.equal(s.game.ministry, null); const file = M.ministryPast(s.game, 'Istruzione')[0]; assert.deepEqual([file.proposals[0].status, file.until], ['lasciata', '2031-06-01'], 'La proposta aperta resta agli atti del ministero.'); assert.equal(s.parliament.laws[0].stage, 'committee', 'La legge continua il suo iter.');
  // the Prime Minister: another one, then the player; and a reshuffle to another department
  s = M.syncMandates(at({ ...s, parliament: { ...s.parliament, government: { ...gov('C'), primeMinister: 'player' } } }, '2032-01-01')); assert.equal(live(s).find(item => item.kind === 'governo').entityId, 'C'); s = M.syncMandates(at({ ...s, parliament: { ...s.parliament, government: gov('D', 'Interno') } }, '2032-06-01')); s = M.syncMandates(at({ ...s, parliament: { ...s.parliament, government: gov('D', 'Esteri') } }, '2032-09-01'));
  assert.deepEqual(rows(s).filter(item => ['governo', 'ministero'].includes(item.kind)).map(item => [item.title.split(' · ').at(-1), item.reason ?? null]), [['Istruzione', 'fine del Governo'], ['Presidente del Consiglio', 'fine del Governo'], ['Interno', 'cambio di incarico'], ['Esteri', null]], 'Ogni incarico di governo ha inizio, fine e motivo.');
  assert.equal(rows(s).filter(item => item.kind === 'parlamento').length, 1, 'Il seggio è uno solo per tutto il tempo.'); assert.equal(live(s).find(item => item.kind === 'parlamento').votes.favorevole, 1, 'Il voto non si conta due volte.');
}
// ---------- 15. a party leader who leaves the office, stays in the party, then takes an institutional one ----------
{
  const party = { ...(base.game.party ?? {}), partyId: 'p-x', label: 'Lista X', affiliation: 'member', rank: 5, org: { ...(base.game.party?.org ?? {}), members: 1200, cohesion: 60 } }, start = { ...clean(base), local: { institutions: [] }, parliament: null, game: { ...base.game, party } };
  let s = M.syncMandates(at(start, '2030-01-01')); assert.deepEqual([live(s)[0].kind, live(s)[0].now.members], ['partito', 1200]); s = M.syncMandates(at({ ...s, game: { ...s.game, party: { ...party, rank: 3, org: { ...party.org, members: 1500 } } } }, '2032-01-01'));
  assert.deepEqual([rows(s)[0].reason, rows(s)[0].result.from.members, live(s).length], ['avvicendamento', 1200, 0], 'Lascia la guida, resta nel partito.'); s = council({ ...s, local: { institutions: [] } }, MAYOR, '2033-01-01'); assert.deepEqual(rows(s).map(item => item.kind), ['partito', 'esecutivo'], 'I due incarichi restano distinti.'); assert.ok(!('members' in live(s)[0].now), 'Gli iscritti non sono un risultato del sindaco.');
}
// ---------- 16. the alternative modes: the measures of a regime, never those of a democracy ----------
{
  const regime = (role, form) => ({ v: 1, scenario: 'monarchia-assoluta', form, playerRole: role, ended: false, meters: { legitimacy: 50, stability: 60, loyalty: 70, dissent: 30 } }), start = { ...clean(base), local: { institutions: [] }, parliament: null, game: { ...base.game, party: null }, career: { ...base.career, mandates: undefined, modeFamily: 'alternativa' }, regime: regime('erede', 'monarchia-assoluta') };
  let s = M.syncMandates(at(start, '2030-01-01')); s = M.syncMandates(at({ ...s, regime: regime('sovrano', 'monarchia-assoluta') }, '2031-01-01')); s = M.syncMandates(at({ ...s, regime: regime('oppositore', 'giunta-militare') }, '2032-01-01'));
  assert.deepEqual(rows(s).map(item => [item.regimeRole, item.form]), [['erede', 'monarchia-assoluta'], ['sovrano', 'monarchia-assoluta'], ['oppositore', 'giunta-militare']], 'Successione e transizione sono passaggi distinti.'); for (const item of rows(s)) assert.deepEqual(Object.keys(item.from).sort(), ['dissent', 'legitimacy', 'loyalty', 'stability'], 'Solo gli indicatori del regime.');
  const none = M.syncMandates(at({ ...s, regime: regime('privato', 'repubblica') }, '2033-01-01')); assert.equal(live(none).length, 0, 'Un privato cittadino non ha una carica.');
}
// ---------- 17. save, export, import, an older save, and the same step twice ----------
{
  const { store } = run; store.advanceTurn(1); const s = store.getState(); assert.ok(rows(s)?.length, 'Il registro nasce con la carriera.'); assert.equal(M.syncMandates(s), s, 'Ripetere il passo non cambia nulla.');
  const text = store.exportSave(), count = rows(s).length; store.loadGame(text); assert.deepEqual(rows(store.getState()).map(item => [item.id, item.start]), rows(s).map(item => [item.id, item.start]), 'Esportare e reimportare conserva i mandati.');
  const old = JSON.parse(text); delete old.career.mandates; for (const inst of old.local.institutions) { delete inst.termBase; delete inst.administrations; delete inst.leaderPersonId; } store.loadGame(JSON.stringify(old)); store.advanceTurn(1); assert.equal(live(store.getState()).length, live(s).length, 'Un salvataggio precedente riprende con i mandati in corso.'); assert.ok(live(store.getState()).every(item => item.start <= store.getState().clock.currentDate)); assert.ok(count > 0);
  assert.equal(new Set(rows(store.getState()).map(item => item.id)).size, rows(store.getState()).length, 'Nessun mandato doppio.');
}
// ---------- 18. a vote held without the player (no candidacy, or one the party did not confirm) ends the term on the day of the vote ----------
{
  const { store } = run, raw = JSON.parse(store.exportSave()), inst = raw.local.institutions.find(item => item.kind === 'comune' && item.status === 'active'), day = raw.clock.currentDate, plus = n => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  const vote = raw.game.elections.find(item => item.type === 'comunale' && item.status !== 'held'); Object.assign(vote, { status: 'missed', windowOpensAt: plus(-60), windowClosesAt: plus(-20), electionDate: plus(10), excludedCampaignId: 'x' }); store.loadGame(JSON.stringify(raw)); store.advanceTurn(1);
  const seat = () => store.getState().local.institutions.find(item => item.id === inst.id); assert.equal(seat().status, 'active', 'Prima del voto il mandato dura.'); store.advanceTurn(2);
  assert.notEqual(seat().status, 'active', 'Con il voto il mandato finisce.'); const record = rows(store.getState()).find(item => item.entityId === inst.id); assert.ok(record.end >= plus(10) && record.reason === 'non rieletto', 'Il registro lo chiude con il motivo.');
  // a save of before, where the seat had stayed open after its vote
  const stale = structuredClone(raw); stale.game.elections.find(item => item.id === vote.id).status = 'held'; stale.game.elections.push({ ...structuredClone(vote), id: 'prossima', status: 'upcoming', windowOpensAt: plus(1500), windowClosesAt: plus(1540), electionDate: plus(1600) }); stale.local.institutions.find(item => item.id === inst.id).until = plus(-120); store.loadGame(JSON.stringify(stale)); store.advanceTurn(1); assert.notEqual(seat()?.status, 'active', 'Un seggio rimasto aperto per errore si chiude.');
}
lines.push('registro dei mandati: sindaco ↔ consigliere, rielezione, sconfitta, successore, omonimi, deleghe, Regione, Parlamento, ministero, Governo, partito, regimi, salvataggi');

console.log(`Continuità tra mandati verificata: ${lines.join('; ')}.`);
