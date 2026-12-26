// Rewards for time played and for rewarded videos. Game values (source: simulation), never real money or real advertising.
// The time counted here is the real time the player spends in the game (a monotonic clock, only while a career is open and the page is in the foreground), NOT the calendar of the simulation.
export const REWARD_TIMEZONE = 'Europe/Rome';
// One reward a day for each account (a local guest id for guests), whatever the careers and the devices: 500 € to the personal funds of the active career once 5 minutes have been played that day (Europe/Rome).
export const DAILY_REWARD = Object.freeze({ amount: 500, minutes: 5, category: 'ricompense', label: 'Ricompensa giornaliera' });
// Cumulative time of a career: every 30 minutes +4 political capital, every 60 minutes +4 electoral preparation (the limits of the game, 100, still hold: what is received is what is recorded).
export const PLAY_REWARDS = Object.freeze({
  capital: Object.freeze({ everyMinutes: 30, amount: 4, resource: 'Capitale politico' }),
  preparation: Object.freeze({ everyMinutes: 60, amount: 4, resource: 'Preparazione elettorale' }),
  max: 100
});
// A completed rewarded video moves the polls of the player's party by exactly this many points for this many weekly polls, taking them from another component of the survey (never from the player's party,
// never below the least a force has in the survey or the least "Altri" keeps). The effect never touches the base consensus of the parties.
// The points of a video are the game's rule (0.15) unless the Worker's remote configuration (src/data/ads-config.js, `rewardPoints`) says otherwise: the value is clamped to [0, 0.5] and applies to the videos
// completed from then on (the ones already credited keep what they were credited: the history stores the amount). `points` is read at the moment of the credit.
export const AD_REWARD_DEFAULT_POINTS = 0.15, AD_REWARD_MAX_POINTS = 0.5;
let adPoints = AD_REWARD_DEFAULT_POINTS;
export const setAdRewardPoints = value => { const n = Number(value); adPoints = Number.isFinite(n) && n >= 0 && n <= AD_REWARD_MAX_POINTS ? Math.round(n * 100) / 100 : AD_REWARD_DEFAULT_POINTS; return adPoints; };
// maxWaitWeeks: a video whose advantage cannot be applied (the player left every party, the form of State has no free parties) waits at most this long, then it is closed and the page says so:
// nothing stays blocked for ever (and the video is not offered at all while it could not apply).
export const AD_REWARD = Object.freeze({ get points() { return adPoints; }, polls: 3, minShare: 0.2, minOthers: 0.5, keep: 120, maxWaitWeeks: 26 });
// The clock: a tick is counted in full only when it is no longer than this (a longer gap means the page was frozen or the machine asleep), and a tab holds the lease for a few seconds at a time; an account sends the time counted to the Worker every syncEveryMs.
export const PLAY_CLOCK = Object.freeze({ tickMs: 1000, maxGapMs: 3000, leaseMs: 8000, syncEveryMs: 15000 });
export const REWARD_HISTORY_SIZE = 60;

// One-off rewards for the community of the game. The Instagram one is a SELF-DECLARATION: the player says they followed the profile, nothing about the social network is verified or asked for (no login, no credentials).
// It is OFF since 22/12/2026: Meta's Community Standards (Spam) forbid exchanging something for engagement such as likes, follows or clicks, and a reward for a follow is one. The card keeps the link to the profile with no
// word of a prize; what was already received stays, and a claim already started is still completed. See docs/architettura-ricompense.md.
export const COMMUNITY_REWARD = Object.freeze({
  instagram: Object.freeze({ id: 'instagram', platform: 'Instagram', url: 'https://www.instagram.com/politicandoitalia2026/', funds: 1500, capital: 5, category: 'ricompense', label: 'Community Instagram', enabled: false, linkWhenOff: true }),
  // TikTok: the same mechanism, apart (its own id, its own claims, nothing shared with Instagram), but OFF. TikTok's rules on engagement forbid «false incentives for engaging with content» and a reward for a
  // follow is one: until the platform's rules (or its written answer) allow it, the card shows the profile and NO incentive, nothing can be claimed, and the Worker refuses the claim too (it needs
  // COMMUNITY_TIKTOK_ENABLED=1 on the Worker AND `enabled: true` here). See docs/audit-finale.md. `linkWhenOff`: with the reward off the card still offers the link to the profile, with no word of a prize.
  tiktok: Object.freeze({ id: 'tiktok', platform: 'TikTok', url: 'https://www.tiktok.com/@politicando2026_gioco', funds: 1500, capital: 5, category: 'ricompense', label: 'Community TikTok', enabled: false, linkWhenOff: true })
});
export const COMMUNITY_PLATFORM = Object.freeze(Object.fromEntries(Object.values(COMMUNITY_REWARD).map(item => [item.id, item.platform])));
