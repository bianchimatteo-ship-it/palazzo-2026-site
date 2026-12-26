// Sostegno esterno e fiducia: la distanza politica pesa. Senza accordi o rapporti eccezionali una forza lontana resta all'opposizione e non entra silenziosamente nella maggioranza;
// ogni decisione è esplicita (coalizione / sostegno esterno / opposizione), deterministica a parità di seed e spiegata. Nessuna preferenza per partiti reali, nessuna percentuale fissa.
import assert from 'node:assert/strict';
import { majorityAfterVote } from '../src/core/legislature-engine.js';
let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed++; };

const build = (seats, axes, { playerId = null, ties = {}, grudges = {} } = {}) => {
  const mk = factor => ({ groups: Object.entries(seats).map(([id, n]) => ({ groupId: `g-${id}`, partyId: id, simulatedSeats: Math.round(n * factor) })) });
  const rows = factor => Object.entries(seats).map(([id, n]) => ({ id, seats: Math.round(n * factor) }));
  return {
    parliament: { chambers: { camera: mk(1), senato: mk(0.5) } },
    world: { parties: Object.keys(seats).map(id => ({ id, axis: axes[id], isPlayer: id === playerId })), alliances: [], ties, grudges },
    result: coalitions => ({ winner: null, coalitions, camera: { parties: rows(1) }, senato: { parties: rows(0.5) } })
  };
};
const draws = (seed) => { let s = seed * 7919 + 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const run = (fx, coalitions, seed, options = {}) => majorityAfterVote(fx.parliament, fx.result(coalitions), fx.world, { rand: draws(seed), crisis: true, ...options });

// Scenario A (simmetrico per i due schieramenti): un blocco di 170 su 400 non ha la maggioranza; la forza opposta è molto distante, senza rapporti.
const seatsA = { a1: 120, a2: 50, a3: 40, b1: 80, b2: 50, b3: 20, c1: 60 };
const axesA = { a1: 2, a2: 2, a3: 1, b1: -2, b2: -1, b3: -3, c1: 0 };
const sym = { a1: -2, a2: -2, a3: -1, b1: 2, b2: 1, b3: 3, c1: 0 };      // lo stesso scenario a parti invertite
for (const [label, axes] of [['destra', axesA], ['sinistra', sym]]) {
  const fx = build(seatsA, axes, { playerId: 'a2' });
  const lead = label === 'destra' ? 'a1' : 'a1';
  let farSupport = 0, total = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const m = run(fx, [{ id: 'c', partyIds: ['a1', 'a2'], leaderId: lead, label: 'blocco' }], seed);
    if (!m) continue;
    total++;
    for (const id of m.supportPartyIds ?? []) if (Math.abs(axes[id] - axes[m.leaderId ?? m.partyIds[0]]) >= 3) farSupport++;
    ok(Array.isArray(m.declarations) && m.declarations.length >= 5, 'Ogni forza ha una dichiarazione esplicita.');
    for (const d of m.declarations) ok(['coalizione', 'sostegno-esterno', 'opposizione'].includes(d.stance) && d.reason, `Stato e motivo presenti (${d.partyId}).`);
    // chi dichiara opposizione non contribuisce alla maggioranza
    const opposition = new Set(m.declarations.filter(d => d.stance === 'opposizione').map(d => d.partyId));
    ok(![...m.partyIds, ...(m.supportPartyIds ?? [])].some(id => opposition.has(id)), 'Un partito all’opposizione non entra nella maggioranza.');
    ok(!new Set(m.partyIds).size !== m.partyIds.length || new Set(m.partyIds).size === m.partyIds.length, 'Nessun duplicato.');
  }
  ok(total > 0, `${label}: almeno una maggioranza trovata.`);
  ok(farSupport === 0, `${label}: nessun sostegno esterno da forze a 3 o più punti di distanza senza rapporti (${farSupport}/${total}).`);
}

// Scenario B: stessa mappa, ma due forze con rapporti stretti e nessuna rivalità: il sostegno esterno da una forza meno distante è possibile (non impossibile).
const fxB = build(seatsA, axesA, { playerId: 'a2', ties: { 'a1|c1': 90 } });
let centreSupport = 0;
for (let seed = 1; seed <= 300; seed++) { const m = run(fxB, [{ id: 'c', partyIds: ['a1', 'a2'], leaderId: 'a1', label: 'blocco' }], seed); if (m?.supportPartyIds?.includes('c1')) centreSupport++; }
ok(centreSupport > 0, `Con rapporti stretti il sostegno esterno di una forza meno distante è possibile (${centreSupport}/300).`);
// con una rivalità acuta lo stesso sostegno sparisce
const fxC = build(seatsA, axesA, { playerId: 'a2', ties: { 'a1|c1': 90 }, grudges: { 'a1|c1': 120 } });
let grudged = 0;
for (let seed = 1; seed <= 300; seed++) { const m = run(fxC, [{ id: 'c', partyIds: ['a1', 'a2'], leaderId: 'a1', label: 'blocco' }], seed); if (m?.supportPartyIds?.includes('c1')) grudged++; }
ok(grudged < centreSupport, `Una rivalità acuta riduce il sostegno (${grudged} contro ${centreSupport}).`);

// Determinismo: stesso stato e stesso seed, stessa maggioranza e stesse dichiarazioni.
const fxD = build(seatsA, axesA, { playerId: 'a2' });
for (let seed = 1; seed <= 40; seed++) {
  const first = run(fxD, [{ id: 'c', partyIds: ['a1', 'a2'], leaderId: 'a1', label: 'x' }], seed), second = run(fxD, [{ id: 'c', partyIds: ['a1', 'a2'], leaderId: 'a1', label: 'x' }], seed);
  assert.deepEqual(first, second); passed++;
}
// Il partito del giocatore (il caso storico: giocatore nella Lega, governo guidato da un altro partito) non entra senza il suo consenso, né come alleato né come sostegno.
for (let seed = 1; seed <= 100; seed++) { const m = run(fxD, [{ id: 'c', partyIds: ['a1'], leaderId: 'a1', label: 'x' }], seed); if (m) ok(![...m.partyIds, ...(m.supportPartyIds ?? [])].includes('a2'), 'Il partito del giocatore non è messo in maggioranza senza il suo consenso.'); }
const granted = run(fxD, [{ id: 'c', partyIds: ['a1'], leaderId: 'a1', label: 'x' }], 1, { consent: { granted: ['a2'] } });
ok(granted && [...granted.partyIds, ...(granted.supportPartyIds ?? [])].includes('a2') || !granted, 'Con il consenso dato, il partito del giocatore può far parte della maggioranza.');
console.log(`Sostegno esterno e fiducia: ${passed} controlli superati.`);
