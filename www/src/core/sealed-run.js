// A SEALED RUN: one command of a career executed with every source of chance and of time under control, so that the browser of the player and the server reach the same state from the same command.
// The engine already draws its dice from the identity of the career and from the date of the game; what is left (the ids it makes, the instants it writes, any stray Math.random) is given here by the
// seed of the command. PURE of everything else and SYNCHRONOUS: nothing may wait inside `work` except on modules that are already loaded, and what was replaced is always put back.
export const hash32 = text => { let h = 2166136261; const s = String(text); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
export function dice(seed) {
  let a = hash32(seed) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function seal(seed, now) {
  const RealDate = globalThis.Date, realRandom = Math.random, own = Object.getOwnPropertyDescriptor(globalThis, 'crypto'), realCrypto = globalThis.crypto;
  const next = dice(seed), hex = n => { let out = ''; while (out.length < n) out += Math.floor(next() * 16).toString(16); return out; };
  let tick = 0;
  class SealedDate extends RealDate { constructor(...args) { if (args.length) super(...args); else super(now + tick++); } static now() { return now + tick++; } }
  const uuid = () => `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
  const sealedCrypto = { randomUUID: uuid, getRandomValues: list => { for (let i = 0; i < list.length; i++) list[i] = Math.floor(next() * 4294967296); return list; }, subtle: realCrypto?.subtle };
  Math.random = next; globalThis.Date = SealedDate;
  Object.defineProperty(globalThis, 'crypto', { value: sealedCrypto, configurable: true, writable: true });
  return () => { Math.random = realRandom; globalThis.Date = RealDate; if (own) Object.defineProperty(globalThis, 'crypto', own); else { delete globalThis.crypto; } };
}
export const sealOpen = seal;   // for the commands that end after a module already in memory: whoever opens it must close it
export function sealed(seed, now, work) { const open = seal(seed, now); try { return work(); } finally { open(); } }
// The instant a command carries: it depends on the match only (its start and the number of the command), never on the clock of a device.
export const commandTime = (startedAt, step) => Date.parse(startedAt) + step * 1000;
export const commandSeed = (salt, step, name) => `${salt}|${step}|${name}`;

// The fingerprint of a career: the same for two states that hold the same things, whatever the order of their keys. The parts that belong to the screen or to the save file are left out.
const OUT = new Set(['ui', 'saveMeta', 'exportedAt', 'exportedBy', 'savedAt', 'rewards', 'playTime']);
export function fingerprint(state) {
  let h = 2166136261, k = 5381;
  const put = text => { for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h = Math.imul(h ^ c, 16777619); k = Math.imul(k, 33) ^ c; } };
  const walk = value => {
    if (value === null || value === undefined) { put('~'); return; }
    if (Array.isArray(value)) { put('['); for (const item of value) walk(item); put(']'); return; }
    if (typeof value === 'object') { put('{'); for (const key of Object.keys(value).sort()) { if (value[key] === undefined) continue; put(key); walk(value[key]); } put('}'); return; }
    put(String(value));
  };
  for (const key of Object.keys(state).sort()) if (!OUT.has(key) && state[key] !== undefined) { put(key); walk(state[key]); }
  return `${(h >>> 0).toString(16).padStart(8, '0')}${(k >>> 0).toString(16).padStart(8, '0')}`;
}
export const differences = (a, b, at = '', out = []) => {
  if (out.length > 20 || Object.is(a, b) || (a == null && b == null)) return out;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) { out.push(`${at}: ${String(JSON.stringify(a)).slice(0, 60)} ≠ ${String(JSON.stringify(b)).slice(0, 60)}`); return out; }
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (at || !OUT.has(key)) differences(a[key], b[key], `${at}.${key}`, out);
  return out;
};
