// The wheel on the device: what the Worker says of it (worker-wheel.js), one spin at a time, the Premium day. The device never draws a prize: it asks, shows what was answered and, only then, turns the wheel.
// Every spin has a number of its own, kept on the device until its answer arrives: after a lost answer, a refresh or a second tap the same number is asked again, and the Worker answers with the same prize.
import { WHEEL_PRODUCT } from '../data/wheel.js?v=20261228-2';
const KEY = 'politicando.wheel.requests.v1';

export function createWheelService({ api, username = () => null, storage = globalThis.localStorage, onChange = () => {}, onPrize = () => {}, billing = () => null, wall = () => Date.now() }) {
  let state = { user: null, data: null, known: null, loading: false, busy: null, error: null, message: null, skew: 0 }, running = null;
  const patch = next => { state = { ...state, ...next }; onChange(); };
  const mine = () => { const user = username(); if (state.user !== user) state = { user, data: null, known: null, loading: false, busy: null, error: null, message: null, skew: 0 }; return user; };
  const read = () => { try { return JSON.parse(storage?.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } };
  const write = map => { try { storage?.setItem(KEY, JSON.stringify(map)); } catch { /* memory only: the Worker still writes each spin once */ } };
  // a spin belongs to its day; the use of a token and a trial purchase keep their number until they are answered, midnight included: asked again tomorrow with another number they would use a second token
  const LASTING = ['activate'/*<test>*/, 'test-buy'/*</test>*/], keyOf = what => `${state.user}|${LASTING.includes(what) ? 'sempre' : state.data?.day ?? ''}|${what}`;
  const numberOf = what => { const all = read(), key = keyOf(what), day = state.data?.day; for (const old of Object.keys(all)) if (!old.includes(`|${day}|`) && !old.includes('|sempre|')) delete all[old]; all[key] ??= `w-${globalThis.crypto.randomUUID()}`; write(all); return all[key]; };
  const forget = what => { const all = read(); delete all[keyOf(what)]; write(all); };
  const take = data => ({ data, known: true, error: null, skew: Number(data.now) - wall() });
  const now = () => wall() + state.skew;   // the clock of the Worker: a wrong clock on the device moves nothing
  async function refresh() {
    if (!api || !mine()) return null;
    return (running ??= (async () => {
      const user = state.user; patch({ loading: true });
      try { const data = await api('/api/account/wheel'); if (username() === user) patch({ ...take(data), loading: false }); }
      catch (error) { patch({ loading: false, ...(error?.status === 404 ? { known: false, data: null } : { error: 'offline' }) }); }
      return state.data;
    })().finally(() => { running = null; }));
  }
  const post = (path, requestId, body = {}) => api(`/api/account/wheel/${path}`, { method: 'POST', body: { ...body, requestId } });
  const failed = (error, what) => { const definite = error?.status && error.status < 500 && error.status !== 429; if (definite) forget(what); patch({ busy: null, ...(error?.data?.wheel ? take(error.data.wheel) : {}), message: { tone: 'warn', text: definite ? error.data?.error ?? error.message : 'Il servizio non ha risposto. Riprova: se il giro è già stato registrato ritrovi lo stesso premio, non ne perdi e non ne ricevi due.' } }); return null; };
  // Returns the spin decided by the Worker, or null. The page turns the wheel and then calls `settle`.
  async function spin(kind) {
    if (state.busy || !mine() || !state.data) return null;
    const what = `${kind}:${kind === 'free' ? 0 : state.data[kind]?.used ?? 0}`; patch({ busy: `spin-${kind}`, message: null });
    try { const out = await post('spin', numberOf(what), { kind }); forget(what); patch({ ...take(out.wheel), busy: 'turning' }); return out.spin; }
    catch (error) { return failed(error, what); }
  }
  const settle = () => { if (state.busy === 'turning') patch({ busy: null }); onPrize(); };
  async function day(path, what, text) { if (state.busy || !mine()) return false; patch({ busy: what, message: null }); try { const out = await post(path, numberOf(what)); forget(what); const past = out.day && out.day !== out.wheel.day; patch({ ...take(out.wheel), busy: null, message: past ? { tone: 'warn', text: 'Quella giornata Premium era già partita ed è finita a mezzanotte. Non è stato usato un altro gettone.' } : { tone: 'ok', text } }); return !past; } catch (error) { failed(error, what); return false; } }
  const activate = () => day('activate', 'activate', 'Giornata Premium attiva: hai quattro giri fino a mezzanotte.');
/*<test>*/  const tryDay = () => day('test-buy', 'test-buy', 'Prova riuscita: hai quattro giri Premium fino a mezzanotte. Nessun pagamento.');/*</test>*/
  // the same product and the same purchase as in the shop
  async function buy() {
    const service = billing(); if (!service || state.busy) return; patch({ busy: 'buy', message: null });
    // one purchase a day: the Worker says it before the store opens, so that nobody pays for a day that could not start
    try { patch(take((await post('can-buy', `w-${globalThis.crypto.randomUUID()}`)).wheel)); } catch (error) { patch({ busy: null, ...(error?.data?.wheel ? take(error.data.wheel) : {}), message: { tone: 'warn', text: error?.status && error.status < 500 ? error.data?.error ?? error.message : 'Il servizio non ha risposto: lo store non è stato aperto e non hai pagato nulla. Riprova tra poco.' } }); return null; }
    const out = await service.buy(WHEEL_PRODUCT).catch(() => ({ ok: false })), said = service.snapshot().message; patch({ busy: null, message: said ? { tone: said.kind === 'ok' ? 'ok' : 'warn', text: said.text } : null });
    if (out?.ok) await refresh(); return out;
  }
  const offer = () => { const service = billing(), snap = service?.snapshot(); return { reason: service?.reason(WHEEL_PRODUCT) ?? 'soon', price: snap?.products?.[WHEEL_PRODUCT]?.formattedPrice ?? null }; };
  return { refresh, spin, settle, activate, /*<test>*/tryDay, /*</test>*/buy, offer, now, snapshot: () => { mine(); return state; }, say: (tone, text) => patch({ message: { tone, text } }), clear: () => { state = { ...state, message: null }; } };
}
