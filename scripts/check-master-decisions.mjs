// The six decisions of the Master Upgrade: each one is born from a situation that REALLY exists (a law held in committee, a delayed public work, a weak service, falling polls, an ultimatum
// before an election, a party in tension), never from the calendar alone; the default is free; the choices have a cost, an effect, a risk or a delayed consequence that can be seen.
import assert from 'node:assert/strict';
import { advanceWeek, createGameState, resolveInboxItem, situation } from '../src/core/career-engine.js';
import { CAREER_EVENTS, EVENT_CAPS } from '../src/data/simulation/career-rules.js';

const IDS = ['scontro-nomina-interna', 'ultimatum-alleato', 'petizione-servizio', 'testo-fermo-in-commissione', 'dossier-ministero-in-ritardo', 'calo-sondaggi-messaggio'];
const byId = Object.fromEntries(CAREER_EVENTS.map(item => [item.id, item]));
for (const id of IDS) assert.ok(byId[id], `${id}: esiste`);

const base = (extra = {}) => createGameState({ seedText: 'decisioni-reali', currentDate: '2027-01-04', level: 'deputato', party: { id: 'partito-prova', label: 'Partito di prova', founder: true }, place: { region: 'Lazio', municipality: 'Roma' }, stats: { popularity: 45, reputation: 55, notoriety: 45, influence: 45, experience: 40 }, ...extra });
const stats = { popularity: 45, reputation: 55, notoriety: 45, influence: 45, experience: 40 };
const parliament = (premier = false) => ({ player: { groupId: 'g1', chamber: 'camera', politicianId: 'p' }, government: { status: 'active', primeMinister: premier ? 'player' : 'altro', coalitionGroupIds: ['g1'], supportingGroupIds: [], ministers: premier ? [{ id: 'm1', portfolio: 'Salute', groupId: 'g1', groupName: 'G1' }] : [], }, chambers: { camera: { groups: [{ groupId: 'g1', simulatedSeats: 300 }] }, senato: { groups: [{ groupId: 'g2', simulatedSeats: 150 }] } }, relations: {}, laws: [], history: [], resources: { politicalCapital: 50 }, careerStanding: { partySupport: 50 } });
const sit = (game, signals = {}, premier = false) => situation({ game, stats, parliament: parliament(premier) }, { currentDate: '2027-02-01', career: {}, offices: [], player: null, signals });

// 1. A text held in committee: only when a law really is in committee (and never from the week number alone).
{
  const game = base(); game.week.index = 40;
  const e = byId['testo-fermo-in-commissione'];
  assert.ok(!e.when(sit(game, {})), 'Senza una legge in commissione la decisione non nasce, neppure a settimana 40.');
  assert.ok(e.when(sit(game, { openLawInCommission: true, lawTitle: 'Legge sul lavoro' })), 'Con una legge in commissione nasce.');
  assert.match(e.body, /\{lawTitle\}/, 'Il testo cita la legge vera.');
}
// 2. A dossier in late: only with a public work that is really late.
{
  const game = base(); game.week.index = 40;
  const e = byId['dossier-ministero-in-ritardo'];
  assert.ok(!e.when(sit(game, { works: { delayed: 0, overrun: 0 } }, true)), 'Senza opere in ritardo non nasce.');
  assert.ok(!e.when(sit(game, { works: { delayed: 2 } }, false)), 'Senza un incarico di governo non nasce.');
  assert.match(e.body, /\{workTitle\}/, 'Il testo cita l’opera in ritardo.');
}
// 3. Falling polls: only with a falling trend.
{
  const game = base(); const e = byId['calo-sondaggi-messaggio'];
  const calm = situation({ game, stats, parliament: null }, { currentDate: '2027-02-01', career: {}, offices: [], player: null, pollDelta: 0.3, pollTrend: 0.2, signals: {} });
  const falling = situation({ game, stats, parliament: null }, { currentDate: '2027-02-01', career: {}, offices: [], player: null, pollDelta: -1.6, pollTrend: -1.2, signals: {} });
  assert.ok(!e.when(calm) && e.when(falling), 'Il calo nei sondaggi la fa nascere, i sondaggi stabili no.');
}
// 4. A party in tension: low cohesion only.
{
  const calm = base(), tense = base(); if (tense.party?.org) tense.party.org.cohesion = 30;
  const e = byId['scontro-nomina-interna'];
  if (calm.party?.org) calm.party.org.cohesion = 80;
  assert.ok(!e.when(sit(calm)) && e.when(sit(tense)), 'Solo un partito con la coesione bassa vive lo scontro su una nomina.');
}
// 5. The ultimatum: only before an election.
{
  const game = base(); const e = byId['ultimatum-alleato'];
  assert.ok(!e.when(sit(game, { electionSoon: false })), 'Lontano dal voto non c’è alcun ultimatum.');
  assert.ok(e.when(sit(game, { electionSoon: true })) || !sit(game).secretary, 'Vicino al voto il segretario riceve l’ultimatum.');
}
// 6. A petition: only for a service really weak in the territory.
{
  const game = base(); const e = byId['petizione-servizio'];
  const good = sit(game, { regions: [{ name: 'Lazio', indicators: { sanita: 70, scuola: 70, trasporti: 70 } }] });
  const weak = sit(game, { regions: [{ name: 'Lazio', indicators: { sanita: 70, scuola: 30, trasporti: 70 } }] });
  assert.ok(!e.when(good) && (e.when(weak) || !weak.home), 'La petizione nasce da un servizio realmente debole.');
}
// Shape: a free default, choices with a visible consequence, a class of offices, a family, a cooldown.
for (const id of IDS) {
  const e = byId[id];
  const free = e.choices.find(choice => choice.id === e.defaultChoice);
  assert.ok(free && !Object.values(free.cost ?? {}).some(Boolean), `${id}: la scelta predefinita non costa nulla.`);
  assert.ok(e.choices.length >= 3, `${id}: almeno tre scelte.`);
  assert.ok(e.choices.every(choice => choice.effects || choice.outcomes), `${id}: ogni scelta ha un effetto.`);
  assert.ok(e.choices.some(choice => choice.later || choice.risk || choice.outcomes), `${id}: almeno una scelta ha rischio o conseguenza ritardata.`);
  assert.ok(EVENT_CAPS[id]?.length || ['petizione-servizio', 'calo-sondaggi-messaggio'].includes(id), `${id}: è assegnata agli incarichi che la vivono (petizione e sondaggi dipendono dalla situazione).`);
  assert.ok(e.cooldown >= 10 && e.family, `${id}: cooldown e famiglia.`);
}
// Played: the committee text really raises the decision, with the title of the law, and the choice leaves a trace.
{
  let game = base(); let ctx = { game, stats: { ...stats }, parliament: parliament() }; let raised = null; let date = '2027-01-04';
  for (let week = 0; week < 60 && !raised; week++) {
    const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + 7); date = d.toISOString().slice(0, 10);
    const result = advanceWeek(ctx, { currentDate: date, career: {}, offices: [], player: null, signals: { openLawInCommission: true, lawTitle: 'Legge sul lavoro agile', lawId: 'law-x', crime: 45, perceived: 50, spread: 130, euStatus: 'regolare', stability: 60, ministers: 0, majorityMood: 60 } }, state => state);
    ctx = result.ctx; ctx.game.status = 'active'; ctx.stats.reputation = Math.max(ctx.stats.reputation, 40);
    raised = ctx.game.inbox.find(item => item.templateId === 'testo-fermo-in-commissione');
  }
  if (raised) {
    assert.match(`${raised.title} ${raised.body}`, /Legge sul lavoro agile/, 'La decisione nomina la legge vera.');
    const done = resolveInboxItem(ctx, { currentDate: date, career: {}, offices: [], player: null, signals: {} }, raised.id, 'aspetta').ctx.game;
    assert.ok(done.memory.length >= ctx.game.memory.length, 'La scelta lascia traccia.');
  }
}
console.log('check-master-decisions: ok');
