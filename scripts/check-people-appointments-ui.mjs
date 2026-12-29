// Persone e liste · incarichi: ogni incarico è una scheda a tutta larghezza (nessuna tabella stretta, nessuna sovrapposizione), il selettore a tendina cambia il candidato mostrato
// (compatibilità, motivi, costo), «Nomina» assegna davvero il titolare scelto, «Sostituisci» lo cambia, «Lascia vacante» lo toglie. Chrome a 1600 e 390 px.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Incarichi: Chrome non trovato, controllo saltato.'); process.exit(0); }
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 20, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  for (const [w, h] of [[1600, 1000], [390, 844]]) {
    await viewport(w, h); await evaluate(`location.hash = '#persone'; true`); await pause(1200); await evaluate(`document.querySelector('[data-section-tab="persone"][data-section-tab-value="incarichi"]')?.click(); true`); await pause(600); await evaluate(`document.querySelectorAll('.ro-choose').forEach(d => { d.open = true; }); true`); await pause(200);
    for (let i = 0; i < 4; i++) { await evaluate(`[...document.querySelectorAll('button')].find(b => /^(Chiudi|Continua)$/.test(b.innerText.trim()))?.click(); true`); await pause(250); }
    const info = await evaluate(`(() => { const slots = [...document.querySelectorAll('.pp-slot')]; const W = document.documentElement.clientWidth; return { slots: slots.length, tables: document.querySelectorAll('.pp-positions table').length, selects: document.querySelectorAll('[data-appoint-select]').length, wide: slots.filter(s => s.getBoundingClientRect().right > W + 1).length, over: document.documentElement.scrollWidth - W, overlap: slots.some((s, i) => slots.slice(0, i).some(o => { const a = s.getBoundingClientRect(), b = o.getBoundingClientRect(); return a.top < b.bottom - 1 && b.top < a.bottom - 1 && a.left < b.right - 1 && b.left < a.right - 1; })) }; })()`);
    ok(info.slots >= 6 && info.selects === info.slots, `${w}: una scheda con selettore per ogni incarico (${info.slots}/${info.selects}).`);
    ok(info.tables === 0, `${w}: nessuna tabella di confronto stretta.`);
    ok(info.wide === 0 && info.over <= 1 && !info.overlap, `${w}: le schede stanno nella pagina e non si sovrappongono.`);
  }
  await viewport(1600, 1000);
  // every appointment asks for a confirmation first, with cost and effects (REV4)
  const agree = async () => { await waitFor(() => evaluate(`Boolean(document.querySelector('.confirm-dialog [data-confirm="ok"]'))`)); await evaluate(`document.querySelector('.confirm-dialog [data-confirm="ok"]').click(); true`); await pause(900); };
  const state = () => evaluate(`(() => { const s = document.querySelector('.pp-slot'); return { id: s.dataset.position, holder: s.querySelector('.pp-now strong')?.innerText, sel: s.querySelector('[data-appoint-select]')?.value, options: [...s.querySelectorAll('[data-appoint-select] option')].map(o => o.value), shown: [...s.querySelectorAll('.pp-cand:not([hidden])')].map(x => x.dataset.cand) }; })()`);
  let a = await state();
  ok(a.holder === 'Vacante' && a.shown.length === 1 && a.shown[0] === `${a.id}|${a.sel}`, 'incarico vacante: un solo candidato in evidenza, quello del selettore.');
  const second = a.options[1];
  await evaluate(`(() => { const s = document.querySelector('.pp-slot [data-appoint-select]'); s.value = ${JSON.stringify(second)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  a = await state();
  ok(a.shown.length === 1 && a.shown[0] === `${a.id}|${second}`, 'il selettore cambia il candidato mostrato.');
  const name = await evaluate(`document.querySelector('.pp-slot .pp-cand:not([hidden]) strong')?.innerText`);
  await evaluate(`document.querySelector('.pp-slot [data-appoint-from]').click(); true`); await agree();
  a = await state();
  ok(a.holder === name, `«Nomina» assegna il titolare scelto (${name} → ${a.holder}).`);
  ok(await evaluate(`Boolean(document.querySelector('.pp-slot [data-appoint-from]')?.innerText.includes('Sostituisci')) && Boolean(document.querySelector('.pp-slot [data-appoint="' + document.querySelector('.pp-slot').dataset.position + '|"]'))`), 'con un titolare compaiono «Sostituisci» e «Lascia vacante».');
  await evaluate(`document.querySelector('.pp-slot [data-appoint$="|"]').click(); true`); await agree();
  a = await state();
  ok(a.holder === 'Vacante', '«Lascia vacante» toglie il titolare.');
  ok(!errors.length, `nessun errore JS (${errors[0] ?? ''}).`);
});
console.log(`Incarichi (interfaccia) verificati: ${n} controlli superati.`);
