// THE NEWS OF LONG CAREERS, READ AS A READER DOES: no headline printed twice in the same week, no weather out of season, every article dated in its own week, with a page to open and the ids unique, and what
// was read stays read after the save is loaded again. Real engine, five levels of career.   node scripts/check-news-coherence.mjs [--weeks=78] [--part=1/5]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startCareer, playWeek, seeded } from './lib/long-run.mjs';
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback, WEEKS = Number(arg('weeks', '78')), [part, parts] = arg('part', '1/1').split('/').map(Number);
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const { articlePage, readingState } = await import(new URL(`../src/core/news-engine.js?v=${stamp}`, import.meta.url).href);
// what a headline or a text says about the weather, and the months in which it can happen in Italy
const SEASONS = [[/ondata di calore|caldo (record|estremo)|siccit/i, [5, 6, 7, 8, 9, 10], 'caldo o siccità'], [/nevicat|\bneve\b|gelate|ondata di gelo/i, [11, 12, 1, 2, 3, 4], 'neve o gelo'], [/incendi (boschivi|estivi)/i, [5, 6, 7, 8, 9, 10], 'incendi boschivi']];
const levels = ['comunale', 'provinciale', 'regionale', 'deputato', 'europeo'].filter((_, index) => index % parts === part - 1);
let total = 0;
for (const level of levels) {
  const run = await startCareer({ seed: `notizie-${level}`, level, fast: true }), pick = seeded(`notizie|${level}`), { store } = run, seen = new Map(), problems = [];
  for (let week = 0; week < WEEKS; week++) {
    playWeek({ ...run, decide: pick }, week);
    for (const item of store.getState().society?.media?.articles ?? []) if (!seen.has(item.id)) seen.set(item.id, item); else if (seen.get(item.id).headline !== item.headline) problems.push(`lo stesso identificativo per due articoli: ${item.id}`);
  }
  const all = [...seen.values()], weekly = new Map();
  for (const item of all) {
    const key = `${item.week}|${item.headline.replace(/^[^·«]{3,24} · /, '').trim().toLowerCase()}`;
    if (weekly.has(key)) problems.push(`S${item.week}: titolo ripetuto «${item.headline}»`); weekly.set(key, item);
    const month = Number(item.date?.slice(5, 7)), text = `${item.headline} ${item.deck}`;
    for (const [words, months, what] of SEASONS) if (words.test(text) && !months.includes(month)) problems.push(`${item.date}: ${what} fuori stagione «${item.headline}»`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date ?? '')) problems.push(`senza data: ${item.headline}`);
    if (!articlePage(item)?.page) problems.push(`nessuna pagina da aprire: ${item.headline}`);
    if (/undefined|\bNaN\b|\[object|\{[a-z]+\}/.test(`${item.headline} ${item.deck} ${item.body.join(' ')}`)) problems.push(`testo non valido: ${item.headline}`);
  }
  const last = store.getState().society.media.articles[0], now = store.getState().game.week.index;
  if (last) { store.markNewsRead([last.id]); const text = store.exportSave(); store.loadGame(text); const again = store.getState().society.media.articles.find(item => item.id === last.id); assert.equal(readingState(again, now), 'letta', `${level}: una notizia letta resta letta dopo aver ricaricato.`); }
  total += all.length;
  console.log(`${problems.length ? 'FAIL' : 'OK  '} ${level}: ${all.length} articoli in ${WEEKS} settimane${problems.length ? `, ${problems.length} problemi` : ''}`); for (const line of [...new Set(problems)].slice(0, 12)) console.log(`   ${line}`);
  if (problems.length) process.exitCode = 1;
}
console.log(`Notizie lette: ${total}.`); process.exit(process.exitCode ?? 0);
