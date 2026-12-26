// The rewarded video of personal funds (Android; the same Appodeal placement `default` as the poll bonus: ui/funds-ad.js, core/funds-credit.js): 1.000 € to the career for each completed video, no limit of
// the game. `reward` is the kind the button asks for and the Worker books (worker.js bookAdReward): the reward is the game's, not a setting of the Appodeal dashboard.
export const AD_FUNDS = Object.freeze({ amount: 1000, reward: 'fondi', category: 'ricompense', label: 'Video premiato: fondi personali', keep: 200 });

// The two newer rewards of the SAME video (same Appodeal placement, same completion id booked once by the Worker): money for the TREASURY of the party and electoral PREPARATION. No limit of the game, per day or in total, on any
// ordinary video: only the real limits of the resources (a treasury needs a party, the preparation stops at 100). The treasury amount is worth about one week of the base income of a small party; the preparation is the
// same +4 as an hour of play. Signed in, the prize goes to the Reward Center and waits there: it can always be watched; a guest is credited at once, so the career must be able to take it.
export const AD_TREASURY = Object.freeze({ amount: 1200, reward: 'tesoreria', category: 'ricompense', label: 'Video premiato: tesoreria del partito', keep: 200 });
export const AD_PREP = Object.freeze({ amount: 4, reward: 'preparazione', resource: 'Preparazione elettorale', keep: 200 });
export const AD_EXTRA = Object.freeze({ tesoreria: AD_TREASURY, preparazione: AD_PREP });

// Whether an offer of the treasury or the preparation can be credited to this career right now: { ok, reason }. One place for the buttons and for the credit (store.adExtraStatus).
export function adExtraState(game, kind) {
  if (!AD_EXTRA[kind] || !game || game.status === 'ended') return { ok: false, reason: 'senza-carriera' };
  if (kind === 'tesoreria' && !game.party?.org) return { ok: false, reason: 'senza-partito' };
  if (kind === 'preparazione' && (game.prep ?? 0) >= 100) return { ok: false, reason: 'al-massimo' };
  return { ok: true };
}
