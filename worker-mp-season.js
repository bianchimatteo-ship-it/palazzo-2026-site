// POLITICANDO 2026 — what the ranking of a season GIVES, and nothing else: the statements that put the prizes of data/chests.js in the deposit of the account (chests, vouchers) and the objects of the champion in its wardrobe.
// It only writes: a match, a rating or a pairing never reads anything from here (worker-mp-social.js asks for these statements when a season is over and puts them in its one batch, under `when`).
import { chestStatement } from './worker-chests.js';
import { issueStatements } from './worker-rewards.js';
import { SEASON_PRIZES, seasonPrizeOf } from './src/data/chests.js';
export { SEASON_PRIZES };

export async function prizeStatements(db, { season, position, userId, at, when }) {
  const prize = seasonPrizeOf(position); if (!prize) return [];
  const sourceId = `${season}:${position}`, out = [];
  for (let n = 1; n <= prize.count; n++) out.push(await chestStatement(db, userId, { kind: prize.chest, source: 'classifica', sourceId: `${sourceId}:${n}`, seasonId: season }, { at, when }));
  out.push(...(await issueStatements(db, userId, { source: 'classifica', sourceId, seasonId: season, payload: { options: [{ type: 'funds', amount: prize.funds }] } }, { at, when })).statements);
  for (const item of prize.items) out.push(db.prepare(`INSERT OR IGNORE INTO cosmetic_grants (user_id, item_id, source, season_id, granted_at) SELECT ?, ?, ?, ?, ? WHERE ${when.sql}`).bind(userId, item, `classifica:${season}`, season, at, ...when.params));
  return out;
}
