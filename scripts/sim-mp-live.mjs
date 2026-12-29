// HOW LONG A LIVE MATCH REALLY LASTS. Two parts. 1) The engine: real live matches on the real server functions, week after week, to count what a week asks a player to decide. 2) The time: thousands of matches with the clock of the server
// (a week closes when everybody has confirmed, or when its seconds are over), for fast, normal and slow people, with debates, the pause, somebody who goes away and comes back, the delay of the network.
// The seconds a person takes for one decision are an ASSUMPTION, printed with the result: nobody has measured them on real players.       node scripts/sim-mp-live.mjs [--runs=4000] [--json]
import { createHarness } from './lib/mp-harness.mjs';
import { DEBATE, LENGTHS, LIVE, PAUSE } from '../src/data/match-rules.js';
import { LIVE_SECONDS, LIVE_WEEKS } from '../duel/duel-rules.js';
const RUNS = Number(process.argv.find(a => a.startsWith('--runs='))?.slice(7) ?? 4000), P = '/api/mp/careers', DELEGA = { name: 'advanceTurn', args: [1, { mode: 'delega', delegate: true }] };
const draftOf = first => ({ firstName: first, lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } });
// ---------- 1. what a week asks ----------
const seen = { weeks: 0, events: 0, requests: 0, commandMs: [] };
for (const weeks of [8, 12, 20]) for (let k = 0; k < 2; k++) {
  const h = createHarness({ start: `2027-0${k + 2}-10T08:00:00.000Z` }); h.addUsers('a', 'b'); const made = await h.call('a', 'POST', P, { config: { game: 'partito', format: 'live', weeks }, draft: draftOf('Anna') }), id = made.data.room.id; await h.call('b', 'POST', `${P}/join`, { code: made.data.room.code, draft: draftOf('Bruno') });
  let before = (await h.call('a', 'GET', `${P}/${id}/state`)).data; const known = new Set(before.save.game.requests.map(r => r.id));
  for (let w = 0; w < weeks; w++) { let state = null; for (const who of ['a', 'b']) { const s = who === 'a' ? before : (await h.call(who, 'GET', `${P}/${id}/state`)).data, t = performance.now(); await h.call(who, 'POST', `${P}/${id}/commands`, { step: s.step, commands: [DELEGA] }); seen.commandMs.push(performance.now() - t); }
    h.advanceSeconds(1); state = (await h.call('a', 'GET', `${P}/${id}/state`)).data; if (!state?.save) break; const g = state.save.game, fresh = g.requests.filter(r => !known.has(r.id)); fresh.forEach(r => known.add(r.id)); seen.weeks++; seen.requests += fresh.length; seen.events += Number(g.lastEventId !== before.save.game.lastEventId && Boolean(g.lastEventId)); before = state; }
}
const per = n => n / Math.max(1, seen.weeks), slow = [...seen.commandMs].sort((a, b) => a - b)[Math.floor(seen.commandMs.length * .95)];
// every week: the plan of the week (three choices: activities, priority, confirmation); then what the engine sends, and one move towards the rival every three weeks (agreement, attack, message)
const DECISIONS = { piano: 3, eventi: per(seen.events), richieste: per(seen.requests), rivale: 1 / 3 }, asked = Object.values(DECISIONS).reduce((a, b) => a + b, 0);
// ---------- 2. how long it takes ----------
const PEOPLE = { veloce: { each: 7, open: 6 }, normale: { each: 14, open: 10 }, lento: { each: 24, open: 16 } }, NET = [0.2, 1.5], rnd = (a, b) => a + Math.random() * (b - a), few = mean => { let n = 0, p = Math.exp(-mean), x = Math.random(); let c = p; while (x > c && n < 9) { n++; p *= mean / n; c += p; } return n; };
const thinking = (person, first) => { const n = DECISIONS.piano + few(asked - DECISIONS.piano); let s = person.open * (first ? 3 : 1) + rnd(...NET); for (let i = 0; i < n; i++) s += person.each * rnd(.5, 1.6); return s; };
function match({ weeks, seconds, extra, closing = 0, debates = 0, pause = 0, own = true }, people, { away = 0 } = {}) {
  let total = 0, timeouts = 0; const when = new Set(); while (when.size < debates) when.add(1 + Math.floor(Math.random() * (weeks - 1))); const gone = away ? 1 + Math.floor(Math.random() * (weeks - away)) : -1, breakAt = pause ? Math.floor(Math.random() * weeks) : -1;
  for (let w = 0; w < weeks; w++) { let clock = seconds + (w ? 0 : extra) + (w === breakAt ? PAUSE.liveSeconds : 0), need = Math.max(...people.map((p, i) => i === 1 && w >= gone && w < gone + away ? Infinity : thinking(p, !w)));
    if (w === breakAt) need += PAUSE.liveSeconds * .8; if (when.has(w)) { const talk = rnd(4, DEBATE.askSeconds) + DEBATE.rounds * rnd(10, DEBATE.liveSeconds); if (own) clock = Math.max(clock, talk + DEBATE.tailSeconds + 20); need = Math.max(need, need * .5 + talk); }
    if (need > clock) timeouts++; total += Math.min(clock, need) + rnd(...NET); }
  return { minutes: (total + closing * 0) / 60, timeouts };
}
const KINDS = [...LENGTHS.live.map(x => ({ name: `Partita completa, ${x.weeks} settimane`, weeks: x.weeks, seconds: x.seconds, extra: LIVE.firstExtraSeconds, debates: 1 })), ...LIVE_SECONDS.map(seconds => ({ name: `Duello, ${LIVE_WEEKS.partito} settimane`, weeks: LIVE_WEEKS.partito, seconds, extra: 0, debates: 0 }))];
const OLD = [[8, 240], [12, 180], [20, 150]].map(([weeks, seconds]) => ({ name: `Partita completa, ${weeks} settimane`, weeks, seconds, extra: 60, debates: 1 })), OLD2 = [60, 90, 120].map(seconds => ({ name: 'Duello, 6 settimane', weeks: 6, seconds, extra: 0, debates: 0 }));
const { veloce, normale, lento } = PEOPLE, CASES = { 'due veloci': [[veloce, veloce]], 'due normali': [[normale, normale]], 'due lenti': [[lento, lento]], 'uno esce per 3 settimane e torna': [[normale, normale], { away: 3 }], 'con la pausa': [[normale, normale], {}, 1] };
const run = kind => Object.fromEntries(Object.entries(CASES).map(([name, [people, how, pause]]) => { const all = Array.from({ length: RUNS }, () => match({ ...kind, pause: pause && kind.extra ? 1 : 0 }, people, how)), m = all.map(x => x.minutes).sort((a, b) => a - b); return [name, { avg: m.reduce((a, b) => a + b, 0) / RUNS, min: m[0], max: m.at(-1), late: all.reduce((n, x) => n + x.timeouts, 0) / RUNS / kind.weeks }]; }));
console.log(`Il motore, ${seen.weeks} settimane vere giocate: ${per(seen.events).toFixed(2)} eventi e ${per(seen.requests).toFixed(2)} richieste nuove a settimana; con il piano e le mosse verso il rivale ${asked.toFixed(1)} decisioni a settimana. Chiudere una settimana impegna il server ${slow.toFixed(0)} ms (95 volte su 100).`);
console.log(`Ipotesi sul tempo di una decisione: ${Object.entries(PEOPLE).map(([k, p]) => `${k} ${p.each} secondi (più ${p.open} per aprire la settimana)`).join('; ')}.\n`);
const show = (title, kinds) => { console.log(`### ${title}\n\n| Partita | Orologio | Massimo | ${Object.keys(CASES).join(' | ')} | Settimane chiuse dal tempo, due normali |\n| --- | ---: | ---: | ${Object.keys(CASES).map(() => '---:').join(' | ')} | ---: |`); for (const k of kinds) { const r = run(k); console.log(`| ${k.name} | ${k.seconds} s | ${((k.weeks * k.seconds + k.extra) / 60).toFixed(0)} min | ${Object.values(r).map(x => `${x.avg.toFixed(1)} (${x.min.toFixed(0)}-${x.max.toFixed(0)})`).join(' | ')} | ${Math.round(r['due normali'].late * 100)}% |`); } console.log(''); };
show('Adesso', KINDS); show('Prima', [...OLD, ...OLD2]);
