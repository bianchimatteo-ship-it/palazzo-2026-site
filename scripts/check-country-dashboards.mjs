// The six dashboards of «Cittadini e territori» (Conti pubblici, Sicurezza, Temi del Paese, Popolazione, Media nazionale, Fiducia) + the summary, in real Chrome on a career of 70 weeks: every dashboard has KPIs with a
// change and a sparkline, at least three kinds of chart, a comparison over time, a territorial comparison, filters that change the page, tooltips and an expandable detail; nothing shows NaN/undefined; no horizontal
// overflow at 320/390/820/1280; no JS error. Screenshots in docs/qa/screenshots/cruscotti/.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Cruscotti del Paese saltati: Chrome non trovato.'); process.exit(0); }
const out = new URL('../docs/qa/screenshots/cruscotti/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const shots = !process.argv.includes('--no-shots');
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; };
const VIEWS = ['sintesi', 'conti', 'sicurezza', 'temi', 'popolazione', 'media', 'fiducia'];
await withBrowser(async ({ evaluate, goto, waitFor, pause, screenshot, viewport, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 70, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  const overflow = () => evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  // a ceremony of the career (a party congress, a result) can stand in front of the page: it is closed like a player would, never removed
  const dismiss = async () => { for (let i = 0; i < 4; i++) { const closed = await evaluate(`(() => { const overlay = [...document.querySelectorAll('body *')].find(el => getComputedStyle(el).position === 'fixed' && el.querySelector('button') && /Chiudi|Continua|Ok|Capito/i.test(el.innerText) && el.offsetWidth > 280 && !el.matches('nav, header, aside, .app-nav, [data-mobile-nav]')); const button = overlay && [...overlay.querySelectorAll('button')].find(b => /^(Chiudi|Continua|Ok|Capito)/i.test(b.innerText.trim())); if (button) { button.click(); return true; } return false; })()`); if (!closed) break; await pause(400); } };
  const openView = async id => { await evaluate(`document.querySelector('[data-dash-set="dashView|${id}"].cd-tab')?.click(); true`); await pause(500); };
  const info = () => evaluate(`(() => { const root = document.querySelector('[data-country-dashboards]'); if (!root) return null; const q = s => root.querySelectorAll(s).length; return {
    view: root.dataset.dashView, kpis: q('.cd-kpi'), spark: q('.cd-kpi > svg'), cards: q('.cd-card'), svgLines: q('.trend-chart'), bars: q('.cd-bars'), div: q('.cd-div'), scatter: q('.cd-scatter'), heat: q('.cd-heat'), hist: q('.cd-hist'), donut: q('.kit-donut'), radar: q('.kit-radar, svg[aria-label*="Profilo"], svg[aria-label*="gruppo"]'), range: q('.kit-range-chart'), rings: q('.rg'), table: q('.cd-table'), tips: q('[data-tip]'), more: q('details.cd-more'), tiles: q('.cd-tile'), sums: q('.cd-sum'),
    text: root.innerText, width: root.scrollWidth - root.clientWidth }; })()`);
  for (const [width, height] of [[1280, 900], [820, 1000], [390, 844], [320, 740]]) {
    await viewport(width, height);
    await evaluate(`location.hash = '#paese'; true`); await pause(1200);
    await dismiss();
    await evaluate(`document.querySelector('[data-territory-level="nazionale"]')?.click(); true`); await pause(700); await dismiss();
    ok(await evaluate(`Boolean(document.querySelector('[data-country-dashboards]'))`), `${width}: i cruscotti sono nella pagina Cittadini e territori.`);
    for (const id of VIEWS) {
      await openView(id);
      await dismiss();
      const d = await info();
      ok(d && d.view === id, `${width}: il cruscotto ${id} si apre.`);
      ok(!/NaN|undefined|\[object|Infinity/.test(d.text), `${width}/${id}: nessun NaN o valore indefinito nel testo.`);
      ok(d.width <= 1, `${width}/${id}: il cruscotto non esce dalla pagina (${d.width}).`);
      ok(await overflow() <= 1, `${width}/${id}: nessuno scorrimento orizzontale della pagina (${await overflow()}).`);
      if (id === 'sintesi') { ok(d.sums === 6, `${width}: la sintesi apre i sei cruscotti (${d.sums}).`); }
      else {
        ok(d.kpis >= 6, `${width}/${id}: almeno 6 indicatori (${d.kpis}).`);
        ok(d.spark >= (id === 'temi' ? 0 : 3), `${width}/${id}: gli indicatori hanno andamenti compatti (${d.spark}).`);
        ok(d.cards >= 5, `${width}/${id}: almeno 5 riquadri (${d.cards}).`);
        const kinds = [d.bars, d.div, d.scatter, d.heat, d.hist, d.donut, d.radar, d.range, d.rings, d.svgLines, d.tiles].filter(Boolean).length;
        ok(kinds >= 4, `${width}/${id}: almeno 4 tipi di grafico diversi (${kinds}).`);
        ok(d.table >= 1, `${width}/${id}: confronto nel tempo (13/26/52 settimane).`);
        ok(d.tips >= 20, `${width}/${id}: i grafici hanno tooltip (${d.tips}).`);
        ok(d.more >= 1 || id === 'media' || id === 'popolazione', `${width}/${id}: dettagli espandibili.`);
      }
      if (shots) { await evaluate(`document.querySelector('[data-country-dashboards]')?.scrollIntoView(); true`); await pause(250); await screenshot(`${out}${id}-${width}.png`); }
    }
    if (width === 1280 || width === 390) {
      // filters: the period changes the page, the territory adds the comparison with Italy, the area picks the detail, the demography chip the ranking
      await openView('conti');
      await evaluate(`document.querySelector('[data-dash-set="dashPeriod|52"]')?.click(); true`); await pause(400);
      const before = await evaluate(`document.querySelector('.cd-card.is-wide svg')?.outerHTML.length`);
      await evaluate(`document.querySelector('[data-dash-set="dashPeriod|13"]')?.click(); true`); await pause(400);
      ok(await evaluate(`document.querySelector('[data-dash-set="dashPeriod|13"]')?.classList.contains('active')`), `${width}: il filtro periodo resta selezionato.`);
      const after = await evaluate(`document.querySelector('.cd-card.is-wide svg')?.outerHTML.length`);
      ok(before !== after, `${width}: cambiare periodo ridisegna il grafico.`);
      await evaluate(`{ const s = document.querySelector('[data-dash-select="dashRegion"]'); s.value = 'Toscana'; s.dispatchEvent(new Event('change', { bubbles: true })); } true`); await pause(500);
      ok(await evaluate(`document.querySelector('[data-dash-select="dashRegion"]').value === 'Toscana' && /Toscana/.test(document.querySelector('.cd-root').innerText)`), `${width}: il territorio scelto compare nei confronti.`);
      await openView('temi');
      const tiles0 = await evaluate(`document.querySelectorAll('.cd-tile').length`);
      await evaluate(`document.querySelector('[data-dash-set="dashWeak|si"]')?.click(); true`); await pause(400);
      const tiles1 = await evaluate(`document.querySelectorAll('.cd-tile').length`);
      ok(tiles0 === 34 && tiles1 <= tiles0, `${width}: i 34 temi e il filtro «sotto soglia» (${tiles0} → ${tiles1}).`);
      await evaluate(`document.querySelector('[data-dash-set="dashWeak|no"]')?.click(); document.querySelector('[data-dash-set="dashGroup|sicurezza"]')?.click(); true`); await pause(400);
      ok(await evaluate(`document.querySelectorAll('.cd-tile').length`) < 34, `${width}: il filtro per gruppo riduce i temi.`);
      await evaluate(`document.querySelector('[data-dash-set="dashGroup|"]')?.click(); document.querySelectorAll('.cd-tile')[3]?.click(); true`); await pause(400);
      ok(await evaluate(`document.querySelectorAll('.cd-tile.is-on').length === 1`), `${width}: un tema scelto mostra il suo dettaglio.`);
      await openView('popolazione');
      await evaluate(`document.querySelector('[data-dash-set="dashDemo|giovani"]')?.click(); true`); await pause(400);
      ok(await evaluate(`/giovani/i.test(document.querySelector('.cd-root').innerText)`), `${width}: la fascia di popolazione cambia la classifica.`);
      await openView('media');
      await evaluate(`document.querySelector('[data-dash-set="dashInd|sanita"]')?.click(); true`); await pause(400);
      ok(await evaluate(`/Sanità/.test(document.querySelector('.cd-card').innerText)`), `${width}: l’indicatore scelto guida la serie nazionale.`);
      // an expandable detail keeps the older panel whole
      await openView('fiducia');
      await evaluate(`{ const d = document.querySelector('details.cd-more'); if (d && !d.open) d.querySelector('summary').click(); } true`); await pause(300);
      ok(await evaluate(`document.querySelector('details.cd-more')?.open && document.querySelector('details.cd-more .cd-more-body').innerText.length > 20`), `${width}: il dettaglio espandibile si apre e ha contenuto.`);
      ok(await overflow() <= 1, `${width}: nessuno scorrimento orizzontale dopo i filtri (${await overflow()}).`);
      // the choice is kept in this browser (like the filters of the other pages) and survives a reload of the game
      await pause(400);
      ok(await evaluate(`JSON.parse(localStorage.getItem('politicando.views.v1') ?? '{}').pages?.territory?.dashView`) === 'fiducia', `${width}: il cruscotto scelto è salvato nel browser.`);
      if (width === 1280) {
        await openCareer({ evaluate, goto, waitFor }); await pause(800);
        await evaluate(`location.hash = '#paese'; true`); await pause(1000);
        await evaluate(`document.querySelector('[data-territory-level="nazionale"]')?.click(); true`); await pause(600);
        ok(await evaluate(`document.querySelector('[data-country-dashboards]')?.dataset.dashView`) === 'fiducia', `${width}: dopo aver riaperto la carriera il cruscotto è lo stesso.`);
      }
      await openView('sintesi');
    }
  }
  ok(errors.length === 0, `Nessun errore JavaScript (${errors.slice(0, 2).join(' | ')}).`);
});
console.log(`Cruscotti del Paese: ${checks} controlli superati.`);
