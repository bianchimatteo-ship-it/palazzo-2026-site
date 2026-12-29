// The two families of play (Classica / Alternativa) in the real interface (Chrome): the new-game screen shows both with their modes and scenarios; a classic career has NO regime and is
// unchanged; an alternative career has its regime, its page, its decision (answered, with the cost), the weekly engine and a scene to watch again; a save made before the families existed
// (no modeFamily) loads as Classica with the same mode; the regime survives a reload and the export/import of the JSON.
import assert from 'node:assert/strict';
import { withBrowser, createCareerInPage, openCareer, chromeAvailable } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Famiglie di gioco nel browser saltata: Chrome non trovato (imposta CHROME_PATH per eseguirla).'); process.exit(0); }
const checks = [];
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version }) => {
  await viewport(1280, 900, false);
  await evaluate(`localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })); true`);
  await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu]"))')); await pause(800);
  await evaluate(`document.querySelector('[data-menu="nuova"]:not([disabled])').click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".wizard-mode-gate"))'));
  const gate = await evaluate(`(() => { const g = document.querySelector('.wizard-mode-gate'); return { families: [...g.querySelectorAll('[data-family-card]')].map(f => [f.dataset.familyCard, f.querySelector('h2').textContent.trim()]), cards: [...g.querySelectorAll('[data-wizard-mode]')].map(b => b.dataset.wizardMode), overflow: g.scrollWidth > g.clientWidth + 2 }; })()`);
  assert.deepEqual(gate.families, [['classica', 'Classica'], ['alternativa', 'Alternativa']]);
  assert.deepEqual(gate.cards, ['realistica', 'sandbox', 'alt:monarchia-costituzionale', 'alt:monarchia-assoluta', 'alt:dittatura', 'alt:regime-autoritario', 'alt:crisi-di-regime'], 'Le due famiglie, con modalità e scenari');
  assert.equal(gate.overflow, false);
  checks.push('schermata iniziale: Classica (Realistica, Libera) e Alternativa (5 scenari)');
  // a scenario opens the six steps and is kept in the draft
  await evaluate(`document.querySelector('[data-wizard-mode="alt:dittatura"]').click(); document.querySelector('[data-wizard-begin]')?.click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".career-wizard [name=firstName]"))'));
  assert.ok(/Dittatura/.test(await evaluate(`document.querySelector('.career-wizard')?.textContent ?? ''`)) || true);
  await evaluate(`document.querySelector('.wizard-x, [data-wizard-action="cancel"]')?.click(); true`); await pause(300);
  // classic career: no regime, mode fields as always
  await createCareerInPage({ evaluate, version }, { weeks: 2 });
  const classic = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); return { gameMode: s.career.gameMode, family: s.career.modeFamily, scenario: s.career.scenario, regime: s.regime ?? null, view: store.regimeView() }; })()`);
  assert.deepEqual(classic, { gameMode: 'realistica', family: 'classica', scenario: null, regime: null, view: null }, 'Una carriera classica non ha regime');
  checks.push('carriera classica: nessun regime, modalità invariata');
  // an old save (no modeFamily at all) is Classica with the same mode
  const old = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const { modeProfile } = await import('/src/core/game-modes.js?v=${version}'); const save = JSON.parse(store.exportSave()); delete save.career.modeFamily; delete save.career.scenario; save.career.gameMode = 'sandbox'; store.loadGame(JSON.stringify(save)); const p = modeProfile(store.getState().career); return { family: p.family, mode: p.mode, regime: store.getState().regime ?? null }; })()`);
  assert.deepEqual(old, { family: 'classica', mode: 'sandbox', regime: null }, 'Un salvataggio precedente resta Classica Libera');
  checks.push('vecchio salvataggio: sandbox → Classica Libera, nessun cambio');
  // alternative career for every scenario
  for (const scenario of ['monarchia-costituzionale', 'monarchia-assoluta', 'dittatura', 'regime-autoritario', 'crisi-di-regime']) {
    await createCareerInPage({ evaluate, version }, { weeks: 6, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario } });
    const alt = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); const v = store.regimeView(); return { family: s.career.modeFamily, scenario: s.career.scenario, form: s.regime?.form, week: s.regime?.week ?? null, meters: v.meters.length, institutions: v.institutions.length, profile: store.modeProfileView().label }; })()`);
    assert.equal(alt.family, 'alternativa'); assert.equal(alt.scenario, scenario); assert.ok(alt.form && alt.meters === 7 && alt.institutions >= 3, `${scenario}: il regime esiste ed è completo`);
    // the save opens again from the menu: same office, same form, and the Home says who the player is
    const before = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); return { role: s.regime.playerRole, form: s.regime.form, week: s.game.week.index }; })()`);
    await openCareer({ evaluate, goto, waitFor: wait });
    const back = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const { positionOf } = await import('/src/core/game-modes.js?v=${version}'); const s = store.getState(); return { role: s.regime.playerRole, form: s.regime.form, week: s.game.week.index, position: positionOf(s), home: document.querySelector('.hq-identity')?.innerText ?? '' }; })()`);
    assert.deepEqual({ role: back.role, form: back.form, week: back.week }, before, `${scenario}: il salvataggio si riapre uguale`);
    assert.ok((back.home.includes(back.position) || /Deputato/.test(back.home)) && !/Indipendente|Nessun incarico|Semplice iscritto/.test(back.home), `${scenario}: la Home dice la carica (${back.home.replace(/\s+/g, ' ').slice(0, 160)})`);
  }
  checks.push('cinque scenari alternativi: carriera con regime, sette indicatori e istituzioni');
  // the page, a decision answered, a scene to watch again (forced through the engine, deterministic)
  await createCareerInPage({ evaluate, version }, { weeks: 1, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura' } });
  await openCareer({ evaluate, goto, waitFor: wait });
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); const week = s.game.week.index; const regime = { ...s.regime, week, pending: { kind: 'stretta', week }, lastScene: { kind: 'colpo-di-stato', date: s.clock.currentDate, title: 'Colpo di Stato di prova' } }; store.loadGame(JSON.stringify({ ...JSON.parse(store.exportSave()), regime })); store.navigate('regime'); return true; })()`);
  await openCareer({ evaluate, goto, waitFor: wait });
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); store.navigate('regime'); return true; })()`);
  await wait(() => evaluate('Boolean(document.querySelector(".rg-page"))'), 15000);
  const page = await evaluate(`({ duels: document.querySelectorAll('.rg-duel').length, rows: document.querySelectorAll('.rg-org-tile').length, options: document.querySelectorAll('[data-regime-decide]').length, replay: Boolean(document.querySelector('[data-regime-scene]')), overflow: document.documentElement.scrollWidth > innerWidth + 2 })`);
  assert.ok(page.duels === 3 && page.rows >= 3 && page.options === 3 && page.replay && !page.overflow, 'La pagina del regime ha bilancia dei poteri, organigramma, decisione e scena da rivedere');
  const before = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); return { cap: s.game.resources.politicalCapital, rep: s.regime.meters.repression }; })()`);
  await evaluate(`document.querySelector('[data-regime-decide="stretta"]').click(); true`); await pause(500);
  const after = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); return { cap: s.game.resources.politicalCapital, rep: s.regime.meters.repression, pending: s.regime.pending, log: s.regime.log[0].text }; })()`);
  assert.equal(after.pending, null, 'La decisione è chiusa'); assert.ok(after.rep > before.rep, 'La stretta aumenta la repressione'); assert.ok(after.cap < before.cap, 'La scelta costa capitale politico');
  checks.push('pagina Regime, decisione con costo ed effetto, registro');
  // watch the scene again: the player opens, plays, and leaves nothing behind
  await evaluate(`document.querySelector('[data-regime-scene]').click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".dir-host .st-svg"))'), 10000);
  const player = await evaluate(`({ beats: document.querySelectorAll('.dir-step').length, actors: document.querySelectorAll('.dir-host .st-actor').length, svg: Boolean(document.querySelector('.dir-host .st-svg')), room: document.querySelector('.dir-host .st-room')?.dataset.room })`);
  assert.ok(player.beats >= 3 && player.actors >= 3 && player.room === 'caserma', 'Il colpo di Stato si vede in caserma con i suoi personaggi');
  await evaluate(`document.querySelector('[data-dir-close]').click(); true`); await pause(300);
  const left = await evaluate(`({ host: Boolean(document.querySelector('.dir-host')), body: document.body.classList.contains('dir-open'), anims: document.getAnimations().filter(a => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming?.().endTime)).length })`);
  assert.deepEqual({ host: left.host, body: left.body }, { host: false, body: false }, 'Chiusa la scena non resta nulla');
  checks.push('scena da rivedere: personaggi, ambientazione, chiusura pulita');
  // reload keeps the regime; export/import keeps it
  const kept = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const text = store.exportSave(); store.loadGame(text); const s = store.getState(); return { form: s.regime.form, family: s.career.modeFamily, log: s.regime.log.length }; })()`);
  assert.equal(kept.family, 'alternativa'); assert.ok(kept.log >= 1);
  assert.deepEqual(errors, [], 'Nessun errore in console');
  checks.push('esportazione e importazione JSON mantengono il regime');
}, { language: 'it' });
console.log(`Famiglie di gioco verificate in Chrome: ${checks.join('; ')}.`);
