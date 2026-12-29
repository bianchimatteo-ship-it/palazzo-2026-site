// Where the session of the account lives. One source of truth at a time, never two:
//   - in the installed app, when the native vault is there (plugin PoliticandoSecureSession: iOS Keychain «this device only», Android Keystore AES-GCM in a file excluded from
//     backups), the TOKEN is only in the vault; the WebView keeps the record { username, since, vault: 'secure' } without the token, and the running page holds the token in memory;
//   - on the web/PWA (and in an app build without the plugin) there is no storage of the platform the page can reach: the record keeps the token as before ({ vault: 'local' }).
// A READ THAT FAILS IS NOT «NO SESSION»: the Keystore can refuse for a moment (after a restart of the phone, under pressure). The read is tried again; if it still fails nothing is touched, the
// record stays, the issue is 'session-unreadable' and the player is told and can try again. A signed-in record whose session the vault does not hold is 'session-missing': said, never written off
// by itself. Only a logout, the deletion of the account or a refusal of the server end a session.
// Android: the WebView writes its storage a moment later and a forced stop can lose the record of a login just made, while the vault (written at once) has it: there the vault wins, unless the
// player signed out after it (SIGNED_OUT_KEY). On iOS the Keychain survives a reinstall, so a session without a record is still forgotten.
// Migration: an app that finds a token in the WebView moves it into the vault, reads it back and only then takes it out of the WebView; if the vault refuses, the token stays where it
// was and the record says so (vault 'local-fallback'), nothing is lost. A record that says 'secure' without a token in the vault (restore of a backup on another phone, data of
// the app copied) is a session that does not exist: signed out, the name is kept only to fill in the form. A token in the vault without a record (iOS keeps the Keychain after the
// app is removed: a reinstall) is forgotten: a new installation starts signed out, as on Android.
const ACCOUNT_KEY = 'politicando.account.v1';
const REVOKE_KEY = 'politicando.account.revoke.v1';
const SIGNED_OUT_KEY = 'politicando.account.signedout.v1';   // when the last session ended on this device (milliseconds)
// pauses between the reads of a session that does not answer, and how long a single read is waited for
let READ_PAUSES = [200, 600, 1500];
const READ_LIMIT_MS = 4000;
const PLUGIN = 'PoliticandoSecureSession';
const memory = { token: null, revoke: null, mode: null, hydration: null, issue: null };

// Every write to the vault goes through one queue: a logout followed at once by a login (or a renewal that answers late) can never interleave and leave the old token where the new one belongs.
let chain = Promise.resolve();
const serial = job => { const run = chain.then(job, job); chain = run.then(() => {}, () => {}); return run; };
const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const readLocal = key => { try { return JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null'); } catch { return null; } };
const writeLocal = (key, value) => { try { if (value === null) globalThis.localStorage?.removeItem(key); else globalThis.localStorage?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const plugin = () => {
  const cap = globalThis.Capacitor;
  if (!(cap?.isNativePlatform?.() === true)) return null;
  if (typeof cap.isPluginAvailable === 'function' && !cap.isPluginAvailable(PLUGIN)) return null;
  const found = cap.Plugins?.[PLUGIN];
  return found && typeof found.get === 'function' && typeof found.set === 'function' && typeof found.remove === 'function' ? found : null;
};
// 'secure' (native vault), 'local' (WebView/browser storage). Decided once, at the first question.
export const vaultMode = () => memory.mode ?? (memory.mode = plugin() ? 'secure' : 'local');
export const vaultIssue = () => memory.issue;
// { ok: false } means «the vault did not answer», which is not the same as «the vault holds nothing» ({ ok: true, value: null })
const vaultRead = async key => {
  let timer;
  try {
    const answer = await Promise.race([plugin().get({ key }), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('vault-timeout')), READ_LIMIT_MS); })]);
    return { ok: true, value: typeof answer?.value === 'string' && answer.value ? answer.value : null };
  } catch { return { ok: false, value: null }; }
  finally { clearTimeout(timer); }
};
const vaultReadAgain = async key => {
  let read = await vaultRead(key);
  for (const pause of READ_PAUSES) { if (read.ok) break; await new Promise(resolve => setTimeout(resolve, pause)); read = await vaultRead(key); }
  return read;
};
const vaultGet = async key => (await vaultRead(key)).value;
const android = () => globalThis.Capacitor?.getPlatform?.() === 'android';
const parse = text => { try { return text ? JSON.parse(text) : null; } catch { return null; } };
const vaultSet = async (key, value) => { try { await plugin().set({ key, value }); return (await vaultGet(key)) === value; } catch { return false; } };
const sealed = (username, token) => JSON.stringify({ username, token, savedAt: Date.now() });
const vaultRemove = async key => { try { await plugin().remove({ key }); return (await vaultGet(key)) === null; } catch { return false; } };

// Read once at start-up, before the interface asks who is signed in. On the web it does nothing.
export function hydrateSession() {
  return memory.hydration ??= hydrate().catch(error => { memory.hydration = null; throw error; });
}
// Tries again after a session that could not be read. True when the session is back.
export async function retryRestore() {
  if (memory.issue !== 'session-unreadable' && memory.issue !== 'session-missing') return Boolean(sessionAccount());
  await memory.hydration?.catch(() => {});
  memory.hydration = null; memory.issue = null; memory.mode = null;
  await hydrateSession();
  return Boolean(sessionAccount());
}
// The player goes on without the session that could not be restored. Where the vault holds nothing the record says it (the name stays for the form); where it could not be read
// nothing is written: the session is still there and the next start tries again.
export function continueWithoutSession() {
  const record = readLocal(ACCOUNT_KEY);
  if (memory.issue === 'session-missing' && record?.username && record.vault === 'secure') writeLocal(ACCOUNT_KEY, { username: record.username, vault: 'signed-out' });
}
async function hydrate() {
  if (vaultMode() !== 'secure') {
    // an app that kept the token in the native vault but does not find the plugin now: the session is there, it just cannot be read
    if (globalThis.Capacitor?.isNativePlatform?.() === true && readLocal(ACCOUNT_KEY)?.vault === 'secure') memory.issue = 'session-unreadable';
    return 'local';
  }
  const record = readLocal(ACCOUNT_KEY);
  const read = await vaultReadAgain('session');
  const vaulted = parse(read.value);
  const usable = typeof vaulted?.token === 'string' && vaulted.token !== '' && typeof vaulted.username === 'string' && vaulted.username !== '';
  const signedOutAt = Number(readLocal(SIGNED_OUT_KEY)) || 0;
  // the vault holds a session opened after the record of the WebView (a write of the WebView lost in a forced stop)
  const newer = since => android() && usable && Number(vaulted.savedAt) > Math.max(signedOutAt, Date.parse(since ?? '') || 0);
  const adopt = () => {
    const since = new Date(Number(vaulted.savedAt) || Date.now()).toISOString();
    if (writeLocal(ACCOUNT_KEY, { username: vaulted.username, since, vault: 'secure' })) memory.token = vaulted.token;
    else memory.issue = 'session-unreadable';
  };
  if (record?.username && typeof record.token === 'string' && record.token) {
    // migration of a session written by an older version (or kept after a refusal of the vault)
    const moved = await vaultSet('session', sealed(record.username, record.token));
    if (moved && writeLocal(ACCOUNT_KEY, { username: record.username, since: record.since ?? new Date().toISOString(), vault: 'secure' })) memory.token = record.token;
    else { memory.mode = 'local'; memory.issue = 'vault-refused'; if (record.vault !== 'local-fallback') writeLocal(ACCOUNT_KEY, { ...record, vault: 'local-fallback' }); }
  } else if (record?.username && record.vault === 'secure') {
    if (usable && vaulted.username === record.username) memory.token = vaulted.token;
    else if (newer(record.since)) adopt();
    else memory.issue = read.ok ? 'session-missing' : 'session-unreadable';
  } else if (newer(null)) adopt();
  else if (!read.ok) { if (android() && !signedOutAt && !record) memory.issue = 'session-unreadable'; }
  else if (read.value) await vaultRemove('session');   // signed out, or a reinstall (the Keychain outlives it): the old session is not taken up
  // sessions still to end on the server
  const pendingLocal = readLocal(REVOKE_KEY);
  const revokeStored = await vaultGet('revoke');
  let revoke = []; try { revoke = revokeStored ? JSON.parse(revokeStored) : []; } catch { revoke = []; }
  if (Array.isArray(pendingLocal) && pendingLocal.length && vaultMode() === 'secure') {
    revoke = [...revoke, ...pendingLocal].slice(-5);
    if (await vaultSet('revoke', JSON.stringify(revoke))) writeLocal(REVOKE_KEY, null);
  }
  memory.revoke = Array.isArray(revoke) ? revoke : [];
  return vaultMode();
}

// The session in use: { username, token, since, vault } or null. Synchronous: what the vault holds was read at start-up.
export function sessionAccount() {
  const record = readLocal(ACCOUNT_KEY);
  if (!record?.username) return null;
  if (vaultMode() === 'secure' && record.vault === 'secure') return memory.token ? { username: record.username, token: memory.token, since: record.since ?? null, vault: 'secure' } : null;
  return typeof record.token === 'string' && record.token ? { ...record, vault: record.vault ?? 'local' } : null;
}
// The name of the last account, also when its session is gone (only to fill in the form).
export const rememberedUsername = () => readLocal(ACCOUNT_KEY)?.username ?? null;

// Opens a session. True only if it was really kept (vault read back, or the WebView storage accepted it).
export const storeSession = (username, token) => serial(async () => {
  const since = new Date().toISOString();
  if (vaultMode() === 'secure') {
    if (await vaultSet('session', sealed(username, token))) {
      memory.token = token; memory.issue = null;
      if (writeLocal(ACCOUNT_KEY, { username, since, vault: 'secure' })) return true;
      await vaultRemove('session'); memory.token = null; return false;
    }
    memory.issue = 'vault-refused';
    return writeLocal(ACCOUNT_KEY, { username, token, since, vault: 'local-fallback' });
  }
  return writeLocal(ACCOUNT_KEY, { username, token, since, vault: 'local' });
});
// The same session with a new token (rotation): the name and the place do not change. `expectedToken` is the token the renewal was asked with: if the session in use is no longer
// that one (logout, a new login, another account in the meantime) the answer is late and belongs to a session that is gone: nothing is written and the result says so ('stale').
export const replaceToken = (username, token, expectedToken = undefined) => serial(async () => {
  const record = readLocal(ACCOUNT_KEY);
  if (!record?.username || record.username !== username) return expectedToken === undefined ? false : 'stale';
  const secure = vaultMode() === 'secure' && record.vault === 'secure';
  const current = secure ? memory.token : record.token;
  if (expectedToken !== undefined && current !== expectedToken) return 'stale';
  if (secure) {
    if (!(await vaultSet('session', sealed(username, token)))) return false;
    memory.token = token;
    return writeLocal(ACCOUNT_KEY, { ...record, since: new Date().toISOString() });
  }
  return writeLocal(ACCOUNT_KEY, { ...record, token, since: new Date().toISOString() });
});
// True when `token` is the one of the session in use right now.
export const isCurrentToken = token => !!token && sessionAccount()?.token === token;
// Ends the session on this device (logout, account deleted, session refused by the server). The memory is cleared at once; the vault is emptied as well (in the queue, so a login that
// follows is never undone by it). With `onlyToken` it ends the session only if that is still the one in use: a late 401 of an old request must not close the new session.
export function clearSession(onlyToken = undefined) {
  if (onlyToken !== undefined && !isCurrentToken(onlyToken)) return false;
  memory.token = null; memory.issue = null;
  writeLocal(SIGNED_OUT_KEY, Date.now());
  const done = writeLocal(ACCOUNT_KEY, null);
  if (vaultMode() === 'secure') serial(() => (sessionAccount() ? null : vaultRemove('session'))).catch(() => {});
  return done;
}

// Tokens whose end did not reach the server (offline at logout): at most five, in the vault when there is one. Where the vault refuses, the list is kept in the WebView (it is only
// a list of sessions to end: better there than lost) and moved into the vault at the next start; the answer is true only if some durable place really kept it.
const TAIL = 5;
const merged = (...lists) => { const out = []; for (const list of lists) for (const token of Array.isArray(list) ? list : []) if (typeof token === 'string' && token && !out.includes(token)) out.push(token); return out.slice(-TAIL); };
export const pendingRevocations = () => vaultMode() === 'secure' ? merged(memory.revoke, readLocal(REVOKE_KEY)) : merged(readLocal(REVOKE_KEY));
async function persistRevocations(next) {
  if (vaultMode() === 'secure') {
    memory.revoke = next;
    const kept = next.length ? await vaultSet('revoke', JSON.stringify(next)) : await vaultRemove('revoke');
    if (kept) { writeLocal(REVOKE_KEY, null); return true; }
    if (next.length) return writeLocal(REVOKE_KEY, next);
    writeLocal(REVOKE_KEY, null); return false;
  }
  return writeLocal(REVOKE_KEY, next.length ? next : null);
}
// One token more to end. True only if it was durably kept.
export const addPendingRevocation = token => serial(async () => persistRevocations(merged(pendingRevocations(), [token])));
// Takes the tokens that were ended out of the list, leaving any added in the meantime.
export const removePendingRevocations = tokens => serial(async () => { const gone = new Set(tokens); const next = pendingRevocations().filter(token => !gone.has(token)); return sameList(next, pendingRevocations()) ? true : persistRevocations(next); });
export const setPendingRevocations = list => serial(async () => persistRevocations(merged(list)));

// for the tests (Node): forget what was read
export const __resetVaultForTests = ({ pauses } = {}) => { memory.token = null; memory.revoke = null; memory.mode = null; memory.hydration = null; memory.issue = null; if (pauses) READ_PAUSES = pauses; };
