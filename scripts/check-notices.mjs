// The short notices (src/ui/notices.js) and the reading state of the news: one notice at a time, the important ones never covered, each text taken once whatever the redraws, the list kept per career; an article is new, read or
// archived, and says why it concerns the career; the same headline is not printed twice. Then in a browser: a notice closes, stays in Informazione › Avvisi, does not come back with a reload; one window at a time.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const version = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const load = path => import(new URL(`../src/${path}?v=${version}`, import.meta.url).href);
const { createNotices, noticePage } = await load('ui/notices.js');
const memory = new Map(), storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
let clock = 0; const at = { week: 3, career: 'c1' }, notices = createNotices({ now: () => clock, storage });
assert.equal(notices.take('Salvato', at).text, 'Salvato'); clock = 2900; assert.equal(notices.take('Salvato', at).text, 'Salvato');
clock = 3100; assert.equal(notices.take('Salvato', at), null, 'Un ridisegno non riavvia l’avviso già finito.');
{ // the line of what waits: the important ones first, each once, nothing lost
  let t = 0; const q = createNotices({ now: () => t, storage: { getItem: () => null, setItem: () => {} } }), say = x => q.take(x, at)?.text;
  assert.equal(say(q.important('Errore A')), 'Errore A'); assert.equal(say('Nota 1'), 'Errore A'); assert.equal(say(q.important('Errore B')), 'Errore A', 'Un avviso importante non copre l’altro.'); assert.equal(say('Nota 2'), 'Errore A'); assert.equal(say('Nota 1'), 'Errore A');
  const seen = ['Errore A']; for (let guard = 0; guard < 10 && !q.idle; guard++) { t += q.left() + 1; const next = q.current(); if (next) seen.push(next.text); } assert.deepEqual(seen, ['Errore A', 'Errore B', 'Nota 1', 'Nota 2'], 'La coda è in ordine e senza doppioni.');
}
{ // the line of the Multiplayer: put aside, it does not come back at the next visit; when it is about something else it is told again
  const { createMpNews } = await load('ui/mp-notice.js'), kept = new Map(), box = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) }; let t = 1e6, counters = { challenges: 1 };
  const visit = async () => { const n = createMpNews({ call: async () => ({ counters }), signedIn: () => 'x', changed: () => {}, now: () => t, storage: box }); await n.refresh({ force: true }); return n; };
  const first = await visit(); assert.equal(first.current.id, 'challenges-1'); first.dismiss(); assert.equal(first.current, null); assert.equal((await visit()).current, null, 'Messo da parte, non torna al nuovo accesso.');
  counters = { challenges: 2 }; assert.equal((await visit()).current.id, 'challenges-2'); counters = { challenges: 1 }; assert.equal((await visit()).current.id, 'challenges-1', 'Un fatto nuovo si dice.'); assert.ok(![...kept.values()].join('').includes('"x"'), 'Nessun nome resta sul dispositivo.');
}
notices.take(null, at); assert.equal(notices.take('Salvato', at).text, 'Salvato', 'Detto di nuovo dal gioco, torna.'); assert.equal(notices.history('c1')[0].times, 2, 'Nell’elenco è una riga sola, due volte.');
notices.important('Fondi insufficienti'); assert.equal(notices.take('Fondi insufficienti', at).critical, true, 'L’avviso importante prende il posto di quello ordinario.');
assert.equal(notices.take('Piano eseguito', at).text, 'Fondi insufficienti', 'Uno ordinario non lo copre.'); clock += 6100; assert.equal(notices.current().text, 'Piano eseguito', 'E compare dopo.');
notices.close(); assert.equal(notices.current(), null); assert.ok(notices.idle);
assert.equal(notices.history('c1').length, 3); assert.equal(notices.history('c2').length, 0, 'Un’altra carriera ha il suo elenco.'); assert.equal(notices.unread('c1'), 1); notices.markRead('c1'); assert.equal(notices.unread('c1'), 0);
for (let i = 0; i < 60; i++) notices.take(`Avviso ${i}`, at); assert.equal(notices.history('c1').length, 40, 'Gli ultimi quaranta.');
clock += 1e5; assert.ok(notices.take('Lungo', { ...at, length: 'long' })); clock += 5000; assert.ok(notices.current(), 'La durata scelta nelle impostazioni è rispettata.');
assert.deepEqual([noticePage('Campagna iniziata', 'panoramica'), noticePage('Legge depositata'), noticePage('Riposo', 'vita')], ['elezioni', 'leggi', 'vita'], 'Ogni avviso porta alla pagina di cui parla.');

const news = await load('core/news-engine.js');
assert.deepEqual([news.readingState({ week: 9 }, 10), news.readingState({ week: 7 }, 10), news.readingState({ week: 2 }, 10), news.readingState({ week: 10, readWeek: 10 }, 10)], ['nuova', 'da-leggere', 'archivio', 'letta']);
const ctx = { week: 10, partyNames: ['Italia Viva'], region: 'Toscana', seat: true, inGovernment: false };
assert.deepEqual(news.whyRelevant({ headline: 'Italia Viva in Toscana', category: 'politica' }, ctx).map(item => item.id), ['partito', 'territorio']);
assert.deepEqual(news.whyRelevant({ headline: 'Vertice', category: 'economia' }, ctx), [], 'Senza un motivo vero non si dice che riguarda la carriera.');
const society = { media: { outlets: [{ id: 'quotidiani', reach: 50, credibility: 60 }], articles: [], stories: [] } }, event = (id, week, body) => ({ id, week, date: '2026-11-02', title: 'Impegno di governo mantenuto', body, icon: 'link', tone: 'good' });
let out = news.newsroomWeek(society, { week: 5, date: '2026-11-02', worldEvents: [event('a', 5, 'Prima misura.'), event('b', 5, 'Seconda misura.')] });
assert.equal(out.media.articles.length, 1, 'Due fatti con lo stesso titolo nella stessa settimana: un articolo solo.'); assert.match(out.media.articles[0].body.join(' '), /Prima misura\..*Seconda misura\./, 'che li racconta entrambi.');
out = news.newsroomWeek(out, { week: 7, date: '2026-11-16', worldEvents: [event('c', 7, 'Terza misura.')] }); assert.equal(out.media.articles.length, 1, 'Lo stesso titolo non si ristampa due settimane dopo.');
const read = news.markRead(out, [out.media.articles[0].id], 7); assert.equal(read.media.articles[0].readWeek, 7); assert.equal(news.markRead(read, null, 8), read, 'Segnare due volte non cambia nulla.');

const { chromeAvailable, createCareerInPage, openCareer, withBrowser } = await import('./lib/browser.mjs');
if (chromeAvailable) await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, errors }) => {
  await viewport(390, 844, true); await createCareerInPage({ evaluate, version }, { level: 'deputato', onboarding: true, extra: `for (let i = 0; i < 6; i++) store.advance(7);` }); await openCareer({ evaluate, goto, waitFor });
  const S = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`);
  const layers = () => evaluate(`['.news-popup','.outcome-card,[data-outcome]','.confirm-dialog','.weekly-paper,[data-weekly-report]','[data-protest-overlay]'].map(s => [...document.querySelectorAll(s)].filter(el => el.getBoundingClientRect().height).length ? 1 : 0).reduce((a, b) => a + b, 0)`);
  assert.ok(await layers() <= 1, 'Al massimo un riquadro alla volta.');
  await evaluate(`document.querySelectorAll('[data-news-popup-close]:not([data-nav]),[data-outcome-dismiss],[data-report-close]').forEach(el => el.click()), true`); await pause(400);
  await S(`store.getState().ui.toast = 'Avviso di prova'; store.setPage?.('panoramica'); return true;`); await evaluate(`location.hash = '#sondaggi', true`); await waitFor(() => evaluate(`Boolean(document.querySelector('.toast'))`), 4000, 'avviso'); await pause(700);   // the entry of the notice is over: its box is measured at rest
  const box = await evaluate(`(() => { const t = document.querySelector('.toast'), r = t.getBoundingClientRect(), b = t.querySelector('button').getBoundingClientRect(); return { inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, tap: Math.min(b.width, b.height), count: document.querySelectorAll('.toast').length }; })()`);
  assert.ok(box.inside && box.tap >= 44 && box.count === 1, `L’avviso sta nello schermo e si chiude con un tocco (${JSON.stringify(box)}).`);
  await evaluate(`document.querySelector('[data-toast-close]').click(), true`); assert.equal(await evaluate(`Boolean(document.querySelector('.toast'))`), false, 'Si chiude subito.');
  await evaluate(`location.hash = '#notizie', true`); await pause(900); await evaluate(`document.querySelector('[data-news-filter="avvisi"]').click(), true`); await pause(400);
  assert.match(await evaluate(`document.querySelector('.notice-list')?.innerText ?? ''`), /Avviso di prova/, 'E resta nell’elenco.');
  await evaluate(`document.querySelector('[data-news-filter="articoli"]').click(), true`); await pause(500);
  const id = await evaluate(`(() => { const card = document.querySelector('.news-card'); card.querySelector('details').open = true; return card.dataset.article; })()`); await pause(300);
  assert.equal(await evaluate(`document.querySelector('.news-card').classList.contains('is-letta')`), true, 'Un articolo aperto è letto.');
  for (const width of [320, 360, 390, 430]) for (const tab of ['giornale', 'articoli', 'cronaca', 'avvisi']) { await viewport(width, 800, true); await evaluate(`document.querySelector('[data-news-filter="${tab}"]').click(), true`); await pause(220); assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth + 1`), `${width}px · ${tab}: nessuno scorrimento orizzontale.`); }
  await goto('/#notizie'); await openCareer({ evaluate, goto, waitFor }); await pause(500);
  assert.equal(await S(`return Number.isFinite(store.getState().society.media.articles.find(item => item.id === ${JSON.stringify(id)})?.readWeek);`), true, 'Dopo un ricaricamento resta letto.');
  assert.doesNotMatch(await evaluate(`document.querySelector('.toast')?.innerText ?? ''`), /Avviso di prova/, 'E l’avviso non torna.');
  assert.deepEqual(errors.slice(0, 2), [], 'Nessun errore JavaScript.');
});
console.log('Avvisi e notizie: un avviso alla volta, quelli importanti non coperti, elenco per carriera, nessuna ripetizione; articoli nuovi, letti e archiviati; un titolo si stampa una volta sola; 320–430 px senza tagli.');
