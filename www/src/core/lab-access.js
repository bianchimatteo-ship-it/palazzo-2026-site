// What THIS browser knows about the Test Lab: only what the Worker said for the signed-in session (worker-testlab.js). Nothing here grants anything — the server refuses every lab route and every
// production save that carries the lab mark — it only decides whether the panels are drawn. On the public site the answer is always «not enabled».
import { currentAccount, labStatus } from '../data/repositories/account-sync.js?v=20261224-13';
let access = { enabled: false, allowed: false, user: null, reason: null, checkedFor: null };
const listeners = new Set();
export const labAccess = () => access;
export const onLabAccess = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export async function refreshLabAccess({ force = false } = {}) {
  const who = currentAccount()?.username ?? null;
  if (!force && access.checkedFor === who && access.checkedAt && Date.now() - access.checkedAt < (access.enabled ? 60000 : 3600000)) return access;
  const status = await labStatus();
  const changed = status.allowed !== access.allowed || status.enabled !== access.enabled || status.user !== access.user;
  access = { ...status, checkedFor: who, checkedAt: Date.now() };
  globalThis.__politicandoLab = { allowed: access.allowed, enabled: access.enabled };
  if (changed) for (const fn of listeners) { try { fn(access); } catch { /* a listener must not stop the others */ } }
  return access;
}
