// THE DRAW OF THE CHESTS. Only the Worker has this file: it is not under src/, so no build of the game carries it, and no answer of the service holds these numbers. What a chest can contain (without any number on how likely it is) is in
// src/data/chests.js, which the game and the Worker both read. Both stores ask that the odds of a random prize are told before it is PAID for: while they are not published the sale of whatever holds a chest stays impossible
// (CHEST_ODDS_PUBLIC in src/data/billing-catalog.js, docs/qa/casse-negozio.md).
//   argento        the certain funds, one of the Silver objects still missing (same chance for each), a third prize with the weights of POOL
//   tricolore      its three resources, each in its range, and one of the bonuses still missing (same chance for each family)
//   presidenziale  its four pieces, its four resources, and one of the bonuses still missing
// While the collection misses something an object always comes out, and it is one the account does not have; once the collection is complete objects are out of the draw for good and the prize is the resource of ALTERNATIVE.
import { SILVER_FIXED, SILVER_ITEMS, THIRD, TRICOLORE, alternativeOf, bonusesOf, lackingOf, objectOf, piecesOf, presidentialFixed, promiseOf } from './src/data/chests.js';

// Weights out of 100 of the third prize of the Argento, in the order of THIRD (capital, preparation, treasury) and then a second Silver object. With fewer than two objects missing that share goes to the resources.
export const POOL = Object.freeze([28, 28, 24, 20]), RESOURCES_ONLY = Object.freeze([35, 35, 30]);
const pick = (prize, random) => { if (prize.min === undefined) return { ...prize }; const { min, max, step, ...rest } = prize; return { ...rest, amount: min + step * random((max - min) / step + 1) }; };
// `random(n)` → an integer from 0 to n - 1, all equally likely. `owned`: a Set of the ids of the account.
export function contentsOf(chest, { owned = new Set(), random, edition = null }) {
  if (chest === 'argento') {
    const left = lackingOf(SILVER_ITEMS, owned), first = left.length ? left.splice(random(left.length), 1)[0] : null, weights = left.length ? POOL : RESOURCES_ONLY; let roll = random(100), at = 0;
    while (at < weights.length - 1 && roll >= weights[at]) { roll -= weights[at]; at++; }
    return [{ ...SILVER_FIXED }, first ? objectOf(first, chest, owned) : alternativeOf(chest), at < THIRD.length ? { ...THIRD[at] } : objectOf(left[random(left.length)], chest, owned)];
  }
  const pieces = piecesOf(chest, edition, owned); if (chest === 'tricolore' && pieces) return pieces;
  const can = bonusesOf(chest, owned), certain = chest === 'presidenziale' ? [...pieces, ...presidentialFixed()] : TRICOLORE.map(prize => pick(prize, random));
  return [...certain, { ...(can.length ? objectOf(can[random(can.length)], chest, owned) : alternativeOf(chest)), bonus: true }];
}
// A drawn object that the account received from somewhere else before the delivery: another one still missing from the same collection takes its place; with nothing missing, the resource that would have been there.
// `taken`: what the account owns and what is already in this chest. A piece that only this chest holds (Palazzo, the collections of the Pass) has no other: its own resource.
export function insteadOf(prize, { chest, taken, random }) {
  const list = chest === 'argento' ? lackingOf(SILVER_ITEMS, taken) : prize.bonus ? bonusesOf(chest, taken) : [], next = list.length ? objectOf(list[random(list.length)], chest, taken) : alternativeOf(chest, prize.bonus || chest === 'argento' ? null : prize.set ?? prize.id);
  return prize.bonus ? { ...next, bonus: true } : next;
}
// The odds in words that a page can write next to a payment: { certain, draws: [{ title, odds: [{ percent, prize | null, left }] }] }, the same numbers contentsOf uses. Answered by the Worker only when CHEST_ODDS_PUBLIC is true (worker-chests.js).
const share = n => Math.round(n * 10) / 10;
export function oddsOf(chest, { owned = new Set(), edition = null } = {}) {
  const { certain, draws } = promiseOf(chest, { owned, edition }), one = draw => draw.left.map(id => ({ percent: share(100 / draw.left.length), prize: objectOf(id, chest, owned), left: null }));
  return { certain, draws: draws.map(draw => ({ title: draw.title, odds: draw.id !== 'altro' ? one(draw) : (draw.left.length ? POOL : RESOURCES_ONLY).map((percent, k) => ({ percent, prize: THIRD[k] ? { ...THIRD[k] } : { kind: 'oggetto', rarity: 'raro' }, left: THIRD[k] ? null : draw.left })) })) };
}
// The personal funds and the treasury of a chest on average (scripts only: the analysis of the economy): with objects still to win, and once every collection is complete.
const T = TRICOLORE.find(prize => prize.type === 'funds'), treasury = weights => weights[2] / 100 * THIRD[2].amount;
export const CHEST_AVERAGE = Object.freeze({
  argento: Object.freeze({ likely: SILVER_FIXED.amount + treasury(POOL), full: SILVER_FIXED.amount + alternativeOf('argento').amount + treasury(RESOURCES_ONLY) }),
  tricolore: Object.freeze({ likely: (T.min + T.max) / 2, full: (T.min + T.max) / 2 + alternativeOf('tricolore').amount })
});
