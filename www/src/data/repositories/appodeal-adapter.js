// What this module does and why: docs/architettura-ricompense.md (§ appodeal-adapter.js).
import { FORMATS, resolveAppodeal } from '../ads-config.js?v=20261228-2';

export function createAppodealAdapter({ plugin = globalThis.Capacitor?.Plugins?.AppodealAds ?? null, config = null } = {}) {
  let ids = config ?? resolveAppodeal(null, 'off');
  let initPromise = null, consent = { canRequestAds: false, status: 'UNKNOWN' }, bannerShown = false;
  const ready = new Set(), loading = new Map();
  const usable = () => Boolean(plugin && ids.enabled && ids.appKey);
  const on = format => usable() && ids[format]?.enabled === true;

  // Local counters, per day and per format, never sent anywhere and never carrying anything about the player: how many times a format was asked for, how it ended (shown, no-fill, timeout, refused, error, skipped
  // because something was already in flight or the SDK was not ready) and how many requests were lost (no answer within the bound). The revenue
  // and the eCPM are NOT measured here: they live in the Appodeal dashboard.
  const METRICS_KEY = 'politicando.ads.metrics.v1';
  const dayKey = () => new Date().toISOString().slice(0, 10);
  const readMetrics = () => { try { const value = JSON.parse(globalThis.localStorage?.getItem(METRICS_KEY) ?? 'null'); return value && typeof value === 'object' && value.days && typeof value.days === 'object' ? value : { days: {} }; } catch { return { days: {} }; } };
  let metricsMemory = null, metricsFlush = null;
  const bump = (format, key) => {
    try {
      metricsMemory ??= readMetrics();
      const day = (metricsMemory.days[dayKey()] ??= {});
      const row = (day[format] ??= {});
      row[key] = (row[key] ?? 0) + 1;
      const keep = Object.keys(metricsMemory.days).sort().slice(-14); for (const k of Object.keys(metricsMemory.days)) if (!keep.includes(k)) delete metricsMemory.days[k];
      metricsFlush ??= setTimeout(() => { metricsFlush = null; try { globalThis.localStorage?.setItem(METRICS_KEY, JSON.stringify(metricsMemory)); } catch { /* no storage: the counters live while the app is open */ } }, 2000);
      metricsFlush?.unref?.();
    } catch { /* a counter never breaks the ads */ }
  };
  // Two rates, never confused: FILL RATE = fills / requests (did the networks have an ad), DISPLAY RATE = impressions / fills (was the ad that arrived really seen). Fills and impressions are only the ones the SDK reported
  // with its own callbacks (`adEvent` of the plugin): neither a finished load of ours nor a call to show() is an impression. An app built before those events has no fills nor impressions: the rates are null, not guessed.
  // The SDK refreshes the banner by itself: its requests are the answers it gave (fill or no-fill). `asked/shown/...` stay as they were: how often the GAME asked and what it was told.
  const percent = (part, whole) => (whole > 0 ? Math.min(100, Math.round(part / whole * 1000) / 10) : null);
  const rates = row => { const n = key => row[key] ?? 0, requests = Math.max(n('request'), n('fill') + n('unfilled')); return { requests, fills: n('fill'), impressions: n('impression'), fillRate: percent(n('fill'), requests), displayRate: percent(n('impression'), n('fill')), unfilled: n('unfilled'), showFailed: n('showFailed'), completed: n('completed'), closedEarly: n('closedEarly'), closed: n('closed'), expired: n('expired'), asked: n('asked'), shown: n('shown'), noFill: n('noFill'), timeout: n('timeout'), lost: n('lost'), errors: n('error'), refused: n('refused'), skipped: n('skipped') }; };
  // One request can bring a precached ad and then a better one: it is one fill until that ad is shown, expires, or another request starts.
  const EVENTS = { request: 'request', fill: 'fill', noFill: 'unfilled', impression: 'impression', showFailed: 'showFailed', completed: 'completed', closedEarly: 'closedEarly', closed: 'closed', expired: 'expired' }, filled = new Set();
  const nativeEvent = ({ format, event } = {}) => {
    if (!FORMATS.includes(format) || !EVENTS[event]) return;
    if (event === 'fill') { if (filled.has(format)) return; filled.add(format); } else if (['request', 'noFill', 'impression', 'expired'].includes(event)) filled.delete(format);
    bump(format, EVENTS[event]);
  };
  try { plugin?.addListener?.('adEvent', nativeEvent)?.catch?.(() => {}); } catch { /* no plugin, or one of before */ }
  const metrics = () => { metricsMemory ??= readMetrics(); const today = metricsMemory.days[dayKey()] ?? {}; const total = {}; for (const day of Object.values(metricsMemory.days)) for (const [format, row] of Object.entries(day)) { const sum = total[format] ??= {}; for (const [key, value] of Object.entries(row)) sum[key] = (sum[key] ?? 0) + value; } return { today: Object.fromEntries(Object.entries(today).map(([format, row]) => [format, rates(row)])), last14days: Object.fromEntries(Object.entries(total).map(([format, row]) => [format, rates(row)])), initAttempts: attempts }; };
  // how a native answer ends, in one word
  const outcomeOf = (out, shown) => (shown ? 'shown' : out?.code === 'no-fill' ? 'noFill' : out?.code === 'timeout' ? 'timeout' : out?.code === 'refused' ? 'refused' : out?.code === 'loading' || out?.code === 'not-initialized' || out?.code === 'not-ready' || out?.code === 'hidden' ? 'skipped' : out?.code ? 'error' : 'noFill');
  // Consent first, then the SDK. Idempotent: the same promise is returned. A SUCCESS is kept for the session. A failure that may be transient (the consent information could not be fetched: status UNKNOWN; the SDK
  // refused or failed to start; the plugin threw) is NOT kept forever: the next call after a growing pause (30 s, 1, 2, 5, 10 min, at most 8 tries a session) starts again, so a phone that opened the app without
  // network, or a slow first start, does not lose the ads for the whole session. A refusal of the player (consent required and not given) and a missing configuration are never retried by themselves: the
  // privacy options (or a new configuration) start again.
  const RETRY_PAUSES = [30_000, 60_000, 120_000, 300_000, 600_000];
  let attempts = 0, failedAt = 0, lastFailure = null;
  const transient = out => out && out.ok === false && !(out.code === 'no-consent' && consent.status !== 'UNKNOWN') && out.code !== 'not-configured';
  // The consent form is a window of the system: asked while the hall and the flag of the opening are still moving, it covered them. It waits for their end (2.3 s at most; never more than 4, whatever happens).
  const afterOpening = async () => {
    if (typeof document === 'undefined' || !document.documentElement?.classList) return;
    const moving = () => document.documentElement.classList.contains('is-opening') || Boolean(document.querySelector?.('.boot-splash, .boot-out, .boot-flag'));
    for (let waited = 0; waited < 4000 && (waited === 0 || moving()); waited += 100) await new Promise(done => setTimeout(done, 100));
  };
  const begin = () => (async () => {
    if (!usable()) return { ok: false, code: 'not-configured' };
    attempts++;
    await afterOpening();
    try {
      const info = await plugin.requestConsent?.({ appKey: ids.appKey, testMode: ids.testing });
      consent = { canRequestAds: info?.canRequestAds === true, status: info?.status ?? 'UNKNOWN', privacyOptions: info?.privacyOptionsRequired === true };
      if (!consent.canRequestAds) return { ok: false, code: 'no-consent' };
      const init = await plugin.initialize({ appKey: ids.appKey, testMode: ids.testing });
      return init?.ok === false ? { ok: false, code: init.code ?? 'error' } : { ok: true };
    } catch { return { ok: false, code: 'error' }; }
  })().then(out => { if (out.ok) { failedAt = 0; lastFailure = null; } else { failedAt = Date.now(); lastFailure = out.code; bump('init', out.code === 'no-consent' ? 'noConsent' : 'error'); } return out; });
  const start = () => {
    if (initPromise && failedAt && transient(lastFailure && { ok: false, code: lastFailure }) && attempts < 8 && Date.now() - failedAt >= RETRY_PAUSES[Math.min(attempts - 1, RETRY_PAUSES.length - 1)]) { initPromise = null; trace(`avvio ripetuto (tentativo ${attempts + 1}, motivo precedente: ${lastFailure})`); }
    return initPromise ??= begin();
  };
  const isReady = async () => (await start()).ok === true;

  async function load(format) {
    if (ready.has(format)) return true;
    if (!on(format) || !(await isReady())) return false;
    if (loading.has(format)) return loading.get(format);
    const task = (async () => {
      bump(format, 'asked');
      try { const out = await plugin.loadAd({ format }); if (out?.ready === true) { ready.add(format); return true; } bump(format, outcomeOf(out, false)); return false; }
      catch { bump(format, 'error'); return false; } finally { loading.delete(format); }
    })();
    loading.set(format, task);
    return task;
  }

  // ---- early loading: consent -> SDK -> banner, MREC, interstitial and rewarded asked BEFORE a page needs them (the first banner is then already there). One request per format at a time; the native side
  // dedupes too. Why nothing is there is said in one line each (logcat «PolitAppodeal»): consent missing, SDK not initialised, network, no-fill (the networks had no ad), timeout, ready.
  const trace = message => { try { plugin?.diagnostic?.({ message: String(message).slice(0, 200) })?.catch?.(() => {}); } catch { /* no plugin */ } };
  const offline = () => globalThis.navigator?.onLine === false;
  const reasonOf = code => (offline() ? 'errore di rete (dispositivo offline)' : code === 'no-fill' ? 'no-fill (nessun annuncio dalle reti)' : code === 'timeout' ? 'nessuna risposta in tempo (rete lenta)' : code === 'not-initialized' ? 'SDK non inizializzato' : code ? `errore (${code})` : 'sconosciuto');
  const preloading = new Map(), preloadedAt = {};
  const loadedListeners = new Set();
  async function preload(format) {
    if (!on(format) || !plugin?.preload || !(await isReady())) return false;
    if (preloading.has(format)) return preloading.get(format);
    const task = (async () => {
      try {
        const out = await plugin.preload({ format });
        preloadedAt[format] = Date.now();
        trace(out?.loaded ? `${format}: pronto` : out?.requested ? `${format}: richiesto, in caricamento` : `${format}: non richiesto (${reasonOf(out?.code)})`);
        return out?.loaded === true;
      } catch { trace(`${format}: precaricamento non disponibile su questa piattaforma`); return false; } finally { preloading.delete(format); }
    })();
    preloading.set(format, task);
    return task;
  }
  let warming = null;
  // `auto` false = Ad-Free: no automatic format is asked (the rewarded one stays: it is the player's choice).
  function warmUp({ auto = true } = {}) {
    if (warming) return warming;
    warming = (async () => {
      if (!usable()) { trace('precaricamento: annunci spenti o plugin assente'); return { ok: false, code: 'not-configured' }; }
      const started = await start();
      if (!started.ok) { trace(`precaricamento fermo: ${started.code === 'no-consent' ? 'consenso mancante' : started.code === 'not-configured' ? 'non configurato' : 'SDK non inizializzato'}`); return started; }
      trace('SDK inizializzato dopo il consenso: precarico i formati');
      const jobs = [];
      if (auto && on('banner')) jobs.push(preload('banner'));
      if (auto && on('mrec')) jobs.push(preload('mrec'));
      if (auto && on('interstitial')) jobs.push(load('interstitial').then(ok => { trace(`interstitial: ${ok ? 'pronto' : 'non pronto (no-fill o timeout)'}`); return ok; }));
      if (on('rewarded')) jobs.push(load('rewarded').then(ok => { trace(`rewarded: ${ok ? 'pronto' : 'non pronto (no-fill o timeout)'}`); return ok; }));
      await Promise.allSettled(jobs);
      return { ok: true };
    })().finally(() => { warming = null; });
    return warming;
  }
  // The SDK tells when a banner / MREC arrived later than the first answer: the game asks again at once instead of waiting for its retry pause.
  try { plugin?.addListener?.('adLoaded', event => { for (const fn of loadedListeners) { try { fn(event?.format); } catch { /* a listener never breaks the adapter */ } } }); } catch { /* no plugin */ }

  const rewardedProvider = {
    kind: 'appodeal',
    async isReady() { return load('rewarded'); },
    // Resolves { completed, verified, completionId }: completed only if the SDK confirmed the completion; the id is made natively for this one video.
    async show() {
      if (!(await load('rewarded'))) return { completed: false, verified: false };
      ready.delete('rewarded');
      let out = null;
      try { out = await plugin.showAd({ format: 'rewarded' }); bump('rewarded', out?.shown === true ? 'shown' : 'refused'); } catch { bump('rewarded', 'error'); /* a failed show: nothing earned */ }
      load('rewarded');   // the next one, in the background
      return out?.shown === true && out.rewarded === true && typeof out.completionId === 'string' ? { completed: true, verified: true, completionId: out.completionId } : { completed: false, verified: false };
    }
  };

  return {
    get ids() { return ids; }, rewardedProvider, consent: () => ({ ...consent }), provider: 'appodeal',
    // A new configuration arrived: the formats follow it; a change of key or of test mode re-initialises.
    setConfig(next) { const changed = (next?.appKey ?? null) !== (ids.appKey ?? null) || next?.testing !== ids.testing; ids = next ?? resolveAppodeal(null, 'off'); if (changed) { initPromise = null; attempts = 0; failedAt = 0; ready.clear(); } if (!ids.banner?.enabled && bannerShown) this.hideBanner().catch(() => {}); },
    // Why the ads are not there: 'not-configured' (off, no plugin, no key), 'no-consent', 'error', or ok when the SDK is started.
    async status() { if (!usable()) return { ok: false, code: 'not-configured' }; return start(); },
    start, warmUp, preload, onAdLoaded(fn) { loadedListeners.add(fn); return () => loadedListeners.delete(fn); },
    async showBanner({ margin = 0 } = {}) {
      if (bannerShown || !on('banner') || !(await isReady())) return false;
      bump('banner', 'asked');
      try { const out = await plugin.showBanner({ margin }); bannerShown = out?.shown === true; bump('banner', outcomeOf(out, bannerShown)); return bannerShown; } catch { bump('banner', 'error'); return false; }
    },
    // true when there is nothing (left) to hide, false when the native hide failed: the banner may still be up, so it stays «shown» and the manager retries. Never throws (callers just await it).
    async hideBanner() { if (!bannerShown) return true; bannerShown = false; try { await plugin.hideBanner(); return true; } catch { bannerShown = true; return false; } },
    isBannerShown: () => bannerShown,
    // MREC (300 x 250): `prepareMrec` asks the provider to load one and says whether it has an ad; `showMrec(rect)` puts the native view exactly on the space the page opened for it; `moveMrec(rect)` follows
    // the page (scroll, resize; `visible: false` hides it while the space is not fully on screen); `hideMrec` takes it away. Nothing is shown unless the provider returned an ad.
    async prepareMrec() { if (!on('mrec') || !(await isReady())) return false; bump('mrec', 'asked'); try { const out = await plugin.prepareMrec?.(); const ok = out?.ready === true; bump('mrec', ok ? 'loaded' : outcomeOf(out, false)); return ok; } catch { bump('mrec', 'error'); return false; } },
    async showMrec(rect) { if (!on('mrec')) return false; try { const out = await plugin.showMrec?.(rect); const shown = out?.shown === true; bump('mrec', shown ? 'shown' : 'refused'); return shown; } catch { bump('mrec', 'error'); return false; } },
    // false = the native view is gone (the provider refused it, the Activity was recreated) or the bridge failed: the manager ends the session
    async moveMrec(rect) { try { const out = await plugin.moveMrec?.(rect); return out?.gone !== true; } catch { return false; } },
    async hideMrec() { try { await plugin.hideMrec?.(); return true; } catch { return false; } },
    metrics, noteMetric: (format, key) => bump(format, key),
    // one line with the counters of today for logcat (tag PolitAppodeal): the real fill and display rate of this install, with no network and no personal data
    traceMetrics() { try { trace(`metriche ${dayKey()}: ${JSON.stringify(metrics().today)}`); } catch { /* no plugin */ } },
    // a line for logcat (tag PolitAppodeal): why the game does or does not ask for an ad; never throws, never waits
    trace,
    async showInterstitial() {
      if (!(await load('interstitial'))) return false;
      ready.delete('interstitial');
      try { const out = await plugin.showAd({ format: 'interstitial' }); bump('interstitial', out?.shown === true ? 'shown' : 'refused'); return out?.shown === true; } catch { bump('interstitial', 'error'); return false; } finally { load('interstitial'); }
    },
    // The privacy options form (settings): accept, refuse, change or withdraw. It works after a refusal too. The state after the form is read back: a consent given now starts the SDK, a consent withdrawn stops it.
    async showPrivacyOptions() {
      if (!plugin?.showPrivacyOptions) return false;
      try {
        const info = await plugin.showPrivacyOptions();
        if (info && typeof info === 'object') {
          const before = consent.canRequestAds;
          consent = { canRequestAds: info.canRequestAds === true, status: info.status ?? consent.status, privacyOptions: info.privacyOptionsRequired === true };
          if (before && !consent.canRequestAds) { await this.hideBanner(); ready.clear(); initPromise = null; }
          else if (!before && consent.canRequestAds) { initPromise = null; attempts = 0; failedAt = 0; if (usable()) start().catch(() => {}); }
        }
        return true;
      } catch { return false; }
    },
    formats: FORMATS,
    // ui/funds-ad.js
    native: { plugin, load, used: () => ready.delete('rewarded') }
  };
}
