// The kill switch of Appodeal, from the Worker to the app, with no device and no network: the Worker serves a validated `appodeal` block (variable APPODEAL_CONFIG, or the `appodeal` key of ADS_CONFIG) in
// GET /api/account/ads/config; resolveAppodeal (what the app uses) turns it into «formats switched off» and NEVER into «formats switched on»; the rewarded claims on the server follow the same switch; a
// missing, malformed or offline answer switches nothing off by accident; the production mode stays what the code authorises. Banner/interstitial/rewarded are the only formats.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const ROOT = new URL('../', import.meta.url);
const build = fs.readFileSync(new URL('index.html', ROOT), 'utf8').match(/main\.js\?v=([^"']+)/)?.[1];
const cfg = await import(new URL(`src/data/ads-config.js?v=${build}&kill=1`, ROOT).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---- the block: only «off» survives ----
assert.deepEqual(cfg.appodealKillSwitch(null), { enabled: true, rewarded: { enabled: true }, banner: { enabled: true }, interstitial: { enabled: true }, mrec: { enabled: true } }); ok('no setting: nothing is switched off');
for (const bad of ['x', 42, [], '{', true]) assert.deepEqual(cfg.appodealKillSwitch(bad), cfg.appodealKillSwitch(null)); ok('a malformed setting switches nothing off (and never throws)');
assert.deepEqual(cfg.appodealKillSwitch({ mode: 'off' }), { enabled: false, mode: 'off', rewarded: { enabled: true }, banner: { enabled: true }, interstitial: { enabled: true }, mrec: { enabled: true } }); ok('mode off is the master switch');
assert.equal(cfg.appodealKillSwitch({ enabled: false }).mode, 'off');
const one = cfg.appodealKillSwitch({ banner: { enabled: false } }); assert.deepEqual([one.banner.enabled, one.interstitial.enabled, one.rewarded.enabled, one.enabled], [false, true, true, true]); ok('a single format can be switched off');
assert.equal(cfg.appodealKillSwitch({ rewardPoints: 0.2 }).rewardPoints, 0.2); assert.equal(cfg.appodealKillSwitch({ rewardPoints: 9 }).rewardPoints, undefined); ok('the reward is held to its limits');
// «on» is never obtained from outside
const turnedOn = cfg.appodealKillSwitch({ mode: 'production', enabled: true, banner: { enabled: true }, appKey: 'ffffffffffffffffffffffffffffffffffffffffffffffff' }); assert.equal(turnedOn.appKey, undefined); assert.equal(turnedOn.mode, undefined); ok('the block carries no key and no mode other than off');

// ---- what the app makes of it ----
const prod = cfg.resolveAppodeal(null, 'production'); assert.deepEqual([prod.rewarded.enabled, prod.banner.enabled, prod.interstitial.enabled], [true, true, true]); assert.equal(prod.mrec.enabled, true);
const killed = cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ mode: 'off' }) }, 'production'); assert.deepEqual([killed.enabled, killed.rewarded.enabled, killed.banner.enabled, killed.interstitial.enabled, killed.mrec.enabled, killed.mode, killed.appKey], [false, false, false, false, false, 'off', null]); ok('app: the master switch turns every format off (and no SDK key is handed out)');
const noBanner = cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ banner: { enabled: false } }) }, 'production'); assert.deepEqual([noBanner.banner.enabled, noBanner.interstitial.enabled, noBanner.rewarded.enabled, noBanner.enabled], [false, true, true, true]); ok('app: one format switched off, the others stay');
const noMrec = cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ mrec: { enabled: false } }) }, 'production'); assert.deepEqual([noMrec.mrec.enabled, noMrec.banner.enabled, noMrec.interstitial.enabled, noMrec.rewarded.enabled], [false, true, true, true]);
for (const platform of ['android', 'ios']) { const r = cfg.resolveAppodeal(null, 'test', platform); assert.equal(r.mrec.enabled, true); assert.equal(cfg.resolveAppodeal({ appodeal: { mrec: { enabled: false } } }, 'test', platform).mrec.enabled, false); } ok('app: the MREC has its own switch, on both platforms');
// the kill switch of ONE platform, and of one format of one platform: the other platform and the other formats stay on
{
  const noAndroid = { appodeal: cfg.appodealKillSwitch({ android: { enabled: false } }) };
  assert.deepEqual(noAndroid.appodeal.android, { enabled: false }); assert.equal(noAndroid.appodeal.enabled, true, 'the platform switch is not the general one');
  const a = cfg.resolveAppodeal(noAndroid, 'production', 'android'); assert.deepEqual([a.enabled, a.rewarded.enabled, a.banner.enabled, a.interstitial.enabled, a.mrec.enabled, a.mode], [false, false, false, false, false, 'off']);
  const noAndroidMrec = cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ android: { mrec: { enabled: false } } }) }, 'production', 'android'); assert.deepEqual([noAndroidMrec.mrec.enabled, noAndroidMrec.banner.enabled, noAndroidMrec.interstitial.enabled, noAndroidMrec.rewarded.enabled], [false, true, true, true]);
  if (cfg.IOS_APPODEAL_ENABLED) {
    const i = cfg.resolveAppodeal(noAndroid, 'production', 'ios'); assert.equal(i.enabled, true, 'switching Android off leaves iOS on');
    const noIos = cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ ios: { enabled: false } }) }, 'production', 'ios'); assert.equal(noIos.enabled, false);
    assert.equal(cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ ios: { enabled: false } }) }, 'production', 'android').enabled, true, 'switching iOS off leaves Android on');
  }
  assert.deepEqual(cfg.appodealKillSwitch({ android: 'x', ios: [] }), cfg.appodealKillSwitch(null), 'a malformed platform block switches nothing off');
  ok('the kill switch of one platform and of one format of a platform; the other platform stays on');
}
const noReward = cfg.resolveAppodeal({ appodeal: cfg.appodealKillSwitch({ rewarded: { enabled: false } }) }, 'production'); assert.deepEqual([noReward.rewarded.enabled, noReward.banner.enabled], [false, true]); ok('app: the rewarded switched off alone');
assert.equal(cfg.resolveAppodeal({ appodeal: { mode: 'production', rewarded: { enabled: true } } }, 'off').enabled, false); assert.equal(cfg.resolveAppodeal({ appodeal: { mode: 'production' } }, 'test').mode, 'test'); ok('app: a remote answer can never turn on a format or the production mode');
assert.equal(cfg.resolveAppodeal(undefined, 'production').enabled, true); assert.equal(cfg.resolveAppodeal({ ok: true, android: {}, ios: {} }, 'production').enabled, true); ok('app: no `appodeal` block (an old Worker, an offline answer) switches nothing off');

// ---- the Worker ----
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const local = await startLocalWorker({ port: 8794 });
try {
  const get = async path => { const r = await fetch(`${local.origin}${path}`); return { status: r.status, body: await r.json() }; };
  const post = async (path, body) => { const r = await fetch(`${local.origin}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  let id = 0; const claim = () => post('/api/account/ads/reward', { id: `apd-${String(++id).padStart(8, '0')}${'k'.repeat(24)}`, device: 'dev-kill', platform: 'android' });
  let r = await get('/api/account/ads/config');
  assert.deepEqual(r.body.appodeal, cfg.appodealKillSwitch(null)); ok('Worker: with no variable the answer carries an `appodeal` block with everything on');
  assert.equal((await claim()).status, 200); ok('Worker: the rewarded claim is accepted while the format is on');
  local.env.APPODEAL_CONFIG = JSON.stringify({ banner: { enabled: false } });
  r = await get('/api/account/ads/config'); assert.equal(r.body.appodeal.banner.enabled, false); assert.equal(r.body.appodeal.rewarded.enabled, true);
  assert.equal((await claim()).status, 200); ok('Worker: switching the banner off does not close the rewarded');
  local.env.APPODEAL_CONFIG = JSON.stringify({ rewarded: { enabled: false } });
  r = await get('/api/account/ads/config'); assert.equal(r.body.appodeal.rewarded.enabled, false);
  const refused = await claim(); assert.equal(refused.status, 403); assert.equal(refused.body.code, 'disabled'); ok('Worker: the rewarded switched off is refused by the server too');
  local.env.APPODEAL_CONFIG = JSON.stringify({ mode: 'off' });
  r = await get('/api/account/ads/config'); assert.deepEqual([r.body.appodeal.enabled, r.body.appodeal.mode], [false, 'off']); assert.equal((await claim()).status, 403); ok('Worker: the master switch closes every claim and says so in the public answer');
  // the answer the app receives, resolved exactly as the app does
  const app = cfg.resolveAppodeal(r.body, 'production'); assert.deepEqual([app.enabled, app.rewarded.enabled, app.banner.enabled, app.interstitial.enabled], [false, false, false, false]); ok('end to end: Worker answer → resolveAppodeal → everything off');
  local.env.APPODEAL_CONFIG = '{non json'; r = await get('/api/account/ads/config'); assert.deepEqual(r.body.appodeal, cfg.appodealKillSwitch(null)); assert.equal((await claim()).status, 200); ok('Worker: a malformed variable switches nothing off (fail open for the kill switch, never on for the rest)');
  delete local.env.APPODEAL_CONFIG; local.env.ADS_CONFIG = JSON.stringify({ appodeal: { interstitial: { enabled: false } } });
  r = await get('/api/account/ads/config'); assert.equal(r.body.appodeal.interstitial.enabled, false); ok('Worker: the `appodeal` key of ADS_CONFIG works too');
  delete local.env.ADS_CONFIG; r = await get('/api/account/ads/config'); assert.equal(r.body.appodeal.enabled, true); assert.equal(r.body.android.enabled, false, 'the legacy InMobi answer is unchanged'); ok('Worker: the legacy InMobi part of the answer is unchanged');
} finally { await local.close(); }
// ---- the app keeps the last answer (a kill switch holds on an offline start) ----
const app = fs.readFileSync(new URL('src/ui/app.js', ROOT), 'utf8');
assert.match(app, /ADS_KILL_KEY = 'politicando\.ads-kill\.v1'/); assert.match(app, /resolveAppodeal\(lastAdsAnswer\(\), APPODEAL_MODE(, nativePlatform)?\)/); assert.match(app, /setItem\(ADS_KILL_KEY/);
assert.match(app, /if \(!adMob\.ids\.banner\?\.enabled\) \{ adsManager\.syncBanner\(\{ page: '', blocked: true/, 'a banner on screen is taken down when its format is switched off'); ok('app: the last answer is kept for a week and a switched-off banner is taken away');
console.log(`ads kill switch: ${n} checks passed`); process.exit(0);
