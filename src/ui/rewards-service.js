// What this module does and why: docs/architettura-ricompense.md (§ rewards-service.js).
import { createPlayClock, createStorageLease } from '../core/play-clock.js?v=20261227-1';
import { blocksOf, normalizeRewards, playProgress, romeDay, rewardHistory } from '../core/rewards-engine.js?v=20261227-1';
import { COMMUNITY_REWARD, DAILY_REWARD, PLAY_CLOCK, PLAY_REWARDS } from '../data/simulation/reward-rules.js?v=20261227-1';
import { rewardsJournal } from '../data/repositories/rewards-journal.js?v=20261227-1';
import { setAdRewardPoints } from '../data/simulation/reward-rules.js?v=20261227-1';
import { createRewardedAds } from '../data/repositories/ads-rewarded.js?v=20261227-1';

const RETRY_MS = 30000;
const BLOCK_KINDS = { capitale: PLAY_REWARDS.capital.everyMinutes, preparazione: PLAY_REWARDS.preparation.everyMinutes };
const NOTICE_KINDS = new Set(['deposito', 'giornaliera', 'capitale', 'preparazione', 'community']);

export function createRewardsService({ store, journal = rewardsJournal, username = () => null, claimDaily = null, syncTime = null, claimBlocks = null, claimCommunity = null, claimAd = null, claimGuestAd = null, depositApi = null, beforeClaim = async () => {}, onAdCompleted = () => {}, community = {}, ads = {}, env = {} } = {}) {
  const wall = env.wall ?? (() => Date.now());
  const storage = env.storage ?? globalThis.localStorage;
  const lease = env.lease ?? createStorageLease(storage, { wall });
  const listeners = new Set();
  let adsState = { available: false, reason: null, code: 'checking' };
  let noTimeRoute = false, timer = null, careerId = null, claiming = false, claimingCommunity = false, inflight = null, retryAt = 0, lastNotice = 0, lastSync = 0, unlisten = null;
  const communityRetry = {};
  // A completed video gives its prize (once for each id) only after the Worker has booked it: a repeated or concurrent claim is recognised there. If the Worker cannot be reached nothing is given NOW and the completion is kept
  // on the device with its id and its kind (journal.adPend): it is claimed again until there is an answer. A credit never goes unbooked, a completed video is never lost.
  // TWO rewards, ONE rewarded video (one provider, the Appodeal placement `default`, one busy guard for every way in): the kind is the one the button asked for ('sondaggi' or 'fondi'), fixed for the request by
  // data/repositories/ads-rewarded.js and sent to the Worker, which books the completion id once whatever the kind (worker.js bookAdReward). Then each kind has its own credit in the store.
  // THE REWARD CENTER (ui/deposit-service.js, worker-rewards.js): signed in, every prize goes to the deposit of the account and the player chooses the career. Loaded on demand; a Worker that does not know the route (404)
  // leaves everything as it was. Guests have no deposit: they are credited at once, on this device.
  let deposit = null, depositOn = false, live = null;   // `live`: the deposit service once loaded, so that what it holds can be read at once
  const useDeposit = () => Boolean(depositApi && username() && depositOn);
  let center = null;
  const depositService = () => depositApi ? (deposit ??= Promise.all([import('./deposit-service.js?v=20261227-1'), import('../data/rewards-center.js?v=20261227-1')]).then(([m, c]) => ((center = c), m).createDepositService({ api: depositApi, store, username, beforeClaim, device: () => journal.deviceId(), onChange: () => emit() })).then(service => (live = service))) : Promise.resolve(null);
  async function openDeposit() { const service = await depositService(); if (!service || !username()) return null; const out = await service.refresh(); depositOn = out.known ?? depositOn; await service.reconcile(); return service; }
  const DEFINITIVE = new Set([400, 403, 404, 409, 422]);
  const serverClaim = async (id, kind, extra = null) => {
    const signed = Boolean(username() && claimAd), claim = signed ? claimAd : claimGuestAd;
    if (!claim) return null;
    try { return await claim(id, store.getState().career?.id ?? null, journal.deviceId(), kind, { ...(signed && useDeposit() ? { deposit: true } : {}), ...(extra ?? {}) }); }
    catch (error) { return { failed: true, reason: DEFINITIVE.has(error?.status) ? 'rifiutato' : 'sospeso' }; }
  };
  const grantAd = async (id, kind = 'sondaggi', extra = null) => {
    // The server always validates: an account claims with its session, a guest with the id of its device (the Worker books both once for each completion id, applies the daily limit of the poll bonus and
    // answers with the points in force). Without an answer (offline, refused) nothing is credited. `claimGuestAd` is absent only in tests of the engine without a server — never for the personal funds.
    // Without the deposit the treasury and the preparation can be refused here (no party, preparation at 100): checked BEFORE the Worker books the completion, so that a booked completion is never lost.
    const resource = kind === 'tesoreria' || kind === 'preparazione';
    if (resource && !useDeposit()) { const status = await store.adExtraStatus(kind); if (!status.ok) return { ok: false, reason: 'non-applicabile' }; }
    const answer = await serverClaim(id, kind, extra);
    if (answer?.reason === 'sospeso') { journal.adPend({ scope: scope(), id, kind, extra, at: new Date(wall()).toISOString(), career: store.getState().career?.id ?? null }); return { ok: false, reason: 'sospeso' }; }
    if (answer?.deposit) { journal.adSettled(id); if (answer.credited) { onAdCompleted(); depositNotice(`video-${id}`, kind); refreshDeposit(); } return answer.credited ? { ok: true, deposit: true } : { ok: false, reason: 'duplicato' }; }
    if (kind === 'xp' && answer?.ok) { journal.adSettled(id); return answer.credited ? { ok: true } : { ok: false, reason: 'limite' }; }
    if (['raddoppio', 'xp'].includes(kind)) return { ok: false, reason: answer?.reason ?? 'rifiutato' };
    if ((kind === 'fondi' || resource) && !answer) return { ok: false, reason: 'rete' };
    if (answer) {
      if (answer.failed) return { ok: false, reason: answer.reason };
      if (answer.duplicate) return { ok: false, reason: 'duplicato' };
      if (!answer.ok) return { ok: false, reason: 'rifiutato' };
      if (answer.reward !== undefined && answer.reward !== kind) return { ok: false, reason: 'rifiutato' };   // the Worker booked another kind: nothing is credited here
      if (kind === 'sondaggi' && answer.points !== undefined) setAdRewardPoints(answer.points);
    }
    if (kind === 'tesoreria') return store.claimTreasuryAdReward(id);
    if (kind === 'preparazione') return store.claimPrepAdReward(id);
    if (kind === 'fondi') return store.claimFundsAdReward(id);   // 1.000 € to the personal funds of the career (core/funds-credit.js)
    const out = store.claimAdReward(id);
    if (out?.ok) onAdCompleted();
    return out;
  };
  // The videos whose claim had no answer, claimed again (once a minute at most, and at every opening): the prize is the one fixed when the video was watched. A refusal closes it; no answer leaves it where it is.
  let settlingAds = false, adsRetryAt = 0;
  async function settlePendingAds(force = false) {
    const list = journal.adPending?.(scope()) ?? [];
    if (!list.length || settlingAds || (!force && wall() < adsRetryAt)) return;
    settlingAds = true; adsRetryAt = wall() + 60_000;
    try { for (const item of list) { const out = await grantAd(item.id, item.kind, item.extra ?? null); if (out?.reason === 'sospeso') break; if (out?.reason !== 'non-applicabile' && out?.reason !== 'senza-carriera') journal.adSettled(item.id); } } finally { settlingAds = false; emit(); }
  }
  const depositNotice = (id, source) => { journal.noticeAdd({ id: `deposito-${id}`, kind: 'deposito', at: new Date(wall()).toISOString(), reward: source, amount: 1, resource: 'Deposito premi' }); };
  const refreshDeposit = () => { depositService().then(service => service?.refresh()).then(() => emit()).catch(() => {}); };
  const rewardedAds = createRewardedAds({ ...ads, grant: grantAd });
  // ui/funds-ad.js: the offer of the personal funds on the same video (Android, where the native Appodeal bridge is there), loaded on demand
  let funds = null;
  const fundsAds = () => ads.native ? (funds ??= import('./funds-ad.js?v=20261227-1').then(m => m.createFundsAds({ store, rewarded: rewardedAds, deposit: useDeposit, onChange: emit }))) : Promise.resolve(null);
  const scope = () => journal.scope(username());
  const playing = () => Boolean(store.hasCareer?.() && store.getState().game && store.getState().game.status !== 'ended' && (env.playing ? env.playing() : true));
  const emit = () => { for (const fn of listeners) { try { fn(); } catch { /* a listener must not stop the clock */ } } };

  // ---------- the time of an account ----------
  // The spans counted here go to the Worker in requests of at most SPANS_PER_REQUEST; each one leaves the queue only when the Worker says it applied it (or refused it for good: it is then written to the log of what was lost).
  // What the Worker did not examine, and everything after a failed request, stays queued and goes again, in the same request or the next: nothing is lost silently and, as the Worker remembers the numbers it applied, nothing is counted twice.
  // Local figure = what the Worker holds + what is not delivered yet, so that nothing is counted twice and nothing is lost. Guests have only the journal of the device.
  const SPANS_PER_REQUEST = 50, ROUNDS = 40;
  async function send() {
    const user = username();
    if (!user || !syncTime) return false;
    lastSync = wall();
    const key = scope(), device = journal.deviceId();
    for (let round = 0; round < ROUNDS; round++) {
      const day = romeDay(wall()), state = store.getState(), current = state.career?.id ?? null;
      const chunk = journal.queuePeek(key, SPANS_PER_REQUEST);
      const body = { device, now: wall(), spans: chunk.map(({ q, c, s, e }) => ({ q, c, s, e })), ...(current && state.game ? { career: { id: current, baseMs: Math.max(0, normalizeRewards(state.game.rewards).playMs - journal.queuedMs(key, current)) } } : {}) };
      let answer;
      try { answer = await syncTime(body); } catch (error) { if (error?.status === 404 || error?.status === 405) noTimeRoute = true; return false; }
      if (!answer?.ok) return false;
      const acked = Array.isArray(answer.acked) ? answer.acked : [], rejected = Array.isArray(answer.rejected) ? answer.rejected : [];
      journal.queueAck(key, acked, rejected);
      if (answer.day === day && Number.isFinite(answer.dayMs)) journal.setDaily(key, day, { ms: Math.max(journal.daily(key, day).ms, answer.dayMs + journal.queuedMs(key, null, span => romeDay(span.e) === day)) });
      const total = answer.careers?.[current];
      if (current && Number.isFinite(total) && store.getState().career?.id === current) {
        const deposited = useDeposit() ? await depositTime(current, total) : null;
        if (deposited !== false && store.getState().career?.id === current) store.confirmPlayTime(total, journal.queuedMs(key, current), { at: new Date(wall()).toISOString(), ...(deposited ? { deposited } : {}) });
      }
      if (!chunk.length || acked.length + rejected.length === 0 || !journal.queued(key).length) break;
    }
    await sendBlocks();
    emit();
    return true;
  }
  // With the Reward Center the Worker finds the blocks of 30/60 minutes its merged time has completed and puts them in the deposit; the career only takes note of the numbers. Asked only when a block is due.
  // false = no answer: nothing is credited now (it is asked again at the next delivery).
  async function depositTime(career, total) {
    const paid = normalizeRewards(store.getState().game.rewards), due = blocksOf(total, BLOCK_KINDS.capitale) > paid.paidCapital || blocksOf(total, BLOCK_KINDS.preparazione) > paid.paidPrep;
    if (!due) return { capital: paid.paidCapital, prep: paid.paidPrep };
    let answer; try { answer = await claimBlocks({ careerId: career, device: journal.deviceId(), deposit: true, paid: { capitale: paid.paidCapital, preparazione: paid.paidPrep } }); } catch { return false; }
    if (!answer?.deposit) return null;
    for (const item of answer.issued ?? []) depositNotice(`tempo-${career}-${item.kind}-${item.n}`, 'tempo');
    if (answer.issued?.length) refreshDeposit();
    return { capital: answer.blocks?.capitale ?? 0, prep: answer.blocks?.preparazione ?? 0 };
  }
  // One request at a time (a call made while another is on its way waits for it; what was counted meanwhile goes with the next).
  const sync = () => (inflight ??= send().finally(() => { inflight = null; }));

  // The blocks of 30/60 minutes credited here are confirmed to the Worker, which records each one once for the account and career (and checks that its merged time reaches it). A confirmation that fails stays and is tried again.
  async function sendBlocks() {
    const user = username();
    if (!user || !claimBlocks) return;
    const key = scope(), pending = journal.blocks(key);
    for (const career of [...new Set(pending.map(item => item.career))]) {
      const claims = pending.filter(item => item.career === career).map(({ kind, n }) => ({ kind, n }));
      let answer; try { answer = await claimBlocks({ careerId: career, device: journal.deviceId(), claims }); } catch { continue; }
      for (const result of answer?.results ?? []) if (result.status !== 'short') journal.blockDone(key, { career, kind: result.kind, n: result.n });
    }
  }

  // ---------- the notices ----------
  // Every credit that actually happened becomes a notice that stays on the device until the player dismisses it (a refresh does not lose it); the page shows them one after the other.
  function onCredit(entry, creditedCareer) {
    if (NOTICE_KINDS.has(entry.kind)) journal.noticeAdd({ id: entry.id, kind: entry.kind, at: entry.at, requested: entry.requested, amount: entry.amount, resource: entry.resource, minutes: entry.minutes ?? null, reward: entry.reward ?? null });
    const everyMinutes = BLOCK_KINDS[entry.kind];
    if (everyMinutes && username() && Number.isFinite(entry.minutes)) journal.blockAdd(scope(), { career: creditedCareer, kind: entry.kind, n: Math.round(entry.minutes / everyMinutes) });
    emit();
  }

  // Credits the daily reward to the career that is open now. With no career open (or a game that cannot take it) the reward is OWED: it stays in the journal and is credited at the first moment a career is playing.
  function credit(key, day, id, origin) {
    const at = new Date(wall()).toISOString();
    const entry = playing() ? store.creditDailyReward({ id, day, at }) : null;
    const done = Boolean(entry) || Boolean(playing() && store.getState().game?.rewards?.daily?.includes(id));
    journal.setDaily(key, day, done ? { state: 'claimed', claim: { id, at, careerId: store.getState().career?.id ?? origin, credited: Boolean(entry) } } : { state: 'owed', claim: { id, at, careerId: origin } });
    return done;
  }

  // ---------- the daily reward ----------
  // 5 minutes of the Rome day. NOTHING IS TAKEN BY ITSELF: the prize becomes «ready» and only «Riscatta» (claimDailyPrize) claims it; «Più tardi» leaves it for the week.
  const dayMs = DAILY_REWARD.minutes * 60000;
  const isDone = state => state === 'claimed' || state === 'claimed-elsewhere';
  function readyDays() {
    const key = scope(), today = romeDay(wall()), record = journal.daily(key, today), oldest = romeDay(wall() - 6 * 86_400_000);
    const server = useDeposit() ? live?.snapshot().data?.ready ?? [] : [];
    const days = new Set([...(journal.ready?.(key) ?? []), ...server.map(item => item.day), ...(record.state === 'ready' ? [today] : [])]);
    if (isDone(record.state) || record.state === 'owed') days.delete(today);
    return [...days].filter(day => day >= oldest && day <= today).sort();
  }
  // what is to be shown of one ready day: the prize of the rotation for an account with the deposit, the fixed one otherwise
  const prizeOf = day => {
    if (!useDeposit()) return { day, title: 'Fondi personali', options: [{ type: 'funds', amount: DAILY_REWARD.amount }] };
    const told = live?.snapshot().data?.ready?.find(item => item.day === day);
    return told ? { day, ...told } : center ? { day, title: center.rotationOf(day).title, ...center.payloadOfDay(day) } : null;
  };
  function mark(key, day) {
    const record = journal.daily(key, day);
    if (record.state !== 'counting' || record.ms < dayMs) return;
    journal.setDaily(key, day, { state: 'ready' }); journal.readyAdd?.(key, day); emit();
  }
  // The clock only marks the day as ready; what it does again by itself is what the player already asked for: a claim without an answer, a credit waiting for a career.
  async function settleDaily(force = false) {
    const day = romeDay(wall()), key = scope();
    mark(key, day);
    const record = journal.daily(key, day);
    if (claiming || !['pending', 'owed'].includes(record.state)) return;
    if (record.state === 'owed') { if (playing()) { credit(key, day, `giornaliera-${key}-${day}`, record.claim?.careerId ?? null); emit(); } return; }
    if (!force && wall() < retryAt) return;
    await takeDaily(day, record.option ?? null);
  }
  // For an account the Worker checks the minutes it holds and takes the claim in one atomic step; whatever it answers, a claim it gave to this device is never lost.
  async function takeDaily(day, option) {
    if (claiming) return { ok: false, reason: 'occupato' };
    const key = scope(), today = romeDay(wall()), id = `giornaliera-${key}-${day}`, now = day === today;
    const set = patch => { if (now) journal.setDaily(key, day, patch); };   // (the record of the journal is of today only: an older day lives in the list of the ready ones)
    claiming = true;
    const origin = store.getState().career?.id ?? null;
    try {
      if (username() && claimDaily) {
        let answer;
        try {
          await sync();
          answer = await claimDaily(origin, journal.deviceId(), useDeposit(), { ...(now ? {} : { day }), ...(option != null ? { option } : {}) });
        } catch (error) {
          if (error?.status === 409) { journal.readyDone?.(key, day); refreshDeposit(); return { ok: false, reason: 'non-disponibile' }; }
          // offline, the service does not answer or does not know the route: the claim waits and is tried again (nothing is credited without the confirmation, so a day cannot be paid on two devices)
          set({ state: 'pending', option, reason: error?.code ?? 'errore' }); retryAt = wall() + RETRY_MS; return { ok: false, reason: 'rete' };
        }
        if (answer?.short) { set({ state: 'counting', ms: Math.max(journal.daily(key, day).ms, answer.dayMs ?? 0) }); journal.readyDone?.(key, day); retryAt = wall() + RETRY_MS; return { ok: false, reason: 'tempo' }; }
        if (answer?.deposit) {
          const at = new Date(wall()).toISOString(); set({ state: 'claimed', claim: { id, at, careerId: null, credited: false, deposit: true, ledgerId: answer.ledgerId ?? null } }); journal.readyDone?.(key, day);
          await depositService().then(service => service?.refresh()).catch(() => {});
          return { ok: true, deposit: true, ledgerId: answer.ledgerId ?? null };
        }
        if (!answer?.claimed && !answer?.mine) { set({ state: 'claimed-elsewhere', claim: null }); journal.readyDone?.(key, day); return { ok: false, reason: 'altrove' }; }
      }
      journal.readyDone?.(key, day);
      if (now) { const done = credit(key, day, id, origin); journal.noticeDismiss?.(id); return { ok: true, credited: done }; }   // (the window that claimed it says so itself)
      const at = new Date(wall()).toISOString();
      if (playing()) { store.creditDailyReward({ id, day, at }); journal.noticeDismiss?.(id); return { ok: true, credited: true }; }
      journal.readyAdd?.(key, day); return { ok: false, reason: 'senza-carriera' };
    } finally { claiming = false; emit(); }
  }
  // «Riscatta»: the only way a ready prize is taken.
  function claimDailyPrize({ day = null, option = null } = {}) {
    const days = readyDays(), wanted = day ?? days.at(-1);
    if (!wanted || !days.includes(wanted)) return Promise.resolve({ ok: false, reason: 'non-disponibile' });
    return takeDaily(wanted, option);
  }

  // ---------- the community reward (Instagram): a self-declaration, once for each account (for each device, for a guest) ----------
  // On iPhone and iPad the Instagram incentive is OFF (first App Store release: the App Store rules on rewards for actions on social networks are still to be verified, docs/app-store-apple.md): the card keeps the link to
  // the profile, with no word of a prize, and nothing can be claimed. Android and the web are untouched. `env.ios` lets the tests choose the platform.
  const onIos = () => env.ios ?? (/iPad|iPhone|iPod/.test(globalThis.navigator?.userAgent ?? '') || (globalThis.navigator?.platform === 'MacIntel' && (globalThis.navigator?.maxTouchPoints ?? 0) > 1));
  const IOS_OFF = new Set(['instagram']);
  const communityOn = id => !(IOS_OFF.has(id) && onIos()) && Boolean(community[id] ?? COMMUNITY_REWARD[id]?.enabled);
  const communityId = (id, key) => `comunita-${id}-${key}`;
  // The player went to the profile (the page opened the link): from now the claim button is there. Nothing is checked on the social network.
  function visitCommunity(id) {
    if (!communityOn(id)) return false;
    const key = scope(), record = journal.community(key, id);
    if (record.state === 'idle') journal.setCommunity(key, id, { state: 'visited', visitedAt: new Date(wall()).toISOString() });
    emit(); return true;
  }
  async function settleCommunity(id, force = false) {
    const key = scope(), spec = COMMUNITY_REWARD[id], record = journal.community(key, id);
    if (!spec || claimingCommunity || !['claiming', 'pending', 'owed'].includes(record.state)) return { ok: false, state: record.state };
    const claimId = communityId(id, key), origin = store.getState().career?.id ?? null;
    const settle = () => {
      const at = new Date(wall()).toISOString();
      const entries = playing() ? store.creditCommunityReward(spec, { id: claimId, at }) : null;
      const ok = Boolean(entries) || Boolean(playing() && store.getState().game?.rewards?.community?.includes(claimId));
      journal.setCommunity(key, id, ok ? { state: 'claimed', claim: { id: claimId, at, careerId: store.getState().career?.id ?? origin } } : { state: 'owed', claim: { id: claimId, at, careerId: origin } });
      return ok;
    };
    if (record.state === 'owed') { if (playing()) settle(); emit(); return { ok: true, state: journal.community(key, id).state }; }
    if (!force && wall() < (communityRetry[id] ?? 0)) return { ok: false, state: record.state };
    claimingCommunity = true;
    try {
      if (username() && claimCommunity) {
        let answer;
        try { answer = await claimCommunity(id, origin, journal.deviceId(), useDeposit()); }
        catch (error) { journal.setCommunity(key, id, { state: 'pending', reason: error?.code ?? 'errore' }); communityRetry[id] = wall() + RETRY_MS; return { ok: false, state: 'pending' }; }
        if (answer?.deposit) { journal.setCommunity(key, id, { state: answer.claimed ? 'claimed' : 'claimed-elsewhere', claim: null }); if (answer.claimed) { depositNotice(`community-${id}`, 'community'); refreshDeposit(); } return { ok: Boolean(answer.claimed), state: journal.community(key, id).state }; }
        if (!answer?.claimed && !answer?.mine) { journal.setCommunity(key, id, { state: 'claimed-elsewhere', claim: null }); return { ok: false, state: 'claimed-elsewhere' }; }
      }
      settle();
      return { ok: true, state: journal.community(key, id).state };
    } finally { claimingCommunity = false; emit(); }
  }
  // «Ho seguito, riscuoti»: needs the profile to have been opened from the page, a career to credit and the reward to be on.
  async function claimCommunityReward(id) {
    const key = scope(), record = journal.community(key, id);
    if (!communityOn(id)) return { ok: false, reason: 'non-attiva' };
    if (!playing() && !useDeposit()) return { ok: false, reason: 'senza-carriera' };
    if (record.state === 'claimed' || record.state === 'claimed-elsewhere') return { ok: false, reason: 'già-riscossa' };
    if (record.state === 'idle') return { ok: false, reason: 'non-visitato' };
    if (record.state === 'visited') journal.setCommunity(key, id, { state: 'claiming' });
    return settleCommunity(id, true);
  }

  // With an account and a Worker that merges the time, the blocks are credited from the Worker's confirmation; a Worker that does not know the route (404/405) leaves the device's own count in charge.
  const authoritative = () => Boolean(username() && syncTime && !noTimeRoute);
  const onTime = ms => {
    store.setRewardsAuthoritative?.(authoritative());
    const state = store.getState();
    if (state.career?.id !== careerId) { careerId = state.career?.id ?? null; store.reconcileRewards?.(); if (depositApi) reopenDeposit(); }
    store.addPlayTime(ms, { at: new Date(wall()).toISOString() });
    const day = romeDay(wall()), key = scope();
    journal.addDailyMs(key, day, ms);
    if (username() && careerId) { journal.queueAdd(key, careerId, wall() - ms, wall()); if (wall() - lastSync >= PLAY_CLOCK.syncEveryMs) sync(); }
    settleDaily(); settlePendingAds();
    for (const id of Object.keys(COMMUNITY_REWARD)) settleCommunity(id);
    if (wall() - lastNotice >= 1000) { lastNotice = wall(); emit(); }
  };
  const clock = createPlayClock({ now: env.now, visible: env.visible ?? (() => globalThis.document?.visibilityState !== 'hidden' && (globalThis.document?.hasFocus?.() ?? true)), active: playing, lease, onTime });

  // The deposit is read when the player or the career changes: what the Worker fixed to this career and never saw confirmed is applied now (on whatever device the career is opened).
  let depositUser = null;
  const reopenDeposit = () => { depositUser = username(); if (!depositUser || !depositApi) { depositOn = false; return Promise.resolve(null); } return openDeposit().then(() => emit()).catch(() => null); };
  const service = {
    deposit: depositService, usesDeposit: useDeposit, openDeposit, settlePendingAds, pendingAds: () => journal.adPending?.(scope()) ?? [],
    // The one free prize of the day, doubled by one video (the completion is claimed for that prize: the Worker accepts one).
    double: ledgerId => rewardedAds.watch('raddoppio', { ledgerId }), passVideo: () => rewardedAds.watch('xp'),
    // Starts listening to the credits (notices and block confirmations). start() does it; tests that drive the clock by hand call it themselves.
    listen() { store.setRewardsAuthoritative?.(authoritative()); if (!unlisten) unlisten = store.onRewardCredit?.(onCredit) ?? null; },
    unlisten() { unlisten?.(); unlisten = null; },
    start() {
      if (timer) return;
      service.listen();
      const stopCounting = () => { clock.suspend(); sync(); };
      globalThis.addEventListener?.('pagehide', stopCounting); globalThis.addEventListener?.('blur', stopCounting);
      globalThis.document?.addEventListener?.('visibilitychange', () => { if (globalThis.document.visibilityState === 'hidden') stopCounting(); });
      timer = setInterval(() => { const state = store.getState(); if (state.career?.id !== careerId) { clock.reset(); careerId = state.career?.id ?? null; sync(); reopenDeposit(); } if (username() !== depositUser) reopenDeposit(); clock.tick(); }, PLAY_CLOCK.tickMs);
      timer.unref?.();
      reopenDeposit().then(() => { sync(); settlePendingAds(true); }); service.refreshAds();
    },
    stop() { if (timer) clearInterval(timer); timer = null; clock.suspend(); unlisten?.(); unlisten = null; },
    tick: () => clock.tick(), suspend: () => clock.suspend(), clock, lease, journal, ads: rewardedAds,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    settleDaily, claimDailyPrize, readyDays, prizeOf, sync, idle: () => Promise.all([inflight]).then(() => undefined),
    visitCommunity, claimCommunity: claimCommunityReward, settleCommunity,
    // The notices still to show, oldest first (one dismissal each), so that several credits in a row never overwrite each other.
    notices: () => journal.notices(),
    // the window of a ready prize is shown once for each of them (also after a reload): the newest one not shown yet, or null
    popupDue() { const key = scope(); return readyDays().reverse().find(day => prizeOf(day) && !journal.popupSeen?.(key, day)) ?? null; },
    popupShown(day) { journal.popupShown?.(scope(), day); },
    // the prizes of the day in the deposit that a video can still double
    doublable: () => (useDeposit() ? live?.snapshot().data?.doublable ?? [] : []),
    dismissNotice(id) { journal.noticeDismiss(id); emit(); },
    // What the page shows (nothing about donors or how long the effects of the videos last). The availability of the videos is asked of the provider now and then (refreshAds), not at every draw.
    snapshot() {
      const state = store.getState();
      const day = romeDay(wall()), key = scope();
      const daily = journal.daily(key, day);
      const communities = Object.fromEntries(Object.values(COMMUNITY_REWARD).map(spec => [spec.id, { enabled: communityOn(spec.id), platform: spec.platform, linkWhenOff: Boolean(spec.linkWhenOff) || (IOS_OFF.has(spec.id) && onIos()), url: spec.url, funds: spec.funds, capital: spec.capital, state: journal.community(key, spec.id).state, guest: !username() }]));
      return {
        ready: readyDays().map(prizeOf).filter(Boolean), doublable: useDeposit() ? live?.snapshot().data?.doublable ?? [] : [],
        daily: { amount: DAILY_REWARD.amount, minutes: DAILY_REWARD.minutes, ms: Math.min(daily.ms, DAILY_REWARD.minutes * 60000), state: daily.state, day, guest: !username() },
        play: playProgress(state.game), history: rewardHistory(state.game),
        community: communities,
        lost: username() ? journal.lost(key) : { ms: 0, log: [] },
        ads: { ...adsState }, playing: playing(), deposit: useDeposit(), pendingAds: service.pendingAds().length
      };
    },
    funds: fundsAds,
    async refreshAds() { const availability = await rewardedAds.availability(); adsState = { available: availability.ok, reason: availability.reason, code: availability.code ?? (availability.ok ? 'ready' : 'not-configured') }; if (adsState.code !== 'not-configured') fundsAds().then(f => f?.refresh()).catch(() => {}); emit(); return adsState; }
  };
  return service;
}
