// THE CLOCK OF THE SEASONS. One place says when a season of POLITICANDO begins and ends: the Pass, its missions, goals and prizes, the ranking of the season and its prizes read it from here (the game and the Worker, the same file).
// Season 1 runs from 27 December 2026 at 23:59 to 27 January 2027 at 23:59 in Rome: 31 days (final decision of the owner, 25 December 2026; it replaces every earlier date). The seasons after it have no approved date yet: until they do, each one
// begins at the very instant the one before it ends and lasts as long, always closing at 23:59 in Rome whatever the summer time of the moment. The Christmas theme (core/season) has a calendar of its own and never reads this one.
// Instants are UTC milliseconds or ISO texts; a window is [start, end): the start belongs to it, the end does not. Whoever decides passes the time of the SERVER: nothing here reads the clock of the device.
export const SEASON_HOUR = Object.freeze({ hour: 23, minute: 59, zone: 'Europe/Rome' });
export const SEASON_ONE = Object.freeze({ year: 2026, month: 12, day: 27, days: 31, startsAt: '2026-12-27T22:59:00.000Z', endsAt: '2027-01-27T22:59:00.000Z' });

// Rome is one hour ahead of UTC, two from the last Sunday of March to the last Sunday of October (both changes at 01:00 UTC): the rule of the European Union, written out so that it is the same on every device and on the Worker.
const lastSunday = (year, month) => { const last = new Date(Date.UTC(year, month, 0)); return Date.UTC(year, month - 1, last.getUTCDate() - last.getUTCDay(), 1); };
export const romeOffset = ms => { const year = new Date(ms).getUTCFullYear(); return ms >= lastSunday(year, 3) && ms < lastSunday(year, 10) ? 2 : 1; };
// The instant of a day of the calendar at an hour of Rome (23:59 is never inside the hour that is skipped or repeated). `day` may run over the month: Date.UTC carries it.
export function romeInstant(year, month, day, hour = SEASON_HOUR.hour, minute = SEASON_HOUR.minute) {
  const local = Date.UTC(year, month - 1, day, hour, minute);
  return local - romeOffset(local - 3_600_000) * 3_600_000;
}
// Season n, from 1: { number, startsAt, endsAt } in milliseconds.
export const seasonStart = number => romeInstant(SEASON_ONE.year, SEASON_ONE.month, SEASON_ONE.day + (number - 1) * SEASON_ONE.days);
export const seasonWindow = number => ({ number, startsAt: seasonStart(number), endsAt: seasonStart(number + 1) });
// 'futura' before the start, 'in-corso' from the start (included) to the end (excluded), 'finita' from the end on.
export const phaseOf = (now, { startsAt, endsAt }) => (now < startsAt ? 'futura' : now >= endsAt ? 'finita' : 'in-corso');
// The number of the season running at an instant; 0 before the first.
export function seasonNumberAt(now) {
  if (!(now >= seasonStart(1))) return 0;
  let number = Math.max(1, Math.floor((now - seasonStart(1)) / (SEASON_ONE.days * 86_400_000)) + 1);   // an hour of difference at most, for the summer time: corrected below
  while (now < seasonStart(number)) number--;
  while (now >= seasonStart(number + 1)) number++;
  return number;
}
// A countdown on a device follows the server: `serverNow` is the time in an answer, `receivedAt` when it arrived by the device's clock.
export const clockSkew = (serverNow, receivedAt = Date.now()) => { const at = typeof serverNow === 'number' ? serverNow : Date.parse(serverNow ?? ''); return Number.isFinite(at) ? at - receivedAt : 0; };
