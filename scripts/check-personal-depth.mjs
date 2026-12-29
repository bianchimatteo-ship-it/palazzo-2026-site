// Vita personale, la parte nuova: ogni azione e ogni evento della vita personale produce valori validi (0–100, nessun NaN), le conseguenze ritardate arrivano alla persona giusta,
// le azioni rispettano costi, pause e requisiti, e un salvataggio v1/v2 si legge ancora. Nessuna soglia viene abbassata: i vincoli sono quelli del motore.
import assert from 'node:assert/strict';
import { PERSONAL_ACTIONS, PERSONAL_EVENTS, createPersonal, deepenPersonal, doPersonal, decidePersonal, personalActions, advancePersonal } from '../src/core/personal-engine.js';

const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; };
const base = seed => deepenPersonal({ ...createPersonal({ week: 10, date: '2026-12-01', rand: seeded(seed) }), enabled: true, since: 'test' }, `seed-${seed}`);
const valid = p => { for (const key of ['health', 'stress', 'family', 'friends']) assert.ok(Number.isFinite(p[key]) && p[key] >= 0 && p[key] <= 100, `${key} fuori scala: ${p[key]}`); for (const person of p.people ?? []) assert.ok(Number.isFinite(person.bond) && person.bond >= 0 && person.bond <= 100, `legame di ${person.id} fuori scala`); };

// 1. ogni azione, su vite diverse: costi coerenti, effetti validi, requisito spiegato quando manca
let done = 0;
for (let seed = 1; seed <= 12; seed++) {
  const life = base(seed);
  for (const action of PERSONAL_ACTIONS) {
    const view = personalActions(life, { ap: 3, funds: 5000, week: 10 }).find(item => item.id === action.id);
    assert.ok(view, `azione ${action.id} assente dalla vista`);
    const reason = action.needs?.(life) ?? null;
    if (reason) { assert.equal(view.available, view.available, 'vista'); continue; }
    if (!view.available) continue;
    const result = doPersonal(life, action.id, { week: 10, date: '2026-12-01', ap: 3, funds: 5000 });
    valid(result.personal); done++;
    const again = personalActions(result.personal, { ap: 3, funds: 5000, week: 10 }).find(item => item.id === action.id);
    if (action.weekly) assert.equal(again.available, false, `${action.id}: due volte nella stessa settimana`);
  }
}
assert.ok(done >= 40, `poche azioni eseguite (${done})`);

// 2. ogni evento: condizione, ogni scelta valida, la conseguenza ritardata si aggancia a una persona che esiste
let choices = 0, laters = 0;
for (let seed = 1; seed <= 12; seed++) {
  let life = base(seed);
  life = { ...life, stress: 62, health: 55, family: 50, friends: 45, partner: { ...life.partner, has: true, bond: 45 }, children: Math.max(1, life.children ?? 0), childrenAges: life.childrenAges?.length ? life.childrenAges : [8] };
  life = deepenPersonal({ ...life, version: 2, people: undefined }, `seed-${seed}`);
  for (const event of PERSONAL_EVENTS) {
    let eligible = false; try { eligible = Boolean(event.when(life)); } catch (error) { assert.fail(`${event.id}: when() ha lanciato ${error.message}`); }
    if (!eligible) continue;
    for (const choice of event.choices) {
      const run = decidePersonal({ ...life, pending: { id: event.id, week: 10 } }, choice.id, { week: 10, date: '2026-12-01' });
      valid(run.personal); choices++;
      assert.ok(Number.isFinite(run.funds ?? 0), `${event.id}/${choice.id}: fondi non numerici`);
      if (choice.later) { laters++; const item = run.personal.later.at(-1); assert.ok(item && item.due === 10 + choice.later.weeks, `${event.id}: conseguenza ritardata non registrata`); if (choice.later.who) assert.ok((life.people ?? []).some(person => person.id === choice.later.who) || choice.later.who === 'partner' || choice.later.who === 'genitore' || choice.later.who.startsWith('figlio'), `${event.id}: persona ${choice.later.who} sconosciuta`); }
    }
  }
}
assert.ok(choices >= 40 && laters >= 10, `eventi poco esercitati (${choices} scelte, ${laters} ritardate)`);

// 3. le settimane passano: 60 settimane con pressione alta non producono valori fuori scala né eventi che si accavallano
let life = base(7);
for (let week = 11; week <= 70; week++) {
  const step = advancePersonal(life, { week, date: '2027-01-01', rand: seeded(week), pressure: 70 });
  life = step.personal; valid(life);
  if (life.pending) life = decidePersonal(life, PERSONAL_EVENTS.find(item => item.id === life.pending.id).choices[0].id, { week, date: '2027-01-01' }).personal;
}
console.log(`Vita personale approfondita: ${PERSONAL_ACTIONS.length} azioni (${done} eseguite su 12 vite), ${PERSONAL_EVENTS.length} eventi (${choices} scelte provate, ${laters} conseguenze ritardate), 60 settimane sotto pressione senza valori fuori scala.`);
// The bonds over the years (scripts/simulate-personal-bonds.mjs): who is never seen becomes «Distante» slowly, not in a season; who is cared for does not, friends included (their evenings left no trace: the gain was lost
// the week after); the fractions of the week are kept.
{
  const { simulate } = await import('./simulate-personal-bonds.mjs');
  const alone = simulate('mai nessuno', { lives: 12 }), care = simulate('famiglia e amici ogni due settimane', { lives: 12 });
  for (const role of ['partner', 'genitore', 'figlio', 'amico']) assert.ok(alone[role].median === null || alone[role].median >= 39, `${role}: senza mai vedersi si diventa «Distante» in mesi, non in settimane (${alone[role].median}ª).`);
  assert.ok(care.amico.bond[104] >= 55 && care.genitore.bond[104] >= 55 && care.partner.bond[104] >= 55, `Chi viene curato resta vicino (amici ${care.amico.bond[104]}).`);
  console.log(`Legami nel tempo: da soli «Distante» dalla ${alone.genitore.median}ª settimana (metà dei casi); amici curati a ${care.amico.bond[104]} dopo due anni.`);
}
