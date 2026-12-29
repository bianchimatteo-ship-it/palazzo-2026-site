// THE WHEEL OF POLITICANDO: the two tables of the prizes, one for the free spin of the day and one for the four spins of the Premium day. The ONLY place where they are written: the Worker draws from here (worker-wheel.js), the page
// shows them as they are (ui/wheel-view.js), the tests add them up. The odds are not on the page of the wheel: they are told where a purchase is confirmed (ui/wheel-odds.js), as both stores ask. Plain data and pure functions, no imports.
//   · only resources of a career, always as a voucher of the Reward Center: no objects, no chests, no products, no modes;
//   · `weight` is in thousandths: the draw is an integer from 0 to 999, the same for every account; each table adds up to exactly 1000 (100 %);
//   · the amounts come from the prizes the game already gives (data/rewards-center.js): the daily prize is 500 € or +4 points, a rewarded video 1.000 € or 1.200 € of treasury or +4. One free spin is worth on average
//     about 330 € and 1,2 points, less than the daily prize; the whole Premium day (four spins) about 5.200 € and 11 points, less than the smallest pack of funds (6.000 €). Reasoning and expected values: docs/ruota-politicando.md.
//   · version 3: every Premium amount of money is 10 % higher and the middle prize of the two kinds of points goes from +7 to +9 (+9,9 %); the odds and the free table are the ones of version 2. The ids are names, kept as they were
//     (the spins already made are read by their id): the amount is the number beside them.
//   · version 4: in the free table «+2 preparazione» goes from 17 % to 8 %; the 90 thousandths go to the commonest prizes of the other three resources (300 €, 500 €, 750 €, 400 € and 800 € of treasury, +2 capital). The Premium table does not change.
export const WHEEL_VERSION = 4;
export const WHEEL_TOTAL = 1000;
export const PREMIUM_SPINS = 4;
export const WHEEL_PRODUCT = 'politicando_wheel_day';
const prize = (id, type, amount, weight) => Object.freeze({ id, type, amount, weight });
// In the order they stand on the wheel (clockwise from the pointer): fourteen slices, never two of the same kind side by side, the greatest prize far from the smallest. Five levels of funds, three of every other resource.
export const WHEEL = Object.freeze({
  free: Object.freeze([
    prize('f-funds-300', 'funds', 300, 220), prize('f-capital-2', 'capital', 2, 190), prize('f-funds-750', 'funds', 750, 60), prize('f-treasury-800', 'treasury', 800, 50),
    prize('f-prep-4', 'prep', 4, 60), prize('f-funds-2000', 'funds', 2000, 15), prize('f-capital-8', 'capital', 8, 10), prize('f-treasury-2000', 'treasury', 2000, 10),
    prize('f-funds-5000', 'funds', 5000, 5), prize('f-prep-8', 'prep', 8, 10), prize('f-capital-4', 'capital', 4, 60), prize('f-funds-500', 'funds', 500, 100),
    prize('f-treasury-400', 'treasury', 400, 130), prize('f-prep-2', 'prep', 2, 80)
  ]),
  premium: Object.freeze([
    prize('p-funds-1000', 'funds', 1100, 170), prize('p-capital-4', 'capital', 4, 150), prize('p-funds-3000', 'funds', 3300, 70), prize('p-treasury-2500', 'treasury', 2750, 50),
    prize('p-prep-7', 'prep', 9, 60), prize('p-funds-6000', 'funds', 6600, 25), prize('p-capital-12', 'capital', 12, 16), prize('p-treasury-5000', 'treasury', 5500, 20),
    prize('p-funds-15000', 'funds', 16500, 8), prize('p-prep-12', 'prep', 12, 16), prize('p-capital-7', 'capital', 9, 60), prize('p-funds-1500', 'funds', 1650, 90),
    prize('p-treasury-1500', 'treasury', 1650, 115), prize('p-prep-4', 'prep', 4, 150)
  ])
});
// THE CAMPAIGN OF THE UPDATE: two extra spins, once for each account, on the day the account first meets it. The id is the campaign: a new update has a new id, an id already used is never used again. The extra spins turn the free wheel
// (same table, same odds) but are counted apart: they are not the free spin of the day, not the Premium ones, and no video doubles them.
export const CAMPAIGN = Object.freeze({ id: 'aggiornamento-2026-12-v1', spins: 2 });
export const wheelOf = kind => WHEEL[kind === 'bonus' ? 'free' : kind] ?? null;
export const wheelFace = kind => (kind === 'bonus' ? 'free' : kind);   // which of the two wheels a spin turns
export const percentOf = item => item.weight / WHEEL_TOTAL * 100;
// `random(n)`: an integer from 0 to n - 1, given by the Worker (a secure generator).
export function drawPrize(kind, random) {
  let at = random(WHEEL_TOTAL);
  for (const [index, item] of wheelOf(kind).entries()) { if (at < item.weight) return { ...item, index }; at -= item.weight; }
  throw new Error('wheel-table');
}
// What a spin gives on average, for each resource.
export function expectedOf(kind) { const out = { funds: 0, treasury: 0, capital: 0, prep: 0 }; for (const item of WHEEL[kind]) out[item.type] += item.amount * item.weight / WHEEL_TOTAL; return out; }
// The voucher of a prize: a career without a party takes the same value of the treasury on the personal account, as with the daily prize.
export const wheelPayload = item => (item.type === 'treasury' ? { options: [{ type: 'treasury', amount: item.amount }, { type: 'funds', amount: item.amount }], alternative: true } : { options: [{ type: item.type, amount: item.amount }] });

// ---------- the day, in Italy ----------
const ROME = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const romeParts = ms => Object.fromEntries(ROME.formatToParts(new Date(ms)).map(part => [part.type, part.value]));
export const wheelDay = (now = Date.now()) => { const p = romeParts(now); return `${p.year}-${p.month}-${p.day}`; };
// The instant of the next midnight in Italy: 23 or 25 hours after the last one on the two days the clock changes.
export function nextMidnight(now = Date.now()) {
  const [y, m, d] = wheelDay(now).split('-').map(Number), utc = Date.UTC(y, m - 1, d + 1);
  for (const hours of [1, 2]) { const at = utc - hours * 3_600_000, p = romeParts(at); if (p.hour === '00' && p.minute === '00' && at > now) return at; }
  return utc - 3_600_000;
}
