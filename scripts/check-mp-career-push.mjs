// THE NOTIFICATIONS OF THE MULTIPLAYER CAREER (server side, provider simulated: this is NOT a delivery on a phone). Every text exists in the five languages with the same blanks, every event has a category
// the player can switch off, the events of a room are queued once for who has to know, the route opens that room, the end and the deadline are found by the sweep.
import { createHarness } from './lib/mp-harness.mjs';
import { _internals, CATEGORY_IDS, PUSH_CATEGORIES, PUSH_SCHEMA, pushSweep } from '../worker-push.js';
import { parseRoute } from '../src/core/push-client.js';
let passed = 0; const failures = [];
const check = (label, ok, extra = '') => { if (ok) passed++; else failures.push(`${label}${extra ? ` — ${extra}` : ''}`); };
const LANGS = ['it', 'en', 'fr', 'es', 'ru'], blanks = text => (text.match(/\{\w+\}/g) ?? []).sort().join();
for (const [id, entry] of Object.entries(_internals.TEXTS)) {
  check(`${id}: cinque lingue`, LANGS.every(lang => entry[lang]?.length === 2 && entry[lang].every(text => text.length > 3)));
  check(`${id}: stessi spazi da riempire`, LANGS.every(lang => blanks(entry[lang].join(' ')) === blanks(entry.it.join(' '))));
  check(`${id}: cirillico solo in russo`, /[а-я]/i.test(entry.ru.join('')) && !['it', 'en', 'fr', 'es'].some(lang => /[а-я]/i.test(entry[lang].join(''))));
  check(`${id}: una categoria che il giocatore può spegnere`, id === 'test' || CATEGORY_IDS.includes(_internals.CATEGORY_OF[id] ?? id), String(_internals.CATEGORY_OF[id]));
}
check('la risposta a una proposta segue la lingua del telefono', _internals.textOf('negotiation_answer', 'fr-FR', { name: 'Anna', answer: 'accettata' }).body === 'Anna : a accepté.' && _internals.textOf('negotiation_answer', 'ru', { name: 'Anna', answer: 'controproposta' }).body.includes('встречное'));
check('una lingua sconosciuta torna all’italiano', _internals.textOf('career_over', 'de').title === 'Carriera Multiplayer finita');

const h = createHarness({ start: '2027-01-10T08:00:00.000Z' }), P = '/api/mp/careers', clock = () => new Date(h.now()); h.addUsers('anna', 'bruno', 'carla'); h.env.PUSH_ENABLED = '1';
const draft = first => ({ firstName: first, lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } });
for (const sql of PUSH_SCHEMA) h.db.exec(sql);
const all = Object.fromEntries(CATEGORY_IDS.map(id => [id, true]));
for (const who of ['anna', 'bruno']) { h.db.sqlite.prepare('INSERT INTO push_prefs (user_id, enabled, categories, updated_at) VALUES (?, 1, ?, ?)').run(`u-${who}`, JSON.stringify(all), h.now()); h.db.sqlite.prepare("INSERT INTO push_devices (id, user_id, device_id, platform, token, token_hash, locale, created_at, updated_at) VALUES (?, ?, ?, 'android', ?, ?, 'it', ?, ?)").run(`d-${who}`, `u-${who}`, `dev-${who}-0001`, 'x'.repeat(30) + who, `h-${who}`, h.now(), h.now()); }
const queued = event => h.db.sqlite.prepare('SELECT user_id, category, payload, dedupe_key FROM push_outbox').all().map(row => ({ ...row, ...JSON.parse(row.payload) })).filter(row => row.event === event);
const made = await h.call('anna', 'POST', P, { config: { game: 'carriera', weeks: 26, start: 'comunale' }, draft: draft('anna') }), id = made.data?.room?.id; check('la stanza si apre', made.status === 201, made.text.slice(0, 200)); if (!made.data?.room?.code) { console.log(made.text.slice(0, 400)); process.exit(1); }
await h.call('anna', 'POST', `${P}/${id}/invite`, { name: 'bruno' }); check('l’invito si accoda per chi lo riceve', queued('career_invite').length === 1 && queued('career_invite')[0].user_id === 'u-bruno', JSON.stringify(queued('career_invite')));
await h.call('bruno', 'POST', `${P}/join`, { code: made.data.room.code, draft: draft('bruno') }); check('l’ingresso si accoda per chi aspettava', queued('career_found').length === 1 && queued('career_found')[0].user_id === 'u-anna');
const step = (await h.call('anna', 'GET', `${P}/${id}/state`)).data.step;
const week = await h.call('anna', 'POST', `${P}/${id}/commands`, { step, commands: [{ name: 'advanceTurn', args: [1, { mode: 'delega', delegate: true }] }] }); check('la settimana passa', week.status === 200 && week.data.weeks === 1, week.text.slice(0, 200));
check('la settimana dell’altro si accoda, nella categoria dei turni', queued('career_week').length === 1 && queued('career_week')[0].user_id === 'u-bruno' && queued('career_week')[0].category === 'turn_confirmed' && Boolean(PUSH_CATEGORIES.turn_confirmed), JSON.stringify(queued('career_week')));
await h.call('anna', 'POST', `${P}/${id}/pact`, { kind: 'agenda-comune' }); check('la proposta si accoda per chi deve rispondere', queued('career_talk').length === 1 && queued('career_talk')[0].user_id === 'u-bruno');
const route = queued('career_week')[0]?.route; check('il tocco apre quella partita', route === `multiplayer:career:${id}` && parseRoute(route)?.room === id && parseRoute(route).view === 'career', route);
check('una rotta inventata non passa', parseRoute('multiplayer:career:../../x') === null && parseRoute('multiplayer:career:') === null);
const deadline = Date.parse((await h.call('anna', 'GET', `${P}/${id}`)).data.room.deadline); await pushSweep(h.env, h.db, { clock });
check('la scadenza lontana non avvisa', queued('career_deadline').length === 0);
h.advanceHours((deadline - Date.parse(h.now())) / 3600000 - 4); await pushSweep(h.env, h.db, { clock }); await pushSweep(h.env, h.db, { clock });
check('a poche ore dalla scadenza un avviso a testa, una volta', queued('career_deadline').length === 2 && queued('career_deadline').every(row => row.vars.hours === 4 && row.category === 'deadline'), JSON.stringify(queued('career_deadline')));
await h.call('bruno', 'POST', `${P}/${id}/leave`); await pushSweep(h.env, h.db, { clock }); await pushSweep(h.env, h.db, { clock });
check('il risultato arriva una volta sola', queued('career_over').length >= 1 && queued('career_over').some(row => row.user_id === 'u-anna') && new Set(queued('career_over').map(row => row.dedupe_key)).size === queued('career_over').length, JSON.stringify(queued('career_over')));
check('nessun avviso a chi non li ha chiesti', !h.db.sqlite.prepare("SELECT 1 AS x FROM push_outbox WHERE user_id = 'u-carla'").get());
check('nessun nome utente fuori da quello pubblico, nessun indirizzo', !h.db.sqlite.prepare('SELECT payload FROM push_outbox').all().some(row => /@|token/i.test(row.payload)));
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`Notifiche della carriera Multiplayer (consegna simulata): ${passed} superate, ${failures.length} fallite.`); if (failures.length) process.exit(1);
