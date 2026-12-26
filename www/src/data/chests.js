// THE CHESTS («casse»): what each one holds, with its real odds, and when it is given. No imports: the game shows this very table before the opening and the Worker draws from it (worker-chests.js). A chest is
// earned — five daily prizes in a week, five levels of the Pass, the season ranking — or bought one at a time once the sale is authorised (CHEST_PRODUCTS of data/billing-catalog.js); what is inside never reaches a Multiplayer match.
//   argento        5.000 € of personal funds and TWO more prizes. While a Silver object is missing the first of the two is always one of those missing (same chance for each); the second is drawn with the weights of POOL
//   tricolore      three resources, always, each in a declared range (TRICOLORE), and at most ONE bonus of the collection «Bandiera»
//   presidenziale  the four pieces of the collection «Palazzo» AND four resources, always (PRESIDENTIAL_FIXED: each more than the Tricolore can give), and at most ONE bonus of the collection «Colle»
// The two Tricolori of the Pass have an `edition` and hold the three objects declared by their level, as before: no draw and no bonus.
// An object already owned is never given twice and never lost: in its place comes the voucher of COMPENSATION, said before the opening and shown in the result.
export const CHEST_KINDS = Object.freeze({
  argento: Object.freeze({ id: 'argento', name: 'Cassa Argento', rarity: 'raro', text: 'Fondi garantiti e altri due premi. Finché ti manca un oggetto Argento, uno dei due è sempre un oggetto che non hai.' }),
  tricolore: Object.freeze({ id: 'tricolore', name: 'Cassa Tricolore', rarity: 'prestigioso', text: 'Tre risorse garantite, ognuna in un intervallo dichiarato, e la possibilità di un oggetto bonus della collezione «Bandiera».' }),
  presidenziale: Object.freeze({ id: 'presidenziale', name: 'Cassa Presidenziale', rarity: 'esclusivo', text: 'La cassa più ricca: quattro oggetti esclusivi, quattro risorse per la carriera e la possibilità di un oggetto bonus.' })
});
export const RARITY = Object.freeze({ comune: 'Comune', raro: 'Raro', prestigioso: 'Prestigioso', esclusivo: 'Esclusivo' });
const V = (type, amount, rarity = 'comune') => Object.freeze({ kind: 'buono', type, amount, rarity }), range = (type, min, max, step = 1) => Object.freeze({ kind: 'buono', type, min, max, step, rarity: 'prestigioso' });
export const SILVER_FIXED = V('funds', 5000);
export const SILVER_ITEMS = Object.freeze(['frame-argento', 'card-marmo', 'badge-argento', 'card-filigrana', 'intro-argento', 'win-argento']);
// Weights out of 100 of the second extra prize. «oggetto»: a second Silver object not owned yet; with fewer than two missing its weight is shared among the resources (poolOf).
export const POOL = Object.freeze([
  Object.freeze({ weight: 28, prize: V('capital', 12) }), Object.freeze({ weight: 28, prize: V('prep', 12) }), Object.freeze({ weight: 24, prize: V('treasury', 5000) }), Object.freeze({ weight: 20, prize: Object.freeze({ kind: 'oggetto', rarity: 'raro' }) })
]);
const RESOURCES_ONLY = Object.freeze([35, 35, 30].map((weight, k) => Object.freeze({ weight, prize: POOL[k].prize })));
// The three resources of the Tricolore (every whole value of the range has the same chance; the funds go by 500). Where the numbers come from: docs/qa/casse-negozio.md — capital decided by the owner; preparation a fifth lower, because in
// play it grows at half the pace; funds high enough for ONE Tricolore to be worth more than TWO silver chests, or the third place of the ranking would give less than the fourth.
export const TRICOLORE = Object.freeze([range('capital', 20, 30), range('prep', 15, 25), range('funds', 12_000, 18_000, 500)]);
// The four resources of the Presidenziale, always these: more than the most a Tricolore can hold of each, so that the first chest of the three is the first also for who already owns its objects.
export const PRESIDENTIAL_FIXED = Object.freeze([V('capital', 35, 'esclusivo'), V('prep', 30, 'esclusivo'), V('treasury', 10_000, 'esclusivo'), V('funds', 20_000, 'esclusivo')]);
// The bonus: three families that alternate, at most one for each opening. Each family gives its first piece not owned; a family already complete leaves its share to the others. 75% in all while something is missing.
export const BONUS_CHANCE = 75;
export const BONUS = Object.freeze({
  tricolore: Object.freeze([Object.freeze(['room-loggia', 'card-notte-repubblica']), Object.freeze(['frame-tricolore', 'badge-coccarda']), Object.freeze(['win-frecce', 'title-alfiere'])]),
  presidenziale: Object.freeze([Object.freeze(['badge-stella-colle']), Object.freeze(['win-luci-colle']), Object.freeze(['title-alta-rappresentanza'])])
});
export const COMPENSATION = Object.freeze({ argento: V('funds', 2500, 'raro'), tricolore: V('funds', 2500, 'prestigioso'), presidenziale: V('funds', 4000, 'esclusivo') });
// A piece of «Palazzo» already owned becomes a voucher of its own kind of resource, never four vouchers of funds: the same worth as the prizes left to chance of the Argento (POOL).
export const PALAZZO_INSTEAD = Object.freeze({ 'avatar-outfit-gran-gala': V('capital', 12, 'esclusivo'), 'frame-alta-carica': V('prep', 12, 'esclusivo'), 'room-salone-feste': V('treasury', 5000, 'esclusivo'), 'card-quirinale': V('funds', 5000, 'esclusivo') });
export const compensationOf = (chest, id = null) => (chest === 'presidenziale' ? PALAZZO_INSTEAD[id] : null) ?? COMPENSATION[chest];
export const HONOURS = Object.freeze(['avatar-accessory-collare-onore', 'avatar-headwear-basco-istituzionale', 'avatar-wrist-cronografo-aula']);
// THE COLLECTIONS. A piece can be a whole outfit (`SETS`: the jacket brings its trousers and its shoes).
//   onori      level 28 of the Pass     picchetto  level 24 of the Pass     argento, bandiera, palazzo, colle   the chests above
export const COLLECTIONS = Object.freeze({
  argento: Object.freeze({ name: 'Argento', items: SILVER_ITEMS }),
  onori: Object.freeze({ name: 'Onori', items: HONOURS }),
  picchetto: Object.freeze({ name: 'Picchetto d’onore', items: Object.freeze(['frame-cordone', 'room-cortile-onore', 'intro-picchetto']) }),
  bandiera: Object.freeze({ name: 'Bandiera', items: Object.freeze(BONUS.tricolore.flat()) }),
  palazzo: Object.freeze({ name: 'Palazzo', items: Object.freeze(['avatar-outfit-gran-gala', 'frame-alta-carica', 'room-salone-feste', 'card-quirinale']) }),
  colle: Object.freeze({ name: 'Colle', items: Object.freeze(BONUS.presidenziale.flat()) })
});
export const SETS = Object.freeze({ 'avatar-outfit-gran-gala': Object.freeze(['avatar-trousers-gran-gala', 'avatar-shoes-gran-gala']) });
export const CHEST_ITEMS = Object.freeze([...new Set([...Object.values(COLLECTIONS).flatMap(c => c.items), ...Object.values(SETS).flat()])]);
// Given by a chest once and by none any more: who has it keeps it and wears it, nobody else is shown it.
export const RETIRED_ITEMS = Object.freeze(['room-salone-specchi']);
// What a voucher of a chest becomes in the Reward Center: a party without a treasury takes the same value as personal funds, a resource already full stays in the deposit until there is room.
export const voucherPayload = prize => ({ options: prize.type === 'treasury' ? [{ type: 'treasury', amount: prize.amount }, { type: 'funds', amount: prize.amount }] : [{ type: prize.type, amount: prize.amount }], ...(prize.type === 'treasury' ? { alternative: true } : {}) });

// ---------- the weekly chest ----------
// One silver chest for each calendar week (Europe/Rome, Monday to Sunday) with five daily prizes out of seven: any five, never in a row. The daily rotation and its amounts stay as they are.
export const WEEK_NEED = 5, WEEK_FROM = '2026-12-21';   // the Monday the rule begins: the weeks before it are not counted
const DAY = 86_400_000;
export const mondayOf = day => { const at = Date.parse(`${day}T12:00:00Z`); return new Date(at - ((new Date(at).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10); };
export const plusDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

// ---------- the draw (the Worker passes a secure generator; the test a counted one) ----------
// `random(n)` → an integer from 0 to n - 1, all equally likely. `owned`: a Set of the ids of the account. Returns the prizes, each { kind: 'buono' | 'oggetto', … , compensation?, bonus? }.
const LEVEL = Object.freeze({ argento: 'raro', tricolore: 'prestigioso', presidenziale: 'esclusivo' });
const object = (id, chest) => ({ kind: 'oggetto', id, rarity: LEVEL[chest], ...(SETS[id] ? { with: [...SETS[id]] } : {}) });
const instead = (chest, id = null) => ({ ...compensationOf(chest, id), ...(id ? { instead: id } : {}), compensation: true });
const missing = (list, owned) => list.filter(id => !owned.has(id));
const poolOf = left => (left >= 2 ? POOL : RESOURCES_ONLY);
const pieces = (chest, edition, owned) => { const list = COLLECTIONS[chest === 'presidenziale' ? 'palazzo' : edition]?.items; return list ? list.map(id => (owned.has(id) ? instead(chest, id) : object(id, chest))) : null; };
const PASS_EDITIONS = Object.freeze(['onori', 'picchetto']);
const bonusOf = (chest, edition) => (PASS_EDITIONS.includes(edition) ? null : BONUS[chest] ?? null);
// the bonuses this account can meet now: the first missing piece of each family
const bonuses = (chest, edition, owned) => (bonusOf(chest, edition) ?? []).map(family => missing(family, owned)[0]).filter(Boolean);
const pick = (prize, random) => { if (prize.min === undefined) return { ...prize }; const { min, max, step, ...rest } = prize; return { ...rest, amount: min + step * random((max - min) / step + 1) }; };
export function contentsOf(chest, { owned = new Set(), random, edition = null }) {
  if (chest === 'argento') {
    const left = missing(SILVER_ITEMS, owned), first = left.length ? left.splice(random(left.length), 1)[0] : null; let pool = poolOf(left.length + (first ? 1 : 0)), roll = random(100), prize = pool.at(-1).prize;
    for (const row of pool) { if (roll < row.weight) { prize = row.prize; break; } roll -= row.weight; }
    return [{ ...SILVER_FIXED }, first ? object(first, chest) : instead(chest), prize.kind === 'buono' ? { ...prize } : object(left[random(left.length)], chest)];
  }
  if (PASS_EDITIONS.includes(edition)) return pieces(chest, edition, owned);
  const certain = chest === 'presidenziale' ? [...pieces(chest, edition, owned), ...PRESIDENTIAL_FIXED.map(prize => ({ ...prize }))] : TRICOLORE.map(prize => pick(prize, random)), can = bonuses(chest, edition, owned);
  // one number decides both whether there is a bonus and which: the shares are equal, whatever their number
  const roll = random(100 * Math.max(1, can.length)); if (roll >= BONUS_CHANCE * Math.max(1, can.length)) return certain;
  return [...certain, { ...(can.length ? object(can[Math.floor(roll / BONUS_CHANCE)], chest) : instead(chest)), bonus: true }];
}
// What is written before the opening, for this account now: the certain part (a range when the amount is drawn) and `draws`, one for each prize left to chance: { id, title, odds: [{ percent, prize | null, left }] }. `left`: the objects among
// which that share is divided equally. The percentages are the ones contentsOf uses.
const share = n => Math.round(n * 10) / 10;
export function promiseOf(chest, { owned = new Set(), edition = null } = {}) {
  if (chest === 'argento') {
    const left = missing(SILVER_ITEMS, owned), rows = poolOf(left.length);
    return { certain: [{ ...SILVER_FIXED }], draws: [
      { id: 'argento', title: 'Il secondo premio', odds: [{ percent: 100, prize: left.length ? { kind: 'oggetto', rarity: 'raro' } : instead(chest), left: left.length ? left : null }] },
      { id: 'altro', title: 'Il terzo premio', odds: rows.map(row => ({ percent: row.weight, prize: row.prize, left: row.prize.kind === 'oggetto' ? left : null })) }] };
  }
  if (PASS_EDITIONS.includes(edition)) return { certain: pieces(chest, edition, owned), draws: [] };
  const can = bonuses(chest, edition, owned);
  return { certain: chest === 'presidenziale' ? [...pieces(chest, edition, owned), ...PRESIDENTIAL_FIXED.map(prize => ({ ...prize }))] : TRICOLORE.map(prize => ({ ...prize })), draws: [{ id: 'bonus', title: 'Il premio bonus', odds: [
    ...(can.length ? can.map(id => ({ percent: share(BONUS_CHANCE / can.length), prize: object(id, chest), left: null })) : [{ percent: BONUS_CHANCE, prize: instead(chest), left: null }]), { percent: 100 - BONUS_CHANCE, prize: null, left: null }] }] };
}
// Every object this chest can still give to this account (none: only vouchers would come out).
export const newItemsOf = promise => [...promise.certain.filter(prize => prize.kind === 'oggetto').map(prize => prize.id), ...promise.draws.flatMap(draw => draw.odds.flatMap(row => row.left ?? (row.prize?.kind === 'oggetto' ? [row.prize.id] : [])))];
export const CHEST_SOURCES = Object.freeze({ settimana: 'Settimana di premi', pass: 'Politicando Pass', classifica: 'Classifica di stagione', negozio: 'Negozio', prova: 'Acquisto di prova', qa: 'Account di prova' });

// ---------- the prizes of the season ranking (positions one to ten) ----------
// The amounts decided by the owner (second and third corrected on 23/12/2026, so that a better place always gives more funds on average): on TEST, not yet approved for production (docs/qa/master-upgrade-2026-12.md, ZIP55). Vouchers for ONE career each, chests and objects for the account.
export const CHAMPION_ITEMS = Object.freeze(['frame-primato', 'title-primato']);
const band = (from, to, chest, count, funds, items = []) => Object.freeze({ from, to, chest, count, funds, items: Object.freeze(items) });
export const SEASON_PRIZES = Object.freeze([band(1, 1, 'tricolore', 3, 10_000, CHAMPION_ITEMS), band(2, 2, 'tricolore', 2, 9250), band(3, 3, 'tricolore', 1, 8500), band(4, 7, 'argento', 2, 5000), band(8, 10, 'argento', 1, 3500)]);
export const seasonPrizeOf = position => SEASON_PRIZES.find(row => position >= row.from && position <= row.to) ?? null;

// THE RANKING OF THE CLUBS at the end of a season (worker-mp-club-season.js): what each eligible member of the club receives. Only chests, in the deposit; the table above is for the single players and does not change with it.
const clubBand = (from, to, chest, count) => Object.freeze({ from, to, chest, count });
export const CLUB_PRIZES = Object.freeze([clubBand(1, 1, 'tricolore', 3), clubBand(2, 2, 'tricolore', 2), clubBand(3, 3, 'tricolore', 1), clubBand(4, 6, 'argento', 2), clubBand(7, 10, 'argento', 1)]);
export const clubPrizeOf = position => CLUB_PRIZES.find(row => position >= row.from && position <= row.to) ?? null;

// THE MONEY of the ranking, for a place: the voucher given directly and what its chests add. `least` counts only what is always there (the lowest value of a range), `likely` the average of an account that still has objects to win,
// `full` the average of one that owns them all, `most` the highest amount that can come out.
const money = prize => (prize?.kind === 'buono' && ['funds', 'treasury'].includes(prize.type) ? prize.amount : 0);
const average = rows => rows.reduce((sum, row) => sum + row.weight / 100 * money(row.prize), 0), T_FUNDS = TRICOLORE.find(prize => prize.type === 'funds');
export const CHEST_FUNDS = Object.freeze({
  argento: Object.freeze({ least: SILVER_FIXED.amount, likely: SILVER_FIXED.amount + average(POOL), full: SILVER_FIXED.amount + COMPENSATION.argento.amount + average(RESOURCES_ONLY), most: SILVER_FIXED.amount + COMPENSATION.argento.amount + 5000 }),
  tricolore: Object.freeze({ least: T_FUNDS.min, likely: (T_FUNDS.min + T_FUNDS.max) / 2, full: (T_FUNDS.min + T_FUNDS.max) / 2 + BONUS_CHANCE / 100 * COMPENSATION.tricolore.amount, most: T_FUNDS.max + COMPENSATION.tricolore.amount })
});
export const seasonFunds = row => ({ direct: row.funds, ...Object.fromEntries(['least', 'likely', 'full', 'most'].map(key => [key, row.funds + row.count * CHEST_FUNDS[row.chest][key]])) });
