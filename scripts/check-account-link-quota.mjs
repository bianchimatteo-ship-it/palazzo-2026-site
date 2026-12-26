// Regressione storica di setLink(): se il browser non riesce a scrivere (spazio esaurito, archivio bloccato) il collegamento della carriera all'account NON esiste,
// e nessun punto dell'app (caricamento, ripristino, scaricamento, coda) può dichiarare un successo. Worker reale su D1 in memoria; nessuna rete, nessuna produzione.
import assert from 'node:assert/strict';
import { createStandIns } from './lib/local-worker.mjs';

const stand = createStandIns();
const worker = (await import(`../worker.js?quota=${Date.now()}`)).default;
const env = { ACCOUNTS: stand.d1, ADMIN_ARCHIVE: stand.kv, ASSETS: { fetch: async () => new Response('asset') } };
let full = false;
const map = new Map();
globalThis.localStorage = {
  getItem: key => map.get(key) ?? null,
  setItem: (key, value) => { if (full && String(key).includes('sync.links')) throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' }); map.set(key, String(value)); },
  removeItem: key => map.delete(key)
};
globalThis.location = new URL('http://127.0.0.1:8792/');
globalThis.fetch = async (url, init = {}) => worker.fetch(new Request(url, init), env);
const account = await import('../src/data/repositories/account-sync.js');
const { createSyncEngine } = await import('../src/data/repositories/sync-queue.js');

const state = (id, week = 3) => ({ version: 10, career: { id, name: 'Prova — Consigliere', electionHistory: [] }, clock: { currentDate: '2026-10-26' }, dataset: {}, game: { week: { index: week, number: week } }, saveMeta: { revision: week } });
await account.register('quota.uno', 'password-della-quota');
let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed++; };

// 1. con lo spazio libero il collegamento si registra e si legge
const a = state('quota-a');
ok(account.setLink(a, 5, { slot: account.slotForCareer('quota-a') })?.revision === 5, 'Con lo spazio libero il collegamento è registrato.');
ok(account.linkOf('quota-a')?.revision === 5, 'E si rilegge.');

// 2. archivio pieno: setLink restituisce null e il collegamento precedente non cambia
full = true;
ok(account.setLink(a, 6, { slot: account.slotForCareer('quota-a') }) === null, 'Archivio pieno: setLink non restituisce un collegamento.');
ok(account.linkOf('quota-a')?.revision === 5, 'Il collegamento precedente resta quello di prima (nessun falso 6).');
assert.throws(() => account.setLinkOrFail(a, 6), error => error.code === 'link-unsaved', 'setLinkOrFail segnala l’errore'); passed++;
assert.throws(() => account.commitRevision(account.slotForCareer('quota-a'), 7, a), error => error.code === 'link-unsaved', 'commitRevision non finge'); passed++;

// 3. caricamento online con archivio pieno: il server salva, ma l’app NON dichiara il collegamento
const b = state('quota-b');
let thrown = null;
try { await account.uploadSave(account.slotForCareer('quota-b'), b, { create: true }); } catch (error) { thrown = error; }
ok(thrown?.code === 'link-unsaved', 'uploadSave con archivio pieno non dichiara successo: errore «link-unsaved».');
ok(/spazio/.test(thrown.message) && Number.isInteger(thrown.revision), 'Il messaggio dice la causa e porta la revisione online.');
ok(account.linkOf('quota-b') === null, 'Nessun collegamento falso sul dispositivo.');

// 4. la coda mostra un errore (non «sincronizzato») e non lo ripete all’infinito
const saved = new Map([['quota-c', state('quota-c')]]);
let clock = 1_800_000_000_000;
const engine = createSyncEngine({ store: globalThis.localStorage, account, getSnapshot: id => saved.get(id) ?? null, now: () => clock, schedule: () => ({}), cancel: () => {}, metaOf: () => ({ player: 'Prova' }), nameOf: () => 'Prova' });
engine.enqueue(saved.get('quota-c'), { explicit: true });
await engine.flush({ manual: true });
const status = engine.status('quota-c');
ok(status.state !== 'synced', `La coda non segna «sincronizzato» (stato: ${status.state}).`);
ok(status.state === 'error' && /spazio/.test(status.op?.error ?? ''), 'La coda mostra l’errore con la causa.');
engine.stop?.();

// 5. liberato lo spazio, il salvataggio successivo si completa davvero
full = false;
const retry = await account.listCloudSaves();
ok(Array.isArray(retry), 'L’account continua a rispondere.');
engine.enqueue(saved.get('quota-c'), { explicit: true });
await engine.flush({ manual: true });
ok(['synced', 'conflict'].includes(engine.status('quota-c').state), `Con lo spazio libero la coda va avanti (${engine.status('quota-c').state}).`);

// 6. scollegamento e «solo locale»: dichiarati riusciti solo se il browser li ha registrati
account.setLink(state('quota-u'), 9, { slot: account.slotForCareer('quota-u') });
full = true;
assert.throws(() => account.unlinkCareer('quota-u'), error => error.code === 'unlink-unsaved'); passed++;
ok(account.linkOf('quota-u')?.revision === 9, 'Con l’archivio pieno lo scollegamento non avviene e non è dichiarato.');
full = false;
ok(account.unlinkCareer('quota-u') === true && !account.linkRecord('quota-u'), 'Con lo spazio libero lo scollegamento è registrato e verificato.');
const blockLocal = { on: false };
const realSet = globalThis.localStorage.setItem;
globalThis.localStorage.setItem = (key, value) => { if (blockLocal.on && String(key).includes('local-use')) throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' }); realSet(key, value); };
account.useLocally('quota-l');
blockLocal.on = true;
assert.throws(() => account.stopUsingLocally('quota-l'), error => error.code === 'local-use-unsaved'); passed++;
ok(account.usedLocally('quota-l'), 'Se il browser non registra la modifica la carriera resta «solo locale» (nessun falso successo).');
blockLocal.on = false;
ok(account.stopUsingLocally('quota-l') === true && !account.usedLocally('quota-l'), 'Con lo spazio libero la scelta viene annullata davvero.');
globalThis.localStorage.setItem = realSet;
// eliminazione online con collegamento locale non rimovibile: il risultato dice entrambe le cose
const del = state('quota-d');
const up = await account.uploadSave(account.slotForCareer('quota-d'), del, { create: true });
ok(account.linkOf('quota-d'), 'Copia online creata e collegata.');
{
  full = true;
  await assert.rejects(account.deleteCloudSave(account.slotForCareer('quota-d')), error => error.deleted === true && error.code === 'unlink-unsaved'); passed++;
  full = false;
}

console.log(`Collegamento account con archivio pieno: ${passed} controlli superati.`);
