import { createTier } from './tiered-storage.js?v=20261224-11';
import { MATCH, memoryStorage } from './match-guest.js?v=20261224-11';
const STORAGE_KEY = 'palazzo-2026.career.v1';
const BACKUP_KEY = `${STORAGE_KEY}.backup`;
const HISTORY_KEY = `${STORAGE_KEY}.history`;
const LOCK_KEY = `${STORAGE_KEY}.lock`;
const HISTORY_LIMIT = 4;
const LOCK_TTL = 5000;
// Manual save slots live beside the running game: an index plus one entry per slot.
const SLOT_INDEX = 'politicando.slots.v1';
const SLOT_PREFIX = 'politicando.slot.';
export const MAX_SLOTS = 5;   // the FREE limit of manual slots
// Archive Plus (data/billing-catalog.js: +5 manual local slots) raises the limit; the app tells where the bonus comes from (setSlotBonus). Without it, or after a refund, the limit is the free one: saves above it
// are never removed or hidden, only NEW manual slots are refused.
let slotBonus = () => 0;
export const setSlotBonus = fn => { slotBonus = typeof fn === 'function' ? fn : () => 0; };
export const slotLimit = () => MAX_SLOTS + Math.max(0, Math.floor(Number(slotBonus()) || 0));
// The copies the game makes by itself before another career takes the place of the running one («Copia automatica prima di cambiare partita») do not use the player's five slots: they have an
// allowance of their own, one per career. When it is full the oldest automatic copy gives its place to the new one and goes to the safety copies (it can be restored from there): a save made by
// the player is never touched, and a career can always be loaded.
export const MAX_AUTO_SLOTS = 5;
// The Hall of Fame (the careers concluded and their legacy) belongs to the player: it is not part of any save and
// outlives every career, every slot and “delete all saves”.
const HALL_KEY = 'politicando.hall.v1';

// The saves live in two tiers (see tiered-storage.js): localStorage as before, and IndexedDB for what localStorage cannot hold. From here on `localStorage` is that tier's surface:
// the same getItem/setItem/removeItem/key/length, so everything below reads and writes as it always did.
const isBulkKey = key => key === STORAGE_KEY || key === BACKUP_KEY || key === HISTORY_KEY || String(key).startsWith(SLOT_PREFIX);
// (a Multiplayer career is a guest: match-guest.js)
const guest = MATCH ? memoryStorage() : null;
const tier = createTier(guest ? { real: () => guest, isBulk: isBulkKey, backend: null, channel: () => null } : { real: () => globalThis.localStorage, isBulk: isBulkKey });
tier.setPrimaryKey(STORAGE_KEY);
const localStorage = tier.facade;

// A save reads the same documents again and again (every candidate for the best copy, for the next revision, for the cover check, the copy written back): each one a parse of a document of hundreds of kilobytes,
// done by the main thread in the middle of a click. Inside ONE save the same text is parsed once (`parseScope`: raw text → parsed value; it exists only for the duration of the save, is never handed out
// and nothing here mutates what it holds), so a click that saves costs a fraction of what it did — the checks are the same, only repeated parses are gone.
let parseScope = null;
// The documents that do NOT change from one save to the next (the history of recoveries, the slots, the older backup) are the heaviest to parse: the parsed values of the last saves are kept (`kept`, newest first, at most
// KEEP_CHARS characters of text in all) and reused by the next save, which only reads them. Used only inside a save (never handed out), so nothing outside can change what it holds.
const KEEP_CHARS = 16_000_000;
const kept = new Map();
let keptChars = 0;
const keep = (raw, value) => {
  kept.delete(raw); kept.set(raw, value); keptChars += raw.length;
  for (const [oldRaw] of kept) { if (keptChars <= KEEP_CHARS) break; kept.delete(oldRaw); keptChars -= oldRaw.length; }
};
const parseOnce = raw => {
  if (!parseScope) return JSON.parse(raw);
  if (parseScope.has(raw)) return parseScope.get(raw);
  let value;
  if (raw.length > 2048 && kept.has(raw)) value = kept.get(raw);
  else { value = JSON.parse(raw); if (raw.length > 2048) keep(raw, value); }
  if (raw.length > 2048) { parseScope.set(raw, value); if (textScope && value && typeof value === 'object') textScope.set(value, raw); }   // what was parsed from a text is that text (written by JSON.stringify): no need to write it again to compare
  return value;
};
const readJson = key => { try { const raw = localStorage.getItem(key); return raw ? parseOnce(raw) : null; } catch { return null; } };
const readRawJson = raw => { try { return raw ? parseOnce(raw) : null; } catch { return null; } };
const careerIdOf = state => String(state?.career?.id ?? state?.saveMeta?.careerId ?? '');
const revisionOf = state => Number.isSafeInteger(state?.saveMeta?.revision) ? state.saveMeta.revision : 0;
const progressOf = state => [
  String(state?.clock?.currentDate ?? ''), Number(state?.game?.week?.index ?? 0),
  Number(state?.game?.week?.number ?? 0), (state?.career?.electionHistory ?? []).length,
  (state?.game?.timeline ?? []).length, (state?.dataset?.offices ?? []).filter(item => !item.endDate).length
];
export function compareSaveProgress(left, right) {
  const a = progressOf(left), b = progressOf(right);
  for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return a[index] > b[index] ? 1 : -1;
  return 0;
}
export function compareSaveVersion(left, right) {
  const progress = compareSaveProgress(left, right);
  return progress || Math.sign(revisionOf(left) - revisionOf(right));
}
const isSave = state => Boolean(state && typeof state === 'object' && state.career && state.clock?.currentDate && Array.isArray(state.dataset?.politicians));
const unwrap = (value, source) => {
  const wrapper = value && typeof value === 'object' && Object.hasOwn(value, 'payload') && value.reason ? value : null;
  const payload = wrapper ? (typeof wrapper.payload === 'string' ? readRawJson(wrapper.payload) : wrapper.payload) : value;
  return isSave(payload) ? { state: payload, source, savedAt: wrapper?.savedAt ?? null } : null;
};
// The text of a value is the same text each time it is asked inside ONE save (the same state object is compared with the backup, with the main copy, with the history, the written copy...): it is written once per object
// (`textScope`, like `parseScope` it lives only for the duration of the save and nothing in a save mutates the objects it holds).
let textScope = null;
const payloadText = value => {
  if (typeof value === 'string') return value;
  if (!textScope || !value || typeof value !== 'object') return JSON.stringify(value);
  let text = textScope.get(value);
  if (text === undefined) { text = JSON.stringify(value); textScope.set(value, text); }
  return text;
};
const samePayload = (left, right) => payloadText(left) === payloadText(right);
function allSaveCandidates() {
  const candidates = [];
  const main = unwrap(readJson(STORAGE_KEY), 'main');
  if (main) candidates.push(main);
  const backup = unwrap(readJson(BACKUP_KEY), 'backup');
  if (backup) candidates.push(backup);
  const history = readJson(HISTORY_KEY);
  for (const [index, entry] of (Array.isArray(history) ? history : []).entries()) {
    const candidate = unwrap(entry, `history:${index}`);
    if (candidate) candidates.push(candidate);
  }
  for (const key of slotKeys()) {
    const candidate = unwrap(readJson(key), key);
    if (candidate) candidates.push(candidate);
  }
  return candidates;
}
function bestCandidate(candidates) {
  return candidates.reduce((best, item) => !best || compareSaveVersion(item.state, best.state) > 0 ? item : best, null);
}
function coveredByAnotherSave(state, excludedSource = null) {
  return allSaveCandidates().some(item => item.source !== excludedSource && !item.source.startsWith('history:')
    && careerIdOf(item.state) === careerIdOf(state) && compareSaveVersion(item.state, state) >= 0);
}
function pruneRedundantHistoryOne() {
  const history = readJson(HISTORY_KEY);
  if (!Array.isArray(history) || !history.length) return false;
  const durable = allSaveCandidates().filter(item => !item.source.startsWith('history:'));
  const index = history.findIndex((entry, offset) => {
    const candidate = unwrap(entry, `history:${offset}`);
    return candidate && durable.some(item => careerIdOf(item.state) === careerIdOf(candidate.state) && compareSaveVersion(item.state, candidate.state) >= 0);
  });
  if (index < 0) return false;
  const next = history.filter((_, offset) => offset !== index);
  try {
    if (next.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    else localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch { return false; }
}
function pruneRedundantBackup() {
  const raw = readJson(BACKUP_KEY);
  if (raw === null) return false;
  const backup = unwrap(raw, 'backup');
  if (backup ? !coveredByAnotherSave(backup.state, 'backup') : !allSaveCandidates().some(item => item.source === 'main' || item.source.startsWith(SLOT_PREFIX))) return false;
  try { localStorage.removeItem(BACKUP_KEY); return true; } catch { return false; }
}
function appendHistory(entry) {
  let history = readJson(HISTORY_KEY);
  history = Array.isArray(history) ? history : [];
  if (history.some(item => samePayload(item?.payload, entry?.payload))) return true;
  while (history.length >= HISTORY_LIMIT) {
    if (!pruneRedundantHistoryOne()) {
      // Keep one best-effort copy of a corrupt main being replaced: unlike a
      // normal rotation it is the only trace of that payload, but never let
      // repeated corrupt mains grow history without bound.
      if (entry?.reason !== 'salvataggio-main-non-recuperabile' || history.length > HISTORY_LIMIT) return false;
      break;
    }
    history = readJson(HISTORY_KEY) ?? [];
  }
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify([...history, entry])); return true; }
  catch { return false; }
}
function archiveSnapshot(payload, reason, savedAt = new Date().toISOString()) {
  const entry = { reason, savedAt, payload: typeof payload === 'string' ? payload : JSON.stringify(payload) };
  try { appendHistory(entry); } catch { /* history must never block a main or backup save */ }
  return entry;
}
const isQuotaError = error => error?.name === 'QuotaExceededError' || /quota|storage full/i.test(String(error?.message ?? ''));
function writeWithHistoryPrune(key, value) {
  try { localStorage.setItem(key, value); return; }
  catch (initialError) {
    if (key === HISTORY_KEY || !isQuotaError(initialError)) throw initialError;
    let error = initialError;
    while (pruneRedundantHistoryOne()) {
      try { localStorage.setItem(key, value); return; }
      catch (retryError) { if (!isQuotaError(retryError)) throw retryError; error = retryError; }
    }
    if (key !== BACKUP_KEY && pruneRedundantBackup()) {
      try { localStorage.setItem(key, value); return; }
      catch (retryError) { if (!isQuotaError(retryError)) throw retryError; error = retryError; }
    }
    throw error;
  }
}
function writeMainSnapshot(value) {
  try { writeWithHistoryPrune(STORAGE_KEY, value); return; }
  catch (error) {
    if (!isQuotaError(error)) throw error;
    const backup = readJson(BACKUP_KEY);
    if (backup === null || !pruneRedundantBackup()) throw error;
    try { localStorage.setItem(STORAGE_KEY, value); }
    catch (retryError) {
      try { localStorage.setItem(BACKUP_KEY, JSON.stringify(backup)); } catch { /* main remains untouched; restore backup if space permits */ }
      throw retryError;
    }
  }
}
let lockSequence = 0;
function withWriteLock(action) {
  const now = Date.now();
  const occupied = readJson(LOCK_KEY);
  if (occupied?.expiresAt > now) throw new Error('Salvataggio in corso in un’altra scheda: riprova tra qualche istante.');
  // The token tells this tab from another: the moment the tab started (to the microsecond) and a counter; no random numbers, so the seeded game is never touched.
  const token = `${now}-${globalThis.performance?.timeOrigin ?? 0}-${++lockSequence}`;
  // Without room for even the lock the write goes on without it (the saves have IndexedDB to go to): the check on the progress of the career still refuses an obsolete save.
  let degraded = false;
  try { writeWithHistoryPrune(LOCK_KEY, JSON.stringify({ token, expiresAt: now + LOCK_TTL })); }
  catch (error) { if (!isQuotaError(error)) throw error; degraded = true; }
  if (!degraded && readJson(LOCK_KEY)?.token !== token) throw new Error('Salvataggio in corso in un’altra scheda: riprova tra qualche istante.');
  const assertOwner = () => {
    if (!degraded && readJson(LOCK_KEY)?.token !== token) throw new Error('Salvataggio interrotto da un’altra scheda; ricarica prima di riprovare.');
  };
  try { return action(assertOwner); }
  finally { try { if (!degraded && readJson(LOCK_KEY)?.token === token) localStorage.removeItem(LOCK_KEY); } catch { /* the lease expires if cleanup is unavailable */ } }
}
function backupLocked(payload, reason) {
  const rawPayload = payloadText(payload);
  const incoming = typeof payload === 'string' ? readRawJson(payload) : payload;
  const previous = unwrap(readJson(BACKUP_KEY), 'backup');
  if (previous && isSave(previous.state) && !isSave(incoming)) {
    archiveSnapshot(rawPayload, reason);
    return true;
  }
  if (previous && isSave(incoming) && careerIdOf(previous.state) === careerIdOf(incoming)) {
    const comparison = compareSaveVersion(previous.state, incoming);
    if (comparison > 0) {
      archiveSnapshot(rawPayload, reason);
      return true;
    }
    if (comparison === 0 && samePayload(previous.state, incoming)) return true;
  }
  const entry = { reason, savedAt: new Date().toISOString(), payload: rawPayload };
  try { writeWithHistoryPrune(BACKUP_KEY, JSON.stringify(entry)); }
  catch { archiveSnapshot(rawPayload, reason, entry.savedAt); return false; }
  // The copy that the new backup replaces goes to the history of recoveries — but a save is a click: rewriting the whole history (hundreds of kilobytes, compressed and pruned) on every click made each one wait
  // about a second on a phone. The backup itself is renewed at every save; the history keeps an older version at most once in a while (`ARCHIVE_EVERY_MS`), always the first one of a session.
  if (previous && !samePayload(previous.state, incoming) && historyDue()) deferArchive(payloadText(previous.state), previous.savedAt ?? undefined);
  return true;
}
// The history is written compressed (hundreds of kilobytes through a JavaScript compressor: on a phone it was the largest part of the first «Chiudi settimana» after a pause). It is a recovery aid, never needed
// to finish the click: when the app gives a scheduler (the page does, after the paint) the entry is written a moment later, under the write lock of its own; without one (tests, scripts) it is written at once, as always.
// The pending entries are written at once when the page is hidden or closed (`flushArchives`).
let archiveScheduler = null;
const pendingArchives = [];
export const setArchiveScheduler = scheduler => { archiveScheduler = typeof scheduler === 'function' ? scheduler : null; };
export function flushArchives() {
  while (pendingArchives.length) {
    const item = pendingArchives.shift();
    try { withWriteLock(() => archiveSnapshot(item.text, 'backup-precedente', item.savedAt)); } catch { /* a recovery aid: the backup itself is already written */ }
  }
}
function deferArchive(text, savedAt) {
  if (!archiveScheduler) { archiveSnapshot(text, 'backup-precedente', savedAt); return; }
  pendingArchives.push({ text, savedAt });
  if (pendingArchives.length === 1) { try { archiveScheduler(flushArchives); } catch { flushArchives(); } }
}
const ARCHIVE_EVERY_MS = 90000;
let lastArchiveAt = 0;
const historyDue = () => { const now = Date.now(); if (now - lastArchiveAt < ARCHIVE_EVERY_MS) return false; lastArchiveAt = now; return true; };
function nextRevision(state, candidates = allSaveCandidates()) {
  return candidates.filter(item => careerIdOf(item.state) === careerIdOf(state)).reduce((max, item) => Math.max(max, revisionOf(item.state)), revisionOf(state)) + 1;
}
// Every key of the browser's storage that holds a slot, listed or not (a storage that cannot list its keys is read through the slot index: its slots are saves of the career like any other, and a copy of the career that has gone further must be found).
const canScan = () => typeof localStorage.key === 'function' && Number.isFinite(localStorage.length);
const slotKeys = () => { const keys = []; try { if (canScan()) for (let index = 0; index < localStorage.length; index++) { const key = localStorage.key(index); if (key?.startsWith(SLOT_PREFIX)) keys.push(key); } else { const index = readJson(SLOT_INDEX); for (const entry of Array.isArray(index) ? index : []) if (entry?.id && localStorage.getItem(SLOT_PREFIX + entry.id) !== null) keys.push(SLOT_PREFIX + entry.id); } } catch { /* the index is all that is known */ } return keys; };
// Does the slot of an entry exist? (a scan of the keys: the slots themselves are not read)
const slotsPresent = () => { const keys = canScan() ? new Set(slotKeys()) : null; return id => keys ? keys.has(SLOT_PREFIX + id) : localStorage.getItem(SLOT_PREFIX + id) !== null; };
// What a slot shows before it is opened, for a slot the index lost (its game says it all).
function metaOf(payload) {
  const player = payload?.dataset?.politicians?.find?.(item => item.id === payload?.career?.playerId);
  return { player: player?.displayName ?? 'Carriera', role: null, party: payload?.game?.party?.label ?? 'Indipendente', week: payload?.game?.week?.index ?? 1, gameDate: payload?.clock?.currentDate ?? null, status: payload?.game?.status ?? 'active', name: `${player?.displayName ?? 'Carriera'} · salvataggio ritrovato` };
}
function repairSlotsUnlocked() {
  const index = readJson(SLOT_INDEX);
  const listed = Array.isArray(index) ? index.filter(entry => entry?.id) : [];
  const exists = slotsPresent();
  const kept = listed.filter(entry => exists(entry.id));
  const lost = slotKeys().map(key => key.slice(SLOT_PREFIX.length)).filter(id => !kept.some(entry => entry.id === id));
  const found = lost.map(id => ({ id, savedAt: new Date().toISOString(), ...metaOf(readJson(SLOT_PREFIX + id)) })).slice(0, Math.max(0, slotLimit() - kept.length));
  if (kept.length === listed.length && !found.length) return false;
  writeWithHistoryPrune(SLOT_INDEX, JSON.stringify([...kept, ...found]));
  return true;
}

// At start: IndexedDB is opened, what localStorage holds is copied there (and read back), what only IndexedDB holds is taken back. Without IndexedDB nothing changes.
const sameCareerVersion = (key, left, right) => {
  const a = unwrap(readRawJson(left), key), b = unwrap(readRawJson(right), key);
  return a && b && careerIdOf(a.state) === careerIdOf(b.state) ? compareSaveVersion(a.state, b.state) : null;
};
await tier.start({ compare: sameCareerVersion });
if (typeof document !== 'undefined') document.addEventListener?.('visibilitychange', () => { if (document.visibilityState === 'visible') tier.refresh(); else tier.flush(); });

const slotCareerMemo = new Map();
export const storage = {
  // Where the saves are kept and how safe the last writes are: IndexedDB state, the migration (keys copied, read back, differences), keys that live only outside localStorage, writes pending or failed.
  vaultReport: () => tier.report(),
  // Is the current value of a key already safe? `durable` at once when it is in localStorage; otherwise `confirm` says whether IndexedDB took it.
  durability: key => tier.durability(key),
  slotDurability: id => tier.durability(SLOT_PREFIX + id),
  slotRemoval: id => tier.confirmRemoval(SLOT_PREFIX + id),
  // What the list of saves says of a slot: where it is kept (localStorage, or the browser's database when localStorage had no room), how big it is, whether the browser has confirmed it.
  slotInfo(id) {
    const key = SLOT_PREFIX + id;
    return { where: tier.where(key), chars: (localStorage.getItem(key) ?? '').length, durable: tier.durability(key).durable };
  },
  // The copies kept aside by the game: the backup and the history (the saves it replaced, the ones it refused as obsolete, the ones it recovered). Readable, never silently dropped.
  localVersions() {
    const items = [];
    const backup = readJson(BACKUP_KEY);
    const describe = (value, id) => {
      const found = unwrap(value, id);
      if (!found) return null;
      const meta = metaOf(found.state);
      // `older`: the career has a more advanced copy somewhere (the running game, a slot): going back to this one cannot replace that lineage, it is restored as a separate career.
      const newest = bestCandidate(allSaveCandidates().filter(item => careerIdOf(item.state) === careerIdOf(found.state)));
      return { id, reason: value?.reason ?? 'copia', savedAt: value?.savedAt ?? found.savedAt, careerId: careerIdOf(found.state), player: meta.player, party: meta.party, week: meta.week, gameDate: meta.gameDate, revision: revisionOf(found.state), older: Boolean(newest && compareSaveProgress(newest.state, found.state) > 0) };
    };
    const first = describe(backup, 'backup');
    if (first) items.push(first);
    const history = readJson(HISTORY_KEY);
    for (const [index, entry] of (Array.isArray(history) ? history : []).entries()) { const item = describe(entry, `history:${index}`); if (item) items.push(item); }
    return items.sort((a, b) => String(b.savedAt ?? '').localeCompare(String(a.savedAt ?? '')));
  },
  localVersion(id) {
    const value = id === 'backup' ? readJson(BACKUP_KEY) : readJson(HISTORY_KEY)?.[Number(String(id).slice(8))];
    const found = unwrap(value, id);
    if (!found) throw new Error('Questa copia non è più disponibile o non è leggibile.');
    return found.state;
  },
  settled: () => tier.settled(),
  refresh: () => tier.refresh(),
  load() {
    const choose = () => {
      const candidates = allSaveCandidates();
      const main = candidates.find(item => item.source === 'main');
      const best = main ? bestCandidate(candidates.filter(item => careerIdOf(item.state) === careerIdOf(main.state))) : bestCandidate(candidates);
      return { candidates, main, best };
    };
    let selected = choose();
    if (!selected.best || selected.best.source === 'main') return selected.best?.state ?? null;
    try {
      withWriteLock(assertOwner => {
        selected = choose();
        if (!selected.best || selected.best.source === 'main') return;
        assertOwner();
        const rawMain = localStorage.getItem(STORAGE_KEY);
        if (selected.best.source !== 'backup') backupLocked(selected.best.state, 'recovery-copia-avanzata');
        if (selected.main) {
          archiveSnapshot(selected.main.state, 'recovery-main-precedente');
        } else if (rawMain) archiveSnapshot(rawMain, 'salvataggio-main-non-recuperabile');
        assertOwner();
        writeWithHistoryPrune(STORAGE_KEY, JSON.stringify(selected.best.state));
      });
    } catch { /* return the best valid copy in memory; never replace a good backup with corrupt main */ }
    return selected.best?.state ?? null;
  },
  bestForCareer(id, fallback = null, { preferFallbackOnProgressTie = false } = {}) {
    const candidates = allSaveCandidates().filter(item => careerIdOf(item.state) === String(id));
    const best = bestCandidate(candidates);
    if (isSave(fallback) && careerIdOf(fallback) === String(id)) {
      if (preferFallbackOnProgressTie && (!best || compareSaveProgress(fallback, best.state) >= 0)) return fallback;
      if (!best || compareSaveVersion(fallback, best.state) > 0) return fallback;
    }
    return best?.state ?? null;
  },
  latestRevision(id) {
    return allSaveCandidates().filter(item => careerIdOf(item.state) === String(id)).reduce((max, item) => Math.max(max, revisionOf(item.state)), 0);
  },
  save(state) {
    if (!isSave(state)) throw new Error('La carriera non è valida e non può essere salvata.');
    const outerScope = parseScope, outerText = textScope;
    parseScope = outerScope ?? new Map(); textScope = outerText ?? new WeakMap();
    try { return withWriteLock(assertOwner => {
      const careerId = careerIdOf(state);
      const candidates = allSaveCandidates();
      const persisted = bestCandidate(candidates.filter(item => careerIdOf(item.state) === careerId));
      const baseRevision = revisionOf(state);
      const progress = persisted ? compareSaveProgress(persisted.state, state) : 0;
      if (persisted && (progress > 0 || (progress === 0 && revisionOf(persisted.state) > baseRevision))) {
        archiveSnapshot(state, 'conflitto-versione-obsoleta');
        throw new Error(`Salvataggio obsoleto rifiutato: la carriera ${careerId} ha già una versione più avanzata.`);
      }
      const current = unwrap(readJson(STORAGE_KEY), 'main');
      const switchIntent = state?.saveMeta?.switchFromCareerId === careerIdOf(current?.state) && Boolean(state?.saveMeta?.switchIntent);
      if (current && careerIdOf(current.state) !== careerId && !switchIntent) {
        archiveSnapshot(state, 'conflitto-carriera-diversa');
        throw new Error('La carriera persistita è cambiata in un’altra scheda; ricaricala prima di salvare.');
      }
      const revision = Math.max(nextRevision(state, candidates), baseRevision + 1);   // (the candidates read a moment ago, under the same lock: not read and parsed a second time)
      const savedState = { ...state, saveMeta: { ...(state.saveMeta ?? {}), careerId, revision, switchFromCareerId: null, switchIntent: null } };
      const raw = JSON.stringify(savedState);
      textScope.set(savedState, raw);
      if (current && !samePayload(current.state, savedState) && !coveredByAnotherSave(current.state, 'main')) {
        // Backup/history are recovery aids, never a prerequisite for the main save.
        backupLocked(current.state, current.state.version < (savedState.version ?? 0) ? `aggiornamento-v${current.state.version ?? 0}-v${savedState.version ?? 0}` : 'versione-precedente');
      }
      assertOwner();
      writeMainSnapshot(raw);
      // (the check that what the browser holds is what was written: the same text is the quick answer, the parse and the comparison only when the text differs)
      const writtenRaw = localStorage.getItem(STORAGE_KEY);
      const written = writtenRaw === raw ? savedState : readJson(STORAGE_KEY);
      if (!written || (writtenRaw !== raw && !samePayload(written, savedState))) {
        archiveSnapshot(savedState, 'conflitto-scrittura-concorrente');
        throw new Error('Scrittura concorrente rilevata: il salvataggio persistito non coincide con questa versione.');
      }
      // `durable`: the copy is already safe (in localStorage). Otherwise it lives in memory until IndexedDB confirms: `confirm` resolves true when it has, false when it could not take it.
      const safety = tier.durability(STORAGE_KEY);
      return { savedAt: new Date().toISOString(), state: savedState, revision, durable: safety.durable, confirm: safety.confirm };
    }); } finally { parseScope = outerScope; textScope = outerText; }
  },
  // A save that cannot be restored is copied aside so a later autosave never erases it. True only when the copy is really there: whoever
  // is about to replace a save checks it first.
  backup(payload, reason) {
    try { return withWriteLock(() => backupLocked(payload, reason)); }
    catch { return false; }
  },
  clear(expected = null) {
    return withWriteLock(assertOwner => {
      const current = unwrap(readJson(STORAGE_KEY), 'main');
      if (current && expected && careerIdOf(current.state) !== careerIdOf(expected)) {
        throw new Error('La carriera persistita è cambiata in un’altra scheda: ricaricala prima di azzerare il salvataggio.');
      }
      if (current && expected && compareSaveVersion(current.state, expected) > 0) {
        throw new Error('La partita è più recente di questa scheda: ricaricala prima di azzerare il salvataggio.');
      }
      assertOwner();
      localStorage.removeItem(STORAGE_KEY);
      return true;
    });
  },

  // ---------- manual slots ----------
  // The index and the slots say the same thing: an entry whose slot is gone leaves the list, a slot the index lost (a write that stopped half way) comes back into it.
  repairSlots() {
    try { return withWriteLock(() => repairSlotsUnlocked()); } catch { return false; }
  },
  // The career a slot holds, read from the slot itself (the one reliable source: the index says nothing of it, and an automatic copy is a slot like the others). Null when the slot
  // does not read. Kept in memory for as long as the slot is not rewritten.
  slotCareerId(id) {
    const entry = storage.listSlots().find(item => item.id === id);
    const memo = `${id}|${entry?.savedAt ?? ''}`;
    if (slotCareerMemo.has(memo)) return slotCareerMemo.get(memo);
    const found = unwrap(readJson(SLOT_PREFIX + id), `slot:${id}`);
    const careerId = found ? careerIdOf(found.state) || null : null;
    if (slotCareerMemo.size > 64) slotCareerMemo.clear();
    slotCareerMemo.set(memo, careerId);
    return careerId;
  },
  listSlots() {
    const index = readJson(SLOT_INDEX);
    const exists = slotsPresent();
    return Array.isArray(index) ? index.filter(entry => entry?.id && exists(entry.id)).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt))) : [];
  },
  // The slot and its place in the index are written together: if the index cannot say it, the slot goes back to what it was (nothing is left half done).
  saveSlot(state, meta, id = null) {
    if (!isSave(state)) throw new Error('La carriera non è valida e non può essere salvata nello slot.');
    return withWriteLock(assertOwner => {
      repairSlotsUnlocked();
      const baseRevision = revisionOf(state);
      const slots = storage.listSlots();
      const savedState = { ...state, saveMeta: { ...(state.saveMeta ?? {}), careerId: careerIdOf(state), revision: baseRevision } };
      const automatic = meta?.autoPreserve ? slots.map(entry => {
        if (!entry.autoPreserve) return null;
        const snapshot = unwrap(readJson(SLOT_PREFIX + entry.id), `slot:${entry.id}`);
        return snapshot && careerIdOf(snapshot.state) === careerIdOf(savedState) ? { entry, state: snapshot.state } : null;
      }).filter(Boolean) : [];
      const bestAutomatic = automatic.reduce((best, item) => !best || compareSaveVersion(item.state, best.state) > 0 ? item : best, null);
      if (bestAutomatic && compareSaveVersion(bestAutomatic.state, savedState) > 0) return bestAutomatic.entry.id;
      let slotId = id ?? bestAutomatic?.entry.id ?? `slot-${Date.now().toString(36)}`;
      let known = slots.some(entry => entry.id === slotId);
      if (!known && meta?.autoPreserve) {
        // an automatic copy: its own allowance; full → the oldest automatic copy gives its place (its content is archived below, before it is replaced)
        const automatics = slots.filter(entry => entry.autoPreserve).sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt)));
        if (automatics.length >= MAX_AUTO_SLOTS) { slotId = automatics[0].id; known = true; }
      } else if (!known && slots.filter(entry => !entry.autoPreserve).length >= slotLimit()) throw new Error(`Puoi conservare al massimo ${slotLimit()} salvataggi: eliminane uno.`);
      const savedAt = new Date().toISOString();
      const key = SLOT_PREFIX + slotId;
      let payload;
      try { payload = JSON.stringify(savedState); } catch { throw new Error('La partita non si può salvare nello slot.'); }
      const before = known ? localStorage.getItem(key) : null;
      if (before) {
        const previous = unwrap(readRawJson(before), `slot:${slotId}`);
        if (previous && !(meta?.autoPreserve && careerIdOf(previous.state) === careerIdOf(savedState))) archiveSnapshot(previous.state, 'slot-precedente');
      }
      try { assertOwner(); writeWithHistoryPrune(key, payload); }
      catch { throw new Error(`Spazio del browser esaurito: ${meta?.autoPreserve ? 'la carriera corrente resta intatta' : 'lo slot non è stato salvato'}.`); }
      try { assertOwner(); writeWithHistoryPrune(SLOT_INDEX, JSON.stringify([{ id: slotId, savedAt, ...meta }, ...slots.filter(entry => entry.id !== slotId)])); }
      catch {
        try { if (before !== null) localStorage.setItem(key, before); else localStorage.removeItem(key); } catch { /* the next opening finds the slot and lists it */ }
        throw new Error('Spazio del browser esaurito: il salvataggio nello slot non è stato registrato.');
      }
      return slotId;
    });
  },
  loadSlot(id) {
    const payload = readJson(SLOT_PREFIX + id);
    if (!payload) throw new Error('Salvataggio non trovato o non leggibile.');
    return payload;
  },
  // The index first (a failure there changes nothing), then the slot.
  // `confirm` resolves false when the copy in the browser's database could not be removed too (it would come back at the next opening).
  deleteSlot(id) {
    withWriteLock(assertOwner => {
      assertOwner();
      writeWithHistoryPrune(SLOT_INDEX, JSON.stringify(storage.listSlots().filter(entry => entry.id !== id)));
      localStorage.removeItem(SLOT_PREFIX + id);
    });
    return { confirm: tier.confirmRemoval(SLOT_PREFIX + id) };
  },
  // ---------- the Hall of Fame ----------
  hall() { const list = readJson(HALL_KEY); return Array.isArray(list) ? list.filter(entry => entry?.id) : []; },
  saveHall(entries) {
    try { localStorage.setItem(HALL_KEY, JSON.stringify(entries)); }
    catch { throw new Error('Spazio del browser esaurito: la Hall of Fame non è stata aggiornata.'); }
  },
  // Every save of this browser goes: the running game, the slots (also the ones the index no longer lists) and the copy kept aside. The Hall of Fame stays.
  clearAll() {
    const keys = [];
    withWriteLock(assertOwner => {
      assertOwner();
      for (const key of new Set([...slotKeys(), ...storage.listSlots().map(entry => SLOT_PREFIX + entry.id)])) { localStorage.removeItem(key); keys.push(key); }
      for (const key of [SLOT_INDEX, STORAGE_KEY, BACKUP_KEY, HISTORY_KEY]) { localStorage.removeItem(key); if (isBulkKey(key)) keys.push(key); }
    });
    return { confirm: Promise.all(keys.map(key => tier.confirmRemoval(key))).then(results => results.every(Boolean)) };
  }
};
