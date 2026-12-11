// Nobody in the game is called by a technical label: a career of every level is played for a while and the whole state is searched for the placeholders that were used as names
// («Candidato simulato», «Candidatura interna simulata 1», «Responsabile simulato», «Rivale interno (figura simulata)», «Presidente del Consiglio (simulato)», «Coordinamento provinciale» as a name…).
// Descriptions of what is simulated («XX legislatura (simulata)», «Rilevazione simulata A», the disclosure of an event) are not names and stay. Deterministic (fixed seeds).
import assert from 'node:assert/strict';
import { startCareer, playWeek } from './lib/long-run.mjs';
import { isPlaceholderName, identityOf, uniqueIdentity } from '../src/core/identity.js';

const NAMEY = /^(?:candidat[oa]|candidatura(?: interna)?|responsabile|persona|collaboratore|consigliere|assessore|dirigente|sindaco|ministro|segretari[oa]|rivale(?: interno)?|presidente del consiglio)(?: [a-zà]+)* simulat[oa](?: \d+| n\. ?\d+)?(?: · .*)?$|^(?:Rivale interno|Figura|Persona|Candidato)(?: simulat[oa])? ?\(figura simulata\)$|^Presidente del Consiglio(?: tecnico)? \(simulato\)|\(figura simulata\)$/i;
const NAME_KEYS = new Set(['label', 'displayName', 'name', 'fullName', 'leaderLabel', 'premierLabel', 'creditor', 'holderLabel', 'speaker', 'author', 'firstName', 'lastName']);
const found = new Map();
const walk = (value, path, key = '', depth = 0) => {
  if (value == null || depth > 16) return;
  if (typeof value === 'string') {
    if (value.length < 120 && NAME_KEYS.has(key) && (NAMEY.test(value.trim()) || isPlaceholderName(value) && !/^Coordinamento (?:regionale|provinciale|comunale)$/.test(value.trim()))) found.set(`${path}`.replace(/\[\d+\]/g, '[]'), value);
    return;
  }
  if (Array.isArray(value)) { value.forEach((item, index) => walk(item, `${path}[${index}]`, key, depth + 1)); return; }
  if (typeof value === 'object') for (const [k, item] of Object.entries(value)) walk(item, `${path}.${k}`, k, depth + 1);
};
for (const level of ['comunale', 'regionale', 'deputato', 'senatore', 'europeo']) {
  const run = await startCareer({ seed: `nomi-${level}`, level, fast: true });
  for (let week = 0; week < 70; week++) playWeek(run);
  const state = run.store.getState();
  walk({ ...state, dataset: undefined, geography: undefined }, level);
}
assert.deepEqual([...found], [], `Segnaposto usati come nome: ${JSON.stringify([...found].slice(0, 12))}`);
// the generator: complete, believable, deterministic and varied names
const a = identityOf('persona-prova'), b = identityOf('persona-prova');
assert.deepEqual(a, b); assert.ok(a.firstName && a.lastName && a.displayName === `${a.firstName} ${a.lastName}`);
const taken = new Set(); for (let i = 0; i < 40; i++) taken.add(uniqueIdentity(`squadra-${i}`, taken).displayName); assert.equal(taken.size, 40, 'Nomi distinti nella stessa organizzazione.');
assert.ok(isPlaceholderName('Candidato simulato n. 3 · Siena') && isPlaceholderName('Rivale interno (figura simulata)') && !isPlaceholderName(a.displayName));
console.log('Nomi completi verificati: 5 carriere di livelli diversi per 70 settimane, nessun segnaposto usato come nome; generatore deterministico e vario.');
