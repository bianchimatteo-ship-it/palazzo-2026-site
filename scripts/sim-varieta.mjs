// How varied a long game is, measured and not guessed: a Multiplayer match of 20, 50, 100 and 220 weeks (both games, several seeds) and long normal careers on the real engine. What comes back and after how long, the weeks in which nothing
// happens, the activities that change nothing, the goals nobody can reach.      node scripts/sim-varieta.mjs [--career-weeks=156] [--write]     --write: docs/qa/varieta-zip55.json
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const arg = (name, fallback) => Number(process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback), WEEKS = [20, 50, 100, 220], round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const gaps = list => { const last = new Map(), out = []; list.forEach((id, i) => { if (id == null) return; if (last.has(id)) out.push(i - last.get(id)); last.set(id, i); }); return out; };
const spread = list => ({ diversi: new Set(list.filter(x => x != null)).size, distanzaMinima: Math.min(...gaps(list), 999), distanzaMedia: round(gaps(list).reduce((a, b) => a + b, 0) / (gaps(list).length || 1)) });

async function multiplayer({ game, seed }) {
  const { newMatchConfig, eventOf, optionsFor, applyNow } = await import('../duel/duel-engine.js'), { aiPlayerSetup } = await import('../duel/duel-ai.js'), { PLAYER, aiTrackDecisions, createTrack, fieldNegotiate, stepTrack } = await import('../duel/duel-tracks.js');
  const config = newMatchConfig({ game, format: 'async', weeks: 0, asyncHours: 72 }).config, setups = { A: aiPlayerSetup(`${seed}-a`, 'medio', null), B: aiPlayerSetup(`${seed}-b`, 'medio', null) };
  let world = createTrack({ seed, config, seat: 'A', setups }); const events = [], acts = [], facts = [], out = {}, choices = [], flat = new Set(), laws = []; let empty = 0, blockedAlways = null;
  for (let week = 1; week <= WEEKS.at(-1); week++) {
    events.push(eventOf(world, world.week).id); const options = optionsFor(world, PLAYER), open = options.activities.filter(item => !item.blocked); choices.push(open.length); const shut = new Set(options.activities.filter(item => item.blocked).map(item => item.id)); blockedAlways = blockedAlways ? new Set([...blockedAlways].filter(id => shut.has(id))) : shut;
    if (week % 10 === 0) for (const item of open) { const target = item.targets?.[0]?.id, r = applyNow(world, PLAYER, { activities: [{ id: item.id, ...(target ? { target } : {}) }] }); if (r.ok && !r.act.changes.filter(c => !['funds', 'treasury', 'capital'].includes(c.key)).length && !item.targets && !item.later && !item.effects.funds && !item.effects.fundsFrom && !item.effects.capital && !item.effects.org?.treasury && !item.effects.groups && !item.effects.government) flat.add(item.id); }
    const plan = aiTrackDecisions(world, 'medio'); acts.push(...plan.activities.map(item => item.id)); if (plan.bill) laws.push(plan.bill); const stepped = stepTrack(world, plan), own = stepped.report.public.filter(item => !['sondaggio', 'evento'].includes(item.kind)); facts.push(...own.map(item => item.text.replace(/[\d,.]+/g, '#'))); if (!own.length) empty++;
    world = fieldNegotiate(stepped.world, { own: true });
    if (WEEKS.includes(week)) out[week] = { eventi: spread(events), attivitaDiverse: new Set(acts).size, scelteMinime: Math.min(...choices), settimaneSoloSondaggioEdEvento: empty, fattiDiversi: new Set(facts).size, fatti: facts.length, leggi: laws.length, senzaEffetto: [...flat] };
  }
  out.maiPossibili = [...blockedAlways]; return out;
}
async function career({ level, seed, weeks }) {
  const { startCareer, playWeek } = await import('./lib/long-run.mjs'); const run = await startCareer({ seed, level, fast: true }), news = [], events = [], seen = new Set(), perWeek = []; let empty = 0;
  for (let k = 0; k < weeks; k++) {
    playWeek(run); const state = run.store.getState(), g = state.game ?? {}, fresh = (state.world?.events ?? []).filter(item => item?.id && !seen.has(item.id)); for (const item of fresh) { seen.add(item.id); news.push(String(item.title ?? '').replace(/\d+([.,]\d+)?/g, '#').trim()); }
    const past = (g.inbox ?? []).filter(item => item?.id && !seen.has(item.id)); for (const item of past) { seen.add(item.id); events.push(item.templateId ?? item.title); }
    perWeek.push(fresh.length + past.length); if (!fresh.length && !past.length) empty++;
  }
  const count = {}; for (const title of news) count[title] = (count[title] ?? 0) + 1; const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return { settimane: weeks, notizie: news.length, titoliDiversi: new Set(news).size, ripetizioniMassime: top, decisioni: events.length, decisioniDiverse: new Set(events).size, decisioniDistanza: spread(events), settimaneVuote: empty, elementiPerSettimana: round(perWeek.reduce((a, b) => a + b, 0) / weeks) };
}
if (!isMainThread) { parentPort.postMessage(await (workerData.kind === 'mp' ? multiplayer(workerData) : career(workerData))); }
else {
  const weeks = arg('career-weeks', 156), jobs = [...['partito', 'corsa'].flatMap(game => ['v1', 'v2', 'v3'].map(seed => ({ kind: 'mp', game, seed }))), { kind: 'career', level: 'comunale', seed: 'varieta-1', weeks }, { kind: 'career', level: 'deputato', seed: 'varieta-2', weeks }];
  const run = job => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: job, execArgv: ['--no-warnings'] }); w.on('message', value => { done(value); w.terminate(); }); w.on('error', fail); });
  const results = await Promise.all(jobs.map(run)), report = { generato: 'scripts/sim-varieta.mjs', multiplayer: {}, carriere: {} }; jobs.forEach((job, i) => { if (job.kind === 'mp') report.multiplayer[`${job.game} ${job.seed}`] = results[i]; else report.carriere[job.level] = results[i]; });
  console.log(JSON.stringify(report, null, 1)); if (process.argv.includes('--write')) writeFileSync(new URL('../docs/qa/varieta-zip55.json', import.meta.url), JSON.stringify(report, null, 1) + '\n'); process.exit(0);
}
