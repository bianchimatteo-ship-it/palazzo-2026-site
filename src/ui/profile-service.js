// The public profile and the Politicando Pass of the signed-in account, as the Worker says (worker-profile.js, worker-pass.js): reading, saving, claiming. Loaded on demand. Nothing is decided here: the XP, the levels, the rights and
// what can be worn are the answers of the Worker. The last answer stays in the browser, for this account only, to show the profile without network; signing out removes it.
const KEY = 'politicando.profile.v1';
const read = () => { try { const value = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; } };
export const forgetProfile = () => { try { globalThis.localStorage?.removeItem(KEY); } catch { /* nothing kept */ } };

export function createProfileService({ api, username = () => null, onChange = () => {}, onItems = () => {}, onRights = () => {} }) {
  const empty = { user: null, profile: null, pass: null, passOn: null, loading: false, stale: false, error: null, busy: null, message: null, qa: null };
  let state = { ...empty }, running = null;
  const patch = next => { state = { ...state, ...next }; onChange(); };
  const say = (tone, text) => patch({ message: { tone, text, at: Date.now() } });
  const keep = () => { try { if (state.user && state.profile) globalThis.localStorage?.setItem(KEY, JSON.stringify({ user: state.user, profile: state.profile, pass: state.pass, passOn: state.passOn })); } catch { /* the browser is full: only the network copy */ } };
  // the answers of another account are never shown
  function current() {
    const user = username(); if (state.user === user) return user;
    const saved = read(); state = { ...empty, user, ...(user && saved?.user === user ? { profile: saved.profile, pass: saved.pass, passOn: saved.passOn, stale: true } : {}) };
    if (saved && saved.user !== user) forgetProfile();
    return user;
  }
  const accept = (user, { profile, pass }) => {
    if (username() !== user) return;
    const next = { stale: false, error: null };
    if (profile) { next.profile = profile; onItems(profile.items.map(item => item.id).filter(id => id.startsWith('avatar-'))); }
    if (pass) { next.passOn = pass.enabled !== false; next.pass = next.passOn ? { ...pass, receivedAt: Date.now() } : null; }
    patch(next); keep();
  };
  const reason = error => (error?.status === 404 || error?.status === 405 ? 'assente' : error?.status === 401 ? 'session' : !error?.status || error.status >= 500 ? 'offline' : 'errore');
  async function refresh() {
    const user = current(); if (!user) return;
    return (running ??= (async () => {
      patch({ loading: true });
      const [profile, pass] = await Promise.allSettled([api('/api/account/profile'), api('/api/account/pass')]);
      if (profile.status === 'fulfilled') accept(user, { profile: profile.value.profile }); else patch({ error: reason(profile.reason) });
      if (pass.status === 'fulfilled') accept(user, { pass: pass.value }); else if (pass.reason?.status === 404) patch({ passOn: false, pass: null });
/*<test>*/      // the QA fixture exists only on the private TEST site (worker-qa.js), where the Pass says `test`: nobody else asks/*</test>*/
/*<test>*/      if (pass.status === 'fulfilled' && pass.value.test) { const qa = await api('/api/testlab/qa').catch(() => null); if (username() === user) patch({ qa: qa?.profile ? { profile: qa.profile, active: qa.active === true } : null }); }/*</test>*/
      patch({ loading: false });
    })().finally(() => { running = null; }));
  }
  async function act(name, work) {
    const user = current(); if (!user || state.busy) return { ok: false, code: 'busy' };
    patch({ busy: name, message: null });
    try { return await work(user); }
    catch (error) {
      const why = reason(error), text = why === 'offline' ? 'Sei offline o il servizio non risponde: riprova quando torna la rete. Non è cambiato nulla.' : error?.data?.error ?? error.message;
      if (error?.data?.profile) accept(user, { profile: error.data.profile });
      say('warn', text); return { ok: false, code: error?.data?.code ?? why, text };
    } finally { patch({ busy: null }); }
  }
  // A change made while another device had already changed the profile is not written: the page shows what is there now, and what was being written stays in the form.
  const save = (changes, done = 'Profilo salvato.') => act('profilo', async user => { const out = await api('/api/account/profile', { method: 'PUT', body: { baseRev: state.profile?.rev ?? 0, ...changes } }); accept(user, { profile: out.profile }); say('ok', done); globalThis.dispatchEvent?.(new Event('politicando:profile')); return { ok: true }; });
  const claim = request => act(request.all ? 'tutto' : `${request.season ?? ''}${request.track}:${request.level}`, async user => {
    const out = await api('/api/account/pass/claim', { method: 'POST', body: request });
    // both parts together: the page must not say «riscattato» while it is still busy (the next press would be lost)
    const got = out.given ?? out.claimed ?? [], profile = await api('/api/account/profile').catch(() => null); state = { ...state, busy: null }; accept(user, { pass: out.pass, ...(profile ? { profile: profile.profile } : {}) });
    onRights(); say('ok', request.all ? 'Ricompense riscattate: gli oggetti sono nel tuo profilo, i premi nel deposito.' : 'Ricompensa riscattata.');
    return { ok: true, got };
  });
/*<test>*/  const test = kind => act(`prova-${kind}`, async user => { const out = await api('/api/account/pass/test', { method: 'POST', body: { kind } }); accept(user, { pass: out.pass }); onRights(); say('ok', kind === 'fine-abbonamento' ? 'Prova: l’abbonamento è terminato.' : 'Prova riuscita: Pass Premium attivo. Nessun pagamento.'); return { ok: true }; });/*</test>*/
/*<test>*/  const qaAction = action => act(`qa-${action}`, async () => { const out = await api('/api/testlab/qa', { method: 'POST', body: { action } }); state = { ...state, busy: null, qa: { profile: out.profile, active: out.active === true } }; onRights(); await refresh(); say('ok', action === 'grant' ? 'Prova QA attiva: tutti i premi e le due modalità sono aperti su questo account di TEST.' : 'Prova QA chiusa: diritti, riscatti e buoni di prova sono stati tolti.'); return { ok: true }; });/*</test>*/
  return { refresh, save, claim, /*<test>*/test, qaAction, /*</test>*/snapshot: () => { current(); return state; }, clearMessage: () => { if (state.message) patch({ message: null }); }, say, forget: () => { forgetProfile(); state = { ...empty }; } };
}
