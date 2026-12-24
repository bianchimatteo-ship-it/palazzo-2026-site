// The Reward Center on the device: what the Worker holds for the account (worker-rewards.js), the claim of a voucher for a career and its application. Loaded on demand by rewards-service.js; the page is ui/hub-*.js.
// The order of a claim never changes: (1) the career goes online, so that the Worker sees it as it is; (2) the Worker fixes the voucher to that career, once; (3) the career receives it and is saved; (4) the Worker is told.
// A stop at any point is safe: a voucher fixed and not confirmed comes back with every reading of the deposit and is applied when its career is open, on any device; the save keeps the ids, so it is applied once.
import { careerFactsOf, voucherFor } from '../data/rewards-center.js?v=20261224-11';

export function createDepositService({ api, store, username = () => null, onChange = () => {}, beforeClaim = async () => {}, device = () => null }) {
  let state = { known: null, user: null, loading: false, error: null, data: null, history: null, achievements: null, busy: null, message: null };
  let running = null;
  const patch = next => { state = { ...state, ...next }; onChange(); };
  const say = (tone, text, extra = {}) => patch({ message: { tone, text, ...extra, at: Date.now() } });
  const openCareer = () => { const s = store.getState(); return s.game && s.career?.id && s.game.status !== 'ended' ? s.career.id : null; };
  const offline = error => !error?.status || error.status >= 500;
  // the answers of another account are never shown: everything read is tied to the name that asked
  const current = () => { const user = username(); if (state.user !== user) state = { ...state, user, known: null, data: null, history: null, achievements: null, message: null, error: null }; return user; };
  async function refresh() {
    const user = current();
    if (!user) return { known: false };
    return (running ??= (async () => {
      patch({ loading: true });
      try { const data = await api('/api/account/deposit'); if (username() === user) patch({ data, known: true, error: null, loading: false }); }
      catch (error) { const missing = error?.status === 404 || error?.status === 405; patch({ loading: false, error: missing ? null : offline(error) ? 'offline' : error?.status === 401 ? 'session' : 'errore', ...(missing ? { known: false } : {}) }); }
      return { known: state.known };
    })().finally(() => { running = null; }));
  }
  async function deliver(voucher) {
    const { type, amount } = voucher.chosen ?? {};
    const out = await store.applyVoucher({ ledgerId: voucher.ledgerId, type, amount, source: voucher.source });
    if (!out.ok) return out;
    try { await api('/api/account/deposit/ack', { method: 'POST', body: { ledgerId: voucher.ledgerId, careerId: voucher.careerId, ...(device() ? { device: device() } : {}) } }); return { ...out, confirmed: true }; }
    catch { return { ...out, confirmed: false }; }
  }
  // Applies to the open career what the Worker fixed to it: the vouchers never confirmed, and the ones confirmed that this copy of the career (an older save) does not hold.
  async function reconcile() {
    const career = openCareer(), data = state.data;
    if (!career || !data || !current()) return 0;
    let applied = 0;
    for (const voucher of data.vouchers.filter(item => item.state === 'assigned' && item.careerId === career)) { const out = await deliver(voucher); if (out.ok && !out.already) applied++; }
    for (const item of data.deliveries.filter(row => row.careerId === career && row.chosen && !store.voucherApplied(row.ledgerId))) { const out = await store.applyVoucher({ ledgerId: item.ledgerId, ...item.chosen }); if (out.ok && !out.already) applied++; }
    if (applied) { say('ok', applied === 1 ? 'Un premio assegnato a questa carriera è stato accreditato.' : `${applied} premi assegnati a questa carriera sono stati accreditati.`); await refresh(); }
    return applied;
  }
  async function claimOne({ ledgerId, careerId, option = null }) {
    const answer = await api('/api/account/deposit/claim', { method: 'POST', body: { ledgerId, careerId, requestId: `r-${ledgerId.slice(-24)}`, ...(Number.isInteger(option) ? { option } : {}) } });
    if (careerId !== openCareer()) return { ok: true, later: true, voucher: answer.voucher };
    const out = await deliver(answer.voucher);
    return { ...out, voucher: answer.voucher };
  }
  const euro = value => `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
  const got = entry => entry ? (/Fondi|Tesoreria/.test(entry.resource) ? euro(entry.amount) : `+${entry.amount}`) + ` · ${entry.resource}` : '';
  async function claim(request) {
    if (state.busy) return { ok: false, reason: 'busy' };
    patch({ busy: request.ledgerId, message: null });
    try {
      await beforeClaim(request.careerId);
      const out = await claimOne(request);
      if (out.later) say('ok', 'Premio assegnato: la carriera lo riceverà appena la aprirai.');
      else if (out.ok) say('ok', out.confirmed === false ? 'Premio accreditato alla carriera. La conferma al servizio verrà ripetuta da sola.' : `Premio accreditato: ${got(out.entry)}`);
      else say('warn', 'Il premio è assegnato a questa carriera ma non si può accreditare adesso: verrà ritentato alla prossima apertura.');
      return out;
    } catch (error) {
      say('warn', offline(error) ? 'Servizio non raggiungibile: il premio resta nel deposito. Riprova quando sei online.' : error?.data?.error ?? error?.message ?? 'Il premio resta nel deposito.');
      return { ok: false, reason: error?.data?.code ?? 'offline' };
    } finally { patch({ busy: null }); await refresh(); if (state.history) loadHistory(); }
  }
  // Every voucher this career can take without a choice, one after the other: each is its own claim, so a stop in the middle leaves the others where they are.
  async function claimAll(careerId) {
    if (state.busy) return { ok: false, reason: 'busy' };
    patch({ busy: 'tutti', message: null });
    let done = 0, failed = 0;
    try {
      await beforeClaim(careerId);
      await refresh();
      for (const voucher of claimable(careerId)) { try { const out = await claimOne({ ledgerId: voucher.ledgerId, careerId }); if (out.ok) done++; else failed++; } catch (error) { failed++; if (offline(error)) break; } }
      say(failed ? 'warn' : 'ok', `${done} ${done === 1 ? 'premio assegnato' : 'premi assegnati'}${failed ? `, ${failed} ${failed === 1 ? 'rimasto' : 'rimasti'} nel deposito` : ''}.`);
    } finally { patch({ busy: null }); await refresh(); if (state.history) loadHistory(); }
    return { ok: failed === 0, done, failed };
  }
  // the facts of a career: the open one as it is now, the others as the Worker holds them
  const factsOf = careerId => { const s = store.getState(); return s.career?.id === careerId ? careerFactsOf(s) : state.data?.careers.find(item => item.careerId === careerId) ?? null; };
  // the prizes that fit together: the limit of capital and preparation counts what the ones before already give
  function claimable(careerId) {
    const facts = { ...factsOf(careerId) }, out = [];
    if (!facts.careerId) return out;
    for (const voucher of (state.data?.vouchers ?? []).filter(item => item.state === 'pending' && !item.payload.choose)) { const view = voucherFor(voucher.payload, facts); if (!view.ok || view.best.partial) continue; out.push(voucher); if (view.best.type === 'capital' || view.best.type === 'prep') facts[view.best.type] += view.best.gain; }
    return out;
  }
  async function release(ledgerId) {
    patch({ busy: ledgerId });
    try { await api('/api/account/deposit/release', { method: 'POST', body: { ledgerId } }); say('ok', 'Il premio è tornato nel deposito.'); }
    catch (error) { say('warn', error?.data?.error ?? error?.message ?? 'Servizio non raggiungibile.'); } finally { patch({ busy: null }); await refresh(); }
  }
  // A chest: the Worker decides and saves what is inside, then answers; the page shows it. The deposit is read again so that the vouchers are there when the opening ends.
  async function openChest(id) {
    if (!current()) return { ok: false };
    try { const out = await api('/api/account/deposit/chest/open', { method: 'POST', body: { id } }); void refresh(); return out; }
    catch (error) { return { ok: false, text: offline(error) ? 'Il servizio non risponde. La cassa resta tua: riprova quando torna la rete.' : error?.data?.error ?? 'La cassa non si è aperta. Riprova: resta tua.' }; }
  }
  async function seenChest(id) { try { await api('/api/account/deposit/chest/seen', { method: 'POST', body: { id } }); } catch { /* it will be offered again: the prizes are the same */ } await refresh(); }
  async function loadHistory() { if (!current()) return; try { patch({ history: (await api('/api/account/deposit/history')).history }); } catch { if (!state.history) patch({ error: 'offline' }); } }
  async function loadAchievements() { if (!current()) return; try { patch({ achievements: await api('/api/account/achievements') }); } catch (error) { if (!state.achievements) patch({ error: offline(error) ? 'offline' : 'errore' }); } }
  return { snapshot: () => { current(); return { ...state, openCareer: openCareer() }; }, refresh, reconcile, claim, claimAll, claimable, release, openChest, seenChest, factsOf, loadHistory, loadAchievements, clearMessage: () => patch({ message: null }), waiting: () => (state.data?.vouchers ?? []).filter(item => item.state === 'pending').length + (state.data?.chests ?? []).filter(item => item.state !== 'aperta').length };
}
