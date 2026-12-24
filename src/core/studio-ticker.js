// The strip of the television studio, apart from the lines of the scenes (core/studio-lines.js re-exports it): the store writes it when a debate is prepared.
import { TICKER } from '../data/studio-ticker.js?v=20261224-11';
// the free parts are filled in order from the first argument: every variant of a line uses the first n of the arguments the line is given
export const fill = (template, args = []) => { let i = 0; return template.replace(/\{\}/g, () => String(args[i++] ?? '')); };
// the strip of the studio: short headlines made from the situation, one per beat
export function tickerFor({ topic, show, polls = [], promises = [], events = [], rivalProgram = null, rivalName = '' }) {
  const out = [];
  const f = (key, args) => fill(TICKER[key][0][0], args);
  if (topic) out.push(f('topic', [topic]));
  if (polls.length >= 2) out.push(f('poll', [polls[0].name, String(polls[0].value).replace('.', ','), polls[1].name, String(polls[1].value).replace('.', ',')]));
  for (const promise of promises.slice(0, 2)) out.push(f('promise', [promise.label, promise.status]));
  for (const event of events.slice(0, 2)) out.push(f('event', [event]));
  if (rivalProgram && rivalName) out.push(f('rival', [rivalName, rivalProgram]));
  return out.filter(text => text.length <= 110);
}
