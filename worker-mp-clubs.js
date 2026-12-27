// POLITICANDO 2026 — CLUBS AND TEAM CUPS of the Multiplayer (server). A club is a stable group of players with its own ladder; a cup puts the teams of four or eight clubs in a bracket whose ties are real rooms of the
// Multiplayer career (worker-mp-career.js): same rules, same engine, same results. Nothing here gives resources, points or advantages inside a match.
//   · one club for each player. The president («capitano» in the data) and up to four vice-presidents («vice») run it and enter the cups; up to six advisers («consigliere») invite and answer who asks to enter; everybody can leave at any moment;
//   · a club is open to anybody, open to who asks, or closed (invitation or code): src/data/club-rules.js; the goal of the week and its prizes: worker-mp-club-goal.js;
//   · a tie is won by the room it opened; a team that does not show up in time loses the tie, and the reason stays written;
//   · members are seen by their public name only;
//   · its page, logo, rules, organisers, challenges between members and its end: worker-mp-club-life.js; its tournaments: worker-mp-club-tours.js; the register of the valid matches, which count for the player and for the club together: worker-mp-plays.js;
//   · who enters and who leaves is written (mp_club_history) in the same transaction as the change; who leaves by choice waits a day before another club; the season of the clubs and its prizes: worker-mp-club-season.js.
import { modeOfScenario } from './src/data/mode-access.js';
import { fail, isBlocked, playDone, REPORT_REASONS, seasonOf } from './worker-mp-social.js';
import { secureRandom } from './worker-chests.js';
import { clubPlays, clubSeasonView, CLUB_SEASON_SCHEMA, forgetInClubSeasons, prizeStanding } from './worker-mp-club-season.js';
import { clubsAt, PLAYS_SCHEMA } from './worker-mp-plays.js';
import { aboutOf, activityOf, CLUB_LIFE_SCHEMA, clearClub, dropDuels, duelsOf, flagClub, flagPicture, forgetInClubLife, longText, looksOf, nameOrganiser, organisersOf, pictureOf, rulesOf, saveAbout, saveLogo, saveRules, textProblem } from './worker-mp-club-life.js';
import { cancelClubTours, clubTourRoutes, CLUB_TOUR_SCHEMA, clubToursView, leaveClubTours, mayOrganise, sweepClubTours } from './worker-mp-club-tours.js';
import { clubGoalView, payClubGoal } from './worker-mp-club-goal.js';
import { accessName, CLUB_ACCESS, CLUB_TEXT } from './src/data/club-rules.js';
import { messageProblem } from './worker-mp-chat.js';
import { cardsOf, lookOf, namesOfMany, userByName } from './worker-profile.js';
import { ELO, eloDelta, ladderLabel, matchConfig, matchPlace, SEATS, teamOf } from './src/data/match-rules.js';

export const CLUB_LIMITS = Object.freeze({ members: 30, nameMin: 3, nameMax: 32, motto: 90, messages: 60, showHours: 72, cups: 3, sizes: [4, 8], deputies: 4, advisers: 6, requests: 5, coolHours: 24, inviteDays: 14 });
export const CLUB_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS mp_clubs (id TEXT PRIMARY KEY, name TEXT NOT NULL, name_norm TEXT NOT NULL, abbr TEXT NOT NULL, color TEXT NOT NULL, motto TEXT NOT NULL DEFAULT '', code TEXT, open INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, dissolved_at TEXT)",
  'CREATE UNIQUE INDEX IF NOT EXISTS mp_clubs_name ON mp_clubs (name_norm) WHERE dissolved_at IS NULL',
  'CREATE UNIQUE INDEX IF NOT EXISTS mp_clubs_code ON mp_clubs (code) WHERE code IS NOT NULL',
  'CREATE TABLE IF NOT EXISTS mp_club_members (user_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, role TEXT NOT NULL, joined_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_club_members_club ON mp_club_members (club_id, joined_at)',
  'CREATE TABLE IF NOT EXISTS mp_club_invites (club_id TEXT NOT NULL, user_id TEXT NOT NULL, from_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (club_id, user_id))',
  'CREATE INDEX IF NOT EXISTS mp_club_invites_user ON mp_club_invites (user_id, status)',
  'CREATE TABLE IF NOT EXISTS mp_club_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, club_id TEXT NOT NULL, user_id TEXT, text TEXT NOT NULL, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_club_messages_club ON mp_club_messages (club_id, id)',
  'CREATE TABLE IF NOT EXISTS mp_club_cups (id TEXT PRIMARY KEY, name TEXT NOT NULL, size INTEGER NOT NULL, config TEXT NOT NULL, status TEXT NOT NULL, round INTEGER NOT NULL DEFAULT 0, club_id TEXT, winner TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_club_cups_status ON mp_club_cups (status, created_at)',
  'CREATE TABLE IF NOT EXISTS mp_club_cup_entries (cup_id TEXT NOT NULL, club_id TEXT NOT NULL, lineup TEXT NOT NULL, seed INTEGER, out_round INTEGER, created_at TEXT NOT NULL, PRIMARY KEY (cup_id, club_id))',
  'CREATE TABLE IF NOT EXISTS mp_club_cup_ties (cup_id TEXT NOT NULL, round INTEGER NOT NULL, slot INTEGER NOT NULL, a_club TEXT NOT NULL, b_club TEXT NOT NULL, room_id TEXT, status TEXT NOT NULL, winner TEXT, why TEXT, due_at TEXT, PRIMARY KEY (cup_id, round, slot))',
  'CREATE INDEX IF NOT EXISTS mp_club_cup_ties_room ON mp_club_cup_ties (room_id)',
  'CREATE INDEX IF NOT EXISTS mp_club_cup_ties_due ON mp_club_cup_ties (status, due_at)',
  ...CLUB_SEASON_SCHEMA, ...PLAYS_SCHEMA, ...CLUB_LIFE_SCHEMA, ...CLUB_TOUR_SCHEMA
];
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const plusHours = (iso, h) => new Date(Date.parse(iso) + h * 3600000).toISOString();
const changed = r => Number(r?.meta?.changes ?? 0);
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const codeOf = () => { const raw = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => ALPHABET[x % 30]).join(''); return `${raw.slice(0, 4)}-${raw.slice(4)}`; };
const normCode = value => { const raw = String(value ?? '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return raw.length === 8 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : null; };
const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ID = /^[a-f0-9]{16}$/;
const many = async (stmt, ...args) => (await stmt.bind(...args).all()).results ?? [];
const memberOf = (db, user) => db.prepare('SELECT * FROM mp_club_members WHERE user_id = ?').bind(user).first();
const clubRow = (db, id) => (ID.test(id ?? '') ? db.prepare('SELECT * FROM mp_clubs WHERE id = ? AND dissolved_at IS NULL').bind(id).first() : null);
const leads = member => ['capitano', 'vice'].includes(member?.role), welcomes = member => leads(member) || member?.role === 'consigliere';   // (who invites and answers the requests)
const membersOf = async (db, club) => { const rows = await many(db.prepare("SELECT * FROM mp_club_members WHERE club_id = ? ORDER BY CASE role WHEN 'capitano' THEN 0 WHEN 'vice' THEN 1 WHEN 'consigliere' THEN 2 ELSE 3 END, joined_at"), club), names = await namesOfMany(db, rows.map(row => row.user_id)); return rows.map(row => ({ ...row, name: (names.get?.(row.user_id) ?? names[row.user_id]) || 'Giocatore' })); };
const cardOf = (row, extra = {}) => ({ id: row.id, name: row.name, abbr: row.abbr, color: row.color, motto: row.motto, open: row.open === 1, access: accessName(row.open), ...extra });
async function ratings(db, ids, at) {
  if (!ids.length) return new Map();
  const rows = await many(db.prepare(`SELECT holder, SUM(played) AS played, SUM(won) AS won, SUM(lost) AS lost, MAX(rating) AS rating FROM mp_room_ratings WHERE season = ? AND ladder LIKE 'club:%' AND holder IN (${ids.map(() => '?').join()}) GROUP BY holder`), seasonOf(at), ...ids.map(id => `c:${id}`));
  return new Map(rows.map(row => [row.holder.slice(2), row]));
}
// who asked to enter and waits for an answer (two weeks, like an invitation)
const requestsOf = async (db, club, at) => { const list = await many(db.prepare("SELECT user_id, created_at FROM mp_club_invites WHERE club_id = ? AND status = 'richiesta' AND created_at > ? AND NOT EXISTS (SELECT 1 FROM mp_club_members m WHERE m.user_id = mp_club_invites.user_id) ORDER BY created_at LIMIT 30"), club, plusHours(at, -24 * CLUB_LIMITS.inviteDays)), names = await namesOfMany(db, list.map(row => row.user_id)); return list.map(row => ({ name: (names.get?.(row.user_id) ?? names[row.user_id]) || 'Giocatore', at: row.created_at })); };
const hiddenOf = async (db, ids) => new Set((await many(db.prepare("SELECT user_id FROM profiles WHERE privacy = 'privato' AND user_id IN (SELECT value FROM json_each(?))"), JSON.stringify(ids))).map(row => row.user_id));
async function clubView(db, row, me, at) {
  const season = seasonOf(at), goal = await clubGoalView(db, row.id, me, at), plays = await clubPlays(db, row.id, season), members = await membersOf(db, row.id), mine = members.find(item => item.user_id === me), rating = (await ratings(db, [row.id], at)).get(row.id);
  const last = await many(db.prepare("SELECT l.room_id, l.delta, l.reason, l.at, l.ladder, r.result FROM mp_room_rating_log l LEFT JOIN mp_rooms r ON r.id = l.room_id WHERE l.holder = ? ORDER BY l.at DESC LIMIT 20"), `c:${row.id}`);
  const messages = mine ? await many(db.prepare('SELECT id, user_id, text, at FROM mp_club_messages WHERE club_id = ? ORDER BY id DESC LIMIT ?'), row.id, CLUB_LIMITS.messages) : [], names = new Map(members.map(item => [item.user_id, item.name]));
  // the portrait of who is in one's own club is seen inside the club, unless its owner shows it to nobody; of the others only what they show to everybody
  const ids = members.map(item => item.user_id), [looks, cards, hidden, about, crest, organisers, rules, tours, duels, activity, prize] = await Promise.all([
    lookOf(db, ids), cardsOf(db, me, ids), hiddenOf(db, ids), aboutOf(db, row.id), looksOf(db, [row.id]), organisersOf(db, row.id), mine ? rulesOf(db, row.id, leads(mine)) : null, mine ? clubToursView(db, row.id, me) : null, mine ? duelsOf(db, row.id, me) : null, mine ? activityOf(db, row.id) : null, mine ? prizeStanding(db, me, row.id, season, at) : null]);
  const faceOf = item => { const look = looks.get(item.user_id), card = cards.get(item.user_id); return card?.open || (mine && !hidden.has(item.user_id) && look) ? { avatar: look?.avatar ?? card.avatar, frame: look?.frame ?? card.frame, ...(card?.open ? { title: card.title } : {}) } : {}; };
  return cardOf(row, { ...crest.get(row.id), about, created: row.created_at, code: welcomes(mine) ? row.code : null, role: mine?.role ?? null, organiser: Boolean(mine) && mayOrganise(mine.role, organisers.has(me)), goal: goal.view, requests: welcomes(mine) ? await requestsOf(db, row.id, at) : [], rules, tours, duels, activity, prize,
    members: members.map(item => ({ name: item.name, role: item.role, since: item.joined_at, me: item.user_id === me, ...faceOf(item), ...(organisers.has(item.user_id) ? { organiser: true } : {}), ...(mine ? { plays: plays.get(item.user_id)?.plays ?? 0, points: plays.get(item.user_id)?.points ?? 0, won: plays.get(item.user_id)?.won ?? 0, valid: plays.get(item.user_id)?.valid ?? 0, week: goal.brought.get(item.user_id)?.now ?? 0 } : {}) })), rating: rating ? { rating: rating.rating, played: rating.played, won: rating.won, lost: rating.lost } : null, matches: last.map(item => ({ delta: item.delta, at: item.at, ladder: ladderLabel(item.ladder.slice(5)), won: item.delta > 0 })), messages: messages.reverse().map(item => ({ id: item.id, name: names.get(item.user_id) ?? 'Chi non è più nel club', mine: item.user_id === me, text: item.text, at: item.at, by: names.has(item.user_id) })) });
}

// ---------- the cups ----------
const ROUND_NAMES = { 1: 'Finale', 2: 'Semifinali', 4: 'Quarti di finale' };
async function cupView(db, row, club) {
  const entries = await many(db.prepare('SELECT e.*, c.name, c.abbr, c.color FROM mp_club_cup_entries e JOIN mp_clubs c ON c.id = e.club_id WHERE e.cup_id = ? ORDER BY e.seed, e.created_at'), row.id), ties = await many(db.prepare('SELECT * FROM mp_club_cup_ties WHERE cup_id = ? ORDER BY round, slot'), row.id);
  const names = await namesOfMany(db, entries.flatMap(item => parse(item.lineup) ?? [])), nameOf = id => (names.get?.(id) ?? names[id]) || 'Giocatore', looks = await looksOf(db, entries.map(item => item.club_id)), of = id => { const item = entries.find(x => x.club_id === id); return item && { id, name: item.name, abbr: item.abbr, color: item.color, ...looks.get(id) }; };
  return { id: row.id, name: row.name, size: row.size, config: parse(row.config), status: row.status, round: row.round, created: row.created_at, winner: of(row.winner) ?? null, entered: entries.some(item => item.club_id === club), organiser: Boolean(club) && row.club_id === club,
    clubs: entries.map(item => ({ ...of(item.club_id), out: item.out_round !== null, lineup: (parse(item.lineup) ?? []).map(nameOf) })), ties: ties.map(tie => ({ round: tie.round, label: ROUND_NAMES[row.size / 2 ** tie.round] ?? `Turno ${tie.round}`, slot: tie.slot, a: of(tie.a_club), b: of(tie.b_club), status: tie.status, winner: tie.winner, why: tie.why, due: tie.due_at, room: tie.room_id })) };
}
async function openTies(db, cup, round, pairs, at, notify) {
  const config = parse(cup.config), entries = new Map((await many(db.prepare('SELECT * FROM mp_club_cup_entries WHERE cup_id = ?'), cup.id)).map(row => [row.club_id, parse(row.lineup) ?? []])), { configKey, ladderOf } = await import('./src/data/match-rules.js');
  for (const [slot, [a, b]] of pairs.entries()) {
    const room = hex(8), due = plusHours(at, CLUB_LIMITS.showHours), seats = SEATS.slice(0, config.teamSize * 2), invited = [];
    const lines = { 1: [...entries.get(a)], 2: [...entries.get(b)] };
    for (const seat of seats) { const user = lines[teamOf(seat, config.teamSize)].shift(); if (user) invited.push([user, seat]); }
    const [first] = await db.batch([
      db.prepare("INSERT OR IGNORE INTO mp_club_cup_ties (cup_id, round, slot, a_club, b_club, room_id, status, due_at) VALUES (?, ?, ?, ?, ?, ?, 'attesa', ?)").bind(cup.id, round, slot, a, b, room, due),
      db.prepare("INSERT INTO mp_rooms (id, owner_id, status, visibility, config, key, ladder, code, secret, cup_id, created_at, updated_at) SELECT ?, NULL, 'lobby', 'private', ?, ?, ?, NULL, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM mp_club_cup_ties WHERE room_id = ?)").bind(room, cup.config, configKey(config), ladderOf(config), hex(16), cup.id, at, at, room),
      ...invited.map(([user, seat]) => db.prepare("INSERT OR IGNORE INTO mp_room_invites (room_id, user_id, from_user, seat, status, created_at) SELECT ?, ?, 'coppa', ?, 'aperto', ? WHERE EXISTS (SELECT 1 FROM mp_rooms WHERE id = ?)").bind(room, user, seat, at, room))
    ]);
    if (changed(first)) for (const [user] of invited) await notify?.(user, 'career_invite', `cup:${room}:${user}`, `multiplayer:career:${room}`).catch(() => null);
  }
}
// Every step of a cup may be repeated: a tie already closed keeps its winner, and what was to follow it (the club that goes out, the next round) is done if it is not there yet.
async function closeTie(db, tie, winner, why, at, notify) {
  await db.prepare("UPDATE mp_club_cup_ties SET status = 'conclusa', winner = ?, why = ? WHERE cup_id = ? AND round = ? AND slot = ? AND status <> 'conclusa'").bind(winner, why, tie.cup_id, tie.round, tie.slot).run();
  await advanceCup(db, tie.cup_id, at, notify);
}
export async function advanceCup(db, cupId, at, notify = null) {
  const cup = await db.prepare('SELECT * FROM mp_club_cups WHERE id = ?').bind(cupId).first(); if (cup?.status !== 'in-corso') return;
  await db.prepare("UPDATE mp_club_cup_entries SET out_round = (SELECT t.round FROM mp_club_cup_ties t WHERE t.cup_id = mp_club_cup_entries.cup_id AND t.status = 'conclusa' AND t.winner <> mp_club_cup_entries.club_id AND mp_club_cup_entries.club_id IN (t.a_club, t.b_club) LIMIT 1) WHERE cup_id = ? AND out_round IS NULL").bind(cupId).run();
  const roundOf = n => many(db.prepare('SELECT * FROM mp_club_cup_ties WHERE cup_id = ? AND round = ? ORDER BY slot'), cupId, n), pairsOf = list => { const out = []; for (let i = 0; i < list.length; i += 2) out.push([list[i].winner, list[i + 1].winner]); return out; };
  const now = await roundOf(cup.round);
  if (cup.round === 1 && now.length < cup.size / 2) {   // started and not drawn: the order of the draw is the one written on the entries
    const order = (await many(db.prepare('SELECT club_id FROM mp_club_cup_entries WHERE cup_id = ? ORDER BY seed IS NULL, seed, created_at, club_id'), cupId)).map(row => ({ winner: row.club_id }));
    return openTies(db, cup, 1, pairsOf(order), at, notify);
  }
  // the round was opened on the cup but its ties are not all there: they are drawn from the winners of the one before
  const before = cup.round > 1 ? await roundOf(cup.round - 1) : []; if (before.length && now.length < before.length / 2) return openTies(db, cup, cup.round, pairsOf(before), at, notify);
  if (!now.length || now.some(item => item.status !== 'conclusa')) return;
  if (now.length === 1) { await db.prepare("UPDATE mp_club_cups SET status = 'conclusa', winner = ?, updated_at = ? WHERE id = ? AND status = 'in-corso'").bind(now[0].winner, at, cup.id).run(); return; }
  await db.prepare('UPDATE mp_club_cups SET round = round + 1, updated_at = ? WHERE id = ? AND round = ?').bind(at, cup.id, cup.round).run();
  await openTies(db, cup, cup.round + 1, pairsOf(now), at, notify);
}
// The end of a room: a tie of a cup is decided, and a match between the teams of two clubs moves the ladder of the clubs.
export async function clubFinished(db, { room, config, seats }, result, at) {
  const tie = room.cup_id ? await db.prepare('SELECT * FROM mp_club_cup_ties WHERE room_id = ?').bind(room.id).first() : null;
  let clubs = tie ? [tie.a_club, tie.b_club] : null;
  if (!clubs && config.teamSize > 1 && config.ranked) {
    const of = await clubsAt(db, seats.map(item => item.user_id ?? ''), at);
    const sides = [1, 2].map(team => new Set(seats.filter(item => item.team === team).map(item => of.get(item.user_id) ?? null)));
    if (sides.every(side => side.size === 1 && !side.has(null)) && [...sides[0]][0] !== [...sides[1]][0]) clubs = sides.map(side => [...side][0]);
  }
  if (clubs && config.teamSize > 1 && result.why !== 'nessuno') {
    const season = seasonOf(at), ladder = `club:${room.ladder}`, rows = await Promise.all(clubs.map(id => db.prepare('SELECT rating FROM mp_room_ratings WHERE holder = ? AND season = ? AND ladder = ?').bind(`c:${id}`, season, ladder).first())), rating = rows.map(row => row?.rating ?? ELO.start);
    const again = Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_room_rating_log x JOIN mp_room_rating_log y ON y.room_id = x.room_id WHERE x.holder = ? AND y.holder = ? AND x.counted = 1 AND x.at > ?').bind(`c:${clubs[0]}`, `c:${clubs[1]}`, plusHours(at, -168)).first())?.n ?? 0);
    // (each rating moves only if this match is not in its log yet, and the log is written after it in the same transaction: repeated, it counts once)
    if (tie || again < 2) await db.batch(clubs.flatMap((id, i) => { const outcome = result.winner === null ? 0.5 : result.winner === i + 1 ? 1 : 0, delta = eloDelta(rating[i], rating[1 - i], outcome); return [
      db.prepare('INSERT INTO mp_room_ratings (holder, season, ladder, rating, played, won, lost, best, updated_at) SELECT ?, ?, ?, ?, 1, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM mp_room_rating_log WHERE room_id = ? AND holder = ?) ON CONFLICT(holder, season, ladder) DO UPDATE SET rating = MAX(?, rating + ?), played = played + 1, won = won + excluded.won, lost = lost + excluded.lost, best = MAX(best, excluded.best), updated_at = excluded.updated_at').bind(`c:${id}`, season, ladder, Math.max(ELO.floor ?? 100, ELO.start + delta), outcome === 1 ? 1 : 0, outcome === 0 ? 1 : 0, result.totals[i], at, room.id, `c:${id}`, ELO.floor ?? 100, delta),
      db.prepare('INSERT OR IGNORE INTO mp_room_rating_log (room_id, holder, ladder, delta, counted, reason, at) VALUES (?, ?, ?, ?, 1, ?, ?)').bind(room.id, `c:${id}`, ladder, delta, result.why, at)
    ]; }));
  }
  // the register of the valid matches: the season and the goal of the week of every club that had somebody in it (any mode, size and kind of match)
  await playDone(db, room.id, 'carriera');
  if (tie) {
    // a cup needs a winner: with the same points passes who closed more weeks, then who was drawn first
    const weeks = team => seats.filter(item => item.team === team).reduce((sum, item) => sum + item.week, 0), team = result.winner ?? (result.totals[0] !== result.totals[1] ? (result.totals[0] > result.totals[1] ? 1 : 2) : weeks(2) > weeks(1) ? 2 : 1);
    await closeTie(db, tie, team === 1 ? tie.a_club : tie.b_club, result.winner === null ? 'spareggio' : result.why, at, null);
  }
}
// The ties nobody (or only one team) showed up for.
export async function sweepClubs(db, at, notify = null) {
  for (const tie of await many(db.prepare("SELECT t.*, r.status AS room_status, r.config FROM mp_club_cup_ties t JOIN mp_rooms r ON r.id = t.room_id WHERE t.status = 'attesa' AND t.due_at <= ? LIMIT 10"), at)) {
    if (!['lobby', 'expired'].includes(tie.room_status)) continue;   // (expired and still waiting: closed half way by a call before this one)
    const seats = await many(db.prepare('SELECT team FROM mp_room_seats WHERE room_id = ?'), tie.room_id), here = [1, 2].map(team => seats.filter(item => item.team === team).length);
    const shut = await db.prepare("UPDATE mp_rooms SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'lobby'").bind(at, tie.room_id).run(); if (tie.room_status === 'lobby' && !changed(shut)) continue;
    await closeTie(db, tie, here[1] > here[0] ? tie.b_club : tie.a_club, here[0] === here[1] ? 'sorteggio' : 'assenza', at, notify);
  }
  // a cup whose round is over, or has no ties, and did not go on
  for (const cup of await many(db.prepare("SELECT c.id FROM mp_club_cups c WHERE c.status = 'in-corso' AND NOT EXISTS (SELECT 1 FROM mp_club_cup_ties t WHERE t.cup_id = c.id AND t.round = c.round AND t.status <> 'conclusa') LIMIT 10"))) await advanceCup(db, cup.id, at, notify);
}
// Out of the club, in one transaction: the exit is written, the club that lost its captain has another one at once, the empty one is dissolved. Two members leaving together never leave a club without a guide.
const outOf = (db, user, club, why, at) => [
  db.prepare('UPDATE mp_club_history SET left_at = ?, why = ? WHERE user_id = ? AND club_id = ? AND left_at IS NULL AND EXISTS (SELECT 1 FROM mp_club_members WHERE user_id = ? AND club_id = ?)').bind(at, why, user, club, user, club),
  db.prepare('DELETE FROM mp_club_members WHERE user_id = ? AND club_id = ?').bind(user, club),
  db.prepare("UPDATE mp_club_members SET role = 'capitano' WHERE NOT EXISTS (SELECT 1 FROM mp_club_members WHERE club_id = ? AND role = 'capitano') AND user_id = (SELECT user_id FROM mp_club_members WHERE club_id = ? ORDER BY CASE role WHEN 'vice' THEN 0 WHEN 'consigliere' THEN 1 ELSE 2 END, joined_at, user_id LIMIT 1)").bind(club, club),
  db.prepare('UPDATE mp_clubs SET dissolved_at = ?, code = NULL, open = 0, updated_at = ? WHERE id = ? AND dissolved_at IS NULL AND NOT EXISTS (SELECT 1 FROM mp_club_members WHERE club_id = ?)').bind(at, at, club, club)
];
const entryOf = (db, user, club, at) => db.prepare('INSERT OR IGNORE INTO mp_club_history (club_id, user_id, joined_at) SELECT club_id, user_id, joined_at FROM mp_club_members WHERE user_id = ? AND club_id = ? AND joined_at = ?').bind(user, club, at);
// Whoever goes, by choice, sent away or because the account is closed: the tournaments and the challenges still waiting are settled first, then the exit is one transaction. The last one who goes closes the club behind them.
async function exitClub(db, user, club, why, at) {
  await leaveClubTours(db, club, user, at); await db.batch([...dropDuels(db, club, user, at), db.prepare('DELETE FROM mp_club_organisers WHERE user_id = ? AND club_id = ?').bind(user, club), ...outOf(db, user, club, why, at)]);
  if (!await clubRow(db, club)) { await cancelClubTours(db, club, at); await db.batch(clearClub(db, club, at)); }
}
async function leaveClub(db, user, at, why = 'uscita') { const mine = await memberOf(db, user); if (mine) await exitClub(db, user, mine.club_id, why, at); }
// THE END OF A CLUB, by its president only. The row stays (dissolved), with the matches, the rankings already closed, the prizes given and who was in it: nothing that was won is lost. The members are free at once: nobody waits a day.
async function deleteClub(db, club, at, notify) {
  const people = await many(db.prepare('SELECT user_id FROM mp_club_members WHERE club_id = ?'), club.id);
  await cancelClubTours(db, club.id, at);
  const [gone] = await db.batch([db.prepare('UPDATE mp_clubs SET dissolved_at = ?, code = NULL, open = 0, updated_at = ? WHERE id = ? AND dissolved_at IS NULL').bind(at, at, club.id),
    db.prepare("UPDATE mp_club_history SET left_at = ?, why = 'sciolto' WHERE club_id = ? AND left_at IS NULL").bind(at, club.id), db.prepare('DELETE FROM mp_club_members WHERE club_id = ?').bind(club.id), ...clearClub(db, club.id, at)]);
  if (!changed(gone)) return;
  // the cups between clubs already begun: the ties it was waited for go to the other club
  for (const tie of await many(db.prepare("SELECT * FROM mp_club_cup_ties WHERE status = 'attesa' AND (a_club = ?1 OR b_club = ?1)"), club.id)) { const shut = await db.prepare("UPDATE mp_rooms SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'lobby'").bind(at, tie.room_id).run(); if (changed(shut)) await closeTie(db, tie, tie.a_club === club.id ? tie.b_club : tie.a_club, 'assenza', at, notify); }
  for (const row of people) await notify?.(row.user_id, 'club_closed', `club-end:${club.id}:${row.user_id}`).catch(() => null);
}
// Who left by choice waits before entering or founding another club; who was sent away does not. Answers the instant from which it is possible, or null.
const waitOf = async (db, user, at) => { const row = await db.prepare("SELECT MAX(left_at) AS left_at FROM mp_club_history WHERE user_id = ? AND why = 'uscita'").bind(user).first(), until = row?.left_at ? plusHours(row.left_at, CLUB_LIMITS.coolHours) : null; return until && until > at ? until : null; };
export async function purgeClubs(db, user, at) {
  if (!(await db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE type = 'table' AND name = 'mp_club_members'").first())) return;   // the Worker may be published before its migration: an account can always be deleted
  await leaveClub(db, user, at, 'account-chiuso');
  if (await db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE type = 'table' AND name = 'mp_club_season_members'").first()) await forgetInClubSeasons(db, user);
  await forgetInClubLife(db, user);
  await db.batch([db.prepare("UPDATE mp_club_messages SET user_id = NULL, text = 'Messaggio rimosso' WHERE user_id = ?").bind(user), db.prepare('DELETE FROM mp_club_invites WHERE user_id = ? OR from_user = ?').bind(user, user)]);
}

// ---------- the routes ----------
export async function clubRoutes({ db, account, path, method, body, at, query = '', limit, notify = null }) {
  const me = account.id, get = method === 'GET', search = norm(clean(query, 32)), ok = (data, status = 200) => ({ status, body: { ok: true, ...data } }), cups = path.startsWith('/api/mp/cups'), rest = path.slice(cups ? '/api/mp/cups'.length : '/api/mp/clubs'.length).split('/').filter(Boolean);
  await sweepClubs(db, at, notify);
  const picture = !cups && get && rest[1] === 'logo' ? await clubRow(db, rest[0]) : null; if (picture) return ok(await pictureOf(db, picture.id));
  const mine = await memberOf(db, me), club = mine ? await clubRow(db, mine.club_id) : null, need = () => { if (!club) fail(409, 'Entra in un club o creane uno.', { code: 'no-club' }); }, lead = () => { need(); if (!leads(mine)) fail(403, 'Lo decidono il presidente e i vicepresidenti del club.'); };
  if (cups) {
    if (!rest.length && get) { const rows = await many(db.prepare("SELECT * FROM mp_club_cups WHERE status = 'iscrizioni' OR id IN (SELECT cup_id FROM mp_club_cup_entries WHERE club_id = ?) ORDER BY CASE status WHEN 'in-corso' THEN 0 WHEN 'iscrizioni' THEN 1 ELSE 2 END, updated_at DESC LIMIT 30"), club?.id ?? ''); return ok({ cups: await Promise.all(rows.map(row => cupView(db, row, club?.id ?? null))) }); }
    const lineupOf = async config => {
      const members = await membersOf(db, club.id), names = Array.isArray(body.lineup) ? [...new Set(body.lineup.map(String))] : [], list = names.map(name => members.find(item => item.name === name)?.user_id).filter(Boolean);
      if (names.length !== config.teamSize || list.length !== names.length) fail(422, `Scegli ${config.teamSize} giocatori del club.`);
      // a cup never opens a closed mode: in a scenario of its own every player of the line-up has the right to it
      const mode = modeOfScenario(config.scenario); if (mode) { const { modesOf } = await import('./worker-mp-career.js'); for (const [i, user] of list.entries()) if (!(await modesOf(db, user))[mode]) fail(403, `Per questo scenario serve la sua modalità, che ${names[i]} non ha.`, { code: 'mode', mode }); }
      return list;
    };
    if (!rest.length && method === 'POST') {
      lead(); await limit('cup-create', 5, 86400);
      const name = clean(body.name, 50), size = CLUB_LIMITS.sizes.includes(Number(body.size)) ? Number(body.size) : 4; if (name.length < 3) fail(422, 'Dai un nome alla coppa: almeno 3 lettere.'); const wrong = messageProblem(name); if (wrong) fail(422, wrong);
      const made = matchConfig({ ...body.config, format: 'async', ranked: true, watch: true }); if (!made.ok) fail(422, made.error); if (made.config.teamSize < 2) fail(422, 'Una coppa a squadre si gioca in 2 o in 3 per squadra.');
      if (Number((await db.prepare("SELECT COUNT(*) AS n FROM mp_club_cups WHERE club_id = ? AND status <> 'conclusa' AND status <> 'annullata'").bind(club.id).first())?.n ?? 0) >= CLUB_LIMITS.cups) fail(409, 'Il club ha già tre coppe aperte.');
      made.config.place = matchPlace(secureRandom);   // one town for the whole cup, drawn by the server
      const lineup = await lineupOf(made.config), id = hex(8);
      await db.batch([db.prepare("INSERT INTO mp_club_cups (id, name, size, config, status, club_id, created_at, updated_at) VALUES (?, ?, ?, ?, 'iscrizioni', ?, ?, ?)").bind(id, name, size, JSON.stringify(made.config), club.id, at, at), db.prepare('INSERT INTO mp_club_cup_entries (cup_id, club_id, lineup, created_at) VALUES (?, ?, ?, ?)').bind(id, club.id, JSON.stringify(lineup), at)]);
      return ok({ cup: await cupView(db, await db.prepare('SELECT * FROM mp_club_cups WHERE id = ?').bind(id).first(), club.id) }, 201);
    }
    const cup = ID.test(rest[0] ?? '') ? await db.prepare('SELECT * FROM mp_club_cups WHERE id = ?').bind(rest[0]).first() : null; if (!cup) fail(404, 'Coppa non trovata.');
    const seen = async () => ok({ cup: await cupView(db, await db.prepare('SELECT * FROM mp_club_cups WHERE id = ?').bind(cup.id).first(), club?.id ?? null) });
    if (get) return seen();
    lead(); if (cup.status !== 'iscrizioni') fail(409, 'Le iscrizioni sono chiuse.');
    if (rest[1] === 'enter') {
      const lineup = await lineupOf(parse(cup.config));
      const added = await db.prepare('INSERT OR IGNORE INTO mp_club_cup_entries (cup_id, club_id, lineup, created_at) SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM mp_club_cup_entries WHERE cup_id = ?) < ?').bind(cup.id, club.id, JSON.stringify(lineup), at, cup.id, cup.size).run();
      if (!changed(added)) fail(409, 'Il club è già iscritto o i posti sono finiti.');
      const entries = await many(db.prepare('SELECT club_id FROM mp_club_cup_entries WHERE cup_id = ?'), cup.id);
      if (entries.length === cup.size) {
        const drawn = entries.map(row => [row.club_id, crypto.getRandomValues(new Uint32Array(1))[0]]).sort((a, b) => a[1] - b[1]).map(item => item[0]);
        // the draw and the start are one write: a cup never starts without knowing who meets whom (what follows is done again by advanceCup if it is cut)
        const written = await db.batch([...drawn.map((id, seed) => db.prepare("UPDATE mp_club_cup_entries SET seed = ? WHERE cup_id = ? AND club_id = ? AND EXISTS (SELECT 1 FROM mp_club_cups WHERE id = ? AND status = 'iscrizioni')").bind(seed + 1, cup.id, id, cup.id)), db.prepare("UPDATE mp_club_cups SET status = 'in-corso', round = 1, updated_at = ? WHERE id = ? AND status = 'iscrizioni'").bind(at, cup.id)]), started = written.at(-1);
        if (changed(started)) {
          const pairs = []; for (let i = 0; i < drawn.length; i += 2) pairs.push([drawn[i], drawn[i + 1]]);
          await openTies(db, cup, 1, pairs, at, notify);
        }
      }
      return seen();
    }
    if (rest[1] === 'withdraw') {
      await db.prepare('DELETE FROM mp_club_cup_entries WHERE cup_id = ? AND club_id = ?').bind(cup.id, club.id).run();
      if (cup.club_id === club.id) await db.prepare("UPDATE mp_club_cups SET status = 'annullata', updated_at = ? WHERE id = ? AND status = 'iscrizioni'").bind(at, cup.id).run();
      return ok({ left: true });
    }
    fail(404, 'Pagina non trovata.');
  }
  const home = async () => {
    const own = await memberOf(db, me), row = own ? await clubRow(db, own.club_id) : null, invites = []; if (row) await sweepClubTours(db, at, row.id).catch(error => console.error('club-tours', String(error?.message ?? error).slice(0, 160)));
    if (!row) for (const item of await many(db.prepare("SELECT i.club_id, i.from_user, c.* FROM mp_club_invites i JOIN mp_clubs c ON c.id = i.club_id WHERE i.user_id = ? AND i.status = 'aperto' AND i.created_at > ? AND c.dissolved_at IS NULL ORDER BY i.created_at DESC LIMIT 10"), me, plusHours(at, -24 * CLUB_LIMITS.inviteDays))) invites.push(cardOf(item));
    if (row) await payClubGoal(db, row.id, at).catch(error => console.error('club-goal', String(error?.message ?? error).slice(0, 160)));   // (what the end of a match could not write)
    const asked = row ? [] : (await many(db.prepare("SELECT i.created_at AS asked_at, c.* FROM mp_club_invites i JOIN mp_clubs c ON c.id = i.club_id WHERE i.user_id = ? AND i.status = 'richiesta' AND i.created_at > ? AND c.dissolved_at IS NULL ORDER BY i.created_at DESC LIMIT 10"), me, plusHours(at, -24 * CLUB_LIMITS.inviteDays))).map(item => cardOf(item, { at: item.asked_at }));
    const open = await many(db.prepare("SELECT c.*, (SELECT COUNT(*) FROM mp_club_members m WHERE m.club_id = c.id) AS n FROM mp_clubs c WHERE c.dissolved_at IS NULL AND c.open > 0 AND (? = '' OR c.name_norm LIKE '%' || ? || '%' OR LOWER(c.abbr) = ?) ORDER BY n >= ?, c.updated_at DESC LIMIT 30"), search, search, search, CLUB_LIMITS.members);
    const board = await many(db.prepare("SELECT r.holder, r.ladder, r.rating, r.played, r.won, r.lost, c.name, c.abbr, c.color FROM mp_room_ratings r JOIN mp_clubs c ON 'c:' || c.id = r.holder WHERE r.season = ? AND r.ladder LIKE 'club:%' AND c.dissolved_at IS NULL ORDER BY r.rating DESC, r.won DESC LIMIT 60"), seasonOf(at));
    const looks = await looksOf(db, [...open, ...invites, ...asked].map(item => item.id));
    return ok({ club: row ? await clubView(db, row, me, at) : null, invites: invites.map(item => ({ ...item, ...looks.get(item.id) })), asked: asked.map(item => ({ ...item, ...looks.get(item.id) })), wait: row ? null : await waitOf(db, me, at), season: await clubSeasonView(db, { me, club: row?.id ?? null, season: seasonOf(at), at, looks: ids => looksOf(db, ids) }), search, open: open.filter(item => item.id !== row?.id).map(item => cardOf(item, { ...looks.get(item.id), members: item.n, full: item.n >= CLUB_LIMITS.members })), board: board.map(item => ({ id: item.holder.slice(2), name: item.name, abbr: item.abbr, color: item.color, ladder: ladderLabel(item.ladder.slice(5)), rating: item.rating, played: item.played, won: item.won, lost: item.lost, me: item.holder === `c:${row?.id}` })), limits: CLUB_LIMITS });
  };
  if (!rest.length && get) return home();
  if (get) { const row = await clubRow(db, rest[0]); if (!row) fail(404, 'Club non trovato.'); return ok({ club: await clubView(db, row, me, at) }); }
  await limit('club-act', 40, 60);
  const fields = async () => {
    const name = clean(body.name, CLUB_LIMITS.nameMax), abbr = clean(body.abbr, 4).toUpperCase().replace(/[^A-Z0-9]/g, ''), color = /^#[0-9a-f]{6}$/i.test(body.color ?? '') ? body.color : '#3d78c9', motto = clean(body.motto, CLUB_LIMITS.motto), about = longText(body.about, CLUB_TEXT.about);
    if (name.length < CLUB_LIMITS.nameMin || !norm(name)) fail(422, 'Il nome del club va da 3 a 32 lettere.'); if (abbr.length < 2) fail(422, 'La sigla va da 2 a 4 lettere.'); const wrong = messageProblem(name) || (motto && messageProblem(motto)) || textProblem(about); if (wrong) fail(422, wrong);
    if (await db.prepare('SELECT 1 AS one FROM mp_clubs WHERE name_norm = ? AND dissolved_at IS NULL AND id <> ?').bind(norm(name), club?.id ?? '').first()) fail(409, 'Esiste già un club con questo nome.');
    return { name, abbr, color, motto, about, open: CLUB_ACCESS[body.access] ?? (body.open === true || body.open === 'on' ? 1 : 0) };
  };
  const free = async () => { const until = await waitOf(db, me, at); if (until) fail(409, 'Hai appena lasciato un club: puoi entrare in un altro 24 ore dopo l’uscita.', { code: 'cooldown', until }); };
  if (!rest.length) {
    if (mine) fail(409, 'Fai già parte di un club.', { code: 'in-club' }); await free(); await limit('club-create', 3, 86400);
    const f = await fields(), id = hex(8);
    try { await db.batch([db.prepare('INSERT INTO mp_club_members (user_id, club_id, role, joined_at) VALUES (?, ?, ?, ?)').bind(me, id, 'capitano', at), db.prepare('INSERT INTO mp_clubs (id, name, name_norm, abbr, color, motto, code, open, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, f.name, norm(f.name), f.abbr, f.color, f.motto, codeOf(), f.open, at, at), entryOf(db, me, id, at), saveAbout(db, id, f.about, at)]); } catch { fail(409, 'Il club non è stato creato: riprova.'); }
    return { ...await home(), status: 201 };
  }
  // the guide of the club lets in who asked: the same rules and the same single write of who enters alone, and two answers together let them in once
  const admit = async user => {
    if (await memberOf(db, user.id)) { await db.prepare("UPDATE mp_club_invites SET status = 'chiuso' WHERE user_id = ? AND status = 'richiesta'").bind(user.id).run(); fail(409, 'Questo giocatore fa già parte di un club.'); }
    if (await waitOf(db, user.id, at)) fail(409, 'Ha lasciato un club da poco: potrà entrare 24 ore dopo l’uscita.', { code: 'cooldown' });
    const [r] = await db.batch([db.prepare("INSERT OR IGNORE INTO mp_club_members (user_id, club_id, role, joined_at) SELECT ?, ?, 'membro', ? WHERE (SELECT COUNT(*) FROM mp_club_members WHERE club_id = ?) < ? AND EXISTS (SELECT 1 FROM mp_clubs WHERE id = ? AND dissolved_at IS NULL) AND EXISTS (SELECT 1 FROM mp_club_invites WHERE club_id = ? AND user_id = ? AND status = 'richiesta')").bind(user.id, club.id, at, club.id, CLUB_LIMITS.members, club.id, club.id, user.id), entryOf(db, user.id, club.id, at)]);
    if (!changed(r)) { if ((await memberOf(db, user.id))?.club_id === club.id) return home(); fail(409, 'Il club è al completo.', { code: 'full' }); }
    await db.prepare("UPDATE mp_club_invites SET status = 'chiuso' WHERE user_id = ?").bind(user.id).run(); await notify?.(user.id, 'club_accepted', `club-in:${club.id}:${user.id}:${at}`).catch(() => null); return home();
  };
  const enter = async row => {
    if (mine) fail(409, 'Fai già parte di un club: prima lascialo.', { code: 'in-club' }); await free();
    const captain = await db.prepare("SELECT user_id FROM mp_club_members WHERE club_id = ? AND role = 'capitano'").bind(row.id).first(); if (captain && await isBlocked(db, me, captain.user_id)) fail(403, 'Non puoi entrare in questo club.');
    const [r] = await db.batch([db.prepare("INSERT OR IGNORE INTO mp_club_members (user_id, club_id, role, joined_at) SELECT ?, ?, 'membro', ? WHERE (SELECT COUNT(*) FROM mp_club_members WHERE club_id = ?) < ? AND EXISTS (SELECT 1 FROM mp_clubs WHERE id = ? AND dissolved_at IS NULL)").bind(me, row.id, at, row.id, CLUB_LIMITS.members, row.id), entryOf(db, me, row.id, at)]);
    if (!changed(r)) { if ((await memberOf(db, me))?.club_id === row.id) return home(); if (!await clubRow(db, row.id)) fail(404, 'Questo club non esiste più.', { code: 'gone' }); fail(409, 'Il club è al completo.', { code: 'full' }); }
    await db.prepare("UPDATE mp_club_invites SET status = 'chiuso' WHERE user_id = ?").bind(me).run(); return home();
  };
  const handOver = heir => [db.prepare("UPDATE mp_club_members SET role = 'vice' WHERE user_id = ? AND club_id = ? AND role = 'capitano' AND EXISTS (SELECT 1 FROM mp_club_members WHERE user_id = ? AND club_id = ?)").bind(me, club.id, heir, club.id), db.prepare("UPDATE mp_club_members SET role = 'capitano' WHERE user_id = ? AND club_id = ? AND NOT EXISTS (SELECT 1 FROM mp_club_members WHERE club_id = ? AND role = 'capitano')").bind(heir, club.id, club.id)];
  if (rest[0] === 'join') {
    const code = normCode(body.code), row = code ? await db.prepare('SELECT * FROM mp_clubs WHERE code = ? AND dissolved_at IS NULL').bind(code).first() : await clubRow(db, body.club); if (!row) fail(404, 'Nessun club con questo codice.');
    const asked = await db.prepare("SELECT created_at FROM mp_club_invites WHERE club_id = ? AND user_id = ? AND status = 'aperto'").bind(row.id, me).first(), invited = asked && asked.created_at > plusHours(at, -24 * CLUB_LIMITS.inviteDays);
    if (body.refuse === true) { await db.prepare("UPDATE mp_club_invites SET status = 'rifiutato' WHERE club_id = ? AND user_id = ?").bind(row.id, me).run(); return home(); }
    if (!code && row.open !== 1 && asked && !invited) fail(409, 'L’invito è scaduto: chiedine uno nuovo al club.', { code: 'expired' }); if (!code && row.open !== 1 && !invited) fail(403, row.open === 2 ? 'Per entrare in questo club bisogna chiederlo.' : 'Questo club accetta solo inviti.'); return enter(row);
  }
  if (rest[0] === 'ask') {
    const row = await clubRow(db, body.club); if (!row) fail(404, 'Questo club non esiste più.', { code: 'gone' });
    if (body.cancel === true) { await db.prepare("DELETE FROM mp_club_invites WHERE club_id = ? AND user_id = ? AND status = 'richiesta'").bind(row.id, me).run(); return home(); }
    if (mine) fail(409, 'Fai già parte di un club: prima lascialo.', { code: 'in-club' }); await free(); if (row.open !== 2) fail(409, row.open === 1 ? 'Questo club è aperto: puoi entrare subito.' : 'Questo club accetta solo inviti.');
    const guides = await many(db.prepare("SELECT user_id, role FROM mp_club_members WHERE club_id = ? AND role <> 'membro'"), row.id), captain = guides.find(item => item.role === 'capitano'); if (captain && await isBlocked(db, me, captain.user_id)) fail(403, 'Non puoi entrare in questo club.');
    const before = await db.prepare('SELECT status, created_at FROM mp_club_invites WHERE club_id = ? AND user_id = ?').bind(row.id, me).first();
    if (before?.status === 'aperto' && before.created_at > plusHours(at, -24 * CLUB_LIMITS.inviteDays)) return enter(row);   // (the club had already invited them)
    if (before?.status === 'richiesta' && before.created_at > plusHours(at, -24 * CLUB_LIMITS.inviteDays)) return home();
    if (before?.status === 'respinta' && before.created_at > plusHours(at, -24 * 7)) fail(409, 'Il club ha già risposto di no: potrai chiederlo di nuovo fra qualche giorno.', { code: 'refused' });
    const added = await db.prepare("INSERT INTO mp_club_invites (club_id, user_id, from_user, status, created_at) SELECT ?1, ?2, ?2, 'richiesta', ?3 WHERE (SELECT COUNT(*) FROM mp_club_invites WHERE user_id = ?2 AND status = 'richiesta' AND created_at > ?4) < ?5 ON CONFLICT(club_id, user_id) DO UPDATE SET status = 'richiesta', from_user = excluded.from_user, created_at = excluded.created_at").bind(row.id, me, at, plusHours(at, -24 * CLUB_LIMITS.inviteDays), CLUB_LIMITS.requests).run();
    if (!changed(added)) fail(409, `Puoi avere ${CLUB_LIMITS.requests} richieste aperte: annullane una.`, { code: 'too-many' });
    for (const guide of guides) await notify?.(guide.user_id, 'club_request', `club-ask:${row.id}:${me}:${at}`).catch(() => null);
    return home();
  }
  if (rest[0] === 'flag') { const row = await clubRow(db, body.club); if (!row) fail(404, 'Club non trovato.'); if (row.id === club?.id && mine?.role === 'capitano') fail(409, 'È il tuo club: puoi cambiare quello che pubblica.'); await limit('club-flag', 10, 86400); await flagClub(db, row, me, at, REPORT_REASONS[body.reason] ? body.reason : 'offensivo'); return ok({ flagged: true }); }
  if (rest[0] === 'logo' && rest[1] === 'flag') { const row = await clubRow(db, body.club); if (!row) fail(404, 'Club non trovato.'); if (row.id === club?.id && mine?.role === 'capitano') fail(409, 'È il logo del tuo club: puoi cambiarlo quando vuoi.'); await limit('club-flag', 10, 86400); await flagPicture(db, row.id, me, at); return ok({ flagged: true }); }
  need();
  if (rest[0] === 'leave') {
    // the president chooses who guides the club after them; without a choice it is the next in line, and they are told who before they confirm
    if (mine.role === 'capitano' && body.heir) { const heir = (await membersOf(db, club.id)).find(item => item.name === String(body.heir)); if (!heir || heir.user_id === me) fail(404, 'Scegli un altro membro del club.'); await db.batch(handOver(heir.user_id)); }
    await leaveClub(db, me, at); return home();
  }
  if (rest[0] === 'delete') {
    if (mine.role !== 'capitano') fail(403, 'Il club lo può eliminare solo il presidente.', { code: 'not-president' }); if (norm(clean(body.confirm, 40)) !== norm(club.name)) fail(422, 'Per confermare scrivi il nome del club.', { code: 'confirm' });
    await deleteClub(db, club, at, notify); return home();
  }
  if (rest[0] === 'tours') { await sweepClubTours(db, at, club.id); const extra = await clubTourRoutes({ db, me, name: account.username, club, role: mine.role, rest: rest.slice(1), body, at, limit, notify }); return ok({ ...(await home()).body, ...extra }); }
  if (rest[0] === 'say') { const text = clean(body.text, 400), wrong = messageProblem(text); if (wrong) fail(422, wrong); await limit('club-say', 12, 60); await db.prepare('INSERT INTO mp_club_messages (club_id, user_id, text, at) VALUES (?, ?, ?, ?)').bind(club.id, me, text, at).run(); return home(); }
  if (rest[0] === 'unsay') {   // one's own words, or anybody's for who guides the club: the line stays, the words go
    const id = Number(body.id), row = Number.isInteger(id) ? await db.prepare('SELECT user_id FROM mp_club_messages WHERE id = ? AND club_id = ?').bind(id, club.id).first() : null; if (!row) fail(404, 'Messaggio non trovato.');
    if (row.user_id !== me && !leads(mine)) fail(403, 'Puoi togliere solo i tuoi messaggi.'); await db.prepare("UPDATE mp_club_messages SET text = 'Messaggio rimosso' WHERE id = ?").bind(id).run(); return home();
  }
  if (rest[0] === 'invite' || rest[0] === 'answer') { if (!welcomes(mine)) fail(403, 'Lo decidono il presidente, i vicepresidenti e i consiglieri del club.'); } else lead();
  if (rest[0] === 'answer') {
    const user = await userByName(db, clean(body.name, 60)), row = user ? await db.prepare("SELECT created_at FROM mp_club_invites WHERE club_id = ? AND user_id = ? AND status = 'richiesta'").bind(club.id, user.id).first() : null;
    if (!row) { if (user && (await memberOf(db, user.id))?.club_id === club.id) return home(); fail(404, 'Questa richiesta non c’è più.'); }
    if (body.accept !== true) { await db.prepare("UPDATE mp_club_invites SET status = 'respinta', created_at = ? WHERE club_id = ? AND user_id = ? AND status = 'richiesta'").bind(at, club.id, user.id).run(); return home(); }
    return admit(user);
  }
  if (rest[0] === 'update') { if (mine.role !== 'capitano') fail(403, 'I dati del club li cambia il presidente.'); const f = await fields(); await db.prepare('UPDATE mp_clubs SET name = ?, name_norm = ?, abbr = ?, color = ?, motto = ?, open = ?, updated_at = ? WHERE id = ?').bind(f.name, norm(f.name), f.abbr, f.color, f.motto, f.open, at, club.id).run(); if (body.about !== undefined) await saveAbout(db, club.id, f.about, at).run(); return home(); }
  if (rest[0] === 'logo') { if (mine.role !== 'capitano') fail(403, 'Il logo del club lo sceglie il presidente.'); await saveLogo(db, { club: club.id, me, body, at, limit, color: club.color }); return home(); }
  if (rest[0] === 'rules') { if (mine.role !== 'capitano') fail(403, 'Il regolamento del club lo scrive il presidente.'); await saveRules(db, club.id, me, body, at); return home(); }
  if (rest[0] === 'invite') {
    const user = await userByName(db, clean(body.name, 60)); if (!user || user.id === me) fail(404, 'Giocatore non trovato.'); if (await isBlocked(db, me, user.id)) fail(403, 'Non puoi invitare questo giocatore.', { code: 'blocked' }); if (await memberOf(db, user.id)) fail(409, 'Questo giocatore fa già parte di un club.');
    if (await db.prepare("SELECT 1 AS yes FROM mp_club_invites WHERE club_id = ? AND user_id = ? AND status = 'richiesta' AND created_at > ?").bind(club.id, user.id, plusHours(at, -24 * CLUB_LIMITS.inviteDays)).first()) return admit(user);   // (they had already asked: the invitation is the yes)
    await db.prepare("INSERT INTO mp_club_invites (club_id, user_id, from_user, status, created_at) VALUES (?, ?, ?, 'aperto', ?) ON CONFLICT(club_id, user_id) DO UPDATE SET status = 'aperto', from_user = excluded.from_user, created_at = excluded.created_at").bind(club.id, user.id, me, at).run(); await notify?.(user.id, 'club_invite', `club:${club.id}:${user.id}`).catch(() => null); return ok({ ...(await home()).body, sent: true });
  }
  if (rest[0] === 'member') {
    const target = (await membersOf(db, club.id)).find(item => item.name === String(body.name ?? '')); if (!target || target.user_id === me) fail(404, 'Scegli un altro membro del club.');
    if (body.act === 'togli') { if (leads(target) && mine.role !== 'capitano') fail(403, 'Solo il presidente può togliere un vicepresidente.'); await exitClub(db, target.user_id, club.id, 'tolto', at); return home(); }
    if (body.act === 'consigliere' || (body.act === 'membro' && target.role === 'consigliere')) {   // the advisers are chosen by the president and by the vice-presidents
      if (leads(target) && mine.role !== 'capitano') fail(403, 'Gli incarichi dei vicepresidenti li assegna il presidente.');
      if (body.act === 'membro') await db.prepare("UPDATE mp_club_members SET role = 'membro' WHERE user_id = ? AND club_id = ? AND role = 'consigliere'").bind(target.user_id, club.id).run();
      else if (!changed(await db.prepare("UPDATE mp_club_members SET role = 'consigliere' WHERE user_id = ? AND club_id = ? AND role <> 'capitano' AND (SELECT COUNT(*) FROM mp_club_members WHERE club_id = ? AND role = 'consigliere' AND user_id <> ?) < ?").bind(target.user_id, club.id, club.id, target.user_id, CLUB_LIMITS.advisers).run())) fail(409, `Il club ha già ${CLUB_LIMITS.advisers} consiglieri.`);
      return home();
    }
    if (mine.role !== 'capitano') fail(403, 'Gli incarichi li assegna il presidente.');
    if (body.act === 'vice' || body.act === 'membro') { if (body.act === 'vice' && (await membersOf(db, club.id)).filter(item => item.role === 'vice').length >= CLUB_LIMITS.deputies) fail(409, 'Il club ha già quattro vicepresidenti.'); await db.prepare('UPDATE mp_club_members SET role = ? WHERE user_id = ? AND club_id = ?').bind(body.act, target.user_id, club.id).run(); return home(); }
    if (body.act === 'capitano') { await db.batch(handOver(target.user_id)); return home(); }
    if (body.act === 'organizza' || body.act === 'non-organizza') { await nameOrganiser(db, club.id, me, target.user_id, body.act === 'organizza', at); return home(); }
  }
  fail(404, 'Pagina non trovata.');
}
