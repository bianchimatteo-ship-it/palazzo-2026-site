// THE CHESTS («casse»): what each one holds, with its real odds, and when it is given. No imports: the game shows this very table before the opening and the Worker draws from it (worker-chests.js). A chest is
// earned — five daily prizes in a week, five levels of the Pass, the season ranking — or bought one at a time once the sale is authorised (CHEST_PRODUCTS of data/billing-catalog.js); what is inside never reaches a Multiplayer match.
//   argento    a fixed voucher and ONE more prize drawn by the Worker from POOL, with the odds written there
//   tricolore  exactly three objects, no draw: the contents are known before the opening. With an `edition` they come from that collection (COLLECTIONS); without (the ranking), one object for each of three shelves (the first not owned)
//   presidenziale  the three pieces of the collection «Palazzo», always the same: a whole outfit, an animated frame, an animated room
// An object already owned is never given twice and never lost: in its place comes the voucher of COMPENSATION, said before the opening and shown in the result.
export const CHEST_KINDS = Object.freeze({
  argento: Object.freeze({ id: 'argento', name: 'Cassa Argento', rarity: 'raro', text: 'Un buono di fondi garantito e un secondo premio estratto dal servizio.' }),
  tricolore: Object.freeze({ id: 'tricolore', name: 'Cassa Tricolore', rarity: 'prestigioso', text: 'Tre oggetti importanti, tutti garantiti e già decisi: nessuna estrazione.' }),
  presidenziale: Object.freeze({ id: 'presidenziale', name: 'Cassa Presidenziale', rarity: 'esclusivo', text: 'Un abito completo, una cornice animata e un ambiente animato: sempre questi tre, senza estrazione.' })
});
export const RARITY = Object.freeze({ comune: 'Comune', raro: 'Raro', prestigioso: 'Prestigioso', esclusivo: 'Esclusivo' });
const V = (type, amount, rarity = 'comune') => Object.freeze({ kind: 'buono', type, amount, rarity });
export const SILVER_FIXED = V('funds', 1500);
// Weights out of 100. «oggetto»: one of SILVER_ITEMS the account does not own yet, all with the same chance; when it owns them all, the compensation.
export const SILVER_ITEMS = Object.freeze(['frame-argento', 'card-marmo', 'badge-argento']);
export const POOL = Object.freeze([
  Object.freeze({ weight: 30, prize: V('capital', 6) }), Object.freeze({ weight: 30, prize: V('prep', 6) }), Object.freeze({ weight: 20, prize: V('treasury', 1500) }), Object.freeze({ weight: 20, prize: Object.freeze({ kind: 'oggetto', rarity: 'raro' }) })
]);
export const COMPENSATION = Object.freeze({ argento: V('funds', 2000, 'raro'), tricolore: V('funds', 2500, 'prestigioso'), presidenziale: V('funds', 4000, 'esclusivo') });
export const HONOURS = Object.freeze(['avatar-accessory-collare-onore', 'avatar-headwear-basco-istituzionale', 'avatar-wrist-cronografo-aula']);
export const SHELVES = Object.freeze([HONOURS, Object.freeze(['frame-tricolore', 'room-loggia', 'card-notte-repubblica']), Object.freeze(['win-frecce', 'badge-coccarda', 'title-alfiere'])]);
// THE COLLECTIONS: a chest with an edition gives three pieces of ONE collection, in this order, the first three the account does not own. A piece can be a whole outfit (`SETS`: the jacket brings its trousers and its shoes).
//   onori      level 28 of the Pass, and the first shelf of the ranking     picchetto  level 24 of the Pass, nowhere else
//   bandiera   the Tricolore of the shop: six pieces, two chests to have them all (they are also the second and third shelf of the ranking)     palazzo    the Presidenziale, nowhere else
export const COLLECTIONS = Object.freeze({
  onori: Object.freeze({ name: 'Onori', items: HONOURS }),
  picchetto: Object.freeze({ name: 'Picchetto d’onore', items: Object.freeze(['frame-cordone', 'room-cortile-onore', 'intro-picchetto']) }),
  bandiera: Object.freeze({ name: 'Bandiera', items: Object.freeze(['frame-tricolore', 'win-frecce', 'room-loggia', 'badge-coccarda', 'card-notte-repubblica', 'title-alfiere']) }),
  palazzo: Object.freeze({ name: 'Palazzo', items: Object.freeze(['avatar-outfit-gran-gala', 'frame-alta-carica', 'room-salone-specchi']) })
});
export const SETS = Object.freeze({ 'avatar-outfit-gran-gala': Object.freeze(['avatar-trousers-gran-gala', 'avatar-shoes-gran-gala']) });
export const PIECES = 3;
export const CHEST_ITEMS = Object.freeze([...new Set([...SILVER_ITEMS, ...SHELVES.flat(), ...Object.values(COLLECTIONS).flatMap(c => c.items), ...Object.values(SETS).flat()])]);
// What a voucher of a chest becomes in the Reward Center: a party without a treasury takes the same value as personal funds, a resource already full stays in the deposit until there is room.
export const voucherPayload = prize => ({ options: prize.type === 'treasury' ? [{ type: 'treasury', amount: prize.amount }, { type: 'funds', amount: prize.amount }] : [{ type: prize.type, amount: prize.amount }], ...(prize.type === 'treasury' ? { alternative: true } : {}) });

// ---------- the weekly chest ----------
// One silver chest for each calendar week (Europe/Rome, Monday to Sunday) with five daily prizes out of seven: any five, never in a row. The daily rotation and its amounts stay as they are.
export const WEEK_NEED = 5, WEEK_FROM = '2026-12-21';   // the Monday the rule begins: the weeks before it are not counted
const DAY = 86_400_000;
export const mondayOf = day => { const at = Date.parse(`${day}T12:00:00Z`); return new Date(at - ((new Date(at).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10); };
export const plusDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

// ---------- the draw (the Worker passes a secure generator; the test a counted one) ----------
// `random(n)` → an integer from 0 to n - 1, all equally likely. `owned`: a Set of the ids of the account. Returns the prizes, each { kind: 'buono' | 'oggetto', … , compensation? }.
const LEVEL = Object.freeze({ argento: 'raro', tricolore: 'prestigioso', presidenziale: 'esclusivo' });
const object = (id, chest) => ({ kind: 'oggetto', id, rarity: LEVEL[chest], ...(SETS[id] ? { with: [...SETS[id]] } : {}) });
const instead = (chest, id = null) => ({ ...COMPENSATION[chest], ...(id ? { instead: id } : {}), compensation: true });
export function contentsOf(chest, { owned = new Set(), random, edition = null }) {
  if (chest === 'argento') {
    let roll = random(100), prize = POOL.at(-1).prize;
    for (const row of POOL) { if (roll < row.weight) { prize = row.prize; break; } roll -= row.weight; }
    if (prize.kind === 'buono') return [{ ...SILVER_FIXED }, { ...prize }];
    const free = SILVER_ITEMS.filter(id => !owned.has(id));
    return [{ ...SILVER_FIXED }, free.length ? object(free[random(free.length)], chest) : instead(chest)];
  }
  const collection = COLLECTIONS[chest === 'presidenziale' ? 'palazzo' : edition]?.items;
  if (collection?.length === PIECES) return collection.map(id => (owned.has(id) ? instead(chest, id) : object(id, chest)));
  if (collection) { const free = collection.filter(id => !owned.has(id)).slice(0, PIECES), had = collection.filter(id => owned.has(id)); return Array.from({ length: PIECES }, (_, k) => (free[k] ? object(free[k], chest) : instead(chest, had[k] ?? null))); }
  return SHELVES.map(shelf => { const id = shelf.find(item => !owned.has(item)); return id ? object(id, chest) : instead(chest, shelf.at(-1)); });
}
// What is written before the opening: the certain part and, for a draw, every outcome with its odds. For the objects of the ranking the shelves are shown with what this account would receive now.
export function promiseOf(chest, { owned = new Set(), edition = null } = {}) {
  if (chest !== 'argento') return { certain: contentsOf(chest, { owned, edition, random: () => 0 }), odds: [] };
  return { certain: [{ ...SILVER_FIXED }], odds: POOL.map(row => ({ percent: row.weight, prize: row.prize, left: row.prize.kind === 'oggetto' ? SILVER_ITEMS.filter(id => !owned.has(id)) : null })) };
}
export const CHEST_SOURCES = Object.freeze({ settimana: 'Settimana di premi', pass: 'Politicando Pass', classifica: 'Classifica di stagione', negozio: 'Negozio', prova: 'Acquisto di prova', qa: 'Account di prova' });

// ---------- the prizes of the season ranking (positions one to ten) ----------
// The amounts decided by the owner (second and third corrected on 23/12/2026, so that a better place always gives more funds on average): on TEST, not yet approved for production (docs/qa/master-upgrade-2026-12.md, ZIP55). Vouchers for ONE career each, chests and objects for the account.
export const CHAMPION_ITEMS = Object.freeze(['frame-primato', 'title-primato']);
const band = (from, to, chest, count, funds, items = []) => Object.freeze({ from, to, chest, count, funds, items: Object.freeze(items) });
export const SEASON_PRIZES = Object.freeze([band(1, 1, 'tricolore', 3, 10_000, CHAMPION_ITEMS), band(2, 2, 'tricolore', 2, 9250), band(3, 3, 'tricolore', 1, 8500), band(4, 7, 'argento', 2, 5000), band(8, 10, 'argento', 1, 3500)]);
export const seasonPrizeOf = position => SEASON_PRIZES.find(row => position >= row.from && position <= row.to) ?? null;

// THE MONEY of the ranking, for a place: the voucher given directly, what its chests always hold, and what they could still give at most. A Tricolore holds THREE objects and each one already owned gives its own compensation, so three
// for each chest, not one. `most` is the theoretical ceiling (an account that owns every object already); `likely` the average for that same account.
const drawn = prize => (prize.kind === 'oggetto' ? COMPENSATION.argento.amount : ['funds', 'treasury'].includes(prize.type) ? prize.amount : 0);
export const CHEST_FUNDS = Object.freeze({
  argento: Object.freeze({ certain: SILVER_FIXED.amount, compensation: Math.max(...POOL.map(row => drawn(row.prize))), average: POOL.reduce((sum, row) => sum + row.weight / 100 * drawn(row.prize), 0) }),
  tricolore: Object.freeze({ certain: 0, compensation: PIECES * COMPENSATION.tricolore.amount, average: PIECES * COMPENSATION.tricolore.amount })
});
export const seasonFunds = row => { const each = CHEST_FUNDS[row.chest]; return { direct: row.funds, certain: row.count * each.certain, compensation: row.count * each.compensation, least: row.funds + row.count * each.certain, likely: row.funds + row.count * (each.certain + each.average), most: row.funds + row.count * (each.certain + each.compensation) }; };
