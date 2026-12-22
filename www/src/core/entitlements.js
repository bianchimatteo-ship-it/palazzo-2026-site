// What the signed-in account owns (Ad-Free, Archive Plus, wardrobe, accessories): ONE place that every screen asks. The truth is the Worker's (worker-billing.js, GET /api/billing/entitlements);
// the answer is kept in the browser, per account, so that a reopening without network still knows (an expiry in the past is never honoured, even from the cache). Nothing here grants anything:
// only `set`, called with the answer of the Worker, changes what is owned. Signing out clears it.
const KEY = 'politicando.entitlements.v1';
const listeners = new Set();
let current = { username: null, map: {}, items: [], pass: false, at: 0 };
const cleanItems = items => (Array.isArray(items) ? items.filter(id => typeof id === 'string' && /^avatar-[a-z0-9-]{3,60}$/.test(id)).slice(0, 300) : []);
const read = () => { try { const value = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; } };
const write = value => { try { globalThis.localStorage?.setItem(KEY, JSON.stringify(value)); } catch { /* a private window keeps it in memory only */ } };
const clean = map => Object.fromEntries(Object.entries(map && typeof map === 'object' ? map : {}).filter(([key, item]) => /^[a-z_]{3,40}$/.test(key) && item && typeof item === 'object')
  .map(([key, item]) => [key, { active: item.active === true, expiresAt: Number.isFinite(item.expiresAt) ? item.expiresAt : null, state: typeof item.state === 'string' ? item.state : null }]));
const emit = () => { for (const fn of listeners) { try { fn(); } catch { /* a listener never breaks the others */ } } };

export const entitlements = {
  // Restores the cached answer of the account that is signed in (called at start and after a sign-in).
  load(username) {
    const saved = read();
    current = saved && username && saved.username === username ? { username, map: clean(saved.map), items: cleanItems(saved.items), pass: saved.pass === true, at: Number(saved.at) || 0 } : { username: username ?? null, map: {}, items: [], pass: false, at: 0 };
    emit();
  },
  // The answer of the Worker for this account.
  set(username, map, now = Date.now(), items = null, pass = null) {
    current = { username: username ?? null, map: clean(map), items: items ? cleanItems(items) : current.username === username ? current.items : [], pass: pass ?? (current.username === username && current.pass), at: now };
    write(current);
    emit();
  },
  // The pieces of the wardrobe received one by one (the Politicando Pass): `avatar-<field>-<id>`, always from the Worker.
  setItems(username, items) { if (!username || current.username !== username) return; current = { ...current, items: cleanItems(items) }; write(current); emit(); },
  seasonOn() { return current.pass; },   // the Politicando Pass exists for this account (the Worker says so)
  hasItem(id) { return current.items.includes(id); },
  clear() { current = { username: null, map: {}, items: [], pass: false, at: 0 }; write(current); emit(); },
  has(key, now = Date.now()) {
    const item = current.map[key];
    return Boolean(item?.active) && (item.expiresAt == null || item.expiresAt > now || item.state === 'IN_GRACE_PERIOD');
  },
  isAdFree() { return this.has('adfree'); },
  // Extra manual slots of Archive Plus (data/billing-catalog.js: +5 manual local slots).
  slotBonus() { return this.has('archive_plus') ? 5 : 0; },
  snapshot() { return { username: current.username, entitlements: { ...current.map }, at: current.at }; },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
};
