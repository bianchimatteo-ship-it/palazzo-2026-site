// The credit of a rewarded video of personal funds (ui/funds-ad.js), loaded on demand by store.claimFundsAdReward: 1.000 € through book() of the finance engine (the personal funds of the career,
// category «ricompense», with its entry in the books; never the treasury of the party), once for each completion id: the save of the career and the journal of the device both remember it (a reopened app, a restored save or a repeated callback never pay it twice). Returns the entry, or null.
import { AD_FUNDS, AD_TREASURY, AD_PREP } from '../data/simulation/funds-ad-rules.js?v=20261224-13';
import { book } from './finance-engine.js?v=20261224-13';
import { treasuryBook } from './organization-engine.js?v=20261224-13';
import { normalizeRewards } from './rewards-engine.js?v=20261224-13';
import { REWARD_HISTORY_SIZE } from '../data/simulation/reward-rules.js?v=20261224-13';
import { rewardsJournal } from '../data/repositories/rewards-journal.js?v=20261224-13';

export function creditFundsAd(game, { id, at = new Date().toISOString(), date = null }, journal = rewardsJournal) {
  game.rewards = normalizeRewards(game.rewards);
  if (!id || game.rewards.funds.includes(id) || game.rewards.ads.includes(id) || journal.adSeen(id)) return null;   // one claim for each id, whatever its reward
  const amount = book(game, AD_FUNDS.amount, AD_FUNDS.category, AD_FUNDS.label, date ?? at.slice(0, 10));
  game.rewards.funds = [...game.rewards.funds, id].slice(-AD_FUNDS.keep);
  journal.adRemember(id, at);
  const entry = { id, kind: 'video-fondi', at, requested: AD_FUNDS.amount, amount, resource: 'Fondi personali' };
  if (!game.rewards.history.some(item => item.id === entry.id)) game.rewards.history = [entry, ...game.rewards.history].slice(0, REWARD_HISTORY_SIZE);
  return entry;
}

// The credit of funds BOUGHT in the shop (data/billing-catalog.js, confirmed by the Worker's ledger): the amount of the pack through book() (the personal funds of the career, category «ricompense», with its entry in the
// books; never the treasury of the party, from which the player can transfer as usual), once for each ledger id. The id is kept in the save (game.rewards.purchases) and in the journal of the device. `force`
// ignores the journal of the device (a restored save of the career that does not hold the id: the Worker says the credit was delivered there). Returns the entry, or null (invalid, or already credited).
export function creditFundsPurchase(game, { id, amount, at = new Date().toISOString(), date = null }, journal = rewardsJournal, { force = false } = {}) {
  game.rewards = normalizeRewards(game.rewards);
  if (!/^iap-funds-[0-9a-f]{16,128}$/.test(String(id)) || !Number.isSafeInteger(amount) || amount <= 0 || amount > 1_000_000) return null;
  if (game.rewards.purchases.includes(id) || (!force && journal.adSeen(id))) return null;
  const booked = book(game, amount, 'ricompense', 'Acquisto: fondi personali', date ?? at.slice(0, 10));
  game.rewards.purchases = [...game.rewards.purchases, id].slice(-1000);
  journal.adRemember(id, at);
  return { id, kind: 'acquisto-fondi', at, requested: amount, amount: booked, resource: 'Fondi personali' };
}

// A VOUCHER of the Reward Center (data/rewards-center.js): the Worker fixed it to THIS career and to one resource; here it is applied once (the id stays in the save). Funds and treasury go through the same books as every
// other income, capital and preparation through the same limit (100). Returns the entry with what was really received, or null (already applied, not a voucher, a treasury that is not there any more).
export function creditVoucher(game, { id, type, amount, source = null, at = new Date().toISOString(), date = null }) {
  game.rewards = normalizeRewards(game.rewards);
  if (!/^(rc|iap-funds)-[0-9a-f]{16,128}$/.test(String(id)) || !Number.isSafeInteger(amount) || amount <= 0 || amount > 1_000_000) return null;
  if (game.rewards.vouchers.includes(id) || game.rewards.purchases.includes(id)) return null;
  let received = 0, resource = null;
  if (type === 'funds') { received = book(game, amount, 'ricompense', 'Deposito premi', date ?? at.slice(0, 10)); resource = 'Fondi personali'; }
  else if (type === 'treasury') { const org = game.party?.org; if (!org) return null; const before = org.treasury.balance; treasuryBook(org, amount, 'ricompense', 'Deposito premi'); received = org.treasury.balance - before; resource = 'Tesoreria del partito'; }
  else if (type === 'capital') { const before = game.resources.politicalCapital ?? 0; game.resources.politicalCapital = Math.max(0, Math.min(100, before + amount)); received = game.resources.politicalCapital - before; resource = 'Capitale politico'; }
  else if (type === 'prep') { const before = game.prep ?? 0; game.prep = Math.max(0, Math.min(100, before + amount)); received = game.prep - before; resource = 'Preparazione elettorale'; }
  else return null;
  game.rewards.vouchers = [...game.rewards.vouchers, id].slice(-2000);
  return pushEntry(game, { id, kind: 'deposito', at, requested: amount, amount: received, resource, ...(source ? { reward: source } : {}) });
}

// The rewarded video of the PARTY TREASURY and of ELECTORAL PREPARATION (same video, same completion ids: one claim for each id whatever its reward). The treasury goes through treasuryBook() of the organization (the
// party's own money, with its entry in the register), never to the personal funds; the preparation through the same clamp as every other source (game.prep, 0–100). Each completion is one entry of the rewards history.
const taken = (game, id, journal) => !id || game.rewards.funds.includes(id) || game.rewards.ads.includes(id) || (game.rewards.extra ?? []).includes(id) || journal.adSeen(id);
const keepId = (game, id, journal, at, keep) => { game.rewards.extra = [...(game.rewards.extra ?? []), id].slice(-keep); journal.adRemember(id, at); };
const pushEntry = (game, entry) => { if (!game.rewards.history.some(item => item.id === entry.id)) game.rewards.history = [entry, ...game.rewards.history].slice(0, REWARD_HISTORY_SIZE); return entry; };
export function creditTreasuryAd(game, { id, at = new Date().toISOString() }, journal = rewardsJournal) {
  game.rewards = normalizeRewards(game.rewards);
  const org = game.party?.org;
  if (!org || taken(game, id, journal)) return null;
  const before = org.treasury.balance;
  treasuryBook(org, AD_TREASURY.amount, AD_TREASURY.category, AD_TREASURY.label);
  keepId(game, id, journal, at, AD_TREASURY.keep);
  return pushEntry(game, { id, kind: 'video-tesoreria', at, requested: AD_TREASURY.amount, amount: org.treasury.balance - before, resource: 'Tesoreria del partito' });
}
export function creditPrepAd(game, { id, at = new Date().toISOString() }, journal = rewardsJournal) {
  game.rewards = normalizeRewards(game.rewards);
  if (taken(game, id, journal)) return null;
  const before = game.prep ?? 0;
  game.prep = Math.max(0, Math.min(100, before + AD_PREP.amount));
  keepId(game, id, journal, at, AD_PREP.keep);
  return pushEntry(game, { id, kind: 'video-preparazione', at, requested: AD_PREP.amount, amount: game.prep - before, resource: AD_PREP.resource });
}
