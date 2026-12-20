// Where the session of the account lives. One source of truth at a time, never two:
//   - in the installed app, when the native vault is there (plugin PoliticandoSecureSession: iOS Keychain «this device only», Android Keystore AES-GCM in a file excluded from
//     backups), the TOKEN is only in the vault; the WebView keeps the record { username, since, vault: 'secure' } without the token, and the running page holds the token in memory;
//   - on the web/PWA (and in an app build without the plugin) there is no storage of the platform the page can reach: the record keeps the token as before ({ vault: 'local' }).
// Migration: an app that finds a token in the WebView moves it into the vault, reads it back and only then takes it out of the WebView; if the vault refuses, the token stays where it
// was and the record says so (vault 'local-fallback'), nothing is lost. A record that says 'secure' without a token in the vault (restore of a backup on another phone, data of
// the app copied) is a session that does not exist: signed out, the name is kept only to fill in the form. A token in the vault without a record (iOS keeps the Keychain after the
// app is removed: a reinstall) is forgotten: a new installation starts signed out, as on Android.
const ACCOUNT_KEY = 'politicando.account.v1';
const REVOKE_KEY = 'politicando.account.revoke.v1';
const PLUGIN = 'PoliticandoSecureSession';
const memory = { token: null, revoke: null, mode: null, hydrated: false, issue: null };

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
const vaultGet = async key => { try { const answer = await plugin().get({ key }); return typeof answer?.value === 'string' && answer.value ? answer.value : null; } catch { return null; } };
const vaultSet = async (key, value) => { try { await plugin().set({ key, value }); return (await vaultGet(key)) === value; } catch { return false; } };
const vaultRemove = async key => { try { await plugin().remove({ key }); return (await vaultGet(key)) === null; } catch { return false; } };

// Read once at start-up, before the interface asks who is signed in. On the web it does nothing.
export async function hydrateSession() {
  if (memory.hydrated) return vaultMode();
  memory.hydrated = true;
  if (vaultMode() !== 'secure') return 'local';
  const record = readLocal(ACCOUNT_KEY);
  const stored = await vaultGet('session');
  const vaulted = (() => { try { return stored ? JSON.parse(stored) : null; } catch { return null; } })();
  if (record?.username && typeof record.token === 'string' && record.token) {
    // migration of a session written by an older version (or kept after a refusal of the vault)
    const moved = await vaultSet('session', JSON.stringify({ username: record.username, token: record.token }));
    if (moved && writeLocal(ACCOUNT_KEY, { username: record.username, since: record.since ?? new Date().toISOString(), vault: 'secure' })) memory.token = record.token;
    else { memory.mode = 'local'; memory.issue = 'vault-refused'; if (record.vault !== 'local-fallback') writeLocal(ACCOUNT_KEY, { ...record, vault: 'local-fallback' }); }
  } else if (record?.username && record.vault === 'secure') {
    if (vaulted?.token && vaulted.username === record.username) memory.token = vaulted.token;
    else { if (vaulted) await vaultRemove('session'); writeLocal(ACCOUNT_KEY, { username: record.username, vault: 'signed-out' }); memory.issue = 'session-missing'; }
  } else if (vaulted) await vaultRemove('session');   // a reinstall (or WebView data cleared): the old session is not taken up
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
export async function storeSession(username, token) {
  const since = new Date().toISOString();
  if (vaultMode() === 'secure') {
    if (await vaultSet('session', JSON.stringify({ username, token }))) {
      memory.token = token;
      if (writeLocal(ACCOUNT_KEY, { username, since, vault: 'secure' })) return true;
      await vaultRemove('session'); memory.token = null; return false;
    }
    memory.issue = 'vault-refused';
    return writeLocal(ACCOUNT_KEY, { username, token, since, vault: 'local-fallback' });
  }
  return writeLocal(ACCOUNT_KEY, { username, token, since, vault: 'local' });
}
// The same session with a new token (rotation): the name and the place do not change.
export async function replaceToken(username, token) {
  const record = readLocal(ACCOUNT_KEY);
  if (!record?.username || record.username !== username) return false;
  if (vaultMode() === 'secure' && record.vault === 'secure') {
    if (!(await vaultSet('session', JSON.stringify({ username, token })))) return false;
    memory.token = token;
    return writeLocal(ACCOUNT_KEY, { ...record, since: new Date().toISOString() });
  }
  return writeLocal(ACCOUNT_KEY, { ...record, token, since: new Date().toISOString() });
}
// Ends the session on this device (logout, account deleted, session refused by the server). The memory is cleared at once; the vault is emptied as well.
export function clearSession() {
  memory.token = null;
  const done = writeLocal(ACCOUNT_KEY, null);
  if (vaultMode() === 'secure') vaultRemove('session').catch(() => {});
  return done;
}

// Tokens whose end did not reach the server (offline at logout): at most five, in the vault when there is one.
export const pendingRevocations = () => vaultMode() === 'secure' ? [...(memory.revoke ?? [])] : (readLocal(REVOKE_KEY) ?? []);
export async function setPendingRevocations(list) {
  const next = Array.isArray(list) && list.length ? list.slice(-5) : [];
  if (vaultMode() === 'secure') {
    memory.revoke = next;
    if (next.length) await vaultSet('revoke', JSON.stringify(next)); else await vaultRemove('revoke');
    return true;
  }
  return writeLocal(REVOKE_KEY, next.length ? next : null);
}

// for the tests (Node): forget what was read
export const __resetVaultForTests = () => { memory.token = null; memory.revoke = null; memory.mode = null; memory.hydrated = false; memory.issue = null; };
