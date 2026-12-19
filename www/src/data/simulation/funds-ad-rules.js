// The rewarded video of personal funds (Android; the same Appodeal placement `default` as the poll bonus: ui/funds-ad.js, core/funds-credit.js): 1.000 € to the career for each completed video, no limit of
// the game. `reward` is the kind the button asks for and the Worker books (worker.js bookAdReward): the reward is the game's, not a setting of the Appodeal dashboard.
export const AD_FUNDS = Object.freeze({ amount: 1000, reward: 'fondi', category: 'ricompense', label: 'Video premiato: fondi personali', keep: 200 });

// The two newer rewards of the SAME video (same Appodeal placement, same completion id booked once by the Worker): money for the TREASURY of the party and electoral PREPARATION. Both have a daily limit, enforced by the Worker
// (worker.js AD_EXTRA, same numbers) and shown in the game. The treasury amount is worth about one week of the base income of a small party; the preparation is the same +4 as an hour of play, capped at 100 like every source.
export const AD_TREASURY = Object.freeze({ amount: 1200, reward: 'tesoreria', dailyMax: 3, category: 'ricompense', label: 'Video premiato: tesoreria del partito', keep: 200 });
export const AD_PREP = Object.freeze({ amount: 4, reward: 'preparazione', dailyMax: 3, resource: 'Preparazione elettorale', keep: 200 });
export const AD_EXTRA = Object.freeze({ tesoreria: AD_TREASURY, preparazione: AD_PREP });

// Videos of the day (Europe/Rome day of the entry in the rewards history) already taken for a reward with a daily limit: the game shows «disponibile di nuovo domani» and the Worker refuses the one over the limit.
const romeDay = date => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(date);
export const adExtraToday = (game, kind, today = new Date()) => (game?.rewards?.history ?? []).filter(item => item.kind === `video-${kind}` && Number.isFinite(Date.parse(item.at)) && romeDay(new Date(item.at)) === romeDay(today)).length;
// What an offer of the treasury or the preparation can do right now: { ok, used, max, reason }. One place for the buttons and for the credit (store.adExtraStatus).
export function adExtraState(game, kind, today = new Date()) {
  const spec = AD_EXTRA[kind];
  if (!spec || !game || game.status === 'ended') return { ok: false, reason: 'senza-carriera', used: 0, max: spec?.dailyMax ?? 0 };
  const used = adExtraToday(game, kind, today);
  if (kind === 'tesoreria' && !game.party?.org) return { ok: false, reason: 'senza-partito', used, max: spec.dailyMax };
  if (kind === 'preparazione' && (game.prep ?? 0) >= 100) return { ok: false, reason: 'al-massimo', used, max: spec.dailyMax };
  return used >= spec.dailyMax ? { ok: false, reason: 'limite', used, max: spec.dailyMax } : { ok: true, used, max: spec.dailyMax };
}
