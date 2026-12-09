// English interface of the evolution (families of play, regime page and its decisions, scenes to watch again, Director studio texts) in Chrome: every text a person can read is checked with the
// independent detector (it does not rely on the phrase book): nothing may be left in Italian. A language is declared complete only when this passes; fr/es/ru stay unavailable (see docs).
import assert from 'node:assert/strict';
import { withBrowser, createCareerInPage, openCareer, chromeAvailable } from './lib/browser.mjs';
import { COLLECT } from './lib/i18n-tour.mjs';
import { createIndependentDetector } from './lib/i18n-independent.mjs';

if (!chromeAvailable) { console.log('i18n dell’evoluzione saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
const detector = createIndependentDetector();
const left = new Map(); let analysed = 0;
const scan = (screen, texts) => { for (const text of texts) { analysed++; const reason = detector.reasonOf(text); if (reason) left.set(text, `${screen}: ${reason}`); } };
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, version }) => {
  await viewport(1280, 900, false);
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'en' })); localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })); true`);
  await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu]"))')); await pause(900);
  await evaluate(`document.querySelector('[data-menu="nuova"]:not([disabled])').click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".wizard-mode-gate"))')); await pause(400);
  scan('gate', await evaluate(COLLECT));
  for (const scenario of ['monarchia-costituzionale', 'monarchia-assoluta', 'dittatura', 'regime-autoritario', 'crisi-di-regime']) {
    await createCareerInPage({ evaluate, version }, { weeks: 3, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario } });
    await openCareer({ evaluate, goto, waitFor: wait });
    for (const kind of ['successione', 'referendum', 'costituzione', 'stretta', 'elezioni', 'protesta', 'golpe', 'transizione', 'riordino']) {
      await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); const week = s.game.week.index; const save = JSON.parse(store.exportSave()); save.regime = { ...save.regime, week, pending: { kind: ${JSON.stringify(kind)}, week }, coup: { stage: 'plotting', week, support: 44, leader: 'Generale Rossi' }, lastScene: { kind: 'colpo-di-stato', date: save.clock.currentDate, title: 'Colpo di Stato di palazzo', head: 'Carlo Alberto' } }; store.loadGame(JSON.stringify(save)); store.navigate('regime'); return true; })()`);
      await wait(() => evaluate('Boolean(document.querySelector(".rg-page"))'), 15000); await pause(250);
      scan(`regime/${scenario}/${kind}`, await evaluate(COLLECT));
    }
  }
  // the civic layer: classic career, every decision kind and every group stance, both pages
  await createCareerInPage({ evaluate, version }, { weeks: 12 });
  await openCareer({ evaluate, goto, waitFor: wait });
  for (const [kind, group] of [['sciopero', 'sindacati'], ['sciopero', 'imprese'], ['sciopero', 'pensionati'], ['inchiesta'], ['fuga'], ['riformaPa'], ['assemblea'], [null]]) {
    await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const save = JSON.parse(store.exportSave()); const week = save.game.week.index; save.civic.pending = ${JSON.stringify(kind)} ? { kind: ${JSON.stringify(kind)}, week, group: ${JSON.stringify(group ?? null)} } : null; if (${JSON.stringify(group ?? null)}) save.civic.groups[${JSON.stringify(group ?? 'sindacati')}].stance = -40; store.loadGame(JSON.stringify(save), 'x', { exact: true }); store.navigate('societa'); return true; })()`);
    await wait(() => evaluate('Boolean(document.querySelector(".cv-room .cv-groups"))'), 15000); await pause(250);
    scan(`societa/${kind}/${group ?? ''}`, await evaluate(COLLECT));
  }
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); store.navigate('cruscotto'); return true; })()`);
  await wait(() => evaluate('Boolean(document.querySelector(".cv-ticker"))'), 15000); await pause(250);
  scan('cruscotto', await evaluate(COLLECT));
  for (const kind of ['incoronazione', 'successione', 'discorso', 'colpo-di-stato', 'ripristino', 'transizione', 'proteste', 'cerimonia']) {
    await evaluate(`(async () => { const d = globalThis.__politicandoDirector; const { sequenceForRegimeScene } = await import('/src/core/director.js?v=${version}'); d.open(sequenceForRegimeScene({ kind: ${JSON.stringify(kind)}, date: '2030-01-01', title: 'Scena' }, { head: 'Carlo Alberto' }), { studio: false, autoplay: false }); return true; })()`);
    await wait(() => evaluate('Boolean(document.querySelector(".dir-host .st-svg"))'), 8000); await pause(200);
    scan(`player/${kind}`, await evaluate(COLLECT));
    await evaluate(`document.querySelector('[data-dir-close]').click(); true`);
  }
});
console.log(`Testi analizzati: ${analysed}; testi rimasti in italiano: ${left.size}`);
for (const [text, why] of left) console.log(`  - ${text.slice(0, 140)}  [${why}]`);
assert.equal(left.size, 0, 'Resta testo italiano nell’interfaccia inglese dell’evoluzione');
console.log('Interfaccia inglese dell’evoluzione verificata: nessun testo italiano residuo.');
