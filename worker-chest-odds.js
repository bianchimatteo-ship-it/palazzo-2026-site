// THE DRAW OF THE CHESTS. Only the Worker has this file: it is not under src/, so no build of the game carries it. What a chest can contain (without any number on how likely it is) is in src/data/chests.js, which the game and the Worker both read.
// ONE TABLE FOR THE DRAW AND FOR WHAT IS SAID ABOUT IT. `branchesOf` lists every way a chest can go for an account, each with a whole weight; `contentsOf` picks one of them with the secure generator, `oddsOf` adds them up. The odds told before a payment
// cannot be anything else than the ones of the draw. They are told only there (the panel «Informazioni e probabilità», ui/wheel-odds.js), through a quote of the service (worker-chest-quotes.js).
//   argento        the certain funds, one of the Silver objects still missing (same chance for each), a third prize with the weights of POOL
//   tricolore      its three resources, each in its range, and one of the bonuses still missing (same chance for each family)
//   presidenziale  its four resources, each in its range, and two different objects still missing (same chance for every pair)
// While the collection misses something an object always comes out, and it is one the account does not have; once the collection is complete objects are out of the draw for good and the prize is a resource.
import { COLLE_EACH, COLLE_ITEMS, PALAZZO_INSTEAD, PRESIDENTIAL, SILVER_FIXED, SILVER_ITEMS, THIRD, TRICOLORE, alternativeOf, bonusesOf, givenBy, lackingOf, objectOf, partsOf, piecesOf } from './src/data/chests.js';

export const RULES = '2026-12-29';   // changes whenever an amount, a list or a weight changes: a quote made with other rules is no longer valid
// Weights out of 100 of the third prize of the Argento, in the order of THIRD (capital, preparation, treasury) and then a second Silver object. With fewer than two objects missing that share goes to the resources.
export const POOL = Object.freeze([28, 28, 24, 20]), RESOURCES_ONLY = Object.freeze([35, 35, 30]);
const pick = (prize, random) => { if (prize.min === undefined) return { ...prize }; const { min, max, step, ...rest } = prize; return { ...rest, amount: min + step * random((max - min) / step + 1) }; };

// Every outcome: [{ weight, ids: the objects, third: the place in THIRD of the Argento or null }]. The weights are whole numbers.
export function branchesOf(chest, owned) {
  if (chest === 'argento') {
    const left = lackingOf(SILVER_ITEMS, owned), n = left.length;
    if (n < 2) return RESOURCES_ONLY.map((weight, third) => ({ weight, ids: left, third }));
    return left.flatMap(first => [...THIRD.map((_, third) => ({ weight: POOL[third] * (n - 1), ids: [first], third })), ...left.filter(id => id !== first).map(second => ({ weight: POOL[3], ids: [first, second], third: null }))]);
  }
  if (chest === 'presidenziale') {
    const left = lackingOf(COLLE_ITEMS, owned); if (left.length <= COLLE_EACH) return [{ weight: 1, ids: left, third: null }];
    return left.flatMap((a, i) => left.slice(i + 1).map(b => ({ weight: 1, ids: [a, b], third: null })));
  }
  const can = bonusesOf(chest, owned); return can.length ? can.map(id => ({ weight: 1, ids: [id], third: null })) : [{ weight: 1, ids: [], third: null }];
}
const totalOf = branches => branches.reduce((sum, item) => sum + item.weight, 0);
function assemble(chest, branch, owned) {   // the prizes of one outcome, the amounts still as ranges
  const objects = branch.ids.map(id => objectOf(id, chest, owned));
  if (chest === 'argento') return [{ ...SILVER_FIXED }, objects[0] ?? alternativeOf(chest), branch.third == null ? objects[1] : { ...THIRD[branch.third] }];
  if (chest === 'presidenziale') return [...PRESIDENTIAL.map(prize => ({ ...prize })), ...objects, ...Array.from({ length: COLLE_EACH - objects.length }, (_, place) => alternativeOf(chest, null, place))];
  return [...TRICOLORE.map(prize => ({ ...prize })), { ...(objects[0] ?? alternativeOf(chest)), bonus: true }];
}
// `random(n)` → an integer from 0 to n - 1, all equally likely. `owned`: a Set of the ids of the account.
export function contentsOf(chest, { owned = new Set(), random, edition = null }) {
  const pieces = piecesOf(chest, edition, owned); if (pieces) return pieces;
  const branches = branchesOf(chest, owned); let roll = random(totalOf(branches)), at = 0;
  while (roll >= branches[at].weight) roll -= branches[at++].weight;
  return assemble(chest, branches[at], owned).map(prize => pick(prize, random));
}
// A drawn object that the account received from somewhere else before the delivery: another one still missing from the same collection takes its place; with nothing missing, the resource that would have been there.
// `taken`: what the account owns and what is already in this chest. A piece that only this chest holds (the collections of the Pass, the old «Palazzo») has no other: its own resource. `place`: how many resources of that kind the chest already has.
export function insteadOf(prize, { chest, taken, random, place = 0 }) {
  const piece = prize.set ?? prize.id, only = chest === 'presidenziale' ? Boolean(PALAZZO_INSTEAD[piece]) && !COLLE_ITEMS.includes(piece) : chest === 'tricolore' && !prize.bonus;
  const list = only ? [] : chest === 'argento' ? lackingOf(SILVER_ITEMS, taken) : bonusesOf(chest, taken), next = list.length ? objectOf(list[random(list.length)], chest, taken) : alternativeOf(chest, only ? piece : null, Math.min(place, 1));
  return prize.bonus ? { ...next, bonus: true } : next;
}

// ---------- the odds ----------
// What this account has as its chances, for the panel before a payment: { certain: the prizes always inside (a range keeps min, max, step: every value has the same chance), objects: [{ percent, prize }] the chance that THIS object is in the chest,
// count: [{ percent, n }] how many objects, others: [{ percent, prize }] the resources that may or may not be there }. `ahead`: how many chests of the same kind, already of the account and still closed, were drawn before this one: what is in them is not
// known to the player, so their outcomes are followed one after the other and weighed (exact, no sampling).
const share = part => Math.round(part * 1000) / 10;
export function oddsOf(chest, { owned = new Set(), edition = null, ahead = 0 } = {}) {
  const pieces = piecesOf(chest, edition, owned); if (pieces) return { certain: pieces, objects: [], count: [], others: [] };
  const list = [...new Set(branchesOf(chest, new Set()).flatMap(item => item.ids))], all = chest === 'tricolore' ? [...new Set([...list, ...bonusesOf(chest, new Set(list))])] : list;
  let states = new Map([['', { p: 1, extra: [] }]]);
  for (let k = 0; k < Math.min(ahead, all.length + 1); k++) {
    const next = new Map();
    for (const { p, extra } of states.values()) { const branches = branchesOf(chest, new Set([...owned, ...extra])), total = totalOf(branches); for (const item of branches) { const more = [...extra, ...item.ids.flatMap(partsOf)].sort(), key = more.join('|'), seen = next.get(key); if (seen) seen.p += p * item.weight / total; else next.set(key, { p: p * item.weight / total, extra: more }); } }
    states = next;
  }
  const objects = new Map(), others = new Map(), count = new Map(), add = (map, key, p, prize) => map.set(key, { p: (map.get(key)?.p ?? 0) + p, prize });
  for (const { p, extra } of states.values()) {
    const has = new Set([...owned, ...extra]), branches = branchesOf(chest, has), total = totalOf(branches);
    for (const item of branches) { const q = p * item.weight / total, prizes = assemble(chest, item, has); add(count, item.ids.length, q, item.ids.length); for (const prize of prizes) { if (prize.kind === 'oggetto') for (const id of givenBy(prize).slice(0, 1)) add(objects, id, q, { ...prize, bonus: undefined }); else add(others, JSON.stringify(prize), q, prize); } }
  }
  const rows = map => [...map.values()].map(({ p, prize }) => ({ percent: share(p), prize })), sure = row => row.percent >= 100;
  const rest = rows(others); return { certain: rest.filter(sure).map(row => row.prize), objects: rows(objects), count: [...count.values()].map(({ p, prize }) => ({ percent: share(p), n: prize })).sort((a, b) => a.n - b.n), others: rest.filter(row => !sure(row)) };
}
// The personal funds and the treasury of a chest on average (scripts only: the analysis of the economy): with objects still to win, and once every collection is complete.
const T = TRICOLORE.find(prize => prize.type === 'funds'), P = PRESIDENTIAL.filter(prize => ['funds', 'treasury'].includes(prize.type)).reduce((sum, prize) => sum + (prize.min + prize.max) / 2, 0), treasury = weights => weights[2] / 100 * THIRD[2].amount;
export const CHEST_AVERAGE = Object.freeze({
  argento: Object.freeze({ likely: SILVER_FIXED.amount + treasury(POOL), full: SILVER_FIXED.amount + alternativeOf('argento').amount + treasury(RESOURCES_ONLY) }),
  tricolore: Object.freeze({ likely: (T.min + T.max) / 2, full: (T.min + T.max) / 2 + alternativeOf('tricolore').amount }),
  presidenziale: Object.freeze({ likely: P, full: P + alternativeOf('presidenziale').amount })
});
