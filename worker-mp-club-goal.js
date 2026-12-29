// POLITICANDO 2026 — THE GOAL OF THE WEEK OF A CLUB (rules and prizes in src/data/club-rules.js). Nothing is declared by a player: a contribution is a line of the register of the valid matches (worker-mp-plays.js), of any mode and against
// anybody, of someone who really played it and was in the club at that instant (mp_club_history). Nobody chooses to play «for» the club: every valid match brings one.
// How many matches a step asks is fixed by facts older than the week (weekSteps): who comes in or goes out after Monday does not move it.
// The progress of the club keeps what was done by who has left since; the prize asks for a contribution of the membership of today: leaving and coming back starts from zero.
// The prize is a voucher of the deposit (source «club»), whose id is made from account, week and step: written again by a retry, by two matches ending together or by a page that is opened, it is one.
import { issueStatements, voucherIds } from './worker-rewards.js';
import { qaUsers } from './worker-qa-mark.js';
import { CLUB_GOAL, goalSize, goalSteps } from './src/data/club-rules.js';
import { romeInstant, romeOffset } from './src/data/season-clock.js';

const rows = async statement => (await statement.all()).results ?? [];
const iso = ms => new Date(ms).toISOString();
// The week of an instant: { id: its Monday, startsAt, endsAt }, from midnight to midnight in Rome.
export function clubWeek(ms, back = 0) {
  const local = new Date(ms + romeOffset(ms) * 3_600_000), monday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - (local.getUTCDay() + 6) % 7 - 7 * back)), y = monday.getUTCFullYear(), m = monday.getUTCMonth() + 1, d = monday.getUTCDate();
  return { id: monday.toISOString().slice(0, 10), startsAt: romeInstant(y, m, d, 0, 0), endsAt: romeInstant(y, m, d + 7, 0, 0) };
}
// Who brought what between two instants: user → { n: matches brought (three at most), now: of the membership of today }.
export async function contributions(db, club, week) {
  const list = await rows(db.prepare(`SELECT h.user_id, COUNT(DISTINCT p.match_id) AS n, COUNT(DISTINCT CASE WHEN h.left_at IS NULL THEN p.match_id END) AS now FROM mp_club_history h
    JOIN mp_valid_plays p ON p.user_id = h.user_id AND p.at >= ? AND p.at < ? AND p.at >= h.joined_at AND (h.left_at IS NULL OR p.at < h.left_at) WHERE h.club_id = ? GROUP BY h.user_id`).bind(iso(week.startsAt), iso(week.endsAt), club));
  return new Map(list.map(row => [row.user_id, { n: Math.min(CLUB_GOAL.each, Number(row.n)), now: Math.min(CLUB_GOAL.each, Number(row.now)) }]));
}
// The steps of a week for a club, from what was true before it began: the members of that instant and which of them had brought a match in the two weeks before.
export async function weekSteps(db, club, week) {
  if (week.id < CLUB_GOAL.since) return { steps: CLUB_GOAL.steps, size: null };
  const start = iso(week.startsAt), members = new Set((await rows(db.prepare('SELECT DISTINCT user_id FROM mp_club_history WHERE club_id = ? AND joined_at < ? AND (left_at IS NULL OR left_at >= ?)').bind(club, start, start))).map(row => row.user_id));
  const before = members.size > 2 ? await contributions(db, club, { startsAt: clubWeek(week.startsAt, 2).startsAt, endsAt: week.startsAt }) : new Map(), size = goalSize(members.size, [...before.keys()].filter(user => members.has(user)).length);
  return { steps: goalSteps(week.id, size), size };
}
const progressOf = (brought, steps) => { const total = [...brought.values()].reduce((sum, x) => sum + x.n, 0), people = brought.size; return { total, people, reached: people >= CLUB_GOAL.people ? steps.filter(step => total >= step.at).length : 0 }; };
const specOf = (week, step) => ({ source: 'club', sourceId: `settimana:${week.id}:${step + 1}`, payload: { options: [{ type: 'funds', amount: CLUB_GOAL.steps[step].funds }] } });
// Gives what the steps reached are worth to whoever has the right to it and does not have it yet. Answers how many vouchers it wrote.
export async function payClubGoal(db, club, at, brought = null) {
  const week = clubWeek(Date.parse(at)), list = brought ?? await contributions(db, club, week); if (list.size < CLUB_GOAL.people) return 0;
  const { reached } = progressOf(list, (await weekSteps(db, club, week)).steps); if (!reached) return 0;
  const tests = await qaUsers(db), due = [];
  for (const [user, x] of list) if (x.now > 0 && !tests.has(user)) for (let step = 0; step < reached; step++) due.push({ user, step, id: (await voucherIds(user, specOf(week, step))).ledgerId });
  if (!due.length) return 0;
  const have = new Set((await rows(db.prepare('SELECT ledger_id FROM credit_ledger WHERE ledger_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(due.map(x => x.id))))).map(row => row.ledger_id)), missing = due.filter(x => !have.has(x.id));
  if (missing.length) { const writes = []; for (const x of missing) writes.push(...(await issueStatements(db, x.user, specOf(week, x.step), { at })).statements); await db.batch(writes); }
  return missing.length;
}
// What the page of the club shows: the week, how far the club is, what each step gives and, for a member, their own part.
export async function clubGoalView(db, club, me, at) {
  const week = clubWeek(Date.parse(at)), past = clubWeek(Date.parse(at), 1), [brought, before, goal, old] = await Promise.all([contributions(db, club, week), contributions(db, club, past), weekSteps(db, club, week), weekSteps(db, club, past)]), now = progressOf(brought, goal.steps), last = progressOf(before, old.steps), mine = brought.get(me);
  return { brought, view: { week: week.id, endsAt: iso(week.endsAt), total: now.total, people: now.people, reached: now.reached, each: CLUB_GOAL.each, needPeople: CLUB_GOAL.people, mine: mine?.now ?? 0, steps: goal.steps, size: goal.size, last: last.total ? { total: last.total, reached: last.reached } : null } };
}
