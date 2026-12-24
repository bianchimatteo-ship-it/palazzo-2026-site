// How a season is told on the pages that show it (the Pass and the ranking): its two instants at the hour of Rome, and a countdown that follows the time of the server.
import { localeOf } from '../core/i18n.js?v=20261224-12';
import { clockSkew, phaseOf } from '../data/season-clock.js?v=20261224-12';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export function leftText(ms) {
  const minutes = Math.floor(Math.max(0, ms) / 60_000), days = Math.floor(minutes / 1440), hours = Math.floor((minutes % 1440) / 60), rest = minutes % 60;
  if (days > 0) return `${plural(days, 'giorno', 'giorni')} e ${plural(hours, 'ora', 'ore')}`;
  if (hours > 0) return `${plural(hours, 'ora', 'ore')} e ${plural(rest, 'minuto', 'minuti')}`;
  return minutes > 0 ? plural(minutes, 'minuto', 'minuti') : 'meno di un minuto';
}
export const romeMoment = (at, year = false) => new Date(at).toLocaleString(localeOf(), { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit' });
export const seasonDates = season => `Dal ${romeMoment(season.startsAt)} al ${romeMoment(season.endsAt, true)}`;
// `season`: { startsAt, endsAt } as the server gave it; `serverNow`: the time of that answer; `receivedAt`: when it arrived here.
export const seasonNowOf = (serverNow, receivedAt) => Date.now() + clockSkew(serverNow, receivedAt);
export const seasonPhase = (season, now) => phaseOf(now, { startsAt: Date.parse(season.startsAt), endsAt: Date.parse(season.endsAt) });
export function seasonWhen(season, now) {
  const phase = seasonPhase(season, now);
  return phase === 'futura' ? `Comincia fra ${leftText(Date.parse(season.startsAt) - now)}` : phase === 'finita' ? 'Stagione conclusa' : `Finisce fra ${leftText(Date.parse(season.endsAt) - now)}`;
}
