// A MULTIPLAYER CAREER, in the browser. The pages are those of the career and ask the same store the same things; here every command that changes the career is written down, repeated by the server on ITS copy and
// compared. The screen answers at once (the command runs here too, sealed: core/sealed-run.js), the state that counts is the server's: when the two differ, or a week closes, the page takes the one that comes back.
import { mpCall } from './mp-client.js?v=20261226-2';
import { BARRED, PLAY, SEEN, WEEK, WORLD } from './mp-commands.js?v=20261226-2';
import { waiting } from './match-guest.js?v=20261226-2';
import { commandSeed, commandTime, fingerprint, sealOpen } from './sealed-run.js?v=20261226-2';
const ASYNC = new Set(['startActivityScene', 'dissolveMerger']);      // these load a module: the server runs them and the page waits for its answer
const SILENT = /^(credit|claim|reconcile|apply|save|slot|cloud|list|preserve|export|when|resume|local|canImport|careerIds|queue|lab)/;   // what the frame of the game does by itself: nothing, in a match
const plain = value => (value === undefined ? [] : JSON.parse(JSON.stringify(value)));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export const match = { id: null, watch: false, room: null, step: 0, busy: false, sending: false, error: '', offline: false, seenEvents: 0 };
const listeners = new Set();
export const onMatch = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => { waiting.server = queue.length > 0 || match.sending || match.busy; for (const fn of listeners) { try { fn(match); } catch (error) { console.error(error); } } if (!waiting.server && waiting.then) { const go = waiting.then; waiting.then = null; go(); } };
let store = null, salt = '', startedAt = '', depth = 0, queue = [], timer = null, chain = Promise.resolve(), poll = null, originals = {}, clockSkew = 0, onReject = () => {};
const path = (act = '') => `/careers/${match.id}${act ? `/${act}` : ''}`;
export const serverNow = () => Date.now() + clockSkew;
const readRoom = room => { if (!room) return; clockSkew = Date.parse(room.now) - Date.now(); match.room = room; };
const take = answer => { readRoom(answer.room); salt = answer.salt; startedAt = answer.startedAt; match.step = answer.step; load(answer.save); };
function load(save) { depth++; try { const ui = store.getState().ui; originals.openMatch({ ...save, ui: { ...ui, toast: null } }); } finally { depth--; } }

// ---------- opening ----------
export async function openMatchCareer(theStore, { room, watch = false }, { rejected } = {}) {
  store = theStore; match.id = room; match.watch = watch; onReject = rejected ?? onReject;
  if (watch) { readRoom((await mpCall('GET', path('watch'), null, { fresh: true })).room); startPolling(); return match; }
  const answer = await mpCall('GET', path('state'), null, { fresh: true, timeout: 40000 });
  install(); take(answer); match.seenEvents = seen(); startPolling();
  globalThis.addEventListener?.('online', () => { flush(); }); globalThis.document?.addEventListener?.('visibilitychange', () => { if (!document.hidden) refresh(); else flush(); });
  globalThis.addEventListener?.('beforeunload', event => { if (queue.length || match.sending) { flush(); event.preventDefault(); } });
  return match;
}
export const canPlay = () => !match.watch && match.room?.status === 'running' && match.room.mine?.status === 'running';
// in a live match the week of everybody: closed here, open for the others
export const waitingForOthers = () => { const r = match.room; return Boolean(canPlay() && r.clock && r.mine.week > r.clock.week); };

// ---------- the commands ----------
function run(name, args, step) { const close = sealOpen(commandSeed(salt, step, name), commandTime(startedAt, step)); depth++; try { return originals[name].apply(store, args); } finally { depth--; close(); } }
const bare = state => { const { ui, saveMeta, ...rest } = state; return rest; };
const changedBy = (before, after) => { const a = bare(before), b = bare(after); return Object.keys({ ...a, ...b }).some(key => a[key] !== b[key]); };
function install() {
  for (const name of [...PLAY, ...SEEN, ...WORLD, ...WEEK, ...BARRED, 'openMatch', 'matchEvent']) if (typeof store[name] === 'function') originals[name] = store[name];
  for (const name of PLAY) if (originals[name]) store[name] = (...args) => {
    if (depth) return originals[name].apply(store, args);
    if (!canPlay()) throw new Error(match.room?.status === 'finished' ? 'La partita è finita: puoi guardare, non più decidere.' : 'In questa partita non puoi più decidere.');
    if (match.busy) throw new Error('La settimana si sta chiudendo: un momento.');
    const sent = plain(args);
    if (ASYNC.has(name)) return remote(name, sent);
    const before = store.getState(), step = match.step + queue.length, out = run(name, args, step);
    if (typeof out?.then === 'function') return out;
    if (changedBy(before, store.getState())) { queue.push({ name, args: sent }); arm(); }
    return out;
  };
  for (const name of SEEN) if (originals[name]) store[name] = (...args) => {
    if (depth || !canPlay() || match.busy) return originals[name].apply(store, args);
    const sent = plain(args), before = store.getState(), out = run(name, args, match.step + queue.length);
    if (changedBy(before, store.getState())) { queue.push({ name, args: sent }); arm(1500); }
    return out;
  };
  for (const name of WORLD) if (originals[name]) store[name] = (...args) => {
    if (depth || !canPlay() || match.busy) return depth ? originals[name].apply(store, args) : undefined;
    const before = store.getState(), print = fingerprint(before), out = run(name, args, match.step + queue.length);
    if (store.getState() !== before && fingerprint(store.getState()) !== print) { queue.push({ name, args: [] }); arm(); }
    return out;
  };
  for (const name of WEEK) if (originals[name]) store[name] = (...args) => { if (depth) return originals[name].apply(store, args); throw new Error('In una partita la settimana la chiude il server.'); };
  for (const name of BARRED) if (originals[name] && name !== 'saveStatus' && name !== 'openMatch' && name !== 'matchEvent') store[name] = (...args) => { if (depth) return originals[name].apply(store, args); if (SILENT.test(name)) return name === 'save' ? { ok: true } : name === 'whenSaved' || name === 'slotConfirmed' || name === 'preserveCurrent' ? Promise.resolve(true) : name === 'listSlots' || name === 'localVersions' || name === 'careerIdsOnDevice' ? [] : null; throw new Error('Non disponibile durante una partita.'); };
}
const arm = (ms = 450) => { waiting.server = true; clearTimeout(timer); timer = setTimeout(flush, ms); };
export function flush() { clearTimeout(timer); chain = chain.then(sendQueue, sendQueue); return chain; }
async function sendQueue() {
  if (!queue.length || match.busy) return;
  await post([...queue], fingerprint(store.getState()));
}
// One batch. What was typed meanwhile stays in the queue; if the server corrects the career, it is played again on the corrected one.
async function post(commands, print = null) {
  match.sending = true;
  for (let attempt = 0; ; attempt++) {
    try {
      const answer = await mpCall('POST', path('commands'), { step: match.step, commands, print }, { timeout: 40000 });
      queue.splice(0, print === null ? 0 : commands.length); match.step = answer.step; match.sending = false; match.offline = false; match.error = '';
      if (answer.room) readRoom(answer.room);
      if (answer.save) { const later = queue; queue = []; load(answer.save); for (const item of later) replay(item); }
      const bad = answer.results.find(item => !item.ok); if (bad) onReject(bad.message, bad);
      tell(); return answer;
    } catch (error) {
      if (['offline', 'timeout', 'busy'].includes(error.code) || error.status >= 500) { match.offline = true; tell(); await wait(Math.min(15000, 1200 * 2 ** attempt)); if (attempt < 6) { if (attempt && await already(commands.length)) return null; continue; } }
      match.sending = false;
      if (error.code === 'resync' || error.code === 'over' || error.status === 409) { queue = []; await resync(); onReject(error.message, error); return null; }
      match.error = error.message; tell(); throw error;
    }
  }
}
function replay(item) { try { run(item.name, item.args, match.step + queue.length); queue.push(item); arm(); } catch { /* on the corrected career it is no longer possible */ } }
// an answer that was lost: the server may have done the batch already
async function already() { try { const answer = await mpCall('GET', path('state'), null, { fresh: true, timeout: 40000 }); if (answer.step === match.step) return false; queue = []; take(answer); match.sending = false; match.offline = false; tell(); return true; } catch { return false; } }
export async function resync() { const answer = await mpCall('GET', path('state'), null, { fresh: true, timeout: 40000 }); queue = []; take(answer); tell(); }
// A command only the server can do (a week, a scene with its own module): the page waits for the career that comes back.
export async function remote(name, args = []) {
  if (!canPlay()) throw new Error('La partita è finita: puoi guardare, non più decidere.');
  if (match.busy) throw new Error('La settimana si sta chiudendo: un momento.');
  if (WEEK.includes(name) && waitingForOthers()) throw new Error('Hai chiuso la tua settimana: aspetta gli altri giocatori.');
  await flush(); match.busy = true; tell();
  try {
    const answer = await post([{ name, args: plain(args) }]); match.busy = false;
    const last = answer?.results?.at(-1); if (last && !last.ok) throw Object.assign(new Error(last.message), { told: true });
    return last?.out ?? { weeks: answer?.weeks ?? 0 };
  } finally { match.busy = false; tell(); }
}

// ---------- the room ----------
export async function act(name, body = {}) { const answer = await mpCall('POST', path(name), body); if (answer.room) readRoom(answer.room); tell(); return answer; }
export async function refresh() {
  if (!match.id || match.busy) return;
  try {
    readRoom((await mpCall('GET', path(match.watch ? 'watch' : ''), null, { fresh: true })).room); match.offline = false;
    // the server moved this career by itself (the time of a live week was over): the page takes it
    if (!match.watch && match.room.mine && match.room.mine.step > match.step + (match.sending ? 40 : 0) && !match.sending) { await resync(); onReject('Tempo scaduto: lo staff ha chiuso la settimana per te.', { code: 'staff' }); }
    tell();
  } catch (error) { if (['offline', 'timeout'].includes(error.code)) { match.offline = true; tell(); } else if (error.status === 404 || error.status === 401) { match.error = error.message; tell(); } }
}
const seen = () => match.room?.events?.[0]?.id ?? 0;
export const unread = () => (match.room?.events ?? []).filter(item => item.id > match.seenEvents && item.seat !== match.room.mine?.seat).length;
export const markRead = () => { match.seenEvents = seen(); };
const talking = () => match.room?.debates?.some(item => item.status === 'aperto' || item.status === 'proposto');
function startPolling() { clearTimeout(poll); const every = globalThis.document?.hidden ? 60000 : match.room?.status !== 'running' ? 60000 : match.room.config.format === 'live' ? talking() ? 2500 : 4000 : talking() ? 10000 : 25000; poll = setTimeout(async () => { await refresh(); startPolling(); }, every); }
