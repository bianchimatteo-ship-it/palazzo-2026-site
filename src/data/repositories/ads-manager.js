// The advertising policy of the game, apart from the SDK (inmobi-adapter.js) and from the rewards (ads-rewarded.js): WHEN a banner or an interstitial may be shown. Nothing here touches accounts, polls or saves.
//   · Banner: only on the secondary pages of BANNER_PAGES, never during a scene, the vote, the election night, the weekly report, a menu or the first start; hidden everywhere else.
//   · Interstitial: only when the player closes a week (a natural pause), at most one every INTERSTITIAL.everyWeeks closed weeks, never within minGapMs of another interstitial or of a rewarded video, at most perDay a day,
//     and never while an election, a campaign, the night, a scene or a vote is going on.
//   · Multiplayer: no automatic format while one is there; one interstitial may follow a finished match, only when its result was closed and the player goes back to the home (onMatchClosed).
//   · Rewarded video: always the player's choice (the button of the rewards page); this module only records the time it ended, to keep the interstitials away from it.
import { BANNER_PAGES, INTERSTITIAL } from '../ads-config.js?v=20261224-12';

const KEY = 'politicando.ads.v1';
const dayOf = ms => new Date(ms).toISOString().slice(0, 10);

// Whether the game is in a moment that must never be interrupted. `state` is the state of the store.
export function interruptible(state) {
  if (!state || !state.game) return true;   // no career open (or unknown): never a moment for an ad
  return Boolean(state.night || state.scene || state.campaign || state.vote || state.floor || state.wizard || state.ui?.outcome);
}

export function createAdsManager({ adapter, autoAdsSuppressed = () => false, bannerDelayMs = 0, random = Math.random, mrecPages = [], mrecPolicy = { delayMs: 10_000, minGapMs: 90_000, maxSessionMs: 120_000, perDay: 20 }, storage = globalThis.localStorage, now = () => Date.now(), policy = INTERSTITIAL, pages = BANNER_PAGES, bannerMinGapMs = 0, bannerMaxSessionMs = Infinity, bannerOpTimeoutMs = 8_000, bannerRetryMs = 12_000, setTimer = (fn, ms) => globalThis.setTimeout(fn, ms), clearTimer = id => globalThis.clearTimeout(id) } = {}) {
  // Storage availability is PROBED: a storage that throws (private mode, quota, blocked) means the persistent cooldown cannot be trusted, and the safe fallback below applies.
  let storageOk = true;
  const load = () => { try { const data = JSON.parse(storage?.getItem(KEY) ?? 'null'); return data && typeof data === 'object' ? data : {}; } catch { storageOk = false; return {}; } };
  const save = data => { try { storage?.setItem(KEY, JSON.stringify(data)); } catch { storageOk = false; /* no storage: the limits then hold only while the page is open */ } };
  let memory = load();
  if (!storage) storageOk = false;
  const write = patch => { memory = { ...memory, ...patch }; save(memory); };
  const policyNow = () => (typeof policy === 'function' ? policy() : policy) ?? INTERSTITIAL;   // the remote configuration may change the frequency without a new version of the app
  const formatOn = format => Boolean(adapter?.ids?.[format]?.enabled);
  // ---- Banner --------------------------------------------------------------------------------------------------
  // One viewing session never starts within `bannerMinGapMs` of the previous one ending nor runs past `bannerMaxSessionMs`
  // (data/ads-config.js: APPODEAL_BANNER, the only place the two numbers live).
  //   · the end of the last session is PERSISTED (memory.bannerEndedAt): the cooldown survives closing and reopening the app. A session still
  //     open when the app died (memory.bannerOpenAt) is closed at the latest possible moment (never later than now), so a restart can never
  //     shorten the cooldown. A clock set back is clamped to now (the wait is then at most the full cooldown). With no usable storage the
  //     cooldown starts when the manager is created: a restart never gives an immediate banner.
  //   · every adapter call is bounded by `bannerOpTimeoutMs` and can neither throw nor stay pending forever; calls run strictly one after
  //     the other (one chain, which never stays rejected), so two callers can never both show it, and a failed call never blocks the next.
  //   · a failed or timed-out show leaves the banner "not shown" and only backs off `bannerRetryMs` in memory (no impression, no cooldown);
  //     a failed hide is RETRIED on every following check, and nothing is shown again until it has succeeded.
  //   · the maximum length is enforced by its own timer (exact), by every check (render, hashchange, interval, return from background).
  const clampPast = (value, t) => (Number.isFinite(value) && value > 0 ? Math.min(value, t) : 0);
  const boot = now();
  if (memory.bannerOpenAt) { const opened = clampPast(memory.bannerOpenAt, boot); write({ bannerOpenAt: null, bannerEndedAt: Math.min(boot, Math.max(clampPast(memory.bannerEndedAt, boot), opened + (Number.isFinite(bannerMaxSessionMs) ? bannerMaxSessionMs : 0))) }); }
  let bannerEndedAt = clampPast(memory.bannerEndedAt, boot);
  if (!storageOk) bannerEndedAt = Math.max(bannerEndedAt, boot);
  let pageKey = null, pageSince = 0, bannerShown = false, bannerShownAt = 0, hidePending = false, failedAt = 0, timer = null, lastOpts = {};
  const clearExpiry = () => { if (timer !== null) { try { clearTimer(timer); } catch { /* ignored */ } timer = null; } };
  // A bounded, never-throwing adapter call. Resolves { ok, value }: ok is false on a throw, a timeout or an explicit `false` answer of a hide.
  const call = async (fn, ...args) => {
    if (typeof fn !== 'function') return { ok: true, value: undefined };
    let id;
    try {
      const value = await Promise.race([Promise.resolve().then(() => fn.apply(adapter, args)), new Promise((_, reject) => { id = setTimer(() => reject(new Error('timeout')), bannerOpTimeoutMs); })]);
      return { ok: true, value };
    } catch (error) { if (error?.message === 'timeout') { try { adapter?.noteMetric?.(fn === adapter.showBanner ? 'banner' : fn === adapter.prepareMrec ? 'mrec' : 'other', 'lost'); } catch { /* no metrics */ } } return { ok: false, value: undefined }; } finally { if (id !== undefined) { try { clearTimer(id); } catch { /* ignored */ } } }
  };
  const ended = t => { clearExpiry(); bannerShown = false; bannerEndedAt = t; write({ bannerOpenAt: null, bannerEndedAt: t }); };
  // Hides it. The session is over either way (the cooldown starts now); when the adapter reports a failure the banner may still be on screen, so a retry is owed.
  const hideNow = async (t, { session = true } = {}) => {
    const out = await call(adapter.hideBanner);
    if (session) ended(t);   // a retry of an owed hide (or the cleanup of a failed show) ends no session: its cooldown, if any, already started
    hidePending = !out.ok || out.value === false;
    return !hidePending;
  };
  const scheduleExpiry = () => {
    clearExpiry();
    if (!bannerShown || !Number.isFinite(bannerMaxSessionMs)) return;
    const left = Math.max(0, bannerShownAt + bannerMaxSessionMs - now());
    try { timer = setTimer(() => { timer = null; enqueue(() => (bannerShown && now() - bannerShownAt < bannerMaxSessionMs ? (scheduleExpiry(), false) : syncBannerNow(lastOpts))); }, left); } catch { timer = null; }
  };
  // The reason the banner is (not) asked for, written to the console (Capacitor forwards it to logcat: «Capacitor/Console») ONLY when it changes: a banner that never appears is explained by one line.
  let lastReason = null;
  const trace = reason => { if (reason === lastReason) return; lastReason = reason; try { globalThis.console?.info?.(`[ads] banner: ${reason}`); adapter?.trace?.(`banner: ${reason}`); } catch { /* no console */ } };
  const syncBannerNow = async ({ page, blocked = false, why = '' } = {}) => {
    const t = now();
    // reconcile with the adapter: a banner hidden behind our back (the floor overlay hides it directly) ends the session; a stray one that a late answer left up is hidden
    if (bannerShown && adapter?.isBannerShown?.() === false) ended(t);
    if (!bannerShown && !hidePending && adapter?.isBannerShown?.() === true) hidePending = true;
    if (hidePending && !bannerShown) { if (!(await hideNow(t, { session: false }))) return false; if (!formatOn('banner')) return false; }
    if (!formatOn('banner')) { trace('formato spento (configurazione)'); if (bannerShown) await hideNow(t); return false; }
    // Ad-Free (core/entitlements.js): every AUTOMATIC format is off, whatever the page. The rewarded videos the player chooses to watch do not go through this manager.
    if (autoAdsSuppressed()) { trace('Ad-Free attivo'); if (bannerShown) await hideNow(t); return false; }
    const wanted = Boolean(page && pages.includes(page) && !blocked);
    if (!wanted) pageSince = 0;
    if (!wanted) trace(`non richiesto: pagina «${page ?? ''}»${page && pages.includes(page) ? '' : ' fuori dall’elenco'}${blocked ? `, momento da non interrompere (${why || 'motivo non indicato'})` : ''}`);
    if (!wanted) { if (bannerShown) await hideNow(t); return false; }
    if (!bannerShown) {   // the banner comes `bannerDelayMs` after the page opened, never at once (a page that is left before is never asked)
      if (pageKey !== page || !pageSince) { pageKey = page; pageSince = t; }
      if (bannerDelayMs && t - pageSince < bannerDelayMs) { trace(`attesa di ${Math.round(bannerDelayMs / 1000)} s dall’apertura della pagina`); return false; }
    }
    if (bannerShown) {
      if (t - bannerShownAt < bannerMaxSessionMs) return true;
      await hideNow(t); return false;   // the maximum length is over: hidden, the cooldown starts now
    }
    if (hidePending) { trace('in attesa di togliere il banner precedente'); return false; }   // never show again while a hide is still owed
    if (bannerEndedAt && t - bannerEndedAt < bannerMinGapMs) { trace(`pausa di ${Math.round(bannerMinGapMs / 1000)} s dopo l’ultima sessione`); return false; }   // the cooldown since the last session is not over yet
    if (failedAt && t - failedAt < bannerRetryMs) { trace('pausa dopo un tentativo non riuscito'); return false; }   // the last attempt failed: no hammering
    trace('richiesto al plugin');
    const out = await call(adapter.showBanner);
    trace(out.ok && out.value === true ? 'mostrato' : `non mostrato (${out.ok ? 'nessun annuncio pronto o rifiutato' : 'errore o timeout'})`);   // the adapter resolves a plain boolean, not { shown }
    const after = now();
    if (out.ok && out.value === true) { bannerShown = true; bannerShownAt = after; failedAt = 0; write({ bannerOpenAt: after }); scheduleExpiry(); return true; }
    failedAt = after;
    if (!out.ok || adapter?.isBannerShown?.() === true) hidePending = true;   // an answer that never came may still put it up: it is taken down on the next check
    return false;
  };
  // ---- MREC (300 x 250) ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  // A reading page of the list (`mrecPages`) opens a space of its own at its end (`slot.open()`), the native view is put exactly there and follows it while the page scrolls (`slot.rect()`), and is taken away
  // when the page changes, a moment that must not be interrupted begins, Ad-Free is on, or its maximum stay is over. Limits: it comes `delayMs` after the page opened, never less than `minGapMs` after the previous
  // one, at most `perDay` a day, one request per session. `slot` = { open(): Promise<rect|null>, rect(): rect|null, close() }; rect = { x, y, width, height, visible }.
  const mrecRules = () => (typeof mrecPolicy === 'function' ? mrecPolicy() : mrecPolicy);
  // Lifecycle (idle → ready → shown): the ad is first PREPARED (the provider answers or not), then the space is opened and the view waits there, and only when the space is completely on screen is the view
  // shown. Nothing is counted before that: the viewing time, the daily count and the pause after it start at the first moment the rectangle is really visible, and the time counts only while it is visible (a
  // rectangle scrolled out of view stops the clock). A page left before it was ever visible leaves no trace (no count, no pause). A late answer of the provider (after the timeout) is picked up by the next
  // check (`loadedLater` lifts the pause); a view that disappeared natively ends the session; a request still open when the page is left is cancelled.
  const mrec = { state: 'idle', page: null, since: 0, shownAt: 0, visibleSince: 0, visibleMs: 0, endedAt: clampPast(memory.mrecEndedAt, boot), failedAt: 0, busy: false, slot: null, pending: false };
  const resetMrec = async (t, { counted = false } = {}) => {
    const slot = mrec.slot; mrec.slot = null;
    if (mrec.state !== 'idle' || mrec.pending) await call(adapter.hideMrec);
    try { slot?.close?.(); } catch { /* the page is gone */ }
    Object.assign(mrec, { state: 'idle', since: 0, shownAt: 0, visibleSince: 0, visibleMs: 0, page: null, pending: false, ...(counted ? { endedAt: t } : {}) });
    if (counted) write({ mrecEndedAt: t });
  };
  const startMrecView = async (slot, rect) => {
    const shown = await call(adapter.showMrec, rect);
    if (!(shown.ok && shown.value === true)) { mrec.failedAt = now(); await resetMrec(now()); return false; }
    const at = now(), today = dayOf(at);
    Object.assign(mrec, { state: 'shown', shownAt: at, visibleSince: at, visibleMs: 0, slot, failedAt: 0 });
    write({ mrecDay: today, mrecToday: (memory.mrecDay === today ? memory.mrecToday ?? 0 : 0) + 1 });   // counted when it is really on screen, not when it was prepared
    return true;
  };
  const syncMrecNow = async ({ page, blocked = false, slot = null } = {}) => {
    const t = now(), rules = mrecRules();
    const on = Boolean(slot && formatOn('mrec') && !autoAdsSuppressed() && page && mrecPages.includes(page) && !blocked);
    if (mrec.state === 'shown' || mrec.state === 'ready') {
      const counted = mrec.state === 'shown';
      const rect = on && page === mrec.page ? slot.rect?.() ?? mrec.slot?.rect?.() : null;
      if (!rect) { await resetMrec(t, { counted }); return false; }
      mrec.slot = slot;   // (the page may have been drawn again: the new slot is the one that follows the view)
      if (!counted) return rect.visible ? startMrecView(slot, rect) : false;   // ready: waits, free of any count, until the space is completely on screen
      if (rect.visible) { if (!mrec.visibleSince) mrec.visibleSince = t; } else if (mrec.visibleSince) { mrec.visibleMs += t - mrec.visibleSince; mrec.visibleSince = 0; }
      const seen = mrec.visibleMs + (mrec.visibleSince ? t - mrec.visibleSince : 0);
      if (seen >= rules.maxSessionMs || t - mrec.shownAt >= rules.maxSessionMs * 5) { await resetMrec(t, { counted: true }); return false; }   // the stay is over (visible time), or it has been parked far too long
      const moved = await call(adapter.moveMrec, rect);
      if (moved.ok && moved.value === false) { await resetMrec(t, { counted: true }); return false; }   // the native view is gone (the provider refused it, the activity was recreated): the session ends
      return true;
    }
    if (!on) { mrec.since = 0; if (mrec.pending) { mrec.pending = false; await call(adapter.hideMrec); } return false; }   // a request still open on a page that was left is cancelled
    if (mrec.page !== page || !mrec.since) { mrec.page = page; mrec.since = t; }
    if (mrec.busy || t - mrec.since < rules.delayMs) return false;
    if (mrec.endedAt && t - mrec.endedAt < rules.minGapMs) return false;
    if (mrec.failedAt && t - mrec.failedAt < Math.max(30_000, rules.minGapMs / 3)) return false;   // no request storm after a failure
    if ((memory.mrecDay === dayOf(t) ? memory.mrecToday ?? 0 : 0) >= rules.perDay) return false;
    mrec.busy = true;
    try {
      mrec.pending = true;
      const prepared = await call(adapter.prepareMrec);
      if (mrec.page !== page) return false;   // the page changed while the provider was answering: the next check cancels the request
      if (!(prepared.ok && prepared.value === true)) { mrec.failedAt = now(); return false; }   // nothing loaded: the space is never opened (no empty box)
      const rect = await slot.open();
      if (!rect) { mrec.failedAt = now(); mrec.pending = false; try { slot.close?.(); } catch { /* ignored */ } await call(adapter.hideMrec); return false; }
      Object.assign(mrec, { state: 'ready', slot, pending: false });
      return rect.visible ? await startMrecView(slot, rect) : false;
    } finally { mrec.busy = false; }
  };
  let mrecChain = Promise.resolve(false);
  // An ad that arrived after the first answer (the provider said it later): the pause after a failed attempt is lifted, the next check shows it at once.
  const loadedLater = format => { if (format === 'banner') failedAt = 0; else if (format === 'mrec') mrec.failedAt = 0; };
  try { adapter?.onAdLoaded?.(loadedLater); } catch { /* an adapter without the event */ }
  // Calls land here one after the other. The chain NEVER stays rejected: a failure of one link cannot stop the next.
  let bannerChain = Promise.resolve(false);
  const enqueue = task => (bannerChain = bannerChain.then(async () => { try { return await task(); } catch { return false; } }));
  return {
    // Safe to call as often as wanted (every render, every few seconds, a return from the background): it only talks to the adapter when
    // the wanted/shown state changes, when the session has run past its maximum length, or when a hide is owed.
    syncBanner(opts) { lastOpts = opts ?? {}; return enqueue(() => syncBannerNow(lastOpts)); },
    // The MREC follows the same single rule as the banner and has its own queue: safe to call on every render, scroll and timer tick.
    syncMrec(opts) { return (mrecChain = mrecChain.then(async () => { try { return await syncMrecNow(opts ?? {}); } catch { return false; } })); },
    mrecState: () => ({ state: mrec.state, page: mrec.page, endedAt: mrec.endedAt }),
    bannerState: () => ({ shown: bannerShown, shownAt: bannerShownAt, endedAt: bannerEndedAt, hidePending, persistent: storageOk }),
    // Called when the player closes a week. Returns true if an interstitial was shown.
    async onWeekClosed(state) {
      if (!formatOn('interstitial') || interruptible(state) || autoAdsSuppressed()) return false;   // Ad-Free: no automatic interstitial
      const rules = policyNow();
      const t = now(), today = dayOf(t);
      const weeks = (memory.weeks ?? 0) + 1;
      const shownToday = memory.day === today ? (memory.today ?? 0) : 0;
      // 4 to 6 weeks of play between two interstitials, 5 on average: the threshold is drawn at random once, kept, and drawn again after each interstitial
      const drawn = Number.isFinite(rules.weeksMin) && Number.isFinite(rules.weeksMax) ? Math.floor(rules.weeksMin + random() * (rules.weeksMax - rules.weeksMin + 1)) : rules.everyWeeks;
      const need = Number.isFinite(memory.nextWeeks) && memory.nextWeeks >= 1 ? memory.nextWeeks : drawn;
      write({ weeks, nextWeeks: need });
      if (weeks < need || shownToday >= rules.perDay) return false;
      if (t - Math.max(memory.lastInterstitial ?? 0, memory.lastRewarded ?? 0) < rules.minGapMs) return false;
      const shown = await adapter.showInterstitial();
      if (shown) write({ weeks: 0, nextWeeks: Math.floor((Number.isFinite(rules.weeksMin) ? rules.weeksMin : rules.everyWeeks) + random() * ((Number.isFinite(rules.weeksMax) ? rules.weeksMax : rules.everyWeeks) - (Number.isFinite(rules.weeksMin) ? rules.weeksMin : rules.everyWeeks) + 1)), lastInterstitial: t, day: today, today: shownToday + 1 });
      return shown;
    },
    // The only automatic ad that has to do with the Multiplayer: the result of a match that is over was read and closed, and the player chose to go back to the home. At most one for each match, and one chance only
    // (a match read again later never brings another), within the same pause and the same daily ceiling of the interstitials of the career; the count of the weeks is not touched.
    async onMatchClosed(id) {
      const key = String(id ?? ''), seen = Array.isArray(memory.matches) ? memory.matches : [];
      if (!key || seen.includes(key)) return false;
      write({ matches: [...seen, key].slice(-60) });
      if (!formatOn('interstitial') || autoAdsSuppressed()) return false;   // Ad-Free: nothing automatic
      const rules = policyNow(), t = now(), today = dayOf(t), shownToday = memory.day === today ? (memory.today ?? 0) : 0;
      if (shownToday >= rules.perDay || t - Math.max(memory.lastInterstitial ?? 0, memory.lastRewarded ?? 0) < rules.minGapMs) return false;
      const shown = await adapter.showInterstitial();
      if (shown) write({ lastInterstitial: t, day: today, today: shownToday + 1 });
      return shown;
    },
    noteRewarded() { write({ lastRewarded: now() }); },
    stats: () => ({ ...memory })
  };
}
