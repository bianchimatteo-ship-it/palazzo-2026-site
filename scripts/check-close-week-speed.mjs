// «Chiudi settimana»: what was made faster must not change the game. (1) the copy used by the simulation is exactly what `JSON.parse(JSON.stringify(...))` gave, on edge values and on the real state of a played career;
// (2) the recovery history is written after the click when the page gives a scheduler (and at once without one), never lost, never twice, and flushed when the page is hidden; (3) the same seed and the same choices
// give the same career, week after week (the fingerprint of two runs is equal), and a week closed on the NEW code leaves the same state as the copy made by JSON.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { startCareer } = await import('./lib/long-run.mjs');
const { weekFingerprint } = await import('./lib/week-fingerprint.mjs');
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const { jsonClone } = await import(`../src/core/json-clone.js${v}`);
const viaJson = value => (value == null ? value : JSON.parse(JSON.stringify(value)));

// ---- 1. the copy ----
const edge = { a: 1, b: undefined, c: () => 1, d: Symbol('x'), e: NaN, f: Infinity, g: -0, h: [undefined, () => 1, NaN, 2, { z: undefined, y: [null] }], i: new Date(Date.UTC(2026, 11, 6)), j: { toJSON: () => ({ k: 1 }) }, 3: 'tre', 1: 'uno', l: '', m: null, n: { o: { p: [[], {}, [[1]]] } }, ['__proto__']: { q: 1 } };
assert.equal(JSON.stringify(jsonClone(edge)), JSON.stringify(viaJson(edge))); assert.deepEqual(Object.keys(jsonClone(edge)), Object.keys(viaJson(edge)));
assert.equal(Object.getPrototypeOf(jsonClone(edge)), Object.prototype, 'a «__proto__» key is data, never the prototype');
assert.equal(jsonClone(null), null); assert.equal(jsonClone(5), 5); assert.equal(jsonClone('x'), 'x'); assert.equal(jsonClone(true), true);
ok('jsonClone: same result as the JSON round trip on edge values (undefined, functions, NaN, dates, toJSON, key order, __proto__)');
{ const { store } = await startCareer({ seed: 'copia-fedele', level: 'deputato' });
  for (let week = 0; week < 25; week++) store.advanceTurn(1, { delegate: true });
  const state = store.getState();
  for (const key of ['world', 'society', 'game', 'parliament', 'career', 'campaign', 'local']) if (state[key]) assert.equal(JSON.stringify(jsonClone(state[key])), JSON.stringify(viaJson(state[key])), `la copia di ${key} è identica`);
  const copy = jsonClone(state.world); assert.notEqual(copy, state.world); assert.notEqual(copy.parties, state.world.parties); copy.parties[0].label = 'MODIFICATO'; assert.notEqual(state.world.parties[0].label, 'MODIFICATO');
  ok('jsonClone: on the world, society, game and parliament of a career after 25 weeks, identical to the JSON copy and independent of the original'); }

// ---- 2. the history after the click ----
{ const { store } = await startCareer({ seed: 'storico-differito', level: 'comunale' });
  const { storage, setArchiveScheduler, flushArchives } = await import(`../src/core/storage.js${v}`);
  const mem = globalThis.localStorage.__mem; const HISTORY = 'palazzo-2026.career.v1.history';
  const entries = () => { const raw = mem.get(HISTORY); try { const value = JSON.parse(raw ?? '[]'); return Array.isArray(value) ? value : []; } catch { return null; } };
  const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
  const queue = []; const countBefore = () => (entries() ?? []).filter(item => item.reason === 'backup-precedente').length;
  try {
    store.advanceTurn(1, { delegate: true }); store.advanceTurn(1, { delegate: true });
    // a scheduler: the history is NOT written inside the click, then it is
    setArchiveScheduler(run => queue.push(run)); skew += 200_000;
    const before = countBefore(); store.advanceTurn(1, { delegate: true });
    assert.equal(queue.length, 1, 'La scrittura della cronologia è rimandata, una sola volta.'); assert.equal(countBefore(), before, 'Nel click la cronologia non è stata scritta.');
    store.advanceTurn(1, { delegate: true }); assert.equal(queue.length, 1, 'Entro i 90 secondi non si accoda altro.');
    queue.shift()(); assert.equal(countBefore(), before + 1, 'Dopo il click la cronologia ha la sua copia.');
    const entry = entries().filter(item => item.reason === 'backup-precedente').at(-1); assert.ok(JSON.parse(entry.payload).game, 'La copia è una carriera completa.');
    ok('with a scheduler the history entry is written after the click, once, and is a complete older save');
    // a page that is hidden: what is waiting is written at once
    skew += 200_000; const b2 = countBefore(); store.advanceTurn(1, { delegate: true }); assert.equal(countBefore(), b2); flushArchives(); assert.equal(countBefore(), b2 + 1); flushArchives(); assert.equal(countBefore(), b2 + 1);
    ok('flushArchives (page hidden or closed) writes what is waiting, and only once');
    // no scheduler: as it always was, at once
    setArchiveScheduler(null); skew += 200_000; const b3 = countBefore(); store.advanceTurn(1, { delegate: true }); assert.equal(countBefore(), b3 + 1, 'Senza scheduler la cronologia è scritta subito.');
    ok('without a scheduler the history is written inside the save, exactly as before');
  } finally { Date.now = realNow; setArchiveScheduler(null); }
  void storage; }

// ---- 3. same seed, same career ----
{ const a = await weekFingerprint({ seed: 'impronta-prova', level: 'deputato', weeks: 40 }), b = await weekFingerprint({ seed: 'impronta-prova', level: 'deputato', weeks: 40 });
  assert.deepEqual(a, b); ok('the same seed and the same choices give the same career, week after week (fingerprint of 40 weeks, twice)'); }
console.log(`close week speed: ${n} checks passed`); process.exit(0);
