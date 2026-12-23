// The map of the career wizard: the areas of the map are the 20 regions and the 110 units of the ISTAT list the game already has (no copy of the data), and in the browser a comune is found by map, by keyboard, by list and by name, at three widths.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withBrowser } from './lib/browser.mjs';
import { areaBox } from '../src/ui/wizard-map.js';
const map = JSON.parse(await readFile(new URL('../src/data/real/italy-boundaries.json', import.meta.url), 'utf8'));
let passed = 0; const ok = (value, text) => { assert.ok(value, text); passed++; };

await withBrowser(async ({ evaluate, send, viewport, goto, waitFor, pause, errors }) => {
  const read = async expression => JSON.parse(await evaluate(`JSON.stringify(${expression})`));
  const click = async selector => { assert.ok(await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return false; e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); return true; })()`), `Non trovato: ${selector}`); await pause(350); };
  const key = async name => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: name, code: name }); await pause(120); };
  const fill = (selector, value, event = 'input') => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('${event}', { bubbles: true })); return true; })()`);
  const count = () => read(`document.querySelector('.wizard-party-count')?.textContent ?? ''`);
  await goto(); await evaluate(`localStorage.setItem('politicando.settings.v1', '{"language":"it"}'); localStorage.setItem('politicando.onboarding.v1', '{"account":true,"tour":"done","localStart":true}'); true`);
  for (const [width, height] of [[1280, 860], [390, 844], [320, 700]]) {
    await viewport(width, height, width < 700); await goto(); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-menu="nuova"]'))`)); await pause(500);
    await click('[data-menu="nuova"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.wizard-mode-gate'))`));
    await evaluate(`document.querySelector('[data-wizard-mode="sandbox"]').click(); document.querySelector('[data-wizard-begin]')?.click(); true`); await waitFor(() => evaluate(`Boolean(document.querySelector('.career-wizard [name=firstName]'))`));
    await fill('[name=firstName]', 'Anna'); await fill('[name=lastName]', 'Prova'); await fill('[name=birthDate]', '1985-04-12', 'change'); await fill('[name=professionChoice]', 'Insegnante', 'change'); await pause(250);
    await click('.wizard-footer [data-wizard-action="next"]'); await waitFor(() => evaluate(`document.querySelectorAll('.wz-area').length === 20`));
    const at = text => `${width}px: ${text}`;
    ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth`), at('nessuno scorrimento di lato.'));
    ok((await read(`[...document.querySelectorAll('.wz-area')].filter(e => e.tabIndex === 0).length`)) === 1, at('una sola tappa del Tab sulla mappa.'));
    ok((await read(`[...document.querySelector('[data-wizard-region]').options].length`)) === 21, at('la regione si sceglie anche dall’elenco.'));
    if (width === 1280) {
      // every region, drawn from the page: its provinces are the units of the ISTAT list, one by one
      let seen = 0; const codes = new Set();
      for (const region of map.regions) {
        await fill('[data-wizard-region]', region.name, 'change'); await waitFor(() => evaluate(`document.querySelector('[data-wizard-map="regione"] svg')?.getAttribute('aria-label')?.startsWith(${JSON.stringify(region.name)})`));
        const areas = await read(`[...document.querySelectorAll('.wz-area')].map(e => [e.dataset.mapUnit ?? '', e.getAttribute('aria-label')])`);
        const mine = map.provinces.filter(item => item.region === region.code);
        assert.equal(areas.length, mine.length, `${region.name}: tutte le province sulla mappa.`);
        for (const [code, label] of areas) { assert.ok(code, `${region.name}: ${label} corrisponde a un ente dell’elenco ISTAT.`); assert.doesNotMatch(label, /, 0 comuni/, `${label}: i comuni ci sono.`); codes.add(code); seen++; }
        const [x0, y0, x1, y1] = areaBox(region); assert.ok(region.c[0] > x0 && region.c[0] < x1 && region.c[1] > y0 && region.c[1] < y1, `${region.name}: il centro sta nella regione.`);
      }
      ok(codes.size === map.provinces.length && seen === codes.size, `Tutte le ${map.provinces.length} province e città metropolitane corrispondono all’elenco, una volta ciascuna (${codes.size}).`);
      await fill('[data-wizard-region]', '', 'change'); await waitFor(() => evaluate(`document.querySelectorAll('.wz-area').length === 20 && !document.querySelector('.wz-back')`));
    }
    await evaluate(`document.querySelector('.wz-area[tabindex="0"]').focus(); true`); const start = await read('document.activeElement.dataset.mapRegion');
    await key('ArrowUp'); await key('ArrowUp'); const reached = await read('document.activeElement.dataset.mapRegion');
    ok(start === 'Lazio' && reached && reached !== start, at(`le frecce spostano la scelta (${start} → ${reached}).`));
    await key('Enter'); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-wizard-map="regione"]'))`)); await pause(400);
    ok((await read(`document.querySelector('[data-wizard-region]').value`)) === reached, at('Invio sceglie la regione, la stessa dell’elenco.'));
    const all = await count(); await click('.wz-area[data-map-unit]:not([data-map-unit=""])'); const some = await count();
    ok(all !== some && /di \d/.test(some), at(`la provincia filtra i comuni (${all} → ${some}).`));
    ok((await read(`document.querySelectorAll('.wz-area[aria-pressed="true"]').length`)) === 1, at('la provincia scelta è evidenziata.'));
    await click('[data-municipality-code]'); ok(/codice ISTAT/.test(await read(`document.querySelector('.wizard-place-selected')?.textContent ?? ''`)), at('il comune scelto mostra il suo codice ISTAT.'));
    await click('.wz-back'); await waitFor(() => evaluate(`document.querySelectorAll('.wz-area').length === 20 && !document.querySelector('.wz-back')`));
    await fill('[data-wizard-municipality-search]', 'vicopis'); await pause(700);
    ok(/Vicopisano/.test(await read(`document.querySelector('.municipality-option')?.textContent ?? ''`)), at('la ricerca per nome funziona senza scegliere la regione.'));
    await click('.municipality-option'); ok(/Toscana/.test(await read(`document.querySelector('.wizard-place-selected')?.textContent ?? ''`)), at('e il comune trovato si può scegliere.'));
  }
  assert.deepEqual(errors, [], 'Nessun errore nella pagina.');
});
console.log(`Mappa della nuova partita verificata (${passed} controlli): 20 regioni e tutte le province legate all’elenco ISTAT, tastiera, elenco, filtro e ricerca a 1280, 390 e 320 px.`);
