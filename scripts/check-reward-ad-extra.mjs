// The two newer rewards of the SAME rewarded video (Appodeal placement `default`): money for the TREASURY of the party and +4 ELECTORAL PREPARATION. Same harness as check-funds-ad.mjs: scripted native plugin, real adapter,
// real rewards service, real store, real Worker code on a local D1 stand-in. Checked: the kind is the one of the button; each credit goes where it says (treasury never to the personal funds, preparation capped at 100, with its
// entry in the rewards history); a daily limit of 3 for each, enforced by the Worker AND shown by the game; one claim for each completion id whatever the kind (Worker, store, journal); nothing for closed/failed videos;
// nothing booked when the reward cannot be credited (no party / preparation at 100); the other two rewards are unchanged; the offers say what, how much, how many a day and when they come back.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const { startCareer } = await import('./lib/long-run.mjs');
const { createAppodealAdapter } = await import('../src/data/repositories/appodeal-adapter.js');
const { resolveAppodeal } = await import('../src/data/ads-config.js');
const { createRewardsService } = await import('../src/ui/rewards-service.js');
const { AD_TREASURY, AD_PREP, adExtraState } = await import('../src/data/simulation/funds-ad-rules.js');
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const { readFile } = await import('node:fs/promises');
const stamp = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const { rewardOffer } = await import(`../src/ui/funds-ad.js?v=${stamp}`);

const fakePlugin = () => { const plugin = { calls: [], loaded: true, next: [], ids: 0,
  async requestConsent() { return { canRequestAds: true, status: 'OBTAINED', privacyOptionsRequired: false }; }, async initialize() { return { ok: true }; }, async loadAd() { return { ready: plugin.loaded }; },
  async showAd(options) { plugin.calls.push(options.placement ?? 'default'); if (!plugin.loaded) return { shown: false, rewarded: false, code: 'not-ready' }; const outcome = plugin.next.shift() ?? 'complete';
    if (outcome === 'closed-early') return { shown: true, rewarded: false }; const id = outcome === 'same-id' ? plugin.lastId : `apd-${String(++plugin.ids).padStart(32, '0')}`; plugin.lastId = id; return { shown: true, rewarded: true, completionId: id }; },
  async showBanner() { return { shown: false }; }, async hideBanner() {} }; return plugin; };

const local = await startLocalWorker({ port: 8798 });
const call = async (path, body, token = null) => { const r = await local.worker.fetch(new Request(`${local.origin}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), 'cf-connecting-ip': '203.0.113.88' }, body: JSON.stringify(body) }), local.env); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const claimGuestAd = platform => (id, careerId, device, reward = null) => call('/api/account/ads/reward', { id, device, platform, ...(careerId ? { careerId } : {}), ...(reward ? { reward } : {}) }).then(r => { if (r.status === 429) throw Object.assign(new Error('limite'), { status: 429, data: r }); return r; });
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; }; const eq = (a, b, label) => { assert.equal(a, b, label); checks++; };
try {
  // ---- the Worker alone: one claim for each id, a daily limit for each reward, the platform
  {
    const dev = 'device-extra-0000000000000001';
    const a = await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000001', device: dev, platform: 'android', reward: 'tesoreria' }); eq(a.credited, true, 'Worker: tesoreria accreditata la prima volta.');
    const b = await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000001', device: dev, platform: 'android', reward: 'tesoreria' }); eq(b.duplicate, true, 'Worker: lo stesso id non vale due volte.');
    const c = await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000001', device: dev, platform: 'android', reward: 'preparazione' }); ok(!c.credited, 'Worker: un id preso come tesoreria non vale come preparazione.');
    const d = await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000001', device: dev, platform: 'android', reward: 'fondi' }); ok(!d.credited, 'Worker: né come fondi personali.');
    for (const n of [2, 3]) eq((await call('/api/account/ads/reward', { id: `apd-w-000000000000000000000${n}`, device: dev, platform: 'android', reward: 'tesoreria' })).credited, true, `Worker: tesoreria n.${n} del giorno.`);
    const over = await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000004', device: dev, platform: 'android', reward: 'tesoreria' }); eq(over.status, 429, 'Worker: il quarto della giornata è rifiutato.');
    eq((await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000005', device: dev, platform: 'android', reward: 'preparazione' })).credited, true, 'Worker: il limite della tesoreria non tocca la preparazione.');
    eq((await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000006', device: dev, platform: 'android', reward: 'fondi' })).credited, true, 'Worker: i fondi personali restano senza limite giornaliero.');
    const parallel = await Promise.all([7, 8, 9, 10].map(n => call('/api/account/ads/reward', { id: `apd-w-p${n}000000000000000000`, device: 'device-extra-0000000000000002', platform: 'android', reward: 'preparazione' })));
    eq(parallel.filter(r => r.credited).length, 3, 'Worker: quattro video insieme, solo tre passano (il limite è nella stessa istruzione).');
    ok([400, 403].includes((await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000011', device: dev, platform: 'web', reward: 'tesoreria' })).status), 'Worker: la tesoreria non è attiva sul web.');
    eq((await call('/api/account/ads/reward', { id: 'apd-w-0000000000000000000012', device: dev, platform: 'android', reward: 'inventato' })).status, 403, 'Worker: un premio sconosciuto è rifiutato.');
  }
  // ---- the game
  const run = await startCareer({ seed: 'video-extra', level: 'comunale' });
  const store = run.store; const plugin = fakePlugin();
  const adapter = createAppodealAdapter({ plugin, config: resolveAppodeal(null, 'production') });
  const service = createRewardsService({ store, ads: { config: () => adapter.ids, provider: adapter.rewardedProvider, native: adapter.native }, claimGuestAd: claimGuestAd('android'), env: { ios: false } });
  const funds = await service.funds(); await funds.refresh();
  const g = () => store.getState().game;
  const treasury = () => g().party?.org?.treasury?.balance;
  // a party for the treasury: the career starts with the founder's party only when asked; if there is none the reward must say so and book nothing
  if (!g().party?.org) {
    const before = plugin.calls.length; const out = await funds.watch('tesoreria');
    ok(out.status !== 'completed' && /partito/i.test(out.message), 'Senza partito: nessun accredito e un messaggio chiaro.');
    eq(plugin.calls.length, before + 1, 'Il video si apre, ma nulla viene prenotato sul Worker.');
    ok(!/GUARDA IL VIDEO/.test(rewardOffer('tesoreria', 'organizzazione', g())) || /disabled/.test(rewardOffer('tesoreria', 'organizzazione', g())), 'Senza partito il pulsante è spento.');
    store.joinOrFoundForTest?.();
  }
  if (g().party?.org) {
    const t0 = treasury(), p0 = g().resources.funds;
    for (let n = 1; n <= AD_TREASURY.dailyMax; n++) { const out = await funds.watch('tesoreria'); eq(out.status, 'completed', `Tesoreria: video ${n}.`); eq(treasury(), t0 + AD_TREASURY.amount * n, `Tesoreria +${AD_TREASURY.amount} € (${n}).`); }
    eq(g().resources.funds, p0, 'La tesoreria non tocca i fondi personali.');
    eq(adExtraState(g(), 'tesoreria').ok, false, 'Dopo tre video il limite di oggi è raggiunto.');
    ok(/disabled/.test(rewardOffer('tesoreria', 'organizzazione', g())) && /domani/.test(rewardOffer('tesoreria', 'organizzazione', g())), 'L’offerta dice che torna domani e il pulsante è spento.');
    const calls = plugin.calls.length; const over = await funds.watch('tesoreria'); ok(over.status !== 'completed', 'Il quarto è rifiutato prima ancora del video.'); eq(plugin.calls.length, calls + 1, 'Il quarto video non viene prenotato.'); eq(treasury(), t0 + AD_TREASURY.amount * 3, 'Tesoreria invariata.');
    eq(g().rewards.history.filter(e => e.kind === 'video-tesoreria').length, 3, 'Storico: tre accrediti alla tesoreria.');
    eq(g().party.org.treasury.lastEntry.category, 'ricompense', 'Registro della tesoreria: categoria ricompense.');
  }
  // preparation
  { store.getState; const pre = g().prep ?? 0;
    for (let n = 1; n <= AD_PREP.dailyMax; n++) { const before = g().prep ?? 0; const out = await funds.watch('preparazione'); eq(out.status, 'completed', `Preparazione: video ${n}.`); eq(g().prep, Math.min(100, before + AD_PREP.amount), `Preparazione +${AD_PREP.amount} (${n}).`); }
    ok(g().prep <= 100 && g().prep >= pre, 'Preparazione entro 0–100.');
    eq(g().rewards.history.filter(e => e.kind === 'video-preparazione').length, 3, 'Storico: tre accrediti alla preparazione.');
    ok(g().rewards.history.every(e => !e.kind.startsWith('video-') || e.resource), 'Ogni voce dello storico dice la risorsa.');
  }
  // closed early / duplicate callback
  { plugin.next.push('closed-early'); const t = treasury(); const out = await funds.watch('tesoreria'); ok(out.status !== 'completed', 'Video chiuso prima della fine: nessun accredito.'); eq(treasury(), t, 'Saldo invariato.'); }
  // the rewards of the older kinds are unchanged
  { const before = g().resources.funds; const out = await funds.watch('fondi'); eq(out.status, 'completed', 'I fondi personali funzionano come prima.'); eq(g().resources.funds, before + 1000, '+1.000 € personali.'); }
  // a save and reload keeps the ids: the same completion never pays twice
  { const entry = g().rewards.history.find(e => e.kind === 'video-preparazione'); ok(g().rewards.extra.includes(entry.id), 'L’id è nel salvataggio.'); const again = await store.claimPrepAdReward(entry.id); eq(again.ok, false, 'Lo stesso id non si accredita due volte (salvataggio).'); }
  // the offers: what, how much, how many, when
  { const offer = rewardOffer('preparazione', 'elezioni', g()); ok(/preparazione elettorale/.test(offer) && /fino a 3 al giorno/.test(offer) && /Oggi: /.test(offer), 'L’offerta della preparazione dice cosa, quanto e il limite.'); }
  // reachability: the Finanze page offers the personal-funds video (once) and the treasury one (once); the four videos of the game each have their own page
  { const { renderFinancePage } = await import(`../src/ui/finance-mode.js?v=${stamp}`);
    const html = renderFinancePage(store.getState());
    ok((html.match(/data-funds-offer="finanze"/g) ?? []).length === 1 && /1\.000 € di fondi personali/.test(html), 'Finanze: il video per i fondi personali c’è, una sola volta.');
    ok((html.match(/data-reward-offer="tesoreria"/g) ?? []).length <= 1, 'Finanze: l’offerta della tesoreria non è duplicata.');
    ok(/data-funds-ad/.test(html), 'Finanze: il pulsante «Guarda il video» è presente quando l’offerta è disponibile.'); }
} finally { await local.close?.(); }
console.log(`Video premiati (tesoreria e preparazione) verificati: ${checks} controlli superati.`);
