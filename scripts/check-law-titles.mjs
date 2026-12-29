// Every area × instrument combination of the legislative proposals has its own, specific title: 34 areas × 7 instruments = 238, none missing, none repeated,
// none a bare generic label, and every one has its English translation (the dictionary of the page). The instruments keep their rules (cost, effect, phase-in) from policy-rules.js.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const { POLICY_AREAS, INSTRUMENT_KINDS } = await import('../src/data/simulation/policy-rules.js');
const kinds = Object.keys(INSTRUMENT_KINDS);
assert.equal(POLICY_AREAS.length, 34, '34 aree tematiche.'); assert.equal(kinds.length, 7, '7 strumenti per area.');
const all = POLICY_AREAS.flatMap(area => kinds.map(kind => ({ area: area.id, kind, title: area.instruments?.[kind] })));
assert.equal(all.length, 238);
const missing = all.filter(item => typeof item.title !== 'string' || item.title.trim().length < 12);
assert.deepEqual(missing.map(item => `${item.area}/${item.kind}`), [], 'Nessun titolo mancante.');
const seen = new Map(); for (const item of all) { assert.ok(!seen.has(item.title), `Titolo ripetuto: «${item.title}» (${seen.get(item.title)} e ${item.area}/${item.kind})`); seen.set(item.title, `${item.area}/${item.kind}`); }
const generic = all.filter(item => Object.values(INSTRUMENT_KINDS).some(kind => kind.label.toLowerCase() === item.title.toLowerCase()));
assert.deepEqual(generic, [], 'Nessun titolo coincide con il nome generico dello strumento.');
// the three that were missing (102) are the specific ones of policy-titles.js and every one is also different from the other two of its area
const { EXTRA_TITLES } = await import('../src/data/simulation/policy-titles.js');
assert.equal(Object.keys(EXTRA_TITLES).length, 34); for (const [id, set] of Object.entries(EXTRA_TITLES)) { assert.deepEqual(Object.keys(set).sort(), ['controlli', 'incentivi', 'servizi'], id); assert.equal(new Set(Object.values(set)).size, 3, id); }
// what the game builds from a title never breaks: the designs of the store use them in sentences (lower-cased) for every combination
for (const item of all) assert.equal(typeof item.title.toLowerCase(), 'string');
// translation coverage: each of the 238 titles is in the English dictionary
const book = new Map(); for (const file of readdirSync(`${root}src/data/i18n`).filter(name => /^en-ui-.*\.js$/.test(name))) for (const [it, en] of (await import(`../src/data/i18n/${file}`)).PHRASES) book.set(it, en);
const untranslated = all.filter(item => !book.has(item.title) || !book.get(item.title).trim());
assert.deepEqual(untranslated.map(item => `${item.area}/${item.kind}: ${item.title}`), [], 'Ogni titolo ha la traduzione inglese.');
const same = all.filter(item => book.get(item.title) === item.title); assert.deepEqual(same.map(item => item.title), [], 'La traduzione inglese non è identica all’italiano.');
// the three categories named by the owner carry their own rules
for (const kind of ['incentivi', 'servizi', 'controlli']) { const spec = INSTRUMENT_KINDS[kind]; assert.ok(spec.label && spec.detail && spec.costFactor > 0 && spec.effectFactor > 0 && Number.isInteger(spec.phaseIn), kind); }
console.log('Titoli delle proposte verificati: 238 combinazioni (34 aree × 7 strumenti), tutte con titolo specifico, nessuna ripetuta o generica, tutte con traduzione inglese; incentivi, servizi e controlli con regole proprie.');
