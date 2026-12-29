// POLITICANDO 2026 — MULTIPLAYER 2.0, server side of the PERSONAL TRACKS (duel/duel-tracks.js). worker-multiplayer.js stays the door (routes, idempotency, accounts); this module is what happens when a match is
// of the second version and settled by tracks:
//   · every player has his OWN world in `mp_tracks` (state, week, history of the metrics) and advances alone: a confirmed week is applied at once, by the one request that wins the guard on `revision`;
//   · the match has the clock of the SERVER: an asynchronous match closes at its deadline, a live one runs by rounds of a few seconds (both tracks advance together);
//   · the end is decided here and only here: the first track that REALLY reaches the objective wins at once; otherwise, at the deadline (or when both tracks are over) the tracks are compared at the same week
//     by `compareTracks` and the result carries the reason. The browser never declares a win, a week or a number.
import { compareEndless, endlessSummary, thinHistory } from './duel/duel-endless.js';
import { applyNow, doneOf, jsonClone, missedNext, optionsFor, other, prudentDecisions, proposeDeal, respondDeal, revokeDeal, validateDecisions, viewFor } from './duel/duel-engine.js';
import { EXTENSION_HOURS, LIVE_PRESENCE_SECONDS, MISSED_LIMIT, TURN_MAX_HOURS } from './duel/duel-rules.js';
import { FIELD, PLAYER, aiTrackDecisions, compareTracks, createTrack, fieldNegotiate, stepTrack, trackEnd, trackMetrics, trackProgress, weeksPlayed } from './duel/duel-tracks.js';

export const TRACK_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_tracks (match_id TEXT NOT NULL, seat TEXT NOT NULL, week INTEGER NOT NULL DEFAULT 1, state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT \'running\', played INTEGER NOT NULL DEFAULT 0, history TEXT NOT NULL DEFAULT \'[]\', ext_used INTEGER NOT NULL DEFAULT 0, reached_at TEXT, last_play_at TEXT, started_at TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (match_id, seat))',
  'CREATE TABLE IF NOT EXISTS mp_season_awards (season TEXT NOT NULL, position INTEGER NOT NULL, user_id TEXT NOT NULL, rating INTEGER NOT NULL, badge TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (season, position))',
  'CREATE INDEX IF NOT EXISTS mp_matches_deadline ON mp_matches (status, deadline_at)'
];

const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const plusH = (iso, hours) => new Date(Date.parse(iso) + hours * 3600000).toISOString();
const plusS = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();
const SEATS = ['A', 'B'];
export const isTracksMatch = match => { const c = parse(match?.config); return Boolean(c) && c.v === 2 && c.resolution === 'tracks'; };
export const isLiveMatch = match => parse(match?.config)?.format === 'live';
const rowOf = (db, id, seat) => db.prepare('SELECT * FROM mp_tracks WHERE match_id = ? AND seat = ?').bind(id, seat).first();
export async function tracksOf(db, id) {
  const rows = (await db.prepare('SELECT * FROM mp_tracks WHERE match_id = ? ORDER BY seat').bind(id).all()).results ?? [];
  return Object.fromEntries(rows.map(row => [row.seat, row]));
}
const historyOf = row => parse(row?.history) ?? [];
const worldOfRow = row => parse(row.state);
// The clock. A live round ends a few seconds from now. An asynchronous match gives every player his own clock for every week (`config.clock === 'turn'`): it starts again each time he closes a week, and whoever lets it
// run out plays the automatic turn (two in a row: the forfeit declared by the rules). `deadline_at` of the match is the nearest of the two clocks, so that the sweep finds it. A match created before this rule has no
// `clock`: its deadline is one date for the whole match, and it is still closed by the comparison of the two tracks.
export const hasTurnClock = config => config?.pace === 'free' && config.clock === 'turn';
const turnDeadlineOf = (config, row) => {
  if (!row || row.status !== 'running') return null;
  const extra = parse(row.state)?.track?.extra;
  return plusH(row.last_play_at ?? row.started_at, Math.min(Math.max(TURN_MAX_HOURS, config.asyncHours ?? 0), (config.asyncHours ?? 72) + (extra?.week === row.week ? extra.hours : 0)));
};
// the two clocks of a match without its worlds: for the list of the matches and for the reminders
export async function clocksOf(db, id, config) {
  const rows = (await db.prepare("SELECT seat, week, status, last_play_at, started_at, json_extract(state, '$.track.extra') AS extra FROM mp_tracks WHERE match_id = ?").bind(id).all()).results ?? [];
  return Object.fromEntries(rows.map(row => [row.seat, { week: row.week, status: row.status, deadline: turnDeadlineOf(config, { ...row, state: `{"track":{"extra":${row.extra ?? 'null'}}}` }) }]));
}
// what the list of the matches shows of one's own track: his week and his clock (the other one's when his path is over)
export async function myClock(db, match, seat) {
  const config = parse(match?.config); if (match?.status !== 'running' || !hasTurnClock(config) || !seat) return {};
  const clocks = await clocksOf(db, match.id, config);
  return clocks[seat] ? { week: clocks[seat].week, deadline: clocks[seat].deadline ?? clocks[other(seat)]?.deadline ?? match.deadline_at } : {};
}
const nearestClock = (config, rows, kinds = {}) => SEATS.filter(seat => kinds[seat] !== 'ai').map(seat => turnDeadlineOf(config, rows[seat])).filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null;
const aiSeats = players => Object.fromEntries(players.map(item => [item.seat, item.kind]));
async function refreshClock(h, db, match) {
  const config = parse(match.config); if (!hasTurnClock(config)) return;
  const kinds = aiSeats(await h.playersOf(db, match.id)), last = lastInstant(match, config, kinds), clockAt = nearestClock(config, await tracksOf(db, match.id), kinds), next = clockAt && last && last < clockAt ? last : clockAt;
  if (next) await db.prepare("UPDATE mp_matches SET deadline_at = ? WHERE id = ? AND status = 'running'").bind(next, match.id).run();
}
// the last instant of a match between two people: sixty days after its start, however many weeks are left. A training with the AI keeps nobody waiting and has none; nor has a match created before the rule.
const lastInstant = (match, config, kinds) => (config.maxDays && match.started_at && !Object.values(kinds).includes('ai') ? plusH(match.started_at, config.maxDays * 24) : null);
const matchDeadline = (config, at) => config.pace === 'free' ? plusH(at, config.asyncHours ?? 72) : plusS(at, config.liveSeconds ?? 90);
export const isAbsent = (player, at) => Boolean(player?.user_id) && (!player.last_seen_at || (Date.parse(at) - Date.parse(player.last_seen_at)) / 1000 > LIVE_PRESENCE_SECONDS);

// ---------- start ----------
export async function startTracks(h, db, match, players, at) {
  const config = parse(match.config);
  const setups = Object.fromEntries(players.map(item => [item.seat, parse(item.setup)]));
  // Corsa a Palazzo Chigi: the SAME party for both (the one of the first seat); each player keeps his own leader
  if (config.game === 'corsa') setups.B = { ...setups.A, leader: setups.B.leader };
  const worlds = Object.fromEntries(SEATS.map(seat => [seat, createTrack({ seed: match.seed, config, seat, setups })]));
  const state = JSON.stringify({ v: 2, tracks: true });
  const patch = { at, set: { state, status: 'running', week: 1, started_at: at, deadline_at: matchDeadline(config, at) } };
  const inserts = SEATS.map(seat => now => db.prepare('INSERT OR IGNORE INTO mp_tracks (match_id, seat, week, state, revision, status, played, history, ext_used, started_at, updated_at) SELECT ?, ?, 1, ?, 1, \'running\', 0, \'[]\', 0, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ?').bind(match.id, seat, JSON.stringify(worlds[seat]), at, at, match.id, now));
  const written = await h.commit(db, match, patch, [h.snapshotStmt(db, match.id, 0, state, at), h.eventStmt(db, match.id, 1, null, 'inizio', config.format === 'live' ? 'La sessione live comincia: primo turno.' : hasTurnClock(config) ? 'La partita comincia: ognuno avanza con i propri tempi, con un tempo massimo per ogni settimana.' : 'La partita comincia: ognuno avanza con i propri tempi fino alla scadenza.', at), ...inserts]);
  if (written === null) return null;
  return h.matchRow(db, match.id);
}

// ---------- the week of a track ----------
function stepRow(row, decisions, { auto = false, config } = {}) {
  const world = worldOfRow(row);
  const before = jsonClone(world);
  before.parties[PLAYER].missed = auto ? missedNext(before, PLAYER) : 0;
  const stepped = stepTrack(before, decisions);
  let next = stepped.world;
  // the field answers at once to what was proposed and makes its own proposals at the start of the new week
  if (next.status === 'running') next = fieldNegotiate(next, { own: true });
  const end = trackEnd(next);
  const metrics = trackMetrics(next);
  const history = next.endless ? thinHistory([...historyOf(row), metrics]) : [...historyOf(row), metrics];
  return { world: next, end, metrics, history, report: stepped.report, config };
}
const trackUpdate = (db, row, step, at, guard) => db.prepare(`UPDATE mp_tracks SET week = ?, state = ?, revision = revision + 1, status = ?, played = ?, history = ?, reached_at = ?, last_play_at = ?, updated_at = ? WHERE match_id = ? AND seat = ? AND revision = ? AND ${guard.sql}`)
  .bind(step.world.week, JSON.stringify(step.world), step.end.state, weeksPlayed(step.world), JSON.stringify(step.history), step.end.state === 'reached' ? at : null, at, at, row.match_id, row.seat, row.revision, ...guard.args);
// A match without a length keeps the weekly chronicle and the plans of the last KEEP_WEEKS weeks of each player (the facts that matter are in the archive of his world, for ever).
const KEEP_WEEKS = 40;
const trimLong = (db, row, config) => config.endless && row.week > KEEP_WEEKS && row.week % 5 === 0 ? [db.prepare('DELETE FROM mp_events WHERE match_id = ? AND seat = ? AND week < ?').bind(row.match_id, row.seat, row.week - KEEP_WEEKS), db.prepare('DELETE FROM mp_turns WHERE match_id = ? AND seat = ? AND week < ?').bind(row.match_id, row.seat, row.week - KEEP_WEEKS)] : [];
const eventsOf = (h, db, row, step, at, week) => {
  const out = [];
  for (const item of step.report.public) out.push(['cronaca', item.text]);
  for (const line of step.report.private.A) out.push(['privato', line]);
  return out.map(([kind, text]) => db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, ?, ?, ?, ?, NULL, ? WHERE EXISTS (SELECT 1 FROM mp_tracks WHERE match_id = ? AND seat = ? AND revision = ?)').bind(row.match_id, week, row.seat, kind, text, at, row.match_id, row.seat, row.revision + 1));
};

// the draft of the week of the player (saved while he plans) and the confirmation (applied at once in a free-paced match, held for the round in a live one)
export async function saveDraft(h, db, match, seat, body, at) {
  const row = await rowOf(db, match.id, seat);
  if (!row || row.status !== 'running') h.fail(409, 'Il tuo percorso è concluso.', { code: 'track-over' });
  if (Number(body.week) !== row.week) h.fail(409, 'La settimana è già cambiata: ricarica la partita.', { code: 'stale-week', week: row.week });
  const check = validateDecisions(worldOfRow(row), PLAYER, body.decisions);
  const decisions = JSON.stringify(check.ok ? check.decisions : { ...check.decisions, invalid: true });
  const saved = await db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) VALUES (?, ?, ?, ?, 'draft', NULL, NULL, ?) ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, updated_at = excluded.updated_at WHERE mp_turns.status = 'draft'").bind(match.id, row.week, seat, decisions, at).run();
  if (!saved?.meta?.changes) h.fail(409, 'Il turno è già stato confermato: non si modifica più.', { code: 'locked' });
  return { valid: check.ok, errors: check.errors, cost: check.cost };
}
// A decision taken now: applied to the track, paid and written before the answer leaves, whatever the other player is doing. `n` is how many decisions the player had seen as done: a request sent twice (a lost
// answer, a double tap) finds a different number and changes nothing. In a session by rounds the write also goes through the revision of the match, so that it can never slip behind the close of the round.
export async function actNow(h, db, id, seat, body, at) {
  for (let guard = 0; guard < 5; guard++) {
    const match = await h.matchRow(db, id), config = parse(match?.config), row = await rowOf(db, id, seat);
    if (match?.status !== 'running') h.fail(409, 'La partita non è in corso.', { code: 'not-running' });
    if (!row || row.status !== 'running') h.fail(409, 'Il tuo percorso è concluso.', { code: 'track-over' });
    if (Number(body.week) !== row.week) h.fail(409, 'La settimana è già cambiata: ricarica la partita.', { code: 'stale-week', week: row.week });
    const world = worldOfRow(row);
    if (Number(body.n) !== (doneOf(world, PLAYER)?.count ?? 0)) h.fail(409, 'Questa azione è già stata registrata.', { code: 'stale-act' });
    const out = applyNow(world, PLAYER, body.step);
    if (!out.ok) h.fail(422, out.errors[0], { errors: out.errors, cost: out.cost });
    const open = "NOT EXISTS (SELECT 1 FROM mp_turns WHERE match_id = ? AND week = ? AND seat = ? AND status = 'confirmed')", openArgs = [id, row.week, seat];
    const mine = "EXISTS (SELECT 1 FROM mp_tracks WHERE match_id = ? AND seat = ? AND revision = ?)", mineArgs = [id, seat, row.revision + 1];
    const track = (extra = '', args = []) => db.prepare(`UPDATE mp_tracks SET state = ?, revision = revision + 1, last_play_at = ?, updated_at = ? WHERE match_id = ? AND seat = ? AND revision = ? AND (SELECT status FROM mp_matches WHERE id = ?) = 'running' AND ${open}${extra}`).bind(JSON.stringify(out.world), at, at, id, seat, row.revision, id, ...openArgs, ...args);
    const rest = [
      ...out.act.lines.map(text => db.prepare(`INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, ?, ?, 'privato', ?, NULL, ? WHERE ${mine}`).bind(id, row.week, seat, text, at, ...mineArgs)),
      db.prepare(`DELETE FROM mp_turns WHERE match_id = ? AND week = ? AND seat = ? AND status = 'draft' AND ${mine}`).bind(id, row.week, seat, ...mineArgs)   // a plan prepared before acting would be done twice at the close
    ];
    if (config.pace === 'lockstep') {
      // the match last, and only if the track has been written: both or neither
      const results = await db.batch([track(' AND (SELECT revision FROM mp_matches WHERE id = ?) = ?', [id, match.revision]), ...rest, db.prepare(`UPDATE mp_matches SET revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND ${mine}`).bind(at, id, match.revision, ...mineArgs)]);
      if (results.at(-1)?.meta?.changes) return out;
    } else {
      const results = await db.batch([track(), ...rest]);
      if (results[0]?.meta?.changes) return out;
    }
    if ((await h.turnsOf(db, id, row.week)).some(item => item.seat === seat && item.status === 'confirmed')) h.fail(409, 'Il turno è già stato confermato: non si modifica più.', { code: 'locked' });
  }
  h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
}
export async function confirmTurn(h, env, db, match, seat, body, at, clock) {
  const config = parse(match.config);
  const row = await rowOf(db, match.id, seat);
  if (!row || row.status !== 'running') h.fail(409, 'Il tuo percorso è concluso: ora conta il risultato dell’altro giocatore o la scadenza.', { code: 'track-over' });
  if (Number(body.week) !== row.week) h.fail(409, 'La settimana è già cambiata: ricarica la partita.', { code: 'stale-week', week: row.week });
  const check = validateDecisions(worldOfRow(row), PLAYER, body.decisions);
  if (!check.ok) h.fail(422, check.errors[0], { errors: check.errors, cost: check.cost });
  const decisions = JSON.stringify(check.decisions);
  if (config.pace === 'lockstep') {
    const written = await db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) VALUES (?, ?, ?, ?, 'confirmed', NULL, NULL, ?) ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, status = 'confirmed', updated_at = excluded.updated_at WHERE mp_turns.status = 'draft'").bind(match.id, row.week, seat, decisions, at).run();
    if (!written?.meta?.changes) h.fail(409, 'Il turno è già stato confermato: non si modifica più.', { code: 'locked' });
    await settleTracks(h, env, db, match.id, clock);
    return { valid: true, errors: [], cost: check.cost };
  }
  const step = stepRow(row, check.decisions, { config });
  const guard = { sql: "(SELECT status FROM mp_matches WHERE id = ?) = 'running'", args: [match.id] };
  const stmts = [
    trackUpdate(db, row, step, at, guard),
    db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) SELECT ?, ?, ?, ?, 'confirmed', NULL, NULL, ? WHERE EXISTS (SELECT 1 FROM mp_tracks WHERE match_id = ? AND seat = ? AND revision = ?) ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, status = 'confirmed', updated_at = excluded.updated_at").bind(match.id, row.week, seat, decisions, at, match.id, seat, row.revision + 1),
    db.prepare('UPDATE mp_matches SET updated_at = ?, week = MAX(week, ?) WHERE id = ?').bind(at, step.world.week, match.id),
    ...eventsOf(h, db, row, step, at, row.week), ...trimLong(db, row, config)
  ];
  const results = await db.batch(stmts);
  if (!results[0]?.meta?.changes) h.fail(409, 'La partita è cambiata o è già conclusa: ricarica.', { code: 'conflict' });
  if (step.end.state === 'reached') await finishWithWinner(h, db, match.id, at, { winner: seat, reason: 'obiettivo', detail: step.end.detail, week: step.end.week });
  else { await stepAiTrack(h, db, match, at); await refreshClock(h, db, match); await settleTracks(h, env, db, match.id, clock); }
  return { valid: true, errors: [], cost: check.cost };
}

// ---------- the AI seat of a training match ----------
// A match against the computer (second version) is two personal tracks like any other, but the second one belongs to the server: every time the human closes a week, the AI plays ONE week of its own track
// (same number of weeks for both, so the comparison at the deadline is fair), decided here at the level chosen in the training. If it reaches the objective first it wins; the human moves first in a round.
// The result of a training match never touches the ranking (it is never an open match) and the decisions of the AI are never sent to the browser.
export async function stepAiTrack(h, db, match, at) {
  const players = await h.playersOf(db, match.id);
  const ai = players.find(item => item.kind === 'ai');
  if (!ai) return null;
  const config = parse(match.config);
  const row = await rowOf(db, match.id, ai.seat);
  if (!row || row.status !== 'running') return null;
  const human = players.find(item => item.kind !== 'ai');
  const mine = human ? await rowOf(db, match.id, human.seat) : null;
  if (mine && row.week > mine.week) return null;   // the AI never runs ahead of the human
  const world = worldOfRow(row);
  let decisions;
  try { decisions = aiTrackDecisions(world, parse(ai.setup)?.level ?? config.aiLevel ?? 'medio'); } catch { decisions = prudentDecisions(world, PLAYER); }
  let step;
  try { step = stepRow(row, decisions, { config }); } catch { step = stepRow(row, prudentDecisions(world, PLAYER), { config }); }
  const guard = { sql: "(SELECT status FROM mp_matches WHERE id = ?) = 'running'", args: [match.id] };
  const result = await trackUpdate(db, row, step, at, guard).run();
  if (!result?.meta?.changes) return null;
  if (step.end.state === 'reached') await finishWithWinner(h, db, match.id, at, { winner: ai.seat, reason: 'obiettivo', detail: step.end.detail, week: step.end.week });
  return step;
}

// ---------- the end ----------
function summaryOf(rows, players) {
  const out = {};
  for (const seat of SEATS) {
    const row = rows[seat];
    out[seat] = { played: row?.played ?? 0, status: row?.status ?? 'running', history: historyOf(row), reachedAt: row?.reached_at ?? null, name: players.find(item => item.seat === seat)?.name ?? null };
  }
  return out;
}
const compact = history => history.map(item => ({ week: item.week, value: item.value, share: item.share, seats: item.seats, rep: item.rep, phase: item.phase }));
function resultOf(match, config, rows, players, outcome) {
  const tracks = summaryOf(rows, players);
  const values = { A: outcome.metrics?.A?.value ?? tracks.A.history.at(-1)?.value ?? 0, B: outcome.metrics?.B?.value ?? tracks.B.history.at(-1)?.value ?? 0 };
  return {
    v: 2, kind: 'tracks', game: config.game, format: config.format,
    winner: { seat: outcome.winner, reason: outcome.reason, week: outcome.week ?? outcome.referenceWeek ?? 0, tiebreak: outcome.tiebreak ?? null, objective: outcome.detail ?? '', values },
    weeks: Math.max(tracks.A.played, tracks.B.played), minWeeks: Math.min(tracks.A.played, tracks.B.played),
    compare: outcome.metrics?.A ? { referenceWeek: outcome.referenceWeek, deciding: outcome.deciding, metrics: outcome.metrics, played: outcome.played } : null,
    tracks: { A: { played: tracks.A.played, status: tracks.A.status, reachedAt: tracks.A.reachedAt, history: compact(tracks.A.history) }, B: { played: tracks.B.played, status: tracks.B.status, reachedAt: tracks.B.reachedAt, history: compact(tracks.B.history) } }
  };
}
export async function finishWithWinner(h, db, id, at, outcome) {
  const match = await h.matchRow(db, id);
  if (!match || match.status !== 'running') return match;
  const config = parse(match.config);
  const players = await h.playersOf(db, id);
  const rows = await tracksOf(db, id);
  const result = resultOf(match, config, rows, players, outcome);
  const cancelled = outcome.reason === 'annullata';
  // the whole story of a match without a length stays with its result: the balance and the archive of both
  if (config.endless) result.endless = Object.fromEntries(SEATS.map(seat => { const world = rows[seat] ? worldOfRow(rows[seat]) : null; return [seat, world?.endless ? { ...endlessSummary(world), party: world.parties[PLAYER].name, week: weeksPlayed(world) } : null]; }));
  const state = JSON.stringify({ v: 2, tracks: true, winner: result.winner });
  const done = await db.prepare(`UPDATE mp_matches SET status = ?, state = ?, finished_at = ?, deadline_at = NULL, winner_seat = ?, result = ?, updated_at = ?, revision = revision + 1 WHERE id = ? AND status = 'running'`).bind(cancelled ? 'abandoned' : 'finished', state, at, cancelled ? null : outcome.winner, JSON.stringify(result), at, id).run();
  if (!done?.meta?.changes) return h.matchRow(db, id);
  const name = seat => players.find(item => item.seat === seat)?.name ?? 'Un giocatore';
  const text = cancelled ? 'La partita è annullata: nessuno dei due ha giocato.' : outcome.reason === 'obiettivo' ? `${name(outcome.winner)} raggiunge l’obiettivo per primo e vince.` : outcome.reason === 'punti' ? `Scadenza: vince ${name(outcome.winner)} al confronto dei due percorsi.` : outcome.reason === 'inattivita' ? `${name(other(outcome.winner))} non ha giocato nessuna settimana: vince ${name(outcome.winner)}.` : outcome.reason === 'durata' ? (outcome.winner ? `Sono passati ${config.maxDays ?? 60} giorni, il massimo di una partita: il bilancio premia ${name(outcome.winner)}.` : `Sono passati ${config.maxDays ?? 60} giorni, il massimo di una partita: il bilancio è in parità.`) : outcome.reason === 'accordo' ? (outcome.winner ? `I giocatori chiudono la partita di comune accordo: il bilancio premia ${name(outcome.winner)}.` : 'I giocatori chiudono la partita di comune accordo: il bilancio è in parità.') : `${name(other(outcome.winner))} ${outcome.reason === 'abbandono' ? 'abbandona' : 'perde per forfait'}: vince ${name(outcome.winner)}.`;
  await db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, ?, NULL, ?, ?, NULL, ?)').bind(id, result.weeks || 1, 'fine', text, at).run();
  await h.afterMatchFinished(db, id, at).catch(() => null);
  return h.matchRow(db, id);
}
export async function finishByComparison(h, db, id, at, rows, reason = null) {
  const match = await h.matchRow(db, id);
  if (parse(match.config).endless) return finishWithWinner(h, db, id, at, { ...compareEndless({ tracks: { A: { played: rows.A?.played ?? 0, history: historyOf(rows.A) }, B: { played: rows.B?.played ?? 0, history: historyOf(rows.B) } } }), ...(reason ? { reason } : {}) });
  const outcome = compareTracks({ seed: match.seed, tracks: { A: { played: rows.A?.played ?? 0, history: historyOf(rows.A) }, B: { played: rows.B?.played ?? 0, history: historyOf(rows.B) } } });
  return finishWithWinner(h, db, id, at, outcome);
}

// The turn nobody confirmed in time: the saved draft if it is valid, else the prudent line. One week, once (the revision of the track guards it), then a new clock starts.
async function autoTurn(h, db, match, row, config, at) {
  const saved = (await h.turnsOf(db, match.id, row.week)).find(item => item.seat === row.seat), draft = saved ? parse(saved.decisions) : null, world = worldOfRow(row);
  const plan = draft && !draft.invalid && validateDecisions(world, PLAYER, draft).ok ? draft : prudentDecisions(world, PLAYER);
  let step; try { step = stepRow(row, plan, { auto: true, config }); } catch { step = stepRow(row, prudentDecisions(world, PLAYER), { auto: true, config }); }
  const guard = { sql: "(SELECT status FROM mp_matches WHERE id = ?) = 'running'", args: [match.id] };
  const results = await db.batch([
    trackUpdate(db, row, step, at, guard),
    db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) SELECT ?, ?, ?, ?, 'confirmed', 'auto', NULL, ? WHERE EXISTS (SELECT 1 FROM mp_tracks WHERE match_id = ? AND seat = ? AND revision = ?) ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, status = 'confirmed', auto = 'auto', updated_at = excluded.updated_at").bind(match.id, row.week, row.seat, JSON.stringify(plan), at, match.id, row.seat, row.revision + 1),
    db.prepare('UPDATE mp_matches SET updated_at = ?, week = MAX(week, ?) WHERE id = ?').bind(at, step.world.week, match.id),
    db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, ?, ?, 'turno', ?, NULL, ? WHERE EXISTS (SELECT 1 FROM mp_tracks WHERE match_id = ? AND seat = ? AND revision = ?)").bind(match.id, row.week, row.seat, doneOf(world, PLAYER) ? 'Il tempo del turno è scaduto: la settimana si chiude con quello che hai fatto.' : 'Turno automatico: il tempo del turno è scaduto.', at, match.id, row.seat, row.revision + 1),
    ...eventsOf(h, db, row, step, at, row.week)
  ]);
  if (results[0]?.meta?.changes && step.end.state === 'reached') await finishWithWinner(h, db, match.id, at, { winner: row.seat, reason: 'obiettivo', detail: step.end.detail, week: step.end.week });
  else if (results[0]?.meta?.changes) await stepAiTrack(h, db, match, at);
}

// ---------- settlement: deadlines, rounds, completion ----------
export async function settleTracks(h, env, db, id, clock) {
  for (let guard = 0; guard < 20; guard++) {
    let match = await h.matchRow(db, id);
    if (!match || match.status !== 'running' || !isTracksMatch(match)) return match;
    const config = parse(match.config);
    const at = h.nowIso(env, clock);
    const rows = await tracksOf(db, id);
    const running = SEATS.filter(seat => rows[seat]?.status === 'running');
    if (!running.length) return finishByComparison(h, db, id, at, rows);
    const overdue = match.deadline_at && Date.parse(at) >= Date.parse(match.deadline_at);
    if (hasTurnClock(config)) {
      const kinds = aiSeats(await h.playersOf(db, id)), last = lastInstant(match, config, kinds); if (last && at >= last) return finishByComparison(h, db, id, at, rows, config.endless ? 'durata' : null);
      const late = running.filter(seat => kinds[seat] !== 'ai' && Date.parse(at) >= Date.parse(turnDeadlineOf(config, rows[seat])));
      if (!late.length) { if (overdue) await refreshClock(h, db, match); return h.matchRow(db, id); }
      const missed = seat => missedNext(worldOfRow(rows[seat]), PLAYER), out = config.timeout === 'forfeit' ? late.filter(seat => missed(seat) >= MISSED_LIMIT) : [];
      if (out.length === 2) {
        // both have left: what they really played decides; if nobody ever closed a week the match is void
        const own = (await db.prepare("SELECT COUNT(*) AS n FROM mp_turns WHERE match_id = ? AND status = 'confirmed' AND auto IS NULL").bind(id).first())?.n ?? 0;
        return own ? finishByComparison(h, db, id, at, rows) : finishWithWinner(h, db, id, at, { winner: null, reason: 'annullata', detail: 'Nessuno dei due ha giocato: la partita è annullata.' });
      }
      if (out.length === 1) return finishWithWinner(h, db, id, at, { winner: other(out[0]), reason: 'forfait', detail: 'Due turni saltati di seguito.' });
      for (const seat of late) await autoTurn(h, db, match, rows[seat], config, at);
      await refreshClock(h, db, match);
      const after = await h.matchRow(db, id); if (after?.status !== 'running') return after;
      continue;
    }
    if (config.pace === 'free') { if (overdue) return finishByComparison(h, db, id, at, rows); return match; }
    // live, by rounds: both tracks advance together
    const players = await h.playersOf(db, id);
    const week = Math.min(...running.map(seat => rows[seat].week));
    const turns = Object.fromEntries((await h.turnsOf(db, id, week)).map(item => [item.seat, item]));
    // who is not there does not hold up the round, once: the round after waits for its whole clock, so that a lost connection has the time to come back before the second missed turn
    const absent = running.filter(seat => !(worldOfRow(rows[seat]).parties[PLAYER].missed > 0) && isAbsent(players.find(item => item.seat === seat), at));
    const ready = running.every(seat => turns[seat]?.status === 'confirmed' || absent.includes(seat));
    if (!ready && !overdue) return match;
    const autos = running.filter(seat => turns[seat]?.status !== 'confirmed');
    const plans = {};
    for (const seat of running) { const world = worldOfRow(rows[seat]); plans[seat] = turns[seat]?.status === 'confirmed' ? parse(turns[seat].decisions) : turns[seat] ? parse(turns[seat].decisions) : prudentDecisions(world, PLAYER); }
    // two rounds missed in a row (rule of the match, declared before it began): the one who is not there loses by forfeit
    const missed = Object.fromEntries(running.map(seat => [seat, autos.includes(seat) ? missedNext(worldOfRow(rows[seat]), PLAYER) : 0]));
    const forfeiters = config.timeout === 'forfeit' ? running.filter(seat => autos.includes(seat) && missed[seat] >= MISSED_LIMIT) : [];
    if (forfeiters.length === 2) return finishWithWinner(h, db, id, at, { winner: null, reason: 'annullata', detail: 'Nessuno dei due ha confermato un turno: la sessione è annullata.' });
    if (forfeiters.length === 1) return finishWithWinner(h, db, id, at, { winner: other(forfeiters[0]), reason: 'forfait', detail: 'Due turni saltati di seguito.' });
    const steps = {};
    for (const seat of running) { try { steps[seat] = stepRow(rows[seat], plans[seat], { auto: autos.includes(seat), config }); } catch { steps[seat] = stepRow(rows[seat], prudentDecisions(worldOfRow(rows[seat]), PLAYER), { auto: true, config }); } }
    const reached = running.filter(seat => steps[seat].end.state === 'reached');
    const anyRunning = SEATS.some(seat => (steps[seat] ? steps[seat].end.state === 'running' : rows[seat]?.status === 'running'));
    const patch = { at, set: { week: Math.max(...running.map(seat => steps[seat].world.week)), deadline_at: anyRunning && !reached.length ? plusS(at, config.liveSeconds ?? 90) : match.deadline_at } };
    const extra = [];
    for (const seat of running) {
      const row = rows[seat], step = steps[seat];
      extra.push(now => db.prepare('UPDATE mp_tracks SET week = ?, state = ?, revision = revision + 1, status = ?, played = ?, history = ?, reached_at = ?, last_play_at = ?, updated_at = ? WHERE match_id = ? AND seat = ? AND revision = ? AND (SELECT revision FROM mp_matches WHERE id = ?) = ?')
        .bind(step.world.week, JSON.stringify(step.world), step.end.state, weeksPlayed(step.world), JSON.stringify(step.history), step.end.state === 'reached' ? at : null, at, at, id, seat, row.revision, id, now));
      extra.push(now => db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) SELECT ?, ?, ?, ?, 'confirmed', ?, NULL, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ? ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, status = 'confirmed', auto = excluded.auto, updated_at = excluded.updated_at WHERE mp_turns.status = 'draft'").bind(id, row.week, seat, JSON.stringify(plans[seat]), autos.includes(seat) ? 'auto' : null, at, id, now));
      for (const [kind, text] of [...step.report.public.map(item => ['cronaca', item.text]), ...step.report.private.A.map(line => ['privato', line]), ...(autos.includes(seat) ? [['turno', doneOf(worldOfRow(row), PLAYER) ? 'Il tempo del turno è scaduto: la settimana si chiude con quello che hai fatto.' : 'Turno automatico: nessun piano confermato in tempo.']] : [])]) {
        extra.push(now => db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, ?, ?, ?, ?, NULL, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ?').bind(id, row.week, seat, kind, text, at, id, now));
      }
    }
    const written = await h.commit(db, match, patch, extra);
    if (written === null) continue;
    if (reached.length) { const first = reached.length === 1 ? reached[0] : (rows.A.started_at <= rows.B.started_at ? 'A' : 'B'); await finishWithWinner(h, db, id, at, { winner: first, reason: 'obiettivo', detail: steps[first].end.detail, week: steps[first].end.week }); return h.matchRow(db, id); }
  }
  return h.matchRow(db, id);
}

// cron and opportunistic sweep: every running match whose clock has passed is closed, even if nobody opens the screen
export async function sweepRunning(h, env, db, at, clock) {
  const due = (await db.prepare("SELECT id FROM mp_matches WHERE status = 'running' AND deadline_at IS NOT NULL AND deadline_at <= ? ORDER BY deadline_at LIMIT 40").bind(at).all()).results ?? [];
  const out = { seen: due.length, moved: 0, errors: [] };
  for (const row of due) { try { await h.settleLegacy(env, db, row.id, clock); out.moved++; } catch (error) { out.errors.push(`${row.id}: ${error.message}`); /* the next sweep tries again */ } }
  return out;
}

// ---------- the other routes of a match in tracks ----------
const fieldName = world => world.parties[FIELD].name;
export async function negotiate(h, db, match, seat, subId, body, at) {
  if (match.status !== 'running') h.fail(409, 'La partita non è in corso.');
  const row = await rowOf(db, match.id, seat);
  if (!row || row.status !== 'running') h.fail(409, 'Il tuo percorso è concluso.', { code: 'track-over' });
  const world = worldOfRow(row);
  let result;
  if (!subId) result = proposeDeal(world, PLAYER, { type: body.type, terms: body.terms });
  else {
    const action = ({ accetta: 'accetta', rifiuta: 'rifiuta', ritira: 'ritira', controproposta: 'controproposta' })[body.action];
    if (!action) h.fail(400, 'Azione non valida.');
    result = respondDeal(world, PLAYER, subId, action, body.counter ?? null);
  }
  if (!result.ok) h.fail(422, result.errors[0], { errors: result.errors });
  const next = fieldNegotiate(result.world);
  const done = await db.prepare("UPDATE mp_tracks SET state = ?, revision = revision + 1, updated_at = ? WHERE match_id = ? AND seat = ? AND revision = ? AND status = 'running'").bind(JSON.stringify(next), at, match.id, seat, row.revision).run();
  if (!done?.meta?.changes) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
  await db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, ?, ?, ?, ?, NULL, ?)').bind(match.id, row.week, seat, 'trattativa', next.log[next.log.length - 1]?.text ?? `Trattativa con ${fieldName(next)} aggiornata.`, at).run();
}
export async function revoke(h, db, match, seat, dealId, at) {
  if (match.status !== 'running') h.fail(409, 'La partita non è in corso.');
  const row = await rowOf(db, match.id, seat);
  if (!row || row.status !== 'running') h.fail(409, 'Il tuo percorso è concluso.', { code: 'track-over' });
  const result = revokeDeal(worldOfRow(row), PLAYER, dealId);
  if (!result.ok) h.fail(422, result.errors[0], { errors: result.errors });
  const done = await db.prepare("UPDATE mp_tracks SET state = ?, revision = revision + 1, updated_at = ? WHERE match_id = ? AND seat = ? AND revision = ? AND status = 'running'").bind(JSON.stringify(result.world), at, match.id, seat, row.revision).run();
  if (!done?.meta?.changes) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
}

// the extension of the deadline: 24 hours, once per player per match, only in an asynchronous match; the other player has to agree (the rule of the first version, unchanged)
export async function extension(h, db, match, seat, action, at) {
  const config = parse(match.config);
  if (match.status !== 'running') h.fail(409, 'La partita non è in corso.');
  if (config.pace !== 'free') h.fail(409, 'In una sessione live non c’è proroga: l’orologio è di pochi secondi.', { code: 'live' });
  const row = await rowOf(db, match.id, seat);
  const state = parse(match.extension);
  if (action === 'request') {
    // once in a match; once in every legislature of a match without a length
    const world = config.endless ? worldOfRow(row) : null;
    if (world ? world.track.extraTerm === world.endless.term : row.ext_used) h.fail(409, world ? 'Hai già usato la proroga di questa legislatura.' : 'Hai già usato la tua proroga.', { code: 'used' });
    if (state?.status === 'pending') h.fail(409, 'C’è già una richiesta in attesa.');
    if (hasTurnClock(config) && (config.asyncHours ?? 72) >= TURN_MAX_HOURS) h.fail(409, 'Il turno dura già il massimo: sette giorni.', { code: 'max' });
    const written = await h.commit(db, match, { at, set: { extension: JSON.stringify({ seat, status: 'pending', at }) } }, [h.eventStmt(db, match.id, match.week, null, 'turno', `Un giocatore chiede una proroga di ${EXTENSION_HOURS} ore.`, at)]);
    if (written === null) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
  } else if (action === 'accept' || action === 'decline') {
    if (!state || state.status !== 'pending' || state.seat === seat) h.fail(409, 'Nessuna richiesta di proroga da gestire.');
    if (action === 'accept') {
      if (hasTurnClock(config)) {
        // the extra day belongs to the week and to the player who asked for it: his clock moves, not the other one
        const asked = await rowOf(db, match.id, state.seat), world = asked ? worldOfRow(asked) : null;
        if (!asked || asked.status !== 'running') h.fail(409, 'Il percorso di chi ha chiesto la proroga è concluso.', { code: 'track-over' });
        world.track.extra = { week: asked.week, hours: EXTENSION_HOURS }; if (world.endless) world.track.extraTerm = world.endless.term;
        const moved = await db.prepare("UPDATE mp_tracks SET state = ?, ext_used = 1, revision = revision + 1, updated_at = ? WHERE match_id = ? AND seat = ? AND revision = ? AND status = 'running'").bind(JSON.stringify(world), at, match.id, state.seat, asked.revision).run();
        if (!moved?.meta?.changes) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
        const closed = await h.commit(db, await h.matchRow(db, match.id), { at, set: { extension: null } }, [h.eventStmt(db, match.id, asked.week, null, 'turno', `Proroga di ${EXTENSION_HOURS} ore concessa.`, at)]);
        if (closed === null) await db.prepare('UPDATE mp_matches SET extension = NULL WHERE id = ?').bind(match.id).run();
        return refreshClock(h, db, match);
      }
      const written = await h.commit(db, match, { at, set: { extension: null, deadline_at: plusH(match.deadline_at, EXTENSION_HOURS) } }, [h.eventStmt(db, match.id, match.week, null, 'turno', `Proroga di ${EXTENSION_HOURS} ore concessa.`, at)]);
      if (written === null) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
      await db.prepare('UPDATE mp_tracks SET ext_used = 1 WHERE match_id = ? AND seat = ?').bind(match.id, state.seat).run();
    } else {
      const written = await h.commit(db, match, { at, set: { extension: null } }, [h.eventStmt(db, match.id, match.week, null, 'turno', 'Proroga rifiutata.', at)]);
      if (written === null) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
    }
  } else h.fail(400, 'Azione non valida.');
}

// The end of a match without a length. Nobody wins by calendar: one of the two proposes to close, the other accepts or goes on playing (a refusal rests a day before it can be asked again); against the computer the
// player closes when he likes. The two careers are compared by the declared balance, at the last week both have played, and the whole story stays in the result.
const CONCLUDE_REST_HOURS = 24;
export async function conclude(h, db, match, seat, action, at) {
  const config = parse(match.config); if (!config.endless) h.fail(409, 'Questa partita ha già una durata: finisce da sola.', { code: 'not-endless' });
  if (match.status !== 'running') h.fail(409, 'La partita non è in corso.', { code: 'not-running' });
  const rows = await tracksOf(db, match.id), state = parse(match.state) ?? {}, asked = state.conclude ?? null, players = await h.playersOf(db, match.id);
  const store = async (value, text) => { const written = await h.commit(db, match, { at, set: { state: JSON.stringify({ ...state, conclude: value }) } }, [h.eventStmt(db, match.id, rows[seat]?.week ?? match.week, null, 'conclusione', text, at)]); if (written === null) h.fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' }); };
  const name = players.find(item => item.seat === seat)?.name ?? 'Un giocatore', alone = players.some(item => item.kind === 'ai');
  if (action === 'propose') {
    if (Math.min(rows.A?.played ?? 0, rows.B?.played ?? 0) < 1) h.fail(409, 'Serve almeno una settimana giocata da entrambi per un bilancio.', { code: 'too-soon' });
    if (alone) return finishByComparison(h, db, match.id, at, rows, 'accordo');
    if (asked?.status === 'pending') { if (asked.seat === seat) return; return finishByComparison(h, db, match.id, at, rows, 'accordo'); }   // both want it
    if (asked?.status === 'declined' && asked.seat === seat && Date.parse(at) < Date.parse(plusH(asked.at, CONCLUDE_REST_HOURS))) h.fail(409, `L’avversario vuole continuare: puoi chiederlo di nuovo dopo ${CONCLUDE_REST_HOURS} ore.`, { code: 'declined' });
    return store({ seat, status: 'pending', at }, `${name} propone di concludere la partita.`);
  }
  if (action === 'withdraw') { if (asked?.status !== 'pending' || asked.seat !== seat) h.fail(409, 'Nessuna proposta da ritirare.'); return store(null, `${name} ritira la proposta di concludere.`); }
  if (action === 'accept' || action === 'decline') {
    if (asked?.status !== 'pending' || asked.seat === seat) h.fail(409, 'Nessuna proposta di chiusura a cui rispondere.');
    if (action === 'accept') return finishByComparison(h, db, match.id, at, rows, 'accordo');
    return store({ ...asked, status: 'declined', at }, `${name} preferisce continuare la partita.`);
  }
  h.fail(400, 'Azione non valida.');
}

export async function abandon(h, db, match, seat, at) {
  return finishWithWinner(h, db, match.id, at, { winner: other(seat), reason: 'abbandono', detail: 'L’avversario ha abbandonato la partita.' });
}

// ---------- the view of a match, from the point of view of a participant ----------
// Every player sees his own track as the seat A of the engine (`me` is always 'A') and the other participant as 'B': the screens of the first version work unchanged. The other player's track shows
// only what is public: week, progress towards the goal, state and the time of his last play. Resources, plans and exact numbers of a party stay in his track.
const mirrorSeat = (value, seat) => value === null || value === undefined ? value : value === seat ? 'A' : 'B';
function mirrorResult(result, seat) {
  if (!result || result.kind !== 'tracks' || seat === 'A') return result;
  const swap = pair => pair ? { A: pair.B, B: pair.A } : pair;
  return { ...result, winner: { ...result.winner, seat: mirrorSeat(result.winner.seat, seat), values: swap(result.winner.values) }, compare: result.compare ? { ...result.compare, metrics: swap(result.compare.metrics), played: swap(result.compare.played) } : null, tracks: swap(result.tracks), ...(result.endless ? { endless: swap(result.endless) } : {}) };
}
export function viewTrack(h, match, players, seat, rows, turns, now) {
  const config = parse(match.config);
  const mine = rows[seat], rival = rows[other(seat)];
  const shown = h.sharedParty(config, players), mePlayer = shown.find(item => item.seat === seat), rivalPlayer = shown.find(item => item.seat === other(seat));
  const world = mine ? worldOfRow(mine) : null;
  const myTurn = turns.find(item => item.seat === seat && item.week === mine?.week);
  const rivalTurn = turns.find(item => item.seat === other(seat) && item.week === mine?.week);
  const progressOf = row => { if (!row) return null; const w = worldOfRow(row); return { ...trackProgress(w), status: row.status, lastPlayAt: row.last_play_at, reachedAt: row.reached_at }; };
  const view = world ? viewFor(world, PLAYER) : null;
  if (view) { delete view.config.seed; view.parties = { A: { ...view.parties.A }, B: { ...view.parties.B } }; }
  const live = config.format === 'live';
  const players2 = [{ ...h.publicPlayer(mePlayer, true), seat: 'A' }, rivalPlayer ? { ...h.publicPlayer(rivalPlayer, true), seat: 'B' } : null].filter(Boolean);
  const finished = match.status === 'finished' || match.status === 'abandoned';
  return {
    id: match.id, mode: match.mode, status: match.status, visibility: match.visibility, config, week: mine?.week ?? 1, revision: match.revision, serverTime: now, deadline: hasTurnClock(config) ? turnDeadlineOf(config, mine) ?? turnDeadlineOf(config, rival) : match.deadline_at,
    ...(config.endless ? { conclude: (state => state ? { ...state, seat: mirrorSeat(state.seat, seat) } : null)(parse(match.state)?.conclude ?? null) } : {}),
    extension: parse(match.extension) ? { ...parse(match.extension), seat: mirrorSeat(parse(match.extension).seat, seat) } : null, me: 'A', owner: match.owner_id === mePlayer?.user_id, players: players2,
    created: match.created_at, started: match.started_at, finished: match.finished_at, winner: mirrorSeat(match.winner_seat, seat), result: mirrorResult(parse(match.result), seat),
    game: view, options: match.status === 'running' && mine?.status === 'running' && world ? optionsFor(world, PLAYER) : null,
    turn: { week: mine?.week ?? 1, confirmed: Boolean(live && myTurn?.status === 'confirmed'), auto: myTurn?.auto ?? null, draft: myTurn ? parse(myTurn.decisions) : null, opponentConfirmed: Boolean(live && rivalTurn?.status === 'confirmed') },
    race: { game: config.game, format: config.format, pace: config.pace, clock: config.clock ?? (live ? 'turn' : 'match'), deadline: hasTurnClock(config) ? turnDeadlineOf(config, mine) : match.deadline_at, rivalDeadline: hasTurnClock(config) ? turnDeadlineOf(config, rival) : null, mine: progressOf(mine), rival: progressOf(rival), rivalPresent: rivalPlayer ? !isAbsent(rivalPlayer, now) : false, field: world ? { name: fieldName(world), ownerLabel: config.game === 'partito' ? 'partito simulato nel tuo percorso' : 'partito del campo' } : null, extensionUsed: Boolean(mine?.ext_used) },
    seed: finished ? match.seed : undefined
  };
}
export { rowOf as trackRow };
