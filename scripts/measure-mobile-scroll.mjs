// How far the player scrolls on a phone (390×844), page by page, on a career of 40 weeks: the height of every page in screens (document height / viewport height) and the tallest blocks. It is a measurement,
// not a gate: it prints the table (and writes docs/qa/mobile-scroll.json) so that a change can be compared with the one before. `--max=N` fails when a page is taller than N screens (default: no limit).
import { writeFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Misura dello scorrimento saltata: Chrome non trovato.'); process.exit(0); }
const max = Number((process.argv.find(item => item.startsWith('--max=')) ?? '').split('=')[1] ?? Infinity);
const PAGES = ['panoramica', 'partito', 'paese', 'territori', 'finanze', 'parlamento', 'quirinale', 'societa', 'cruscotto', 'persone', 'attuazione', 'vita', 'governo', 'leggi', 'calendario', 'sondaggi', 'elezioni', 'carriera', 'profilo', 'notizie', 'eventi', 'archivio', 'politici', 'iniziative', 'referendum', 'diplomazia', 'risultati', 'impostazioni', 'multiplayer', 'compensi'];
const rows = [];
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 40, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  await viewport(390, 844);
  const dismiss = async () => { for (let i = 0; i < 4; i++) { const done = await evaluate(`(() => { const overlay = [...document.querySelectorAll('body *')].find(el => getComputedStyle(el).position === 'fixed' && el.querySelector('button') && /Chiudi|Continua|Ok|Capito/i.test(el.innerText) && el.offsetWidth > 280 && !el.matches('nav, header, aside, [data-mobile-nav]')); const b = overlay && [...overlay.querySelectorAll('button')].find(x => /^(Chiudi|Continua|Ok|Capito)/i.test(x.innerText.trim())); if (b) { b.click(); return true; } return false; })()`); if (!done) break; await pause(300); } };
  for (const page of PAGES) {
    await evaluate(`location.hash = '#${page}'; true`); await pause(1100); await dismiss();
    const row = await evaluate(`(() => { const h = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight); const blocks = [...document.querySelectorAll('.page-wrap section, .page-wrap > div > section, .page-wrap details')].map(el => ({ h: Math.round(el.getBoundingClientRect().height), t: (el.querySelector('h2,h3,summary')?.innerText ?? el.className).slice(0, 36) })).filter(item => item.h > 0).sort((a, b) => b.h - a.h).slice(0, 3); const open = document.querySelectorAll('.page-wrap details[open]').length, closed = document.querySelectorAll('.page-wrap details:not([open])').length; return { page: '${page}', screens: Math.round(h / 844 * 10) / 10, height: h, open, closed, blocks, empty: document.querySelector('.page-wrap')?.innerText.length < 80 }; })()`);
    rows.push(row);
  }
});
rows.sort((a, b) => b.screens - a.screens);
for (const row of rows) console.log(`${row.page.padEnd(13)} ${String(row.screens).padStart(5)} schermi  (aperti ${row.open}, chiusi ${row.closed})  ${row.blocks.map(item => `${item.t}:${item.h}`).join(' | ')}${row.empty ? '  [pagina vuota/non disponibile]' : ''}`);
await writeFile(new URL('../docs/qa/mobile-scroll.json', import.meta.url), JSON.stringify({ measured: new Date().toISOString().slice(0, 10), viewport: '390x844', rows }, null, 1));
const worst = rows.filter(row => row.screens > max);
if (worst.length) { console.error(`Pagine più alte di ${max} schermi: ${worst.map(row => `${row.page} (${row.screens})`).join(', ')}`); process.exit(1); }
