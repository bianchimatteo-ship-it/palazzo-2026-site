// The secretariat at work (core/party-office.js + store): the membership card with its costs and effects, the meetings, the tasks with a person in charge, a promise that becomes a bill, a proposal that becomes a promise.
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1], v = `?v=${stamp}`;
const memory = new Map(); globalThis.localStorage ??= { getItem: k => memory.get(k) ?? null, setItem: (k, val) => memory.set(k, String(val)), removeItem: k => memory.delete(k) };
globalThis.fetch = async url => { const body = await readFile(fileURLToPath(new URL(url)), 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(body) }; };
const real = await import(`../src/data/repositories/real-data.js${v}`);
await real.loadRealDatabase(); await real.loadRealCollections(['parties', 'politicalMovements', 'parliamentaryGroups', 'politicians', 'government']);
const { store } = await import(`../src/core/store.js${v}`);
const office = await import(`../src/core/party-office.js${v}`);
const { advanceOrganization, membershipFactors, treasuryBook, addMembers } = await import(`../src/core/organization-engine.js${v}`);
let passed = 0; const failures = [];
const check = (label, ok) => { if (ok) passed++; else failures.push(label); };
const refused = (label, fn, pattern = /./) => { try { fn(); failures.push(`${label}: accettato`); } catch (error) { check(`${label} (${error.message})`, pattern.test(error.message)); } };
const DRAFT = { firstName: 'Paola', lastName: 'Serena', birthDate: '1979-07-07', gender: 'donna', region: 'Toscana', municipality: 'Siena', previousProfession: 'Insegnante', initialLevel: 'deputato', parliamentaryGroupId: 'cam-xix-02', parliamentStartMode: 'real-context', partyMode: 'new', partyName: 'Lista di prova', partyAbbreviation: 'LDP', partyColor: '#285c42', partyDescription: 'Prova.', partyOrientation: 'Altro', partyPosition: 'centro', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } };
store.createCareer(DRAFT, real.realDatabase.parties, real.realDatabase.parliamentaryGroups);
const st = () => store.getState(), org = () => st().game.party.org;
// money and days are not what is being checked: enough of both
const rich = () => { const s = st(); s.game.party.org.treasury.balance = 200000; s.game.week.ap = 6; s.game.resources.politicalCapital = 60; };
store.advanceTurn(1); rich();

// ---------- the card ----------
const plain = store.partyCardPreview({});
check('l’anteprima dice costo, effetti e motivi', plain.cost > 0 && plain.reasons.length > 0 && Number.isFinite(plain.effects.join) && Number.isFinite(plain.effects.stay));
const pale = store.partyCardPreview({ color: '#f4efe4', ink: '#ffffff' }), own = store.partyCardPreview({ ink: '#ffffff' });
check('un testo illeggibile vale meno', pale.points.attract < own.points.attract && pale.points.known < own.points.known);
check('digitale costa meno del libretto', store.partyCardPreview({ model: 'digitale' }).cost < store.partyCardPreview({ model: 'libretto' }).cost);
check('ogni scelta ha un effetto o un costo', office.CARD_GROUPS.every(group => group.options.length >= 3 && new Set(group.options.map(item => `${item.attract}|${item.loyal}|${item.known}|${item.cost}`)).size === group.options.length || group.id === 'heading'));
check('un colore inventato non passa', office.cleanCard({ color: 'url(x)', ink: 'red', model: '<b>' }).model === 'classica' && office.cleanCard({ color: 'url(x)' }).color === null);
refused('il ricordo del congresso senza congresso', () => store.issuePartyCard({ memory: 'congresso' }), /congresso/);
const design = { model: 'digitale', style: 'giovane', symbol: 'grande', decor: 'tricolore', heading: 'aderente', memory: 'anno', color: null, ink: '#ffffff' };
const before = org().treasury.balance, factorsBefore = membershipFactors(org(), {});
const issued = store.issuePartyCard(design);
check('la tessera si paga dalla tesoreria', Math.round(before - org().treasury.balance) === issued.cost);
check('la tessera cambia chi entra', membershipFactors(org(), {}).joinFactor > factorsBefore.joinFactor);
check('l’effetto è quello promesso', Math.abs(membershipFactors(org(), {}).joinFactor - factorsBefore.joinFactor - issued.effects.join) < 1e-9);
refused('la stessa tessera due volte', () => store.issuePartyCard(design), /già/);
refused('un’altra tessera subito dopo', () => store.issuePartyCard({ ...design, model: 'classica' }), /settimane/);
const copy = structuredClone(org()), fresh = copy.card.effects.join; office.cardWeek(copy, copy.card.week + 20);
check('la novità svanisce, il legame resta', copy.card.effects.join < fresh && copy.card.effects.stay === issued.effects.stay);

// ---------- the meetings ----------
rich();
const cohesion = org().cohesion, capital = st().game.resources.politicalCapital;
store.holdSecretariatMeeting('unita');
check('la riunione costa giorni e capitale', st().game.week.ap === 5 && st().game.resources.politicalCapital === capital - 1);
check('la riunione unisce il partito', org().cohesion > cohesion);
check('la riunione resta nello storico', org().office.log[0].kind === 'riunione' && st().game.log.some(item => /Riunione della segreteria/.test(item.title)));
refused('due riunioni di fila', () => store.holdSecretariatMeeting('conti'), /riunita da poco/);

// ---------- the tasks ----------
rich();
refused('un incarico a chi non c’è', () => store.assignSecretariatTask('stampa', 'comunicazione'), /Scegli/);
const treasury = org().treasury.balance;
store.assignSecretariatTask('stampa', 'segretario');
const task = org().office.tasks[0];
check('l’incarico ha responsabile, scadenza e probabilità', task.name === 'Tu' && task.dueWeek === st().game.week.index + 3 && task.chance > 0 && task.chance < 1);
check('l’incarico si paga', treasury - org().treasury.balance === 150);
refused('due incarichi alla stessa persona', () => store.assignSecretariatTask('liste', 'segretario'), /già un incarico/);
store.pushSecretariatTask('stampa');
check('il sollecito alza la probabilità', org().office.tasks[0].chance > task.chance);
refused('un secondo sollecito', () => store.pushSecretariatTask('stampa'), /già sollecitato/);
const candidate = st().people.people.find(item => item.status === 'attivo');
store.appoint('territorio', candidate.id); rich();
store.assignSecretariatTask('sezioni', 'territorio');
check('un responsabile nominato è più adatto del segretario', org().office.tasks.find(item => item.id === 'sezioni').name === candidate.name);
store.dropSecretariatTask('sezioni');
check('un incarico si ritira', org().office.tasks.length === 1);
store.advanceTurn(4);
check('alla scadenza l’incarico ha un esito', org().office.tasks.length === 0 && org().office.log.some(item => /Settimane sui giornali: (riuscito|non riuscito)/.test(item.text)));
// both outcomes, with the dice decided here
for (const [won, dice] of [[true, 0], [false, 0.999]]) for (const spec of office.TASKS) {
  const lab = structuredClone(org()); lab.office = { meetings: [], log: [], tasks: [{ id: spec.id, postId: 'segretario', name: 'Tu', chance: 0.5, startWeek: 1, dueWeek: 5 }] }; lab.conflicts = [{ title: 'x', intensity: 60 }];
  const out = office.officeWeek(lab, { week: 5, roll: () => dice, appointments: {}, book: treasuryBook, addMembers });
  check(`${spec.id}: ${won ? 'riuscito' : 'fallito'} ha conseguenze`, out.lines.length === 1 && (/·/.test(out.lines[0]) || Object.keys(out.effects.stats).length || out.effects.prep));
}
let rolls = 0; office.officeWeek(structuredClone(org()), { week: 99, roll: () => { rolls++; return 0; } });
check('senza incarichi non si tira nessun dado', rolls === 0);

// ---------- from the programme to the law ----------
rich();
const proposal = store.addProposal({ title: 'Scuole aperte', area: 'scuola', problem: 'Edifici chiusi il pomeriggio', objective: 'Aprire le scuole', measures: [{ instrument: 'investimento', text: 'Fondi ai comuni' }], cost: 3, financing: 'bilancio', deadlineWeeks: 52, territory: 'nazionale' });
refused('una bozza non è una promessa', () => store.proposalToPromise(proposal.id), /Pubblica/);
store.setProposalState(proposal.id, 'pubblicata');
const made = store.proposalToPromise(proposal.id);
check('la proposta diventa una promessa collegata', st().game.proposals.find(item => item.id === proposal.id).linkedPromiseId === made.promise.id && made.promise.area === 'scuola');
rich();
const bill = store.promiseToBill(made.promise.id);
check('la promessa diventa un disegno di legge vero', st().parliament.laws.some(law => law.id === bill.id && law.policy?.area === 'scuola' && law.policy?.instrument === made.promise.instrument));
check('la promessa non è mantenuta per questo', st().game.promises.find(item => item.id === made.promise.id).status !== 'mantenuta');
refused('lo stesso disegno di legge due volte', () => store.promiseToBill(made.promise.id), /già in Parlamento/);
for (const line of failures) console.log(`FAIL ${line}`);
console.log(`check-party-office: ${passed} superati, ${failures.length} falliti`);
process.exit(failures.length ? 1 : 0);
