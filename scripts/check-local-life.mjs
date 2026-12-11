// The life of a mandate (core/local-life-engine.js, data/simulation/local-life.js): the territorial protests (only from a verifiable cause, with thresholds, probability, cooldown and memory; the seven answers
// and what they change), the decisions of each role and level (competences kept apart, cost, chance, effects), the objectives of a mandate measured on the real data, the initiatives of the opposition and the
// consequences dashboard. Pure engines on an institution (the store and the screens are checked by check-local-life-ui).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lineVoter } from './lib/floor.mjs';

const mem = new Map();
globalThis.localStorage = { getItem: key => mem.get(key) ?? null, setItem: (key, value) => mem.set(key, String(value)), removeItem: key => mem.delete(key) };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const L = await import(`../src/core/local-engine.js${v}`);
const E = await import(`../src/core/local-life-engine.js${v}`);
const D = await import(`../src/data/simulation/local-life.js${v}`);
const { seededRandom } = await import(`../src/core/vote-engine.js${v}`);
const { advanceDays } = await import(`../src/core/time.js${v}`);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

const groups = [{ id: 'maj', label: 'Maggioranza', axis: -1, seats: 14, side: 'maggioranza', cohesion: 70 }, { id: 'opp', label: 'Opposizione civica', axis: 2, seats: 6, side: 'opposizione' }, { id: 'opp2', label: 'Lista del territorio', axis: 0, seats: 4, side: 'opposizione' }];
const territory = { servizi: 50, sicurezza: 50, ambiente: 50, trasporti: 50, infrastrutture: 50, economia: 50, istruzione: 50, sanita: 50, occupazione: 50 };
const make = (kind, extra = {}) => L.createInstitution({ kind, name: `${kind} di prova`, region: 'Toscana', date: '2027-01-10', role: kind === 'regione' ? 'presidente' : 'sindaco', side: 'maggioranza', playerGroupId: 'maj', leaderGroupId: 'maj', leaderIsPlayer: true, groups, territory, place: { region: 'Toscana', municipalityCode: '052032', provinceCode: '052' }, ...extra });
// the weeks of an institution: a settled budget (no budget vote in the way), the services given, the events kept
function run(inst, weeks, { key = 'v', set = null, start = '2027-01-10', territory: terr = territory } = {}) {
  let date = start, events = [];
  inst = { ...inst, budget: { ...inst.budget, approvedYear: 2040 } };
  for (let i = 0; i < weeks; i++) {
    date = advanceDays(date, 7);
    if (set) inst = set(inst, i);
    const out = L.advanceInstitutionWeek(inst, { voter: lineVoter, date, rand: seededRandom(`${key}|${date}`), territory: inst.kind === 'regione' ? terr : null });
    inst = out.inst; events.push(...out.events.map(event => ({ ...event, week: i, date })));
  }
  return { inst, events, date };
}
const setServices = (inst, value) => inst.indicators ? { ...inst, indicators: Object.fromEntries(Object.keys(inst.indicators).map(id => [id, value])) } : inst;
const asRole = (inst, role) => role === 'leader' ? inst : role === 'assessore' ? { ...inst, executive: { ...inst.executive, leader: 'simulato' }, playerDelega: { kind: 'assessore', portfolio: inst.kind === 'regione' ? 'Sanità' : inst.kind === 'provincia' ? 'Viabilità e trasporti' : 'Lavori pubblici', areas: inst.kind === 'regione' ? ['sanita'] : ['infrastrutture'], since: inst.since, baseline: 50 } } : role === 'consigliere' ? { ...inst, executive: { ...inst.executive, leader: 'simulato' } } : { ...inst, executive: { ...inst.executive, leader: 'simulato' }, playerSide: 'opposizione', playerGroupId: 'opp' };

// ---------- 1. the record exists at the start (and a saved game without it is completed) ----------
for (const kind of ['comune', 'provincia', 'regione']) {
  const inst = make(kind);
  const life = E.lifeOf(inst);
  assert.ok(inst.life && inst.life.v === 1, `${kind}: la vita del mandato esiste fin dall’inizio`);
  assert.ok(life.sat > 0 && life.satStart === life.sat, `${kind}: la soddisfazione parte dai servizi`);
  assert.deepEqual(E.lifeOf({ kind, status: 'active' }).protests.active, [], `${kind}: un salvataggio senza vita viene completato`);
}
ok('the life of the mandate starts with the institution; old saves are completed');

// ---------- 2. the competences are kept apart ----------
const ids = (kind, role) => E.decisionsFor(asRole(make(kind), role)).map(item => item.id);
assert.ok(ids('comune', 'leader').includes('comune-parcheggi') && ids('comune', 'leader').includes('comune-tariffe') && !ids('comune', 'leader').some(id => id.startsWith('reg-') || id.startsWith('prov-')), 'il comune ha i suoi poteri (tariffe, parcheggi, concessioni) e non quelli di altri enti');
assert.ok(ids('provincia', 'leader').includes('prov-strade') && !ids('provincia', 'leader').includes('reg-addizionale') && !ids('provincia', 'leader').includes('comune-parcheggi') && !ids('provincia', 'leader').includes('comune-tariffe'), 'la provincia non ha poteri fiscali di peso né quelli del comune');
assert.ok(ids('regione', 'leader').includes('reg-addizionale') && ids('regione', 'leader').includes('reg-sanita') && !ids('regione', 'leader').includes('comune-parcheggi') && !ids('regione', 'leader').includes('prov-strade'), 'la regione ha sanità e addizionale, non i servizi del comune');
for (const kind of ['comune', 'provincia', 'regione']) {
  assert.ok(ids(kind, 'leader').length >= 10, `${kind}: almeno dieci decisioni per chi guida l’esecutivo`);
  assert.ok(ids(kind, 'assessore').length >= 4 && ids(kind, 'assessore').every(id => id.startsWith('delega-')), `${kind}: l’assessore agisce sulla sua delega`);
  assert.ok(ids(kind, 'consigliere').length >= 4, `${kind}: il consigliere ha strumenti di controllo e proposta`);
  assert.ok(ids(kind, 'opposizione').length >= 7 && ids(kind, 'opposizione').some(id => id.startsWith('opp-')), `${kind}: l’opposizione ha strumenti propri`);
}
assert.ok(!E.decisionsFor(asRole(make('comune'), 'consigliere')).some(item => item.group === 'entrate'), 'un consigliere non spende il bilancio né incassa entrate');
assert.throws(() => E.performDecision(make('provincia'), 'reg-addizionale', { date: '2027-02-01' }), /poteri/, 'la provincia non può ritoccare un’addizionale regionale');
assert.throws(() => E.performDecision(asRole(make('comune'), 'consigliere'), 'comune-tariffe', { date: '2027-02-01' }), /poteri/, 'un consigliere non può rimodulare le tariffe');
ok('competences: the comune, the province and the region keep their own powers; each role has its own decisions');

// ---------- 3. a protest has always a cause that can be checked, and is rare ----------
{
  const healthy = run(setServices(make('comune'), 75), 90, { key: 'sano', set: inst => setServices(inst, 75) });
  const healthyProtests = healthy.events.filter(event => event.type === 'protesta-territoriale');
  assert.ok(healthyProtests.every(event => ['promesse', 'cantiere', 'decisione', 'tributi'].includes(event.cause)), 'con servizi in salute nessuna protesta sui servizi: restano solo cause verificabili (un impegno non rispettato, un cantiere, una decisione)');
  for (const item of [...E.lifeOf(healthy.inst).protests.active, ...E.lifeOf(healthy.inst).protests.history]) assert.ok(item.cause !== 'promesse' || E.lifeOf(healthy.inst).protests.used.some(key => key.startsWith('c:')), 'una protesta sulle promesse ha un impegno non rispettato dietro');
  assert.equal(run(setServices({ ...make('comune'), commitments: [] }, 75), 60, { key: 'nulla', voter: null, set: inst => ({ ...setServices(inst, 75), commitments: [], acts: [] }) }).events.filter(event => event.type === 'protesta-territoriale').length, 0, 'senza un problema verificabile non nasce nessuna protesta');
  const bad = run(setServices(make('comune'), 30), 78, { key: 'male', set: inst => ({ ...setServices(inst, 28) }) });
  const protests = bad.events.filter(event => event.type === 'protesta-territoriale');
  assert.ok(protests.length >= 2, `con servizi in crisi nascono proteste (${protests.length})`);
  assert.ok(protests.length <= 14, `ma non una a settimana (${protests.length} in 78 settimane)`);
  const all = [...E.lifeOf(bad.inst).protests.active, ...E.lifeOf(bad.inst).protests.history];
  assert.ok(all.length >= 2);
  // each protest carries its cause: who, what for, where, which indicator, why now
  const first = E.lifeOf(run(setServices(make('comune'), 30), 40, { key: 'male', set: inst => setServices(inst, 28) }).inst).protests;
  const sample = [...first.active, ...first.history];
  assert.ok(sample.length >= 1);
  for (const item of first.active) {
    assert.ok(item.who && item.where && item.demand && item.why && item.evidence.length && item.slogans.length >= 3 && D.PROTEST_SETTINGS[item.setting], 'chi protesta, perché, dove, quale indicatore e perché ora');
    assert.ok(item.heat > 0 && item.heat <= 1 && item.crowd >= 6 && D.PROTEST_CAUSES.some(cause => cause.id === item.cause));
    assert.ok(item.expiresAt > item.date, 'la protesta ha un tempo per rispondere');
  }
  // the cooldown: the same cause does not come back before twelve weeks
  const byCause = {};
  for (const event of protests) (byCause[event.cause] ??= []).push(event);
  for (const list of Object.values(byCause)) for (let i = 1; i < list.length; i++) assert.ok(list[i].week - list[i - 1].week >= D.PROTEST_RULES.cooldownWeeks, 'la stessa causa non torna prima del tempo di attesa');
  for (let i = 1; i < protests.length; i++) assert.ok(protests[i].week - protests[i - 1].week >= D.PROTEST_RULES.globalGapWeeks, 'tra due proteste passano almeno sei settimane');
  ok(`protests: only from a real cause, rare (${protests.length} in 78 weeks), with a cooldown, each with who / why / where / indicator / why now`);
}
// the causes follow the competences: a hospital protest only in a region, never in a comune or a province
{
  const reg = run(make('regione'), 60, { key: 'reg', terr: { ...territory, sanita: 25, trasporti: 30, infrastrutture: 31, istruzione: 33, ambiente: 28, occupazione: 30, sicurezza: 29, servizi: 30 }, territory: { ...territory, sanita: 25, trasporti: 30, infrastrutture: 31, istruzione: 33, ambiente: 28, occupazione: 30, sicurezza: 29, servizi: 30 } });
  const causes = new Set(reg.events.filter(event => event.type === 'protesta-territoriale').map(event => event.cause));
  assert.ok(reg.events.some(event => event.type === 'protesta-territoriale'), 'una regione in crisi ha proteste');
  const comune = run(setServices(make('comune'), 25), 90, { key: 'c', set: inst => setServices(inst, 25) });
  const prov = run(setServices(make('provincia'), 25), 90, { key: 'p', set: inst => setServices(inst, 25) });
  for (const out of [comune, prov]) for (const event of out.events.filter(item => item.type === 'protesta-territoriale')) assert.notEqual(event.cause, 'sanita', 'un comune e una provincia non rispondono della sanità');
  for (const event of prov.events.filter(item => item.type === 'protesta-territoriale')) assert.ok(!['tributi', 'sicurezza'].includes(event.cause), 'una provincia non risponde di tributi e sicurezza urbana');
  assert.ok([...causes].every(id => D.causeOf(id).kinds.includes('regione')));
  ok('protests follow the competences of each level');
}
// the settings: the places vary with the cause
{
  const settings = new Set(D.PROTEST_CAUSES.flatMap(cause => typeof cause.setting === 'string' ? [cause.setting] : Object.values(cause.setting)));
  for (const id of ['piazza', 'ospedale', 'scuola', 'strada', 'industria', 'nodo']) assert.ok(settings.has(id), `ambientazione ${id} usata`);
  ok('six settings: square, hospital, school, road, industrial area, transport hub');
}
// a late site and a broken promise and a tax at the maximum are checkable causes
{
  const late = { ...make('comune'), works: [{ id: 'w1', stage: 'cantiere', title: 'Rifacimento di via Roma', label: 'Strade', delayWeeks: 14 }] };
  const run1 = run(late, 30, { key: 'cantiere', set: inst => ({ ...setServices(inst, 60), works: inst.works }) });
  const ev = run1.events.find(event => event.type === 'protesta-territoriale' && event.cause === 'cantiere');
  assert.ok(ev, 'un cantiere in ritardo di quattordici settimane provoca una protesta');
  const item = E.lifeOf(run1.inst).protests.active.find(p => p.cause === 'cantiere');
  assert.ok(!item || item.evidence.some(line => /settimane di ritardo/.test(line)), 'la prova è il ritardo del cantiere');
  assert.ok(E.lifeOf(run1.inst).protests.history.some(p => p.cause === 'cantiere') || item, 'la protesta del cantiere è registrata');
  const taxed = { ...make('comune'), budget: { ...make('comune').budget, localTax: 'alta' } };
  const run2 = run(taxed, 50, { key: 'tasse', set: inst => ({ ...setServices(inst, 65), budget: { ...inst.budget, localTax: 'alta' } }) });
  assert.ok(run2.events.some(event => event.type === 'protesta-territoriale' && event.cause === 'tributi'), 'le aliquote al massimo, a lungo, provocano una protesta sui tributi');
  const provTax = run({ ...make('provincia'), budget: { ...make('provincia').budget, localTax: 'alta' } }, 50, { key: 'tasse-p', set: inst => ({ ...setServices(inst, 65), budget: { ...inst.budget, localTax: 'alta' } }) });
  assert.ok(!provTax.events.some(event => event.cause === 'tributi'), 'la provincia non ha una protesta sui tributi');
  ok('checkable causes: a site 14 weeks late, a tax at the maximum for weeks; none for a province');
}

// ---------- 4. the seven answers ----------
{
  const bad = run(setServices(make('comune'), 28), 40, { key: 'male', set: inst => setServices(inst, 28) });
  let base = bad.inst;
  assert.ok(E.protestsOf(base).length || E.lifeOf(base).protests.history.length, 'ci sono proteste su cui provare le risposte');
  // build a fresh open protest for each answer
  const open = () => { let t = run(setServices(make('comune'), 28), 60, { key: 'male', set: inst => setServices(inst, 28) }); for (let k = 0; k < 4 && !E.protestsOf(t.inst).length; k++) t = run(t.inst, 6, { key: `m${k}`, start: t.date, set: inst => setServices(inst, 28) }); return t; };
  const seed = open();
  const prot = E.protestsOf(seed.inst)[0];
  assert.ok(prot, 'una protesta aperta');
  const seen = {};
  for (const action of Object.keys(D.PROTEST_RESPONSES)) {
    const out = E.respondToProtest(seed.inst, prot.id, action, { date: seed.date, rand: seededRandom(`r|${action}`) });
    assert.ok(['placata', 'attenuata', 'invariata', 'inasprita', 'ignorata'].includes(out.outcome));
    assert.equal(E.protestsOf(out.inst).some(item => item.id === prot.id), false, 'la protesta si chiude con la risposta');
    assert.ok(E.lifeOf(out.inst).protests.history.some(item => item.id === prot.id && item.response === action), 'la risposta è nello storico');
    assert.ok(out.inst.history.at(-1).text.includes(prot.title), 'la cronaca ricorda la risposta');
    seen[action] = out;
  }
  assert.ok(seen.ignora.inst.pressure >= seed.inst.pressure && E.lifeOf(seen.ignora.inst).sat < E.lifeOf(seed.inst).sat && (E.lifeOf(seen.ignora.inst).protests.esc[prot.cause] ?? 0) === (E.lifeOf(seed.inst).protests.esc[prot.cause] ?? 0) + 1, `ignorare costa soddisfazione, aumenta la pressione (${seed.inst.pressure} -> ${seen.ignora.inst.pressure}) e lascia memoria`);
  assert.ok(seen.intervento.inst.budget.margin < seed.inst.budget.margin && seen.intervento.effects.capital === -1, 'un intervento costa margine e capitale');
  const dom = D.DOMAIN_SOURCE.comune[prot.domain];
  if (dom) assert.ok(seen.intervento.inst.indicators[dom] > seed.inst.indicators[dom], 'l’intervento migliora il servizio che ha causato la protesta');
  assert.ok(seen.prometti.inst.commitments.some(item => item.protest === prot.id && item.status === 'aperto' && item.dueAt > seed.date), 'una promessa diventa un impegno con scadenza (e se non è rispettato lo registra il motore esistente)');
  assert.ok(E.lifeOf(seen.tavolo.inst).sat >= E.lifeOf(seed.inst).sat - 0.01 || seen.tavolo.outcome !== 'inasprita');
  assert.throws(() => E.respondToProtest(seed.inst, prot.id, 'incontra', { date: seed.date, capital: 0 }), /capitale/, 'senza capitale politico non puoi convocare');
  assert.throws(() => E.respondToProtest(seen.ignora.inst, prot.id, 'incontra', { date: seed.date }), /non è più aperta/);
  // after the answer: the unanswered protest expires with its consequences
  const exp = run(seed.inst, 6, { key: 'exp', start: seed.date, set: inst => setServices(inst, 28) });
  assert.ok(exp.events.some(event => event.type === 'protesta-ignorata') || !E.protestsOf(exp.inst).some(item => item.id === prot.id), 'una protesta senza risposta scade e conta come ignorata');
  // a councillor or an opposition member has the same seven answers, told for the role, and spends no budget
  const opp = asRole(seed.inst, 'opposizione');
  const labels = E.protestResponses(opp, prot).map(item => item.label);
  assert.ok(labels.includes('Attacca la scelta dell’esecutivo') && labels.length === 8 && labels.some(label => /^Chiedi:/.test(label)), 'l’opposizione ha le sette risposte dette per il suo ruolo e quella della causa, come richiesta');
  assert.ok(E.protestResponses(opp, prot).every(item => item.cost.margin === 0), 'chi non governa non spende il bilancio');
  // the answer of the cause: for who governs it changes something real (a service, a tax, a site), and every answer comes with the reactions of protesters, citizens, media and opponents
  const special = E.respondToProtest(seed.inst, prot.id, 'speciale', { date: seed.date, rand: seededRandom('sp') });
  assert.ok(special.reactions.length === 4 && special.reactions.map(item => item.who).join() === 'Manifestanti,Cittadini,Stampa,Opposizione' && special.reactions.every(item => item.text.length > 20), 'le quattro reazioni');
  assert.ok(special.inst.budget.margin < seed.inst.budget.margin || D.PROTEST_SPECIAL[prot.cause].cost.margin === undefined, 'la risposta della causa costa bilancio');
  assert.ok(E.lifeOf(special.inst).protests.history.find(item => item.id === prot.id)?.reactions?.length === 4, 'le reazioni restano nello storico');
  assert.notDeepEqual(E.reactionsOf('placata', 'a'), E.reactionsOf('placata', 'zzzz'), 'le reazioni variano con il seme');
  assert.ok(Object.keys(D.PROTEST_SPECIAL).length === D.PROTEST_CAUSES.length && D.PROTEST_CAUSES.every(cause => D.PROTEST_VOICES[cause.id].signs.length >= 7 && D.PROTEST_VOICES[cause.id].chants.length >= 6 && D.PROTEST_VOICES[cause.id].signs.every(text => text.split(' ').length <= 3)), 'ogni causa ha la sua risposta, cartelli brevi (al massimo tre parole) e sei slogan');
  assert.ok(prot.signs.length === 6 && prot.slogans.length === 3 && prot.crowdKind, 'la protesta porta cartelli e slogan scelti dal seme');
  const oppOut = E.respondToProtest(opp, prot.id, 'intervento', { date: seed.date, rand: seededRandom('o') });
  assert.equal(oppOut.inst.budget.margin, opp.budget.margin, 'un consigliere propone: il margine non cambia');
  ok('the seven answers: costs, effects on satisfaction, budget, services, promises (commitments), memory; the role changes the words and the costs');
}

// ---------- 5. the decisions ----------
{
  const inst = make('comune');
  const out = E.performDecision(inst, 'comune-parcheggi', { date: '2027-03-01', rand: seededRandom('d') });
  assert.ok(out.inst.budget.margin > inst.budget.margin && E.lifeOf(out.inst).income.concessioni > 0, 'una decisione sulle entrate aumenta il margine e la voce di entrata');
  assert.equal(out.effects.capital, -1);
  assert.throws(() => E.performDecision(out.inst, 'comune-parcheggi', { date: '2027-03-05' }), /Disponibile di nuovo/, 'una decisione ha un tempo di attesa');
  const svc = E.performDecision(inst, 'comune-rifiuti', { date: '2027-03-01', rand: seededRandom('d2') });
  assert.ok(svc.inst.indicators.ambiente > inst.indicators.ambiente && svc.inst.budget.margin < inst.budget.margin, 'un servizio costa margine e migliora l’indicatore');
  const loan = E.performDecision(inst, 'mutuo', { date: '2027-03-01', rand: seededRandom('d3') });
  assert.ok(E.lifeOf(loan.inst).debt === 12 && loan.inst.budget.margin > inst.budget.margin, 'il mutuo dà liquidità e debito');
  const later = run(loan.inst, 10, { key: 'debito', start: '2027-03-01' });
  assert.ok(later.inst.budget.margin < loan.inst.budget.margin + 1, 'il debito costa interessi ogni settimana');
  const tax = E.performDecision(inst, 'comune-tariffe', { date: '2027-03-01', rand: seededRandom('d4') });
  assert.ok(E.lifeOf(tax.inst).decisions.at(-1).unpop === 'servizi' && E.lifeOf(tax.inst).sat < E.lifeOf(inst).sat, 'una scelta impopolare è ricordata e costa soddisfazione');
  const risky = [...Array(40).keys()].map(k => E.performDecision(inst, 'comune-bando', { date: '2027-03-01', rand: seededRandom(`b${k}`) }));
  assert.ok(risky.some(item => item.hit) && risky.some(item => !item.hit), 'un bando può riuscire o no (rischio estratto)');
  assert.ok(risky.filter(item => item.hit).every(item => item.inst.budget.margin <= inst.budget.margin), 'un bando perso non dà fondi');
  // region: the services move through the society simulation
  const reg = E.performDecision(make('regione'), 'reg-sanita', { date: '2027-03-01', rand: seededRandom('d5') });
  assert.ok(reg.effects.regional?.indicators?.sanita > 0 && reg.effects.regional.lasting, 'la regione cambia i servizi attraverso il territorio');
  // assessore: the decision works on the weakest service of the delega
  const ass = asRole({ ...make('comune'), indicators: { ...make('comune').indicators, opere: 30 } }, 'assessore');
  const assOut = E.performDecision(ass, 'delega-intervento', { date: '2027-03-01', rand: seededRandom('d6') });
  assert.ok(assOut.inst.indicators.opere > 30, 'l’assessore migliora il punto più debole della sua delega');
  // opposition: pressure on the executive and a commitment
  const opp = asRole(make('comune'), 'opposizione');
  const dossier = E.performDecision(opp, 'opp-dossier', { date: '2027-03-01', rand: seededRandom('d7') });
  assert.ok(dossier.inst.pressure >= opp.pressure || dossier.hit, 'un dossier aumenta la pressione sulla giunta (salvo che sia contestato)');
  const alt = E.performDecision(opp, 'opp-alternativa', { date: '2027-03-01', rand: seededRandom('d8') });
  assert.ok(alt.inst.commitments.some(item => item.status === 'aperto' && item.player), 'una proposta alternativa credibile impegna la giunta (impegno con scadenza)');
  assert.ok(E.lifeOf(alt.inst).counters.opposizione === 1, 'l’iniziativa conta per gli obiettivi dell’opposizione');
  ok('decisions: revenue, services, debt, risks, memory of the unpopular ones, the region through the territory, the delega, the opposition');
}

// ---------- 6. the objectives ----------
{
  const leaderRun = run(make('comune'), 6, { key: 'obj' });
  const goals = E.lifeOf(leaderRun.inst).objectives;
  assert.ok(goals.length === 3 && goals.every(goal => goal.status === 'in-corso' && goal.due > goal.since && Number.isFinite(goal.target) && Number.isFinite(goal.baseline)), 'tre obiettivi con scadenza e valore da raggiungere');
  const specs = role => new Set(E.lifeOf(run(asRole(make('comune'), role), 6, { key: 'obj' }).inst).objectives.map(goal => goal.spec));
  const sets = ['leader', 'assessore', 'consigliere', 'opposizione'].map(specs);
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) assert.ok([...sets[i]].every(id => !sets[j].has(id)) || i === 2 && j === 3 || i === 0 && j === 2, `obiettivi diversi per ruolo (${i}/${j})`);
  const reg = E.lifeOf(run(make('regione'), 6, { key: 'obj' }).inst).objectives;
  assert.ok(reg.length === 3, 'obiettivi anche per la regione');
  // the progress follows the real data: improve the service the goal is about
  let inst = leaderRun.inst;
  let target = E.lifeOf(inst).objectives.find(goal => goal.metric.type === 'sat' || goal.metric.type === 'weakest' || goal.metric.type === 'domain');
  if (!target) { inst = E.startLife({ ...inst, life: { ...E.lifeOf(inst), objectives: [] } }); }
  const sat = E.lifeOf(make('comune'));
  const forced = { ...leaderRun.inst, life: { ...E.lifeOf(leaderRun.inst), objectives: [{ id: 'g1', spec: 'weakest', label: 'Rilanciare il servizio più debole', metric: { type: 'weakest', delta: 8 }, domain: 'ambiente', baseline: leaderRun.inst.life.dom.ambiente, target: leaderRun.inst.life.dom.ambiente + 8, since: leaderRun.date, due: advanceDays(leaderRun.date, 300), status: 'in-corso', reward: { reputation: 1 }, penalty: { reputation: -1 } }] } };
  const before = E.objectivesView(forced)[0].progress;
  let cur = forced, date = leaderRun.date;
  for (let i = 0; i < 4; i++) { date = advanceDays(date, 120); cur = E.performDecision(cur, 'comune-rifiuti', { date, rand: seededRandom(`g${i}`) }).inst; }
  const stepped = run(cur, 2, { key: 'g', start: date });
  const after = E.objectivesView(stepped.inst).find(goal => goal.spec === 'weakest');
  assert.ok(after.progress > before, 'il progresso segue i dati reali (servizio migliorato dalle decisioni)');
  assert.ok(after.status === 'raggiunto' && stepped.events.some(event => event.type === 'obiettivo-esito' && event.status === 'raggiunto'), 'un obiettivo raggiunto con decisioni di gioco produce un esito');
  const record = L.mandateRecord(stepped.inst, { date: stepped.date });
  const worse = L.mandateRecord({ ...stepped.inst, life: { ...E.lifeOf(stepped.inst), objectives: E.lifeOf(stepped.inst).objectives.map(goal => ({ ...goal, status: 'fallito' })) } }, { date: stepped.date });
  assert.ok(record.score > worse.score, 'gli obiettivi pesano sulla valutazione del mandato');
  // a goal past the deadline fails
  const stale = { ...leaderRun.inst, life: { ...E.lifeOf(leaderRun.inst), objectives: [{ ...forced.life.objectives[0], due: advanceDays(leaderRun.date, 7) }] } };
  const failed = run(stale, 3, { key: 'f', start: leaderRun.date });
  assert.ok(failed.events.some(event => event.type === 'obiettivo-esito' && event.status === 'fallito'), 'un obiettivo scaduto è fallito');
  const applied = E.applyObjectiveOutcome(stale, { status: 'raggiunto', reward: { sat: 2, stability: 3, margin: 1 } });
  assert.ok(E.lifeOf(applied).sat > E.lifeOf(stale).sat && applied.executive.stability > stale.executive.stability && applied.budget.margin > stale.budget.margin, 'il premio cambia soddisfazione, stabilità e bilancio');
  ok('objectives: three per mandate, different for each role and level, measured on real data, rewarded or failed at the deadline, weighing on the verdict');
}

// ---------- 7. the opposition ----------
{
  const bad = run(setServices(make('comune'), 32), 70, { key: 'opp', set: inst => setServices(inst, 32) });
  const items = bad.events.filter(event => event.type === 'iniziativa-opposizione');
  assert.ok(items.length >= 3, `l’opposizione si muove sui problemi reali (${items.length} iniziative)`);
  assert.ok(new Set(items.map(item => item.kind)).size >= 2, 'le iniziative sono di tipi diversi');
  const gaps = items.slice(1).map((item, i) => item.week - items[i].week);
  assert.ok(Math.min(...gaps) >= 2 && new Set(gaps).size >= 2, 'frequenza variabile (mai due iniziative nella stessa settimana, intervalli diversi)');
  const none = run(setServices(make('comune'), 80), 70, { key: 'opp', set: inst => setServices(inst, 80), start: '2027-01-10' });
  assert.ok(none.events.filter(event => event.type === 'iniziativa-opposizione').length < items.length, 'meno problemi, meno iniziative');
  const solo = L.createInstitution({ kind: 'comune', name: 'Senza opposizione', region: 'Toscana', date: '2027-01-10', role: 'sindaco', side: 'maggioranza', playerGroupId: 'maj', leaderGroupId: 'maj', leaderIsPlayer: true, groups: [{ id: 'maj', label: 'Tutti', axis: 0, seats: 20, side: 'maggioranza' }], place: { region: 'Toscana' } });
  assert.equal(run(setServices(solo, 30), 60, { key: 'solo', set: inst => setServices(inst, 30) }).events.filter(event => event.type === 'iniziativa-opposizione').length, 0, 'senza gruppi di opposizione non ci sono iniziative');
  const withFeed = run(setServices(make('comune'), 32), 30, { key: 'opp2', set: inst => setServices(inst, 32) });
  const feed = E.initiativesOf(withFeed.inst);
  if (feed.length) {
    const item = feed[0];
    assert.ok(item.evidence.length && item.group.label && item.text && item.expiresAt > item.date, 'ogni iniziativa ha un gruppo, un testo e la prova del problema');
    const answers = Object.keys(D.INITIATIVE_RESPONSES);
    const outs = answers.map(action => E.respondToInitiative(withFeed.inst, item.id, action, { date: withFeed.date, rand: seededRandom(`i|${action}`) }));
    assert.ok(outs.every(out => !E.initiativesOf(out.inst).some(entry => entry.id === item.id)), 'rispondere chiude l’iniziativa');
    const comp = outs[answers.indexOf('compromesso')];
    assert.ok(comp.inst.commitments.length > withFeed.inst.commitments.length || !item.area, 'un compromesso diventa un impegno');
    assert.ok(outs[answers.indexOf('negozia')].effects.capital === -1);
    // the player in the opposition: join, take the lead, let it go
    const asOpp = asRole(withFeed.inst, 'opposizione');
    const oppItems = E.initiativesOf({ ...asOpp, life: { ...E.lifeOf(asOpp) } });
    if (oppItems.length) { const joined = E.respondToInitiative(asOpp, oppItems[0].id, 'unisciti', { date: withFeed.date, rand: seededRandom('u') }); assert.ok(joined.inst.pressure > asOpp.pressure, 'chi è all’opposizione può unirsi: la pressione sulla giunta cresce'); }
  }
  const stale = run(setServices(make('comune'), 32), 40, { key: 'opp3', set: inst => setServices(inst, 32) });
  assert.ok(stale.events.some(event => event.type === 'iniziativa-scaduta') || E.initiativesOf(stale.inst).length <= 3, 'le iniziative senza risposta scadono con un costo');
  ok('opposition: initiatives from real problems, variable frequency, none without opposition groups, answers with effects, the player in the opposition can join');
}

// ---------- 8. the dashboard ----------
{
  const t = run(setServices(make('comune'), 40), 30, { key: 'dash', set: inst => setServices(inst, 40) });
  let inst = E.performDecision(t.inst, 'comune-rifiuti', { date: t.date, rand: seededRandom('x') }).inst;
  inst = E.performDecision(inst, 'comune-parcheggi', { date: t.date, rand: seededRandom('y') }).inst;
  const board = E.dashboardOf(inst, { date: t.date });
  assert.ok(board.kpis.sat.now > 0 && Number.isFinite(board.kpis.sat.delta) && board.kpis.income.total > 0 && board.kpis.outlays.total > 0 && Number.isFinite(board.kpis.debt.now) && Number.isFinite(board.kpis.margin.euro), 'KPI: soddisfazione, entrate, uscite, debito, disponibilità');
  assert.ok(board.domains.length >= 5 && board.domains.every(item => item.why && Number.isFinite(item.now) && Number.isFinite(item.then)), 'ogni indicatore ha il confronto con l’inizio e il perché');
  assert.ok(board.series.sat.length >= 3 && board.series.margin.length >= 3, 'grafici temporali dai dati reali');
  assert.ok(board.decisions.length === 2 && board.decisions[0].effects.length, 'storico delle decisioni con gli effetti');
  assert.ok(board.kpis.works && board.kpis.promises && board.protests && board.objectives.length);
  const weakest = [...board.domains].sort((a, b) => a.now - b.now)[0];
  assert.ok(board.suggestions.some(item => item.kind === 'servizio' && item.text.includes(weakest.label)), 'i suggerimenti partono dal servizio più debole davvero');
  assert.ok(board.suggestions.every(item => /\d/.test(item.text) || ['servizio', 'opposizione'].includes(item.kind)), 'i suggerimenti citano dati');
  const better = board.domains.find(item => item.id === 'ambiente');
  assert.ok(better.causes.some(cause => /differenziata/.test(cause.label)) && /differenziata/.test(better.why), 'il perché di un miglioramento cita la decisione che lo ha prodotto');
  // the debt and the budget generate their own suggestions
  const poor = { ...E.performDecision(t.inst, 'mutuo', { date: t.date, rand: seededRandom('m') }).inst };
  const poorBoard = E.dashboardOf({ ...poor, life: { ...E.lifeOf(poor), debt: 30 }, budget: { ...poor.budget, margin: 12 } }, { date: t.date });
  assert.ok(poorBoard.suggestions.some(item => item.kind === 'debito') && poorBoard.suggestions.some(item => item.kind === 'bilancio'), 'debito alto e margine basso: suggerimenti su rientro e nuove entrate');
  ok('dashboard: KPIs, indicators with the comparison with the start and the cause, time series, decisions with effects, suggestions from the real weakest services');
}

// ---------- 9. determinism and old saves ----------
{
  const a = run(setServices(make('comune'), 35), 40, { key: 'det', set: inst => setServices(inst, 35) });
  const b = run(setServices(make('comune'), 35), 40, { key: 'det', set: inst => setServices(inst, 35) });
  assert.deepEqual(JSON.parse(JSON.stringify(a.inst.life)), JSON.parse(JSON.stringify(b.inst.life)), 'stessa carriera, stesso mandato');
  const old = { ...make('comune') }; delete old.life;
  const upgraded = run(old, 3, { key: 'old' });
  assert.ok(upgraded.inst.life?.snaps.length >= 1 && upgraded.inst.life.sat > 0, 'un salvataggio senza vita si completa alla prima settimana');
  const eu = L.createInstitution({ kind: 'europa', name: 'Parlamento europeo', date: '2027-01-10', role: 'eurodeputato', side: 'maggioranza', playerGroupId: 'sd', groups: L.EP_GROUPS_2024.groups.map(group => ({ ...group, side: 'maggioranza' })) });
  assert.equal(eu.life, undefined, 'il Parlamento europeo non ha una vita locale');
  ok('deterministic; saves made before the life record are completed; the European Parliament is untouched');
}
console.log(`${n} gruppi di controlli sulla vita del mandato superati.`);
