// THE CHESTS («casse»): what each one holds and when it is given. No imports: the game says what is inside before the opening from this very table, and the Worker gives it (worker-chests.js). HOW LIKELY each prize is is not here and never
// reaches the game: the draw is in worker-chest-odds.js, which only the Worker has. A chest is earned — five daily prizes in a week, five levels of the Pass, the season ranking — or bought one at a time once the sale is authorised
// (CHEST_PRODUCTS of data/billing-catalog.js); what is inside never reaches a Multiplayer match.
//   argento        5.000 € of personal funds and TWO more prizes. While a Silver object is missing the first of the two is always one of those missing; the second is a resource or another missing object
//   tricolore      three resources, always, each in a declared range (TRICOLORE), and one object of the collection «Bandiera»
//   presidenziale  four resources, always, each in a declared range (PRESIDENTIAL: its lowest value is above the highest of the Tricolore), and TWO different objects of the collection «Colle» (five objects, every pair equally likely). With one missing: that one and a
//                  resource; with none missing: two resources (PRESIDENTIAL_INSTEAD). Until 26/12/2026 it held the four pieces of «Palazzo»: who has them keeps them. The outfit «Gran Gala del Palazzo» is back since
//                  29/12/2026, inside «Colle»; no chest gives the other three pieces (RETIRED_ITEMS)
// The two Tricolori of the Pass have an `edition` and hold the three objects declared by their level: nothing is drawn.
// ONE RULE FOR ALL: an object already owned is out of the draw. While the collection misses something the chest gives something missing; when it is complete it gives no more objects, and in their place a resource (ALTERNATIVE), said before the
// opening. A whole outfit is owned piece by piece: who has only its trousers receives the jacket and the shoes.
export const CHEST_KINDS = Object.freeze({
  argento: Object.freeze({ id: 'argento', name: 'Cassa Argento', rarity: 'raro', text: 'Fondi garantiti e altri due premi. Finché ti manca un oggetto Argento, uno dei due è sempre un oggetto che non hai.' }),
  tricolore: Object.freeze({ id: 'tricolore', name: 'Cassa Tricolore', rarity: 'prestigioso', text: 'Tre risorse garantite, ognuna in un intervallo dichiarato, e un oggetto della collezione «Bandiera» che non hai ancora.' }),
  presidenziale: Object.freeze({ id: 'presidenziale', name: 'Cassa Presidenziale', rarity: 'esclusivo', text: 'La cassa più ricca: quattro grandi risorse per la carriera e due oggetti diversi della collezione «Colle» che non hai ancora.' })
});
export const RARITY = Object.freeze({ comune: 'Comune', raro: 'Raro', prestigioso: 'Prestigioso', esclusivo: 'Esclusivo' });
const V = (type, amount, rarity = 'comune') => Object.freeze({ kind: 'buono', type, amount, rarity }), range = (type, min, max, step = 1) => Object.freeze({ kind: 'buono', type, min, max, step, rarity: 'prestigioso' });
export const SILVER_FIXED = V('funds', 5000);
export const SILVER_ITEMS = Object.freeze(['frame-argento', 'card-marmo', 'badge-argento', 'card-filigrana', 'intro-argento', 'win-argento']);
// The resources that the third prize of the Argento can be; it can also be a second Silver object, while two are missing.
export const THIRD = Object.freeze([V('capital', 12), V('prep', 12), V('treasury', 5000)]);
// The three resources of the Tricolore (every whole value of the range has the same chance; the funds go by 500). Where the numbers come from: docs/qa/casse-negozio.md — capital decided by the owner; preparation a fifth lower, because in
// play it grows at half the pace; funds high enough for ONE Tricolore to be worth more than TWO silver chests, or the third place of the ranking would give less than the fourth.
export const TRICOLORE = Object.freeze([range('capital', 20, 30), range('prep', 15, 25), range('funds', 12_000, 18_000, 500)]);
// The four resources of the Presidenziale (decided by the owner on 27/12/2026): every value of the range has the same chance; the treasury goes by 500 €, the personal funds by 1.000 €.
const top = (type, min, max, step = 1) => Object.freeze({ kind: 'buono', type, min, max, step, rarity: 'esclusivo' });
export const PRESIDENTIAL = Object.freeze([top('capital', 40, 60), top('prep', 30, 50), top('treasury', 15_000, 25_000, 500), top('funds', 30_000, 50_000, 1000)]);
// The objects of the Presidenziale and how many of them, all different, come out of one chest while they are missing.
export const COLLE_ITEMS = Object.freeze(['badge-stella-colle', 'frame-torrino', 'win-luci-colle', 'title-alta-rappresentanza', 'avatar-outfit-gran-gala']), COLLE_EACH = 2;
// The object that closes the Tricolore: three families that alternate, one for each opening. Each family gives its first piece not owned; a family already complete is skipped.
export const BONUS = Object.freeze({
  tricolore: Object.freeze([Object.freeze(['room-loggia', 'card-notte-repubblica']), Object.freeze(['frame-tricolore', 'badge-coccarda']), Object.freeze(['win-frecce', 'title-alfiere'])])
});
// What takes the place of the object once its collection is complete. Raised on 26/12/2026 (they were 2.500, 2.500 and 4.000 €: a chest was worth less exactly to who had opened the most of them); the analysis is in docs/qa/casse-valore-premi.md.
export const ALTERNATIVE = Object.freeze({ argento: V('funds', 4000, 'raro'), tricolore: V('funds', 5000, 'prestigioso'), presidenziale: V('funds', 10_000, 'esclusivo') });
// The two places of the Presidenziale: the first empty one becomes funds, the second (both empty: the collection is complete) political capital, so that nobody receives twice the same thing.
export const PRESIDENTIAL_INSTEAD = Object.freeze([ALTERNATIVE.presidenziale, V('capital', 15, 'esclusivo')]);
// Only for the chests opened before 27/12/2026 and not delivered yet: a piece of «Palazzo» already owned becomes a voucher of its own kind of resource, never four vouchers of funds: the same worth as the third prize of the Argento.
export const PALAZZO_INSTEAD = Object.freeze({ 'avatar-outfit-gran-gala': V('capital', 12, 'esclusivo'), 'frame-alta-carica': V('prep', 12, 'esclusivo'), 'room-salone-feste': V('treasury', 5000, 'esclusivo'), 'card-quirinale': V('funds', 5000, 'esclusivo') });
export const HONOURS = Object.freeze(['avatar-accessory-collare-onore', 'avatar-headwear-basco-istituzionale', 'avatar-wrist-cronografo-aula']);
// THE COLLECTIONS. A piece can be a whole outfit (`SETS`: the jacket brings its trousers and its shoes).
//   onori      level 28 of the Pass     picchetto  level 24 of the Pass     argento, bandiera, colle   the chests above
export const COLLECTIONS = Object.freeze({
  argento: Object.freeze({ name: 'Argento', items: SILVER_ITEMS }),
  onori: Object.freeze({ name: 'Onori', items: HONOURS }),
  picchetto: Object.freeze({ name: 'Picchetto d’onore', items: Object.freeze(['frame-cordone', 'room-cortile-onore', 'intro-picchetto']) }),
  bandiera: Object.freeze({ name: 'Bandiera', items: Object.freeze(BONUS.tricolore.flat()) }),
  colle: Object.freeze({ name: 'Colle', items: COLLE_ITEMS })
});
export const SETS = Object.freeze({ 'avatar-outfit-gran-gala': Object.freeze(['avatar-trousers-gran-gala', 'avatar-shoes-gran-gala']) });
// every id a chest can give, the trousers and the shoes of an outfit included
export const CHEST_ITEMS = Object.freeze([...new Set(Object.values(COLLECTIONS).flatMap(c => c.items.flatMap(id => [id, ...(SETS[id] ?? [])])))]);
// PALAZZO_ITEMS: what the first Presidenziali held. RETIRED_ITEMS: given by a chest once and by none any more: who has it keeps it and wears it, nobody else is shown it.
export const PALAZZO_ITEMS = Object.freeze(['avatar-outfit-gran-gala', 'frame-alta-carica', 'room-salone-feste', 'card-quirinale']);
export const RETIRED_ITEMS = Object.freeze(['room-salone-specchi', ...PALAZZO_ITEMS.filter(id => !COLLE_ITEMS.includes(id))]);
// What a voucher of a chest becomes in the Reward Center: a party without a treasury takes the same value as personal funds, a resource already full stays in the deposit until there is room.
export const voucherPayload = prize => ({ options: prize.type === 'treasury' ? [{ type: 'treasury', amount: prize.amount }, { type: 'funds', amount: prize.amount }] : [{ type: prize.type, amount: prize.amount }], ...(prize.type === 'treasury' ? { alternative: true } : {}) });

// ---------- the weekly chest ----------
// One silver chest for each calendar week (Europe/Rome, Monday to Sunday) with five daily prizes out of seven: any five, never in a row. The daily rotation and its amounts stay as they are.
export const WEEK_NEED = 5, WEEK_FROM = '2026-12-21';   // the Monday the rule begins: the weeks before it are not counted
const DAY = 86_400_000;
export const mondayOf = day => { const at = Date.parse(`${day}T12:00:00Z`); return new Date(at - ((new Date(at).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10); };
export const plusDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

// ---------- what a chest holds for ONE account (`owned`: a Set of the ids it has) ----------
const LEVEL = Object.freeze({ argento: 'raro', tricolore: 'prestigioso', presidenziale: 'esclusivo' });
// Every id that comes with one: the jacket of an outfit brings its trousers and its shoes. Owned means all of them.
export const partsOf = id => [id, ...(SETS[id] ?? [])];
export const isOwned = (id, owned) => partsOf(id).every(part => owned.has(part));
export const lackingOf = (list, owned) => list.filter(id => !isOwned(id, owned));
// The object as it is given: only its parts that are missing (`with`: the ones that come together with the first; `set`: the outfit they belong to).
export function objectOf(id, chest, owned = new Set()) { const [first, ...rest] = partsOf(id).filter(part => !owned.has(part)); return { kind: 'oggetto', id: first ?? id, rarity: LEVEL[chest], ...(rest.length ? { with: rest } : {}), ...(SETS[id] ? { set: id } : {}) }; }
export const givenBy = prize => (prize.kind === 'oggetto' ? [prize.id, ...(prize.with ?? [])] : []);
// The resource in the place of an object: of a piece of «Palazzo» (`id`, old chests only), or of a collection that is complete (`place`: which of the two of the Presidenziale). `compensation` stays the name of the mark in the chests already opened.
export const alternativeOf = (chest, id = null, place = 0) => ({ ...((chest === 'presidenziale' ? PALAZZO_INSTEAD[id] ?? PRESIDENTIAL_INSTEAD[place] : null) ?? ALTERNATIVE[chest]), ...(id ? { instead: id } : {}), compensation: true });
export const PASS_EDITIONS = Object.freeze(['onori', 'picchetto']);
// the objects always inside: the three of a Tricolore of the Pass
export function piecesOf(chest, edition, owned) { const list = chest === 'tricolore' && PASS_EDITIONS.includes(edition) ? COLLECTIONS[edition].items : null; return list ? list.map(id => (isOwned(id, owned) ? alternativeOf(chest, id) : objectOf(id, chest, owned))) : null; }
export const bonusesOf = (chest, owned) => (chest === 'presidenziale' ? lackingOf(COLLE_ITEMS, owned) : (BONUS[chest] ?? []).map(family => lackingOf(family, owned)[0]).filter(Boolean));
// What is said before the opening, for this account now: `certain`, what is always inside (a range when the amount is drawn), and `draws`, one for each prize that is chosen by the service: { id, title, kinds, left } — the kinds of prize it can be
// and the objects it can be. Nothing says which is more likely. `collections`: how many objects are still missing, so that the page can say what this chest will do.
const collectionOf = (id, owned) => { const { name, items } = COLLECTIONS[id]; return { id, name, total: items.length, missing: lackingOf(items, owned) }; };
export function promiseOf(chest, { owned = new Set(), edition = null } = {}) {
  if (chest === 'argento') {
    const left = lackingOf(SILVER_ITEMS, owned);
    return { certain: [{ ...SILVER_FIXED }, ...(left.length ? [] : [alternativeOf(chest)])], collections: [collectionOf('argento', owned)], draws: [
      ...(left.length ? [{ id: 'argento', title: 'Un oggetto Argento che non hai', kinds: ['oggetto'], left }] : []),
      { id: 'altro', title: 'Un altro premio', kinds: [...THIRD.map(prize => prize.type), ...(left.length > 1 ? ['oggetto'] : [])], left: left.length > 1 ? left : [] }] };
  }
  if (chest === 'presidenziale') {
    const left = lackingOf(COLLE_ITEMS, owned), take = Math.min(COLLE_EACH, left.length);
    return { certain: [...PRESIDENTIAL.map(prize => ({ ...prize })), ...Array.from({ length: COLLE_EACH - take }, (_, place) => alternativeOf(chest, null, place))], collections: [collectionOf('colle', owned)], draws: take ? [{ id: 'colle', title: take > 1 ? 'Due oggetti «Colle» che non hai' : 'L’ultimo oggetto «Colle» che ti manca', kinds: ['oggetto'], left, take }] : [] };
  }
  const pieces = piecesOf(chest, edition, owned); if (pieces) return { certain: pieces, collections: [collectionOf(edition, owned)], draws: [] };
  const can = bonusesOf(chest, owned);
  return { certain: [...TRICOLORE.map(prize => ({ ...prize })), ...(can.length ? [] : [{ ...alternativeOf(chest), bonus: true }])], collections: [collectionOf('bandiera', owned)], draws: can.length ? [{ id: 'bonus', title: 'Un oggetto «Bandiera» che non hai', kinds: ['oggetto'], left: can }] : [] };
}
// Every object this chest can still give to this account (none: only resources would come out).
export const newItemsOf = promise => [...promise.certain.flatMap(givenBy), ...promise.draws.flatMap(draw => draw.left)];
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

// THE MONEY of the ranking, for a place: the voucher given directly and what its chests add. `least` counts only what is always there (the lowest value of a range), `most` the highest amount that can come out, for who already owns every object
// (the averages, which need the draw, are in scripts/sim-pass.mjs).
const T_FUNDS = TRICOLORE.find(prize => prize.type === 'funds'), T_TREASURY = THIRD.find(prize => prize.type === 'treasury');
export const CHEST_FUNDS = Object.freeze({
  argento: Object.freeze({ least: SILVER_FIXED.amount, most: SILVER_FIXED.amount + ALTERNATIVE.argento.amount + T_TREASURY.amount }),
  tricolore: Object.freeze({ least: T_FUNDS.min, most: T_FUNDS.max + ALTERNATIVE.tricolore.amount })
});
export const seasonFunds = row => ({ direct: row.funds, ...Object.fromEntries(['least', 'most'].map(key => [key, row.funds + row.count * CHEST_FUNDS[row.chest][key]])) });
