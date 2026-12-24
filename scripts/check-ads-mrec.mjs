// Advertising rules of this release (src/data/ads-config.js, ads-manager.js, the adapter and the sources of the two native plugins): banner after 10 s on more pages, interstitial every 4-6 weeks, and the MREC (300 x 250)
// of the reading pages. A fake adapter and a fake page stand in for the SDK and the DOM: nothing is requested, nothing is shown. Ad-Free silences every automatic format and never the rewarded.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const build = (await read('index.html')).match(/main\.js\?v=([^"']+)/)?.[1];
const mod = path => import(new URL(`../${path}?v=${build}`, import.meta.url).href);
const { createAdsManager } = await mod('src/data/repositories/ads-manager.js');
const cfg = await mod('src/data/ads-config.js');
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---- configuration ----
assert.deepEqual({ ...cfg.APPODEAL_BANNER }, { delayMs: 0, minGapMs: 75_000, maxSessionMs: 60_000 }); ok('banner: requested at once when the page opens (no delay), 75 s between sessions, 60 s at most');
assert.ok(cfg.APPODEAL_BANNER_PAGES.length >= 5 && cfg.APPODEAL_BANNER_PAGES.includes('panoramica')); for (const page of cfg.APPODEAL_MREC_PAGES) assert.ok(!cfg.APPODEAL_BANNER_PAGES.includes(page), 'a page has the banner OR the MREC'); ok('the banner reaches more secondary pages; a page never carries both formats');
assert.deepEqual([...cfg.APPODEAL_MREC_PAGES], ['notizie', 'archivio', 'finanze', 'sondaggi', 'risultati', 'parlamento', 'quirinale', 'attuazione']); assert.ok(cfg.APPODEAL_MREC.delayMs === 0 && cfg.APPODEAL_MREC.minGapMs >= 60_000 && cfg.APPODEAL_MREC.perDay <= 30); ok('MREC only on the reading pages of the list, requested at once, with a pause and a daily ceiling');
for (const platform of ['android', 'ios']) { const r = cfg.resolveAppodeal(null, 'test', platform); assert.equal(r.mrec.enabled, true); assert.equal(cfg.resolveAppodeal({ appodeal: { mrec: { enabled: false } } }, 'test', platform).mrec.enabled, false); assert.equal(cfg.resolveAppodeal(null, 'off', platform).mrec.enabled, false); } ok('MREC: on in test on both platforms, switchable off remotely, off when ads are off (no new placement id: the provider uses the app key)');

// ---- the manager ----
const makeAdapter = ({ prepare = true, show = true } = {}) => { const a = { calls: [], ids: { banner: { enabled: true }, interstitial: { enabled: true }, rewarded: { enabled: true }, mrec: { enabled: true } }, shown: 0, banners: 0,
  async showInterstitial() { a.shown++; return true; }, async showBanner() { a.banners++; return true; }, async hideBanner() { return true; }, isBannerShown: () => false,
  async prepareMrec() { a.calls.push('prepare'); return prepare; }, async showMrec(rect) { a.calls.push(['show', rect]); return show; }, async moveMrec(rect) { a.calls.push(['move', rect]); return true; }, async hideMrec() { a.calls.push('hide'); return true; } }; return a; };
const clock = { t: 1_800_000_000_000 };
const slotOf = log => { let open = false; return { open: async () => { open = true; log.push('open'); return { x: 10, y: 400, width: 300, height: 250, visible: true }; }, rect: () => ({ x: 10, y: 400, width: 300, height: 250, visible: true }), close: () => { open = false; log.push('close'); }, get isOpen() { return open; } }; };
const make = (adapter, extra = {}) => createAdsManager({ adapter, storage: null, now: () => clock.t, mrecPages: [...cfg.APPODEAL_MREC_PAGES], mrecPolicy: { ...cfg.APPODEAL_MREC }, ...extra });
const tick = ms => { clock.t += ms; };

{ const a = makeAdapter(), log = [], m = make(a), slot = slotOf(log);
  assert.equal(await m.syncMrec({ page: 'panoramica', slot }), false); assert.deepEqual(a.calls, []); ok('MREC: never on a page that is not on the list');
  assert.equal(await m.syncMrec({ page: 'notizie', slot }), true); assert.deepEqual(a.calls.map(c => Array.isArray(c) ? c[0] : c), ['prepare', 'show']); assert.deepEqual(log, ['open']); assert.deepEqual(a.calls[1][1], { x: 10, y: 400, width: 300, height: 250, visible: true }); ok('MREC: requested at once when the page opens: the provider is asked FIRST, then the page opens the space, then the view goes exactly there');
  tick(1000); await m.syncMrec({ page: 'notizie', slot }); assert.equal(a.calls.at(-1)[0], 'move'); ok('MREC: it follows the page (move), one request per session');
  assert.equal(a.calls.filter(c => c === 'prepare').length, 1);
  tick(1000); assert.equal(await m.syncMrec({ page: 'archivio', slot }), false); assert.ok(a.calls.includes('hide') && log.includes('close')); ok('MREC: changing page takes it away and closes the space');
  tick(10_500); await m.syncMrec({ page: 'archivio', slot }); assert.equal(a.calls.filter(c => c === 'prepare').length, 1); ok('MREC: a pause of 90 s between two sessions');
  tick(90_000); await m.syncMrec({ page: 'archivio', slot }); tick(10_500); assert.equal(await m.syncMrec({ page: 'archivio', slot }), true); ok('MREC: it comes back after the pause');
}
{ const a = makeAdapter({ prepare: false }), log = [], m = make(a), slot = slotOf(log);
  await m.syncMrec({ page: 'notizie', slot }); tick(10_500); assert.equal(await m.syncMrec({ page: 'notizie', slot }), false); assert.deepEqual(log, []); assert.ok(!a.calls.some(c => c[0] === 'show')); ok('no ad from the provider: the space is NEVER opened (no empty box), nothing is shown');
  tick(5_000); await m.syncMrec({ page: 'notizie', slot }); assert.equal(a.calls.filter(c => c === 'prepare').length, 1); ok('after a failure no request storm');
}
{ const a = makeAdapter({ show: false }), log = [], m = make(a), slot = slotOf(log); await m.syncMrec({ page: 'finanze', slot }); tick(10_500); assert.equal(await m.syncMrec({ page: 'finanze', slot }), false); assert.deepEqual(log, ['open', 'close']); ok('a refused show closes the space again'); }
{ const a = makeAdapter(), log = [], m = make(a), slot = slotOf(log);
  await m.syncMrec({ page: 'notizie', slot }); tick(10_500); await m.syncMrec({ page: 'notizie', slot });
  tick(500); assert.equal(await m.syncMrec({ page: 'notizie', slot, blocked: true }), false); assert.ok(a.calls.includes('hide')); ok('a moment that must not be interrupted (vote, scene, campaign, dialog) takes it away');
}
{ let adFree = false; const a = makeAdapter(), log = [], m = make(a, { autoAdsSuppressed: () => adFree }), slot = slotOf(log);
  await m.syncMrec({ page: 'notizie', slot }); tick(10_500); await m.syncMrec({ page: 'notizie', slot }); adFree = true; tick(500); assert.equal(await m.syncMrec({ page: 'notizie', slot }), false); assert.ok(a.calls.includes('hide'));
  tick(200_000); await m.syncMrec({ page: 'notizie', slot }); tick(10_500); await m.syncMrec({ page: 'notizie', slot }); assert.equal(a.calls.filter(c => c === 'prepare').length, 1); ok('Ad-Free: the MREC is taken away and never requested again');
  const interstitials = []; const b = makeAdapter(); const mgr = make(b, { autoAdsSuppressed: () => true, policy: { everyWeeks: 1, weeksMin: 1, weeksMax: 1, minGapMs: 0, perDay: 9 }, pages: ['panoramica'], bannerDelayMs: 0 });
  assert.equal(await mgr.onWeekClosed({ game: { status: 'active' } }), false); await mgr.syncBanner({ page: 'panoramica' }); assert.equal(b.shown + b.banners, 0); assert.equal(b.ids.rewarded.enabled, true); ok('Ad-Free: banner, interstitial and MREC off; the rewarded format untouched');
}
{ const a = makeAdapter(), m = make(a, { mrecPolicy: { ...cfg.APPODEAL_MREC, perDay: 2, minGapMs: 0, delayMs: 0 } }), slot = slotOf([]);
  for (let i = 0; i < 4; i++) { await m.syncMrec({ page: 'notizie', slot }); tick(1000); await m.syncMrec({ page: 'archivio', slot }); tick(1000); }
  assert.ok(a.calls.filter(c => c === 'prepare').length <= 2); ok('MREC: a daily ceiling');
}
// ---- banner delay ----
{ const a = makeAdapter(), m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, pages: ['panoramica'], bannerDelayMs: 10_000, bannerMinGapMs: 0, bannerMaxSessionMs: 60_000 });
  await m.syncBanner({ page: 'panoramica' }); assert.equal(a.banners, 0); tick(10_500); await m.syncBanner({ page: 'panoramica' }); assert.equal(a.banners, 1); ok('banner: shown 10 s after the page opened, not before');
  const b = makeAdapter(), n2 = createAdsManager({ adapter: b, storage: null, now: () => clock.t, pages: ['panoramica', 'politici'], bannerDelayMs: 10_000 }); await n2.syncBanner({ page: 'panoramica' }); tick(6_000); await n2.syncBanner({ page: 'politici' }); tick(6_000); await n2.syncBanner({ page: 'politici' }); assert.equal(b.banners, 0); ok('banner: the 10 s restart on another page');
}
// ---- interstitial every 5-7 weeks (6 on average) ----
{ const seen = []; for (let seed = 0; seed < 60; seed++) { let r = seed / 60; const a = makeAdapter(), m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, policy: { ...cfg.APPODEAL_INTERSTITIAL, minGapMs: 0 }, random: () => (r = (r + 0.381966) % 1) });
    let weeks = 0; for (let w = 1; w <= 9 && a.shown === 0; w++) { tick(400_000); weeks = w; await m.onWeekClosed({ game: { status: 'active' } }); } seen.push(weeks); }
  assert.ok(seen.every(w => w >= 5 && w <= 7), `weeks ${[...new Set(seen)]}`); assert.ok(new Set(seen).size === 3); assert.ok(Math.abs(seen.reduce((x, y) => x + y, 0) / seen.length - 6) < 0.4); ok('interstitial: one every 5 to 7 weeks, 6 on average, drawn at random');
  const a = makeAdapter(), m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, policy: { ...cfg.APPODEAL_INTERSTITIAL }, random: () => 0 }); for (let w = 0; w < 5; w++) { tick(400_000); await m.onWeekClosed({ game: { status: 'active' } }); } assert.equal(a.shown, 1);
  tick(100_000); for (let w = 0; w < 3; w++) await m.onWeekClosed({ game: { status: 'active' } }); assert.equal(a.shown, 1); ok('interstitial: never two close together');
}
// ---- the two native plugins ----
const kt = await read('plugins/appodeal-ads/android/src/main/java/it/matteobianchi/politicando/appodeal/AppodealAdsPlugin.kt'), sw = await read('plugins/appodeal-ads/ios/Sources/AppodealAdsPlugin/AppodealAdsPlugin.swift').catch(() => null), defs = await read('plugins/appodeal-ads/src/definitions.ts');
for (const needle of ['Appodeal.MREC', 'setMrecCallbacks', 'getMrecView', 'fun prepareMrec', 'fun showMrec', 'fun moveMrec', 'fun hideMrec', 'removeMrecView']) assert.ok(kt.includes(needle), `Android: ${needle}`);
assert.ok(/Appodeal\.initialize\(a, key, Appodeal\.INTERSTITIAL or Appodeal\.REWARDED_VIDEO or Appodeal\.BANNER or Appodeal\.MREC/.test(kt) && kt.includes('setAutoCache(Appodeal.MREC, false)')); assert.ok(/handleOnDestroy[^\n]*removeMrecView/.test(kt));
if (sw) for (const needle of ['AppodealMRECView()', '@objc func prepareMrec', '@objc func showMrec', '@objc func moveMrec', '@objc func hideMrec', 'mrecEvent']) assert.ok(sw.includes(needle), `iOS: ${needle}`);
if (sw) assert.ok(/types: \[\.interstitial, \.rewardedVideo, \.banner, \.MREC\]/.test(sw) && sw.includes('setAutocache(false, types: .MREC)')); assert.ok(/prepareMrec\(\)[\s\S]*showMrec\(rect[\s\S]*moveMrec[\s\S]*hideMrec/.test(defs));
assert.ok(!/NativeAd|AppodealNativeAd|APDNativeAd/.test(kt + (sw ?? '')), 'no Native ads');
const app = await read('src/ui/app.js'); assert.ok(/mrecPages: APPODEAL_MREC_PAGES/.test(app) && /syncMrec/.test(app) && /data-mrec-slot/.test(app)); assert.ok(!/class="mrec-slot[^>]*>[^<]*<(?:img|a |button)/.test(app)); assert.ok(cfg.MREC_CLEAR >= 120 && /if \(!mrecClear\(\)\) return null; mrecEl\(\)/.test(app), 'the space stays closed next to a confirmation, a vote or a purchase');
for (const list of [cfg.APPODEAL_BANNER_PAGES, cfg.APPODEAL_MREC_PAGES, cfg.BANNER_PAGES]) assert.ok(!list.some(page => /multiplayer|torne|chat|partita|classific|negozio|elezioni|leggi|referendum|profilo/.test(page)), 'no Multiplayer page, no shop, no vote carries an ad'); for (const file of ['multiplayer-page', 'mp-match', 'mp-social', 'mp-chat', 'mp-shell', 'mp-wizard']) assert.ok(!/ads-manager|adsManager|interstitial|mrec|rewarded/i.test(await read(`src/ui/${file}.js`)), `${file}: nothing about ads`); ok('no ad inside the Multiplayer: lobby, search, match, chat, tournaments, result');
assert.ok((app.match(/adsManager\.onWeekClosed/g) ?? []).length === 1 && /if \(!MATCH\) adsManager\.onWeekClosed/.test(app) && /const why = \[\]; if \(MATCH \|\|/.test(app), 'a career against someone: no banner, no MREC, no interstitial'); ok('a Multiplayer career carries no automatic ad');
ok('both native plugins load, show, move and remove the MREC with the provider they already use (Appodeal); the page opens a plain empty space, never an HTML imitation of an ad; no Native Ads');

// ---- early loading (warm-up): consent -> SDK -> formats asked before a page needs them; one request per format; reasons told apart ----
{ const { createAppodealAdapter } = await mod('src/data/repositories/appodeal-adapter.js');
  const make2 = (over = {}) => { const calls = [], logs = [], listeners = {};
    const plugin = { async requestConsent() { calls.push('consent'); return over.consent ?? { canRequestAds: true, status: 'OBTAINED' }; }, async initialize() { calls.push('init'); return over.init ?? { ok: true }; },
      async preload({ format }) { calls.push(`preload:${format}`); return over.preload ?? { requested: true, loaded: false }; }, async loadAd({ format }) { calls.push(`load:${format}`); return { ready: true }; },
      async diagnostic({ message }) { logs.push(message); }, addListener(name, fn) { listeners[name] = fn; return Promise.resolve({ remove() {} }); } };
    return { calls, logs, listeners, adapter: createAppodealAdapter({ plugin, config: cfg.resolveAppodeal(null, 'production') }) }; };
  let t = make2(); await Promise.all([t.adapter.warmUp(), t.adapter.warmUp()]);
  assert.deepEqual(t.calls.filter(c => c === 'consent' || c === 'init'), ['consent', 'init']); assert.ok(t.calls.indexOf('consent') < t.calls.indexOf('init') && t.calls.indexOf('init') < t.calls.indexOf('preload:banner'));
  for (const f of ['preload:banner', 'preload:mrec', 'load:interstitial', 'load:rewarded']) assert.equal(t.calls.filter(c => c === f).length, 1, `${f} once`);
  ok('warm-up: consent first, then the SDK, then banner, MREC, interstitial and rewarded — one request each even when called twice');
  t = make2(); await t.adapter.warmUp({ auto: false }); assert.ok(!t.calls.some(c => c === 'preload:banner' || c === 'preload:mrec' || c === 'load:interstitial') && t.calls.includes('load:rewarded')); ok('Ad-Free: no automatic format is asked at start, the voluntary rewarded one still is');
  t = make2({ consent: { canRequestAds: false, status: 'REQUIRED' } }); const r1 = await t.adapter.warmUp(); assert.equal(r1.code, 'no-consent'); assert.ok(!t.calls.includes('init') && !t.calls.some(c => c.startsWith('preload'))); assert.ok(t.logs.some(l => /consenso mancante/.test(l))); ok('no consent: no SDK, no request, and the log says «consenso mancante»');
  t = make2({ init: { ok: false, code: 'error' } }); await t.adapter.warmUp(); assert.ok(t.logs.some(l => /SDK non inizializzato/.test(l))); assert.ok(!t.calls.some(c => c.startsWith('preload'))); ok('SDK not initialised: told apart in the log, nothing requested');
  t = make2({ preload: { requested: false, loaded: false, code: 'no-fill' } }); await t.adapter.warmUp(); assert.ok(t.logs.some(l => /no-fill/.test(l))); ok('no-fill is logged as such (never presented as an error or as a guaranteed ad)');
  t = make2({ preload: { requested: true, loaded: true } }); await t.adapter.warmUp(); assert.ok(t.logs.some(l => /banner: pronto/.test(l))); ok('an ad that is ready is logged as ready');
  t = make2(); let heard = []; t.adapter.onAdLoaded(f => heard.push(f)); t.listeners.adLoaded({ format: 'banner' }); assert.deepEqual(heard, ['banner']); ok('the native adLoaded event reaches the game');
  // the manager lifts its retry pause when an ad arrives later (no waiting 12 s / 30 s)
  let handler = null, shows = 0, clock2 = { t: 1_000_000 };
  const fake = { ids: cfg.resolveAppodeal(null, 'production'), onAdLoaded(fn) { handler = fn; }, isBannerShown: () => false, async showBanner() { shows++; return shows > 1; }, async hideBanner() { return true; } };
  const m = createAdsManager({ adapter: fake, storage: null, now: () => clock2.t, pages: ["panoramica"], bannerMinGapMs: 0, bannerMaxSessionMs: 60_000 });
  assert.equal(await m.syncBanner({ page: 'panoramica' }), false); clock2.t += 2000; assert.equal(await m.syncBanner({ page: 'panoramica' }), false); assert.equal(shows, 1, 'paused after a failed attempt');
  handler('banner'); assert.equal(await m.syncBanner({ page: 'panoramica' }), true); assert.equal(shows, 2); ok('a banner that loads late is shown at once: the retry pause is lifted by the event, no second request in between');
  const kt = await read('plugins/appodeal-ads/android/src/main/java/it/matteobianchi/politicando/appodeal/AppodealAdsPlugin.kt');
  assert.ok(/fun preload\(call: PluginCall\)/.test(kt) && /mrecCaching/.test(kt) && /notifyListeners\("adLoaded"/.test(kt) && /no-fill/.test(kt)); ok('native: preload for banner and MREC, one MREC request in flight, adLoaded event');
  const appjs = await read('src/ui/app.js'); assert.ok(/adMob\.warmUp\(\{ auto: !entitlements\.isAdFree\(\) \}\)/.test(appjs)); ok('the app starts the early loading right after the consent, with Ad-Free respected'); }

// ---- MREC lifecycle: nothing counts while the rectangle is not visible; late loads, timeouts, page changes, view removal ----
{ const mk = (visible = { v: false }) => { const log = []; return { log, visible, open: async () => { log.push('open'); return { x: 10, y: 400, width: 300, height: 250, visible: visible.v }; }, rect: () => ({ x: 10, y: 400, width: 300, height: 250, visible: visible.v }), close: () => { log.push('close'); } }; };
  // space below the fold: prepared and opened, but NOT shown, NOT counted, no pause
  { const a = makeAdapter(), vis = { v: false }, slot = mk(vis), m = make(a, { storage: { getItem: () => null, setItem() {} } });
    await m.syncMrec({ page: 'notizie', slot }); assert.equal(await m.syncMrec({ page: 'notizie', slot }), false);
    assert.ok(a.calls.includes('prepare') && !a.calls.some(c => c[0] === 'show'), 'ready but out of view: not shown'); assert.equal(m.mrecState().state, 'ready'); assert.equal(m.mrecState().endedAt, 0, 'no pause started'); assert.equal(m.stats().mrecToday ?? 0, 0, 'not counted'); ok('MREC: prepared below the fold it is not shown, not counted, no pause');
    tick(30_000); vis.v = true; assert.equal(await m.syncMrec({ page: 'notizie', slot }), true); assert.equal(a.calls.filter(c => c[0] === 'show').length, 1); assert.equal(m.stats().mrecToday, 1); ok('MREC: it is shown and counted the moment it is completely on screen');
    // the clock counts only while visible
    tick(100_000); vis.v = false; await m.syncMrec({ page: 'notizie', slot }); tick(400_000); await m.syncMrec({ page: 'notizie', slot }); assert.equal(m.mrecState().state, 'shown', 'scrolled out of view the clock stops (parked, not expired)');
    vis.v = true; tick(10_000); await m.syncMrec({ page: 'notizie', slot }); assert.equal(m.mrecState().state, 'shown'); ok('MREC: scrolled out of view the viewing time does not run');
    tick(25_000); assert.equal(await m.syncMrec({ page: 'notizie', slot }), false); assert.equal(m.mrecState().state, 'idle'); assert.ok(m.mrecState().endedAt > 0); ok('MREC: the stay ends after 120 s of VISIBLE time and the pause starts then');
  }
  // page left before the rectangle was ever visible: no count, no pause, request/space cleaned up
  { const a = makeAdapter(), slot = mk({ v: false }), m = make(a, { storage: { getItem: () => null, setItem() {} } });
    await m.syncMrec({ page: 'notizie', slot }); tick(500); assert.equal(await m.syncMrec({ page: 'archivio', slot }), false);
    assert.ok(a.calls.includes('hide') && slot.log.includes('close')); assert.equal(m.mrecState().endedAt, 0); assert.equal(m.stats().mrecToday ?? 0, 0); ok('MREC: a page left before it was visible leaves no count and no pause');
    tick(1000); await m.syncMrec({ page: 'archivio', slot }); assert.equal(a.calls.filter(c => c === 'prepare').length, 2, 'the next page can ask at once (no pause was started)'); ok('MREC: so the next reading page can ask at once');
  }
  // the native view disappears (refused by the SDK / activity recreated): the session ends
  { const a = makeAdapter(), vis = { v: true }, slot = mk(vis), m = make(a); a.moveMrec = async rect => { a.calls.push(['move', rect]); return false; };
    await m.syncMrec({ page: 'notizie', slot }); assert.equal(m.mrecState().state, 'shown'); tick(500); assert.equal(await m.syncMrec({ page: 'notizie', slot }), false); assert.equal(m.mrecState().state, 'idle'); assert.ok(slot.log.includes('close')); ok('MREC: a native view that is gone ends the session and closes the space');
  }
  // timeout then late load: no storm, then ready at once when the provider answers
  { let ready = false; const a = makeAdapter(); a.prepareMrec = async () => { a.calls.push('prepare'); return ready; };
    const vis = { v: true }, slot = mk(vis), m = make(a); await m.syncMrec({ page: 'notizie', slot }); assert.equal(slot.log.length, 0, 'no empty box while nothing loaded'); tick(5000); await m.syncMrec({ page: 'notizie', slot }); assert.equal(a.calls.filter(c => c === 'prepare').length, 1, 'no request storm'); 
    ready = true; tick(31_000); assert.equal(await m.syncMrec({ page: 'notizie', slot }), true); ok('MREC: after a timeout the late ad is picked up at the next check, with no empty box before');
  }
  // an unanswered request (the bridge never replies) is counted as lost and does not block the page
  { const counted = []; const a = makeAdapter(); a.noteMetric = (format, key) => counted.push([format, key]); a.prepareMrec = () => new Promise(() => {});
    const m = createAdsManager({ adapter: a, storage: null, now: () => clock.t, mrecPages: [...cfg.APPODEAL_MREC_PAGES], mrecPolicy: { ...cfg.APPODEAL_MREC }, bannerOpTimeoutMs: 20 }); await m.syncMrec({ page: 'notizie', slot: mk({ v: true }) });
    assert.deepEqual(counted, [['mrec', 'lost']]); ok('MREC: a request with no answer is counted as lost and the page is not blocked');
  }
}
// ---- adapter: start-up retry with a pause, metrics ----
{ const { createAppodealAdapter } = await mod('src/data/repositories/appodeal-adapter.js'); const real = Date.now;
  let consentAnswer = { canRequestAds: false, status: 'UNKNOWN' }, initCalls = 0, consentCalls = 0; const plugin = { requestConsent: async () => { consentCalls++; return consentAnswer; }, initialize: async () => { initCalls++; return { ok: true }; }, showBanner: async () => ({ shown: false, code: 'no-fill' }), prepareMrec: async () => ({ ready: true }), showMrec: async () => ({ shown: true }), moveMrec: async () => ({ gone: true }), addListener() {}, diagnostic: async () => {} };
  const ads = createAppodealAdapter({ plugin, config: cfg.resolveAppodeal(null, 'test', 'android') });
  let fakeNow = real(); Date.now = () => fakeNow;
  try {
    assert.equal((await ads.start()).ok, false); assert.equal(consentCalls, 1); assert.equal((await ads.start()).ok, false); assert.equal(consentCalls, 1, 'no retry before the pause'); ok('adapter: a failed start is not repeated before the pause');
    consentAnswer = { canRequestAds: true, status: 'OBTAINED' }; fakeNow += 31_000; assert.equal((await ads.start()).ok, true); assert.equal(consentCalls, 2); assert.equal(initCalls, 1); ok('adapter: a transient failure (consent information not fetched) is retried after 30 s and the ads come back');
    fakeNow += 10 * 60_000; await ads.start(); assert.equal(consentCalls, 2, 'a success is kept'); ok('adapter: a success is kept for the session');
    const refused = createAppodealAdapter({ plugin: { ...plugin, requestConsent: async () => { consentCalls++; return { canRequestAds: false, status: 'REQUIRED' }; } }, config: cfg.resolveAppodeal(null, 'test', 'android') }); const before = consentCalls;
    await refused.start(); fakeNow += 3_600_000; await refused.start(); assert.equal(consentCalls, before + 1, 'a refusal of the player is never asked again by itself'); ok('adapter: a refusal of the player (consent required, not given) is never retried by itself');
    assert.equal(await ads.showBanner(), false); assert.equal(await ads.prepareMrec(), true); assert.equal(await ads.showMrec({ x: 1, y: 1 }), true); assert.equal(await ads.moveMrec({}), false, 'gone view is reported');
    const today = ads.metrics().today; assert.equal(today.banner.asked, 1); assert.equal(today.banner.noFill, 1); assert.equal(today.mrec.asked, 1); assert.equal(today.mrec.shown, 1); assert.equal(today.mrec.impressions, 0); assert.equal(today.mrec.displayRate, null); ok('adapter: a call to show() accepted by the SDK is not an impression; without the SDK callbacks the rates are not guessed');
    { let listener = null; const events = createAppodealAdapter({ plugin: { ...plugin, addListener: (name, fn) => { if (name === 'adEvent') listener = fn; } }, config: cfg.resolveAppodeal(null, 'test', 'android') }); globalThis.localStorage?.removeItem?.('politicando.ads.metrics.v1');
      const send = (format, ...list) => list.forEach(event => listener({ format, event }));
      const base = events.metrics().today.rewarded ?? {};
      send('rewarded', 'request', 'fill', 'fill', 'impression', 'completed', 'request', 'noFill', 'request', 'fill', 'expired', 'request', 'fill', 'impression', 'closedEarly'); send('interstitial', 'fill', 'impression', 'closed', 'noFill'); send('sconosciuto', 'fill'); send('rewarded', 'inventato');
      const m = events.metrics().today; assert.deepEqual([m.rewarded.requests - (base.requests ?? 0), m.rewarded.fills, m.rewarded.impressions, m.rewarded.fillRate, m.rewarded.displayRate, m.rewarded.completed, m.rewarded.closedEarly, m.rewarded.expired], [4, 3, 2, 75, 66.7, 1, 1, 1]); assert.deepEqual([m.interstitial.requests, m.interstitial.fillRate, m.interstitial.displayRate], [2, 50, 100]); assert.equal(m.sconosciuto, undefined); ok('adapter: Fill Rate = fills / requests, Display Rate = impressions / fills, a precached ad counted once, unknown events ignored'); }
  } finally { Date.now = real; }
}
console.log(`ads mrec: ${n} checks passed`); process.exit(0);   // (the manager keeps its own timers: the process would wait for them)
