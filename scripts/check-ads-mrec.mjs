// The MREC (300 x 250) DOES NOT EXIST in this project, and this test proves its absence: nothing in the configuration, the manager, the adapter, the page, the styles, the two native plugins and their typings
// requests, loads, shows or counts it. Banner and interstitial are the only automatic formats; the rewarded is only ever the player's choice; Ad-Free silences every automatic format and never the rewarded.
// (The file keeps its name and its npm script: `check:ads-mrec`.) A fake adapter and a fake page stand in for the SDK and the DOM: nothing is requested, nothing is shown.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const build = (await read('index.html')).match(/main\.js\?v=([^"']+)/)?.[1];
const mod = path => import(new URL(`../${path}?v=${build}`, import.meta.url).href);
const { createAdsManager } = await mod('src/data/repositories/ads-manager.js');
const cfg = await mod('src/data/ads-config.js');
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---- the MREC is absent everywhere ----
{
  const files = ['src/data/ads-config.js', 'src/data/repositories/ads-manager.js', 'src/data/repositories/appodeal-adapter.js', 'src/data/repositories/rewards-service.js', 'src/ui/app.js', 'src/shop.css', 'worker.js',
    'plugins/appodeal-ads/src/definitions.ts', 'plugins/appodeal-ads/src/web.ts', 'plugins/appodeal-ads/dist/esm/definitions.d.ts', 'plugins/appodeal-ads/dist/esm/web.d.ts', 'plugins/appodeal-ads/dist/esm/web.js',
    'plugins/appodeal-ads/android/src/main/java/it/matteobianchi/politicando/appodeal/AppodealAdsPlugin.kt', 'plugins/appodeal-ads/android/src/main/AndroidManifest.xml'];
  const ios = await read('plugins/appodeal-ads/ios/Sources/AppodealAdsPlugin/AppodealAdsPlugin.swift').catch(() => null);
  // (the code, not the comments: a comment may say that the MREC does not exist)
  const code = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  for (const file of files) { const text = await read(file).catch(() => null); if (text === null) continue; assert.ok(!/mrec|\bMREC\b|300 ?x ?250/i.test(code(text)), `${file}: nessun resto dell’MREC`); }
  if (ios) assert.ok(!/mrec/i.test(code(ios)), 'iOS (sorgente del plugin): nessun resto dell’MREC');
  for (const key of ['APPODEAL_MREC', 'APPODEAL_MREC_PAGES']) assert.equal(cfg[key], undefined, `${key} non esiste più`);
  for (const platform of ['android', 'ios']) { const r = cfg.resolveAppodeal(null, 'test', platform); assert.equal(r.mrec, undefined, 'la configurazione non ha un formato MREC'); assert.deepEqual(Object.keys(r).filter(k => ['rewarded', 'banner', 'interstitial', 'mrec'].includes(k)).sort(), ['banner', 'interstitial', 'rewarded']); }
  assert.deepEqual([...cfg.FORMATS], ['rewarded', 'banner', 'interstitial']);
  ok('MREC: absent from the configuration, manager, adapter, page, styles, Worker, plugin typings and both native plugins');
  // the legacy InMobi resolver no longer touches an `out.mrec` that was never defined: a remote answer with every format on resolves without throwing
  const remote = { enabled: true, android: { mode: 'test', enabled: true, rewarded: { enabled: true }, banner: { enabled: true }, interstitial: { enabled: true } } };
  assert.doesNotThrow(() => cfg.resolveAds('android', remote)); const legacy = cfg.resolveAds('android', remote); assert.equal(legacy.mrec, undefined); assert.equal(typeof legacy.enabled, 'boolean'); ok('resolveAds (legacy InMobi): no reference to an undefined MREC, a full remote answer resolves');
  const manager = createAdsManager({ adapter: { ids: {} }, storage: null }); assert.equal(manager.syncMrec, undefined); assert.equal(manager.mrecState, undefined); ok('the manager has no MREC entry point');
}
assert.deepEqual({ ...cfg.APPODEAL_BANNER }, { delayMs: 10_000, minGapMs: 75_000, maxSessionMs: 60_000 }); ok('banner: 10 s after the page opened, 75 s between sessions, 60 s at most');
assert.ok(cfg.APPODEAL_BANNER_PAGES.length >= 5 && cfg.APPODEAL_BANNER_PAGES.includes('panoramica')); ok('banner: an allowlist of pages');

// ---- the manager ----
const makeAdapter = () => { const a = { calls: [], ids: { banner: { enabled: true }, interstitial: { enabled: true }, rewarded: { enabled: true } }, shown: 0, banners: 0,
  async showInterstitial() { a.shown++; return true; }, async showBanner() { a.banners++; return true; }, async hideBanner() { return true; }, isBannerShown: () => false };
  return a; };
const clock = { t: 1_800_000_000_000 };
const make = (adapter, extra = {}) => createAdsManager({ adapter, storage: null, now: () => clock.t, ...extra });
const tick = ms => { clock.t += ms; };
{ const b = makeAdapter(); const mgr = make(b, { autoAdsSuppressed: () => true, policy: { everyWeeks: 1, weeksMin: 1, weeksMax: 1, minGapMs: 0, perDay: 9 }, pages: ['panoramica'], bannerDelayMs: 0 });
  assert.equal(await mgr.onWeekClosed({ game: { status: 'active' } }), false); await mgr.syncBanner({ page: 'panoramica' }); assert.equal(b.shown + b.banners, 0); assert.equal(b.ids.rewarded.enabled, true); ok('Ad-Free: banner and interstitial off; the rewarded format untouched');
}
// ---- banner delay ----
{ const a = makeAdapter(), m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, pages: ['panoramica'], bannerDelayMs: 10_000, bannerMinGapMs: 0, bannerMaxSessionMs: 60_000 });
  await m.syncBanner({ page: 'panoramica' }); assert.equal(a.banners, 0); tick(10_500); await m.syncBanner({ page: 'panoramica' }); assert.equal(a.banners, 1); ok('banner: shown 10 s after the page opened, not before');
  const b = makeAdapter(), n2 = createAdsManager({ adapter: b, storage: null, now: () => clock.t, pages: ['panoramica', 'politici'], bannerDelayMs: 10_000 }); await n2.syncBanner({ page: 'panoramica' }); tick(6_000); await n2.syncBanner({ page: 'politici' }); tick(6_000); await n2.syncBanner({ page: 'politici' }); assert.equal(b.banners, 0); ok('banner: the 10 s restart on another page');
}
// ---- interstitial every 4-6 weeks ----
{ const seen = []; for (let seed = 0; seed < 60; seed++) { let r = seed / 60; const a = makeAdapter(), m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, policy: { ...cfg.APPODEAL_INTERSTITIAL, minGapMs: 0 }, random: () => (r = (r + 0.381966) % 1) });
    let weeks = 0; for (let w = 1; w <= 8 && a.shown === 0; w++) { tick(400_000); weeks = w; await m.onWeekClosed({ game: { status: 'active' } }); } seen.push(weeks); }
  assert.ok(seen.every(w => w >= 4 && w <= 6), `weeks ${[...new Set(seen)]}`); assert.ok(new Set(seen).size === 3); assert.ok(Math.abs(seen.reduce((x, y) => x + y, 0) / seen.length - 5) < 0.4); ok('interstitial: one every 4 to 6 weeks, 5 on average, drawn at random');
  const a = makeAdapter(), m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, policy: { ...cfg.APPODEAL_INTERSTITIAL }, random: () => 0 }); for (let w = 0; w < 4; w++) { tick(400_000); await m.onWeekClosed({ game: { status: 'active' } }); } assert.equal(a.shown, 1);
  tick(100_000); for (let w = 0; w < 3; w++) await m.onWeekClosed({ game: { status: 'active' } }); assert.equal(a.shown, 1); ok('interstitial: never two close together');
}
// ---- the two native plugins: banner, interstitial and rewarded only ----
const kt = await read('plugins/appodeal-ads/android/src/main/java/it/matteobianchi/politicando/appodeal/AppodealAdsPlugin.kt'), defs = await read('plugins/appodeal-ads/src/definitions.ts');
assert.ok(/Appodeal\.initialize\(a, key, Appodeal\.INTERSTITIAL or Appodeal\.REWARDED_VIDEO or Appodeal\.BANNER, object/.test(kt), 'Android: l’SDK parte con interstitial, rewarded e banner soltanto');
for (const needle of ['fun showBanner', 'fun hideBanner', 'fun loadAd', 'fun showAd']) assert.ok(kt.includes(needle), `Android: ${needle}`);
assert.ok(/showBanner[\s\S]*hideBanner/.test(defs) && /loadAd/.test(defs) && /showAd/.test(defs));
assert.ok(!/NativeAd|AppodealNativeAd|APDNativeAd/.test(kt), 'no Native ads');
const app = await read('src/ui/app.js'); assert.ok(!/syncMrec|data-mrec-slot|mrec-slot/.test(app)); ok('the Android plugin starts the SDK with interstitial, rewarded and banner only; the page has no MREC space');
console.log(`ads (banner, interstitial, rewarded; no MREC): ${n} checks passed`); process.exit(0);   // (the manager keeps its own timers: the process would wait for them)
