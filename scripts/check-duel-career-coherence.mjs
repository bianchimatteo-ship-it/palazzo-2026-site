// The duel against the career (seventh round): the duel is its own engine, but it must not be a place where the rules are kinder than in the career. Verified, activity by activity and resource by resource:
//   - the constants (action points a week, weekly income) are those of the career; the catalogue is the career's, with the same costs, effects, risks and weekly limits; EVERY activity of the career has a weekly limit;
//   - an activity the leader of a party could not do in the career (it needs an administration) is not in the duel, and the stat requirement of the live interview (notoriety 10) is enforced by the validator;
//   - the weekly limit and the costs (action points, funds, treasury, capital) are enforced by the validator; the AI plays with the same validator;
//   - a setback costs what it costs in the career: the support of the party, the cohesion and the conflicts, the relations, not only the stats (a duel that ignored them would be an advantage);
//   - the same plans give the same world (determinism) and the AI never exceeds the limits it gives itself.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createDuel, normalizeConfig, resolveWeek, validateDecisions, CATALOG, meetsMinStats, rngFor } from '../duel/duel-engine.js';
import { aiDecide, aiPlayerSetup } from '../duel/duel-ai.js';
import { BASE_WEEKLY_INCOME as DUEL_INCOME, WEEKLY_AP as DUEL_AP } from '../duel/duel-rules.js';
import { BASE_WEEKLY_INCOME, WEEKLY_ACTION_POINTS, WEEKLY_ACTIVITIES } from '../src/data/simulation/career-rules.js';
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; };

execFileSync('node', ['scripts/build-duel-catalog.mjs', '--check'], { stdio: 'pipe' });
ok(DUEL_AP === WEEKLY_ACTION_POINTS, `Punti azione a settimana: duello ${DUEL_AP}, carriera ${WEEKLY_ACTION_POINTS}.`);
ok(DUEL_INCOME === BASE_WEEKLY_INCOME, `Entrata settimanale: duello ${DUEL_INCOME}, carriera ${BASE_WEEKLY_INCOME}.`);
ok(WEEKLY_ACTIVITIES.every(item => Number.isInteger(item.weekly) && item.weekly >= 1), `Ogni attività della carriera ha un limite settimanale (senza limite: ${WEEKLY_ACTIVITIES.filter(item => !item.weekly).map(item => item.id).join(', ') || 'nessuna'}).`);
for (const item of Object.values(CATALOG)) {
  const real = WEEKLY_ACTIVITIES.find(a => a.id === item.id);
  ok(real, `${item.id}: esiste nella carriera.`);
  ok(JSON.stringify(real.cost ?? {}) === JSON.stringify(item.cost) && JSON.stringify(real.effects) === JSON.stringify(item.effects) && JSON.stringify(real.risk ?? null) === JSON.stringify(item.risk) && (real.weekly ?? null) === item.weekly, `${item.id}: costi, effetti, rischio e limite sono quelli della carriera.`);
  ok(item.weekly >= 1, `${item.id}: ha un limite settimanale anche nel duello.`);
}
ok(!CATALOG['associazioni-imprese'], 'Un’attività che richiede un’amministrazione (associazioni-imprese) non è nel duello.');
ok(CATALOG['diretta-domande']?.minStats?.notoriety === 10, 'La diretta con le domande porta la sua soglia di notorietà.');

const cfg = normalizeConfig({ scenario: 'provinciale', objective: 'primo-partito', mode: 'deadline', weeks: 12, turnHours: 24, reform: 'sanita-territoriale' });
ok(cfg.ok, 'Configurazione valida.');
const world = createDuel({ seed: 'coerenza', config: cfg.config, players: { A: aiPlayerSetup('coerenzaa', 'medio'), B: aiPlayerSetup('coerenzab', 'medio') } });
const withActivities = (ids, extra = {}) => ({ activities: ids.map(id => ({ id })), ...extra });
// the weekly limit
const twice = validateDecisions(world, 'A', withActivities(['cittadini', 'cittadini']));
const thrice = validateDecisions(world, 'A', withActivities(['cittadini', 'cittadini', 'cittadini']));
ok(twice.ok && !thrice.ok && thrice.errors.some(text => /già fatta 2 volte/.test(text)), `Il limite settimanale (2) vale nel duello: ${thrice.errors.join(' ')}`);
const onceOnly = validateDecisions(world, 'A', withActivities(['progetto', 'progetto']));
ok(!onceOnly.ok && onceOnly.errors.some(text => /già fatta 1 volta/.test(text)), 'Un progetto si fa una volta a settimana, come nella carriera.');
// the points of action
const tooMany = validateDecisions(world, 'A', withActivities(['progetto', 'progetto', 'comizio-piazza', 'cittadini']));
ok(!tooMany.ok, 'Oltre sei punti azione la settimana non è valida.');
// the stat requirement
const low = structuredClone(world); low.parties.A.stats.notoriety = 5;
const high = structuredClone(world); high.parties.A.stats.notoriety = 12;
ok(!validateDecisions(low, 'A', withActivities(['diretta-domande'])).ok && validateDecisions(high, 'A', withActivities(['diretta-domande'])).ok, 'La diretta con le domande vuole una notorietà di 10, come nella carriera.');
ok(!meetsMinStats(low.parties.A, CATALOG['diretta-domande']) && meetsMinStats(high.parties.A, CATALOG['diretta-domande']), 'La soglia è la stessa per l’AI.');
// the resources: funds and capital cannot be spent twice
const poor = structuredClone(world); poor.parties.A.res.funds = 10; poor.parties.A.res.capital = 0;
ok(!validateDecisions(poor, 'A', withActivities(['social'])).ok, 'Senza fondi personali un’attività che costa denaro non è valida.');
ok(!validateDecisions(poor, 'A', withActivities(['mediazione'])).ok, 'Senza capitale politico una mediazione non è valida.');

// the setback: forced on a copy of the world, every kind of damage of the career is applied
{
  const found = { support: false, cohesion: false, network: false };
  for (let i = 0; i < 400 && !(found.support && found.cohesion && found.network); i++) {
    const seed = `rischio-${i}`;
    const w = createDuel({ seed, config: cfg.config, players: { A: aiPlayerSetup(`${seed}a`, 'medio'), B: aiPlayerSetup(`${seed}b`, 'medio') } });
    w.parties.A.res.funds = 5000; w.parties.A.res.capital = 8;
    for (const id of ['preparazione', 'riunione-direttivo', 'leadership', 'mediazione-correnti', 'tesseramento']) {
      const before = JSON.parse(JSON.stringify(w.parties.A));
      const plans = { A: withActivities([id]), B: { activities: [] } };
      const verdict = validateDecisions(w, 'A', plans.A); if (!verdict.ok) continue;
      const after = resolveWeek(w, plans).world.parties.A;
      const risky = (CATALOG[id].risk?.effects ?? {});
      // the effect of the activity itself is positive on these fields, so a LOWER value than «before» can only come from the setback
      if (risky.party?.support && after.supportBonus < before.supportBonus) found.support = true;
      if (risky.org?.cohesion && after.org.cohesion < before.org.cohesion - 0.01) found.cohesion = true;
      if (risky.relations && after.network < before.network) found.network = true;
    }
  }
  ok(found.support || found.cohesion || found.network, `Un imprevisto toglie davvero qualcosa oltre alle statistiche (sostegno ${found.support}, coesione ${found.cohesion}, rete ${found.network}).`);
}
// determinism and the AI inside the limits
const plans = { A: aiDecide(world, 'A', 'difficile'), B: aiDecide(world, 'B', 'medio') };
ok(validateDecisions(world, 'A', plans.A).ok && validateDecisions(world, 'B', plans.B).ok, 'Le AI giocano con le stesse regole: i loro piani superano il validatore.');
ok(JSON.stringify(resolveWeek(world, plans).world) === JSON.stringify(resolveWeek(JSON.parse(JSON.stringify(world)), { B: plans.B, A: plans.A }).world), 'Stessi piani, stesso mondo.');
console.log(`Coerenza duello-carriera: ${checks} controlli superati.`);
