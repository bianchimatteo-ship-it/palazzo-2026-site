// Advertising: Appodeal is the ACTIVE provider of both apps (Android, and iOS since 1.0.4: IOS_APPODEAL_ENABLED below); the InMobi configuration in the first half of this file is LEGACY: it is kept as documentation of what was
// built and paused, and for its tests, and nothing in the app resolves it any more. The automatic formats are BANNER, INTERSTITIAL and the MREC 300 × 250 (reading pages only); REWARDED is only ever started by the player. Ad-Free silences every automatic one. Nothing here calls an SDK: this file holds the SAFE DEFAULTS and the rules that turn the remote configuration (served by the Worker,
// GET /api/ads/config, see worker.js and docs/inmobi.md) into what the app may do. Whatever the remote answer is, the result is clamped and validated here; an unreachable, invalid or missing answer means
// the safe defaults below: every format OFF. That holds for the InMobi half. Appodeal is in PRODUCTION mode (APPODEAL_MODE, authorised by the owner) and works without a remote answer: the remote configuration can only switch it off (APPODEAL_CONFIG).
//
// Identifiers (the owner's, from the InMobi dashboard; they are PLACEMENT ids, not secrets). ONE set PER PLATFORM, never mixed: Android reads only `INMOBI.android`, iOS only `INMOBI.ios`.
//   Android · App Key 10000256631 (the dashboard's id of the app: NOT used by the SDK, kept for the record) · Rewarded 10000884972 · Banner 10000884973 · Interstitial 10000884974
//   iOS     · Bundle ID it.politicando2026.app · App Key 10000257482 (same remark) · Rewarded 10000888244 · Banner 10000888245 · Interstitial 10000888243 (from the dashboard, verified)
//   The two sets are different and never mixed: a platform reads only its own.
// The Account ID that the SDK needs to initialise (iOS `IMSdk.initWithAccountID`, Android `InMobiSdk.init`) is NOT any of these ids, and NOT the user id of the profile or the Publisher Payment ID: it is the InMobi ACCOUNT id,
// verified by the owner from the dashboard. It is a public identifier, not a secret. The remote configuration may override it (`accountId`); one that is present but malformed switches everything off. Having it turns NO
// format on: all stay OFF until the remote configuration says so (and `ADS_MODE` is 'off' by default).
export const INMOBI = Object.freeze({
  accountId: '60d3e31b9c094bd69283e287bc2d4c42',   // the InMobi Account ID, verified by the owner from the dashboard (19/11/2026); shared by both platforms; public, not a secret
  android: Object.freeze({ appKey: '10000256631', placements: Object.freeze({ rewarded: '10000884972', banner: '10000884973', interstitial: '10000884974' }) }),
  ios: Object.freeze({ bundleId: 'it.politicando2026.app', appKey: '10000257482', placements: Object.freeze({ rewarded: '10000888244', banner: '10000888245', interstitial: '10000888243' }) }),
  sdk: Object.freeze({ android: '11.5.1', ios: '11.5.0' })
});
// Test Mode OFF and Audience Bidding OFF in the dashboard (both apps); Global eCPM floor 0.01 is a dashboard setting, not read by the code.
export const ADS_PROVIDER = 'inmobi';
// The InMobi switch of iOS. From 1.0.1 to 1.0.3 iOS had no advertising of any kind; since 1.0.4 it has APPODEAL (IOS_APPODEAL_ENABLED, below), never InMobi. The legacy InMobi configuration above stays in the file only as documentation of what was
// built and paused: with this switch false nothing resolves from it (resolveAds('ios') is all off whatever the remote says) and providerFor('ios') answers 'appodeal'. It is turned on only by a deliberate change here AND the plugin in the iOS build.
export const IOS_ADS_ENABLED = false;
// 'off' (the DEFAULT: nothing is asked, nothing is shown), 'test' (InMobi test mode, no real ad, no earnings: only the remote configuration can set it) or 'live' (set only by the remote configuration, after the checks of docs/inmobi.md). 'off' disables everything.
export const ADS_MODE = 'off';
export const FORMATS = Object.freeze(['rewarded', 'banner', 'interstitial']);
export const PLATFORMS = Object.freeze(['android', 'ios']);
// The formats of Appodeal (Android and iOS): banner, interstitial, rewarded (only ever the player's choice) and the MREC 300 × 250.
export const APPODEAL_FORMATS = Object.freeze([...FORMATS, 'mrec']);
// The pages (hash) of the game that may carry a banner: secondary screens only, never the home, a scene, the vote, the night or the weekly report.
export const BANNER_PAGES = Object.freeze(['ricompense', 'notizie', 'archivio', 'impostazioni', 'storico']);
// Interstitials: only when a week is closed, at most one every `everyWeeks` closed weeks, never closer than `minGapMs` to the previous interstitial or to a rewarded video, at most `perDay` a day.
export const INTERSTITIAL = Object.freeze({ everyWeeks: 3, minGapMs: 4 * 60_000, perDay: 4 });
// What the remote configuration may change, and the limits it is held to (a value outside the limits is replaced by the default, never trusted).
export const LIMITS = Object.freeze({ everyWeeks: [1, 52], minGapMs: [60_000, 3_600_000], perDay: [0, 12], rewardPoints: [0, 0.5] });
const DEFAULT_POINTS = 0.15;
const PLACEMENT = /^\d{8,20}$/, ACCOUNT_ID = /^[0-9a-f]{32,36}$/i;

// the identifiers of ONE platform (an unknown platform is Android, as everywhere else in this file)
const ids = platform => (platform === 'ios' ? INMOBI.ios : INMOBI.android);
const off = (platform = 'android') => ({
  platform, provider: ADS_PROVIDER, mode: ADS_MODE, testing: true, accountId: INMOBI.accountId, enabled: false, source: 'default',
  rewarded: { enabled: false, placementId: ids(platform).placements.rewarded }, banner: { enabled: false, placementId: ids(platform).placements.banner }, interstitial: { enabled: false, placementId: ids(platform).placements.interstitial },
  interstitialPolicy: { ...INTERSTITIAL }, rewardPoints: DEFAULT_POINTS
});
// Safe defaults for a platform: every format off, mode test, no account id.
export const defaultAds = platform => Object.freeze(deepFreeze(off(platform)));
const deepFreeze = value => { for (const item of Object.values(value)) if (item && typeof item === 'object') deepFreeze(item); return Object.freeze(value); };
const num = value => (typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN);   // null, '' and booleans are not numbers (Number(null) would be 0)
const clamp = (value, [min, max], fallback) => { const n = num(value); return Number.isFinite(n) && n >= min && n <= max ? n : fallback; };
const flag = value => value === true;

// The configuration in force for a platform: the safe defaults with the remote answer laid over them, field by field and validated. `remote` is the parsed JSON of the Worker ({ android: {...}, ios: {...}, ... }) or
// null. A format is enabled only when the remote says `enabled: true` AND it has a well-formed placement id AND the SDK has a valid Account ID AND the mode is not 'off'; the mode can be 'live' only if the remote says so.
export function resolveAds(platform, remote = null, { legacyIos = false } = {}) {
  const base = off(PLATFORMS.includes(platform) ? platform : 'android');
  if (!PLATFORMS.includes(platform) || !remote || typeof remote !== 'object' || (platform === 'ios' && !IOS_ADS_ENABLED && !legacyIos)) return deepFreeze(base);   // `legacyIos` exists only for the tests of the paused InMobi configuration: the app never passes it
  const shared = remote.all && typeof remote.all === 'object' ? remote.all : {}, mine = remote[platform] && typeof remote[platform] === 'object' ? remote[platform] : {};
  const pick = key => ({ ...(shared[key] && typeof shared[key] === 'object' ? shared[key] : {}), ...(mine[key] && typeof mine[key] === 'object' ? mine[key] : {}) });
  const root = { ...shared, ...mine };
  const mode = root.mode === 'off' ? 'off' : root.mode === 'live' ? 'live' : 'test';
  const accountId = root.accountId === undefined ? INMOBI.accountId : typeof root.accountId === 'string' && ACCOUNT_ID.test(root.accountId.trim()) ? root.accountId.trim() : null;
  const master = remote.enabled !== false && root.enabled !== false && mode !== 'off' && Boolean(accountId);
  const out = { ...base, mode, testing: mode !== 'live', accountId: master ? accountId : null, source: 'remote' };
  for (const format of FORMATS) {
    const item = pick(format);
    const placementId = typeof item.placementId === 'string' && PLACEMENT.test(item.placementId) ? item.placementId : ids(platform).placements[format];
    out[format] = { enabled: master && flag(item.enabled), placementId };
  }
  const policy = pick('interstitialPolicy');
  out.interstitialPolicy = { everyWeeks: Math.round(clamp(policy.everyWeeks, LIMITS.everyWeeks, INTERSTITIAL.everyWeeks)), minGapMs: Math.round(clamp(policy.minGapMs, LIMITS.minGapMs, INTERSTITIAL.minGapMs)), perDay: Math.round(clamp(policy.perDay, LIMITS.perDay, INTERSTITIAL.perDay)) };
  out.rewardPoints = Math.round(clamp(root.rewardPoints, LIMITS.rewardPoints, DEFAULT_POINTS) * 100) / 100;
  out.enabled = FORMATS.some(format => out[format].enabled);
  return deepFreeze(out);
}
// ---------------------------------------------------------------- ANDROID: Appodeal (Android only; iOS keeps its own provider, above)
// Appodeal SDK 4.4.0 (stable) through the Capacitor plugin `AppodealAds` (plugins/appodeal-ads). Appodeal's automatic network connection is kept (the app gives ONLY its app key, never a network id); no AdMob, Meta or
// standalone InMobi SDK is in the Android app. The key below is the Android App Key of the Appodeal dashboard (app id 790468, the Android package of the app): a public client identifier, not a secret.
//   Modes: 'test' (the DEFAULT: `Appodeal.setTesting(true)`, test creatives only, no real ad and no earnings), 'off' (nothing is asked, nothing is shown) and 'production' (real ads): production is REFUSED by the code
//   until APPODEAL_PRODUCTION_AUTHORIZED is set to true by a deliberate change (commercial authorisation of the owner); a remote value can never turn it on, only switch the formats OFF (kill switch).
export const APPODEAL = Object.freeze({
  dashboardId: '790468',
  android: Object.freeze({ appKey: '8d31e2dc0428104dbfcf36959833bc1020f210c3914df496', placement: 'default' }),
  // The iOS App Key of the Appodeal dashboard (the iOS app of app-identity.json): a public client identifier, not a secret. Each platform reads ONLY its own key, never the other's.
  ios: Object.freeze({ appKey: '821f290ff82a7cf392dfbbc1b22ec7bf6f7c5a98186f79ee', placement: 'default' }),
  sdk: Object.freeze({ android: '4.4.0', ios: '4.4.1' })
});
// iOS 1.0.4+: the iOS app carries the SAME Appodeal integration as Android (banner, interstitial, rewarded; plugins/appodeal-ads/ios). False would put iOS back to «no advertising at all».
export const IOS_APPODEAL_ENABLED = true;
export const APPODEAL_MODE = 'production';
export const APPODEAL_PRODUCTION_AUTHORIZED = true;
// ALLOWLIST, not a blacklist: a page carries a banner ONLY if it is named here, and only this list ever grows it — nothing
// defaults to "on". Home/Panoramica is the only one checked and confirmed free of a bottom action of its own; any other
// page is added here only after the same check (no "Continua", no vote, no save/confirm button near where the banner sits).
// The manager also blocks every interrupting moment (src/ui/app.js: adBlocked()) regardless of the page.
export const APPODEAL_BANNER_PAGES = Object.freeze(['panoramica', 'politici', 'partiti-lista', 'ricompense', 'paese']);
// The MREC (300 x 250, the rectangle of the same provider) goes only on reading pages with room for it, in a space of its own at the end of the page. A page carries the banner OR the MREC, never both.
// Quirinale and Attuazione (December 2026): long reading pages that end with text; app.js also leaves the space closed when a button that decides something stands near the end of the page (`MREC_CLEAR`).
export const APPODEAL_MREC_PAGES = Object.freeze(['notizie', 'archivio', 'finanze', 'sondaggi', 'risultati', 'parlamento', 'quirinale', 'attuazione']);
export const MREC_CLEAR = 160;   // px free of confirmations, votes, saves and purchases above the space
// The banner's own frequency, centralised and the only place that sets it: a new viewing session never starts less than
// `minGapMs` after the previous one ended, and never runs longer than `maxSessionMs` (src/data/repositories/ads-manager.js
// enforces both; src/ui/app.js re-checks it every few seconds so the maximum holds even on a page nothing else redraws).
export const APPODEAL_BANNER = Object.freeze({ delayMs: 0, minGapMs: 75_000, maxSessionMs: 60_000 });
// The same rules for the MREC (a longer stay: it is read, not glanced at), plus a daily ceiling: at most one request per session, never continuous.
export const APPODEAL_MREC = Object.freeze({ delayMs: 0, minGapMs: 90_000, maxSessionMs: 120_000, perDay: 20 });
// One interstitial every 5 to 7 weeks of play (6 on average: the next threshold is drawn at random after each one), only when a week is closed (a natural pause), never during a game moment, a vote or an important
// action; at least 5 minutes from the previous one and from a rewarded video, at most 4 a day.
export const APPODEAL_INTERSTITIAL = Object.freeze({ everyWeeks: 6, weeksMin: 5, weeksMax: 7, minGapMs: 300_000, perDay: 4 });
const APPKEY = /^[0-9a-f]{48}$/;
export const providerFor = platform => (platform === 'ios' ? (IOS_APPODEAL_ENABLED ? 'appodeal' : (IOS_ADS_ENABLED ? ADS_PROVIDER : 'none')) : 'appodeal');
// The configuration of Android: TEST by default and complete without any remote answer. `remote` ({ appodeal: { mode, enabled, rewarded: {enabled}, banner: {enabled}, interstitial: {enabled}, rewardPoints } } or null) may only
// SWITCH THINGS OFF (mode 'off', enabled false) or lower the reward; anything else is ignored. A malformed app key or mode 'off' switches everything off.
export function resolveAppodeal(remote = null, mode = APPODEAL_MODE, platform = 'android') {
  const target = platform === 'ios' && IOS_APPODEAL_ENABLED ? 'ios' : 'android';
  const wanted = mode === 'off' ? 'off' : mode === 'production' && APPODEAL_PRODUCTION_AUTHORIZED === true ? 'production' : 'test';
  const r = remote && typeof remote === 'object' && remote.appodeal && typeof remote.appodeal === 'object' ? remote.appodeal : {};
  // three levels of kill switch, all of them only able to switch OFF: the whole of Appodeal, one platform (`android` / `ios`: { enabled: false }), one format (on every platform, or inside the platform block)
  const rp = r[target] && typeof r[target] === 'object' && !Array.isArray(r[target]) ? r[target] : {};
  const killed = r.mode === 'off' || r.enabled === false || rp.enabled === false;
  const appKey = APPKEY.test(APPODEAL[target].appKey) ? APPODEAL[target].appKey : null;
  const master = wanted !== 'off' && !killed && Boolean(appKey);
  const fmt = key => ({ enabled: master && !(r[key] && typeof r[key] === 'object' && r[key].enabled === false) && !(rp[key] && typeof rp[key] === 'object' && rp[key].enabled === false), placement: APPODEAL[target].placement });
  const out = {
    platform: target, provider: 'appodeal', mode: master ? wanted : 'off', testing: wanted !== 'production', appKey: master ? appKey : null, accountId: master ? appKey : null, placement: APPODEAL[target].placement,
    source: remote ? 'remote' : 'default', rewarded: fmt('rewarded'), banner: fmt('banner'), interstitial: fmt('interstitial'), mrec: fmt('mrec'), interstitialPolicy: { ...APPODEAL_INTERSTITIAL },
    rewardPoints: Math.round(clamp(r.rewardPoints, LIMITS.rewardPoints, DEFAULT_POINTS) * 100) / 100
  };
  out.enabled = APPODEAL_FORMATS.some(format => out[format].enabled);
  return deepFreeze(out);
}
// The KILL SWITCH of Appodeal, in ONE shape for the Worker (which serves it under `appodeal` in GET /api/account/ads/config and applies it to the rewarded claims) and for the app (which hands it to resolveAppodeal).
// `raw` is whatever the owner set in the Worker variable APPODEAL_CONFIG: { mode?: 'off', enabled?: false, rewarded?: { enabled: false }, banner?: { enabled: false }, interstitial?: { enabled: false }, rewardPoints? }.
// It can only SWITCH THINGS OFF or lower the reward: a malformed or missing variable means «nothing switched off» (the local defaults stay), and a remote answer can NEVER turn on what the app does not allow.
export function appodealKillSwitch(raw = null) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const killed = r.mode === 'off' || r.enabled === false;
  const block = { enabled: !killed, ...(killed ? { mode: 'off' } : {}) };
  for (const format of APPODEAL_FORMATS) block[format] = { enabled: !(r[format] && typeof r[format] === 'object' && r[format].enabled === false) };
  // one platform at a time ({ android: { enabled: false } }, { ios: { enabled: false, banner: { enabled: false } } }): the same shape, only switching off
  for (const platform of ['android', 'ios']) {
    const item = r[platform];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    block[platform] = { enabled: item.enabled !== false };
    for (const format of APPODEAL_FORMATS) if (item[format] && typeof item[format] === 'object' && item[format].enabled === false) block[platform][format] = { enabled: false };
  }
  if (num(r.rewardPoints) >= LIMITS.rewardPoints[0] && num(r.rewardPoints) <= LIMITS.rewardPoints[1]) block.rewardPoints = Math.round(num(r.rewardPoints) * 100) / 100;
  return block;
}
// Kept for the code that still reads the old shape (the rewarded button): enabled only when the rewarded format is on.
export const ADS_CONFIG = Object.freeze({ enabled: false, appId: null, rewardedUnitId: null });
