// Events, invitations and the agenda follow the offices the player holds (the same central classification as the activities: EVENT_CAPS + ROLE_CAPABILITIES): a councillor does not get what belongs to the
// national Government, an office not held closes its leftover items with the reason on record, several offices give the union, and the old saves (plain role flags) keep working.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const { EVENT_CAPS, APPOINTMENTS, CAREER_EVENTS, ROLE_CAPABILITIES } = await import(`../src/data/simulation/career-rules.js${v}`);
const { DAILY_EVENTS } = await import(`../src/data/simulation/daily-events.js${v}`);
const { eventRelevant } = await import(`../src/core/career-engine.js${v}`);
const ALL = [...APPOINTMENTS, ...CAREER_EVENTS, ...DAILY_EVENTS];
const ids = new Set(ALL.map(item => item.id));
for (const id of Object.keys(EVENT_CAPS)) assert.ok(ids.has(id), `${id}: la classificazione riguarda un evento che esiste.`);
const known = new Set(Object.values(ROLE_CAPABILITIES).flat());
for (const [id, caps] of Object.entries(EVENT_CAPS)) for (const cap of caps) assert.ok(known.has(cap), `${id}: «${cap}» è una capacità della classificazione centrale.`);

const sit = (held, extra = {}) => ({ held, role: {}, party: true, member: true, founder: false, secretary: false, seat: false, premier: false, minister: false, president: false, game: { party: { rank: 0 } }, ...extra });
const allowed = s => ALL.filter(item => eventRelevant(item, s)).map(item => item.id);
const NATIONAL = ['crisi-energetica', 'vertice-maggioranza', 'rimpasto-voci', 'decreto-contestato', 'governo-cala', 'tensione-maggioranza', 'franchi-tiratori', 'tiratore-sospetto', 'lettera-europa'];
const HEADS_TOO = ['crisi-energetica'];   // an energy crisis is also the mayors' and the presidents' of the territories
const PARTY_ORGANS = ['donatore-partito', 'scuola-quadri', 'direzione-convocata', 'tavolo-coalizione', 'responsabili-liste', 'corteggiamento-poli', 'fronda-parlamentari', 'sfiducia-interna'];
const LOCAL = ['consiglio-turbolento', 'ambulanti-protesta', 'festa-patronale', 'bilancio-comunale'];
const none = (list, items, who) => { for (const id of items) assert.ok(!list.includes(id), `${who}: «${id}» non è per lui.`); };
const some = (list, items, who) => { for (const id of items) assert.ok(list.includes(id), `${who}: «${id}» è per lui.`); };

let a = allowed(sit(['consigliere-comunale']));
none(a, [...NATIONAL, ...PARTY_ORGANS, 'giunta-spaccata', 'ordinanza-tar', 'delega-sotto-attacco', 'crisi-ministero', 'sciopero-generale'].filter(id => ids.has(id) && (EVENT_CAPS[id])), 'consigliere comunale');
some(a, ['consiglio-turbolento', 'ambulanti-protesta', 'festa-patronale', 'bilancio-comunale'], 'consigliere comunale');
a = allowed(sit(['sindaco']));
some(a, ['giunta-spaccata', 'ordinanza-tar', 'ondata-sbarchi', 'inchiesta-appalti'], 'sindaco'); none(a, [...NATIONAL.filter(id => !HEADS_TOO.includes(id)), ...PARTY_ORGANS, 'consiglio-turbolento'], 'sindaco');
a = allowed(sit(['assessore-comunale']));
some(a, ['delega-sotto-attacco', 'delega-risultato'], 'assessore'); none(a, [...NATIONAL, 'giunta-spaccata'], 'assessore');
a = allowed(sit(['deputato']));
some(a, NATIONAL, 'deputato'); none(a, [...LOCAL, 'giunta-spaccata', 'delega-sotto-attacco'], 'deputato');
a = allowed(sit(['consigliere-comunale', 'deputato']));
some(a, [...NATIONAL, ...LOCAL], 'consigliere e deputato (unione)');
a = allowed(sit(['segretario'], { secretary: true, game: { party: { rank: 4 } } }));
some(a, PARTY_ORGANS, 'segretario'); none(a, ['giunta-spaccata', ...LOCAL], 'segretario');
a = allowed(sit([], { member: true, game: { party: { rank: 0 } } }));
none(a, [...NATIONAL, ...PARTY_ORGANS, ...LOCAL, 'giunta-spaccata'], 'iscritto semplice');
// the events with no entry stay for whoever their own condition lets in (nothing taken away from the rest of the catalogue)
const free = ALL.filter(item => !EVENT_CAPS[item.id]);
assert.ok(free.every(item => eventRelevant(item, sit([]))), 'Gli eventi senza classificazione restano aperti alla loro condizione.');
// an old save carries only the role flags: the same answers
a = allowed(sit([], { role: { local: true } })); some(a, LOCAL, 'vecchio salvataggio, consigliere'); none(a, NATIONAL, 'vecchio salvataggio, consigliere');
a = allowed(sit([], { role: { parliamentarian: true }, seat: true })); some(a, NATIONAL, 'vecchio salvataggio, deputato');
console.log(`Eventi e agenda per ruolo verificati: ${Object.keys(EVENT_CAPS).length} eventi classificati su ${ALL.length}; consigliere, sindaco, assessore, deputato, segretario, iscritto, cariche multiple e vecchi salvataggi.`);

// ---- in play: over a few years the agenda of a municipal councillor holds no national item, the one of a deputy holds the national ones
const { startCareer } = await import('./lib/long-run.mjs');
async function play(level, seed) {
  const { store } = await startCareer({ seed, level });
  const seen = new Set();
  for (let week = 0; week < 130; week++) {
    const state = store.getState(); if (state.game.status === 'ended') break;
    for (const item of state.game.inbox) seen.add(item.templateId);
    for (const item of [...state.game.inbox]) { try { store.resolveAgendaItem(item.id, item.defaultChoice); } catch { /* cost */ } }
    store.advance(7);
  }
  return seen;
}
const local = await play('comunale', 'ruoli-eventi-c');
const leaks = [...local].filter(id => NATIONAL.includes(id) || PARTY_ORGANS.includes(id));
assert.deepEqual(leaks, [], `Il consigliere comunale non riceve eventi del Governo o degli organi di partito (${leaks.join(', ')}).`);
assert.ok(local.size >= 8, `La sua agenda resta viva (${local.size} tipi di evento).`);
const national = await play('deputato', 'ruoli-eventi-d');
assert.ok([...national].some(id => NATIONAL.includes(id)), 'Il deputato riceve anche eventi nazionali.');
assert.ok(![...national].some(id => ['consiglio-turbolento', 'ambulanti-protesta', 'festa-patronale', 'giunta-spaccata'].includes(id)), 'Il deputato non riceve eventi del consiglio comunale.');
console.log(`In partita: 130 settimane da consigliere comunale (${local.size} tipi di evento, nessuno nazionale) e da deputato (${national.size} tipi, con i nazionali, nessuno del consiglio comunale).`);
