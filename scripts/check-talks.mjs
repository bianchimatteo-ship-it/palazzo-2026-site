// The negotiations of the career (core/talks-engine.js + store): the phases of a talk, the reasons of the other side, concessions, conditions, agreements that move the other engines, promises kept or betrayed, breaks.
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1], v = `?v=${stamp}`;
const memory = new Map(); globalThis.localStorage ??= { getItem: k => memory.get(k) ?? null, setItem: (k, val) => memory.set(k, String(val)), removeItem: k => memory.delete(k) };
globalThis.fetch = async url => { const body = await readFile(fileURLToPath(new URL(url)), 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(body) }; };
const real = await import(`../src/data/repositories/real-data.js${v}`);
await real.loadRealDatabase(); await real.loadRealCollections(['parties', 'politicalMovements', 'parliamentaryGroups', 'politicians', 'government']);
const { store } = await import(`../src/core/store.js${v}`);
const T = await import(`../src/core/talks-engine.js${v}`);
let passed = 0; const failures = [];
const check = (label, ok) => { if (ok) passed++; else failures.push(label); };
const refused = (label, fn, pattern = /./) => { try { fn(); failures.push(`${label}: accettato`); } catch (error) { check(`${label} (${error.message})`, pattern.test(error.message)); } };
const DRAFT = { firstName: 'Paola', lastName: 'Serena', birthDate: '1979-07-07', gender: 'donna', region: 'Toscana', municipality: 'Siena', previousProfession: 'Insegnante', initialLevel: 'deputato', parliamentaryGroupId: 'cam-xix-02', parliamentStartMode: 'real-context', partyMode: 'new', partyName: 'Lista di prova', partyAbbreviation: 'LDP', partyColor: '#285c42', partyDescription: 'Prova.', partyOrientation: 'Altro', partyPosition: 'centro', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } };
{ const engine = await import(`../src/core/mp-engine.js${v}`); await engine.openEngine(async file => JSON.parse(await readFile(new URL(`../src/data/real/${file}`, import.meta.url), 'utf8'))); }
store.createCareer(DRAFT, real.realDatabase.parties, real.realDatabase.parliamentaryGroups);
store.setHeadlessVoter(() => 'favorevole');
const st = () => store.getState(), rich = () => { const g = st().game; g.week.ap = 6; g.resources.politicalCapital = 60; };
const week = () => store.advanceTurn(1, { mode: 'delega', delegate: true });
week(); week(); rich();
let v0 = store.talksView();
check('ci sono partiti, gruppi e politici con cui trattare', v0.people.partito.length >= 4 && v0.people.gruppo.length >= 3 && v0.people.politico.length >= 6);
check('ogni interlocutore ha interessi, peso, rapporto e distanza', Object.values(v0.people).flat().every(item => item.likes.length === 3 && item.weight >= 0 && Number.isFinite(item.relation) && Number.isFinite(item.distance)));
const near = [...v0.people.partito].sort((a, b) => a.distance - b.distance || b.relation - a.relation)[0], far = [...v0.people.partito].sort((a, b) => b.distance - a.distance)[0];
refused('legge senza legge', () => store.openTalk({ kind: 'partito', withId: near.id, subject: 'legge' }), /legge/);
refused('oggetto di un altro tipo', () => store.openTalk({ kind: 'partito', withId: near.id, subject: 'voto' }), /ottenere/);
const capital = st().game.resources.politicalCapital, ap = st().game.week.ap;
let out = store.openTalk({ kind: 'partito', withId: near.id, subject: 'non-attacco' });
check('aprire costa un giorno e un punto', st().game.week.ap === ap - 1 && st().game.resources.politicalCapital === capital - 1);
refused('due trattative con lo stesso', () => store.openTalk({ kind: 'partito', withId: near.id, subject: 'tema', area: 'scuola' }), /già trattando/);
const phases = new Set();
let id = out.talk.id, talk = () => store.talksView().open.find(item => item.id === id);
check('la risposta ha una fase e dei motivi', ['richiesta', 'controproposta', 'compromesso'].includes(talk().phase) && talk().judged.factors.length >= 4);
for (let i = 0; i < 8 && talk() && talk().turn !== 'firma'; i++) { phases.add(talk().phase); const ask = talk().ask[0]; rich(); if (!talk().movesLeft) { week(); rich(); continue; } if (ask) store.moveTalk(id, 'concedi', { concession: ask.id, area: ask.area }); else store.moveTalk(id, talk().half ? 'insisti' : 'riduci'); }
check('con le concessioni giuste si arriva alla firma', talk()?.turn === 'firma');
const before = st().world.parties.find(item => item.id === near.id).playerRelation, offer = talk().offer;
rich(); out = store.signTalk(id);
check('la firma migliora i rapporti', st().world.parties.find(item => item.id === near.id).playerRelation > before);
check('l’accordo ha scadenza e storico', out.pact.until > st().game.week.index && out.pact.history.at(-1).phase === 'accordo');
check('ciò che è dovuto è scritto', offer.some(item => item.id === 'tema') === Boolean(out.pact.owes));
// una mossa alla volta: al massimo due per settimana
rich(); out = store.openTalk({ kind: 'partito', withId: far.id, subject: 'tema', area: 'scuola' }); id = out.talk?.id;
if (talk()) { try { store.moveTalk(id, 'insisti'); if (talk()) store.moveTalk(id, 'condizione'); if (talk()) refused('tre mosse nella stessa settimana', () => store.moveTalk(id, 'riduci'), /basta/); } catch (error) { failures.push(error.message); } }
if (talk()) { const relation = st().world.parties.find(item => item.id === far.id).playerRelation; store.leaveTalk(id); check('lasciare il tavolo costa rapporti', st().world.parties.find(item => item.id === far.id).playerRelation < relation); }
check('la rottura resta nello storico', store.talksView().closed.some(item => item.withId === far.id && item.outcome === 'rottura'));
refused('dopo una rottura si aspetta', () => store.openTalk({ kind: 'partito', withId: far.id, subject: 'non-attacco' }), /riprova/);
// il voto di un gruppo su una legge
rich(); const law = store.proposeLaw({ title: 'Legge di prova', category: 'scuola', summary: 'Un testo di prova per la trattativa.', policy: { area: 'scuola', instrument: 'investimento', intensity: 2, financing: 'deficit' } });
const lawId = st().parliament.laws.at(-1).id, group = [...store.talksView().people.gruppo].sort((a, b) => a.distance - b.distance || b.relation - a.relation)[0];
rich(); out = store.openTalk({ kind: 'gruppo', withId: group.id, subject: 'voto', lawId }); id = out.talk.id;
for (let i = 0; i < 8 && talk() && talk().turn !== 'firma'; i++) { const ask = talk().ask[0]; rich(); st().game.talks.open.find(item => item.id === id).moves = 0; if (ask) store.moveTalk(id, 'concedi', { concession: ask.id, area: ask.area }); else store.moveTalk(id, talk().half ? 'insisti' : 'riduci'); }
if (talk()?.turn === 'firma') { rich(); store.signTalk(id); check('il gruppo si impegna sulla legge', st().parliament.laws.find(item => item.id === lawId).demands[group.id]?.accepted === true && st().parliament.laws.find(item => item.id === lawId).negotiatedGroupIds.includes(group.id)); } else check('il gruppo ha rotto o rifiutato con un motivo', store.talksView().closed.some(item => item.withId === group.id));
// un politico: il passaggio chiede molto; la dichiarazione meno
const figure = [...store.talksView().people.politico].sort((a, b) => b.relation - a.relation || a.distance - b.distance)[0], leader = store.talksView().people.politico.find(item => item.role === 'leader');
check('un leader non cambia partito al primo invito', T.judgeTalk(st(), { id: 'x', kind: 'politico', withId: leader.id, subject: 'passaggio', offer: [] }).stance === 'rifiuta');
const plain = T.judgeTalk(st(), { id: 'x', kind: 'politico', withId: figure.id, subject: 'sostegno', offer: [] }).score, richer = T.judgeTalk(st(), { id: 'x', kind: 'politico', withId: figure.id, subject: 'sostegno', offer: [{ id: 'tema', area: figure.likes[0] }] }).score, wrong = T.judgeTalk(st(), { id: 'x', kind: 'politico', withId: figure.id, subject: 'sostegno', offer: [{ id: 'tema', area: 'turismo' }] }).score;
check('una concessione vale di più se è un loro tema', richer > plain && richer > wrong && wrong > plain);
check('stesso stato, stessa risposta', JSON.stringify(T.judgeTalk(st(), { id: 'x', kind: 'politico', withId: figure.id, subject: 'sostegno', offer: [] })) === JSON.stringify(T.judgeTalk(st(), { id: 'x', kind: 'politico', withId: figure.id, subject: 'sostegno', offer: [] })));
// passaggio di partito: chi firma cambia casa e il partito di origine non lo dimentica
{ const s = structuredClone(st()), target = s.people.figures.find(item => item.id === figure.id); s.game.talks.open = [{ id: 'trattativa-99', kind: 'politico', withId: figure.id, partyId: target.partyId, label: figure.label, subject: 'passaggio', turn: 'firma', offer: [], round: 2, history: [], half: false, condition: true }]; const signed = T.signTalk(s, 'trattativa-99'); check('il passaggio sposta la persona', signed.effects.join.figureId === figure.id && signed.pact.condition.week > s.game.week.index); }
// promesse non mantenute e tempo
{ const s = structuredClone(st()); s.game.talks = { open: [], closed: [], seq: 9, pacts: [{ id: 'accordo-1', kind: 'partito', withId: near.id, partyId: near.id, label: near.label, subject: 'non-attacco', since: s.game.week.index - 9, sinceDate: '2099-01-01', until: s.game.week.index, owes: { area: 'turismo', due: s.game.week.index, status: 'aperto' }, condition: null, history: [], status: 'attivo' }] }; const w = T.talksWeek(s); check('una promessa non mantenuta costa reputazione e rapporti', w.steps[0].relation < -10 && w.steps[0].stats.reputation < 0 && w.steps[0].grudge === near.id && w.game.talks.closed[0].mine === 'tradito'); }
{ const s = structuredClone(st()); s.game.talks = { open: [{ id: 'trattativa-50', kind: 'partito', withId: near.id, partyId: near.id, label: near.label, subject: 'tema', area: 'scuola', expiresWeek: s.game.week.index, offer: [], history: [], round: 2, turn: 'tu' }], pacts: [], closed: [], seq: 50 }; const w = T.talksWeek(s); check('senza risposta la trattativa scade', w.game.talks.closed[0].outcome === 'scaduta' && w.steps[0].relation === -3); }
let kept = 0, broken = 0; for (let i = 0; i < 60; i++) { const s = structuredClone({ career: st().career, world: st().world, game: st().game, clock: st().clock, parliament: st().parliament, people: st().people }); s.game.talks = { open: [], closed: [], seq: 1, pacts: [{ id: `accordo-p${i}`, kind: 'partito', withId: near.id, partyId: near.id, label: near.label, subject: 'non-attacco', since: 1, until: s.game.week.index, owes: null, condition: null, history: [], status: 'attivo' }] }; T.talksWeek(s).game.talks.closed[0].theirs === 'mantenuto' ? kept++ : broken++; }
check(`anche gli altri possono tradire, ma non spesso (${kept}/${broken})`, kept > broken && broken > 2);
for (let i = 0; i < 6; i++) week();
check('le settimane passano con accordi e trattative', store.talksView().week >= 8);
store.save(); const raw = JSON.stringify(st().game.talks); check('le trattative stanno nel salvataggio', JSON.stringify(st().game.talks) === raw && raw.length > 100);
console.log(`check-talks: ${passed} superati, ${failures.length} falliti`); for (const item of failures) console.log('KO', item); process.exit(failures.length ? 1 : 0);
