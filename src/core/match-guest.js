// THE GUEST SESSION OF A MULTIPLAYER CAREER. A Multiplayer career is played on the very same pages and with the very same engine as a career, but it is not a career of this device: while it is open the
// saves, the slots, the Hall of Fame and the browser's database are out of reach (the store writes in a memory that ends with the page), nothing goes to the cloud, to the Pass, to the rewards or to the ads.
// The game enters and leaves it with a full reload of the page, so that not one object of the player's career is alive next to a match. The flag lives in sessionStorage: this tab only.
const KEY = 'politicando.match.v1';
const read = () => { try { const value = JSON.parse(globalThis.sessionStorage?.getItem(KEY) ?? 'null'); return value && /^[a-z0-9]{6,40}$/.test(value.room ?? '') ? Object.freeze({ room: value.room, watch: value.watch === true }) : null; } catch { return null; } };
export const MATCH = read();              // the match this page was opened for, or null: decided once, when the page starts
export const inMatch = () => MATCH !== null;
// A command already on the screen and not yet repeated by the server (core/mp-career-client.js says it): nothing is celebrated until it is, because the server may still correct it.
export const waiting = { server: false, then: null };   // `then`: what to do as soon as it is confirmed
// The reload the game asks for itself is not a start: no opening flag (boot-guard.js reads this time, once).
const ownReload = () => { try { globalThis.sessionStorage.setItem('politicando.nav.internal', String(Date.now())); } catch { /* no storage: the opening again */ } location.reload(); };
export function enterMatch(room, { watch = false } = {}) { globalThis.sessionStorage.setItem(KEY, JSON.stringify({ room, watch })); const url = new URL(location.href); url.hash = 'panoramica'; history.replaceState(null, '', url); ownReload(); }
export function leaveMatch() { try { globalThis.sessionStorage.removeItem(KEY); } catch { /* nothing to remove */ } const url = new URL(location.href); url.hash = ''; history.replaceState(null, '', url); try { globalThis.sessionStorage.setItem('politicando.match.back', '1'); } catch { /* the menu opens on its first page */ } ownReload(); }
// Back from a match (once): the menu opens on the Multiplayer.
export const matchBack = () => { try { const back = !MATCH && globalThis.sessionStorage?.getItem('politicando.match.back') === '1'; globalThis.sessionStorage?.removeItem('politicando.match.back'); return back; } catch { return false; } };
// The storage of the guest: the same surface as localStorage, in memory.
export function memoryStorage() {
  const map = new Map();
  return { get length() { return map.size; }, key: index => [...map.keys()][index] ?? null, getItem: key => map.get(String(key)) ?? null, setItem: (key, value) => { map.set(String(key), String(value)); }, removeItem: key => { map.delete(String(key)); }, clear: () => map.clear() };
}
