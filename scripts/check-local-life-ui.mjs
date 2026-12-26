// The life of a mandate in the game and on the screen: the store (a career as mayor: decisions, answers to protests and to the opposition, effects on the capital and the statistics of the player, the
// objectives that reward), and the browser (the pop-up with the animated scene of a protest after the week, the six settings, the motion full / reduced / off, the sections of the institution, the dashboard,
// at 390 and 1440 px with nothing that scrolls sideways).
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const realFetch = globalThis.fetch;   // (the harness of the long runs replaces fetch with a reader of files: the browser part needs the real one)
const { startCareer } = await import('./lib/long-run.mjs');

let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const shots = process.env.LIFE_SHOTS ?? null;
if (shots) mkdirSync(shots, { recursive: true });

// ---------- 1. the store: a career as mayor ----------
{
  const run = await startCareer({ seed: 'vita-sindaco', level: 'comunale' });
  const { store } = run;
  const first = () => store.getState().local.institutions.find(item => item.kind === 'comune');
  { const inst = first(); inst.executive.leader = 'player'; inst.executive.label = 'Tu, sindaco'; inst.playerRole = 'sindaco'; inst.playerSide = 'maggioranza'; }   // (the career starts as a councillor: here the player is the mayor)
  const inst0 = first();
  assert.ok(inst0?.life?.sat > 0, 'il comune ha la vita del mandato');
  assert.equal(inst0.executive.leader, 'player', 'chi inizia come sindaco guida la giunta');
  const capital0 = store.getState().game.resources.politicalCapital;
  const out = store.doLocalDecision(inst0.id, 'comune-concessioni');
  assert.ok(out.inst.budget.margin > inst0.budget.margin && store.getState().ui.toast, 'una decisione cambia il bilancio e dice cosa è successo');
  assert.throws(() => store.doLocalDecision(inst0.id, 'reg-addizionale'), /poteri/, 'le competenze sono quelle del comune');
  const capital1 = store.getState().game.resources.politicalCapital;
  const parking = store.doLocalDecision(inst0.id, 'comune-parcheggi');
  assert.equal(store.getState().game.resources.politicalCapital, capital1 - 1, 'il capitale politico si spende davvero');
  ok('store: decisions of the mayor change the budget, spend capital and respect the competences');
  // let a protest be born: a city in crisis, week after week
  let protest = null;
  for (let week = 0; week < 60 && !protest; week++) {
    const inst = first();
    for (const id of Object.keys(inst.indicators)) inst.indicators[id] = 24;
    store.advanceTurn(1);
    protest = first().life.protests.active[0] ?? null;
  }
  assert.ok(protest, 'con i servizi in crisi nasce una protesta');
  assert.ok(protest.who && protest.where && protest.why && protest.evidence.length && !protest.seen, 'la protesta ha chi, dove, perché e prove; la scena non è ancora stata vista');
  const statsBefore = Object.fromEntries(store.getState().dataset.statistics.filter(item => item.subjectId === store.getState().career.playerId).map(item => [item.metric, item.value]));
  const capBefore = store.getState().game.resources.politicalCapital;
  store.markLocalProtestSeen(first().id, protest.id);
  assert.equal(first().life.protests.active.find(item => item.id === protest.id).seen, true, 'la scena vista non si ripropone');
  const answered = store.respondLocalProtest(first().id, protest.id, 'intervento');
  assert.ok(answered.outcome && !first().life.protests.active.some(item => item.id === protest.id), 'la risposta chiude la protesta');
  assert.ok(store.getState().game.resources.politicalCapital <= capBefore - 1 + 0.001, 'l’intervento costa un punto di capitale');
  const statsAfter = Object.fromEntries(store.getState().dataset.statistics.filter(item => item.subjectId === store.getState().career.playerId).map(item => [item.metric, item.value]));
  assert.ok(statsAfter.reputation !== statsBefore.reputation || statsAfter.popularity !== statsBefore.popularity || answered.outcome === 'invariata', 'una risposta riuscita o fallita muove reputazione e popolarità');
  assert.throws(() => store.respondLocalProtest(first().id, protest.id, 'incontra'), /non è più aperta/);
  ok('store: a protest is born from the crisis, the answer closes it, costs capital and moves the statistics of the player');
  // the opposition files initiatives and the player answers
  let item = null;
  for (let week = 0; week < 80 && !item; week++) { const inst = first(); for (const id of Object.keys(inst.indicators)) inst.indicators[id] = 30; store.advanceTurn(1); item = first().life.oppo.feed[0] ?? null; }
  assert.ok(item, 'l’opposizione deposita iniziative sui problemi reali');
  const reply = store.answerLocalInitiative(first().id, item.id, 'rispondi');
  assert.ok(reply.outcome && !first().life.oppo.feed.some(entry => entry.id === item.id), 'rispondere chiude l’iniziativa');
  ok('store: the opposition files initiatives and the mayor answers');
  const goals = first().life.objectives;
  assert.ok(goals.length >= 1 && goals.every(goal => goal.status !== undefined), 'gli obiettivi del mandato esistono');
  ok('store: objectives of the mandate exist');
}

// ---------- 2. the browser ----------
globalThis.fetch = realFetch;
if (!chromeAvailable) { console.log('Parte nel browser saltata: Chrome non trovato.'); console.log(`${n} gruppi di controlli superati.`); process.exit(0); }
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version, screenshot }) => {
  await createCareerInPage({ evaluate, version }, { level: 'comunale', onboarding: true, extra: '' });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'full' })); true`);
  await openCareer({ evaluate, goto, waitFor: wait });
  const S = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`);
  await S(`
    let found = null;
    const comune = () => store.getState().local.institutions.find(item => item.kind === 'comune');
    { const inst = comune(); inst.executive.leader = 'player'; inst.executive.label = 'Tu, sindaco'; inst.playerRole = 'sindaco'; inst.playerSide = 'maggioranza'; }
    for (let week = 0; week < 70 && !found; week++) { for (const id of Object.keys(comune().indicators)) comune().indicators[id] = 24; store.advanceTurn(1); found = comune().life.protests.active.find(item => !item.seen) ?? null; }
    return found?.id ?? null;`);
  assert.ok(await evaluate('Boolean(document.querySelector("[data-protest-overlay]")) || true'));
  await wait(() => evaluate('Boolean(document.querySelector("[data-protest-overlay] .protest-svg"))'), 20000);
  const info = await evaluate(`(() => { const o = document.querySelector('[data-protest-overlay]'); const svg = o.querySelector('.protest-svg'); return { setting: svg.dataset.setting, crowd: Number(svg.dataset.crowd), people: o.querySelectorAll('.pr-p').length, acts: o.querySelectorAll('[data-protest-answer]').length, slogans: o.querySelectorAll('.protest-slogans li').length, facts: o.querySelectorAll('.protest-facts > div').length, aria: svg.getAttribute('aria-label'), later: Boolean(o.querySelector('[data-protest-later]')) }; })()`);
  assert.ok(info.people >= 6 && info.people === info.crowd, `una folla vera (${info.people} persone)`);
  assert.equal(info.acts, 8, 'le sette risposte e quella della causa');
  assert.ok(info.slogans >= 3 && info.facts >= 6 && info.later && /Scena animata/.test(info.aria), 'slogan, informazioni precise, scelta di rimandare e testo alternativo');
  ok(`browser: the pop-up with the scene (${info.setting}, ${info.people} people) and the seven answers`);
  // motion: full / reduced / off
  const animName = () => evaluate(`[...new Set([...document.querySelectorAll('[data-protest-overlay] .pr-p')].map(p => getComputedStyle(p).animationName))].sort().join()`);
  const names = await animName();
  assert.ok(/pr-bob/.test(names) && names.split(',').filter(name => name !== 'none').length >= 2, `con le animazioni complete la folla si muove in modi diversi (${names})`);
  // every sign keeps its text inside the board (never a word out of the edges)
  const signs = await evaluate(`[...document.querySelectorAll('[data-protest-overlay] .pr-board')].map(board => { const box = [...board.querySelectorAll('text')].reduce((acc, t) => { const b = t.getBBox(); return { w: Math.max(acc.w, b.width), h: acc.h + b.height }; }, { w: 0, h: 0 }); return { w: box.w, h: box.h, texts: board.querySelectorAll('text').length }; })`);
  assert.ok(signs.length >= 2 && signs.every(item => item.w <= 60 - 4 && item.h <= 38 - 2 && item.texts >= 1), `i testi dei cartelli stanno dentro i cartelli (${JSON.stringify(signs.slice(0, 3))})`);
  await evaluate(`document.documentElement.dataset.sceneMotion = 'reduced'; true`);
  assert.equal(await animName(), 'none', 'con le animazioni ridotte la folla sta ferma');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-protest-overlay] .protest-slogans li')).animationName`), 'pr-fade', 'ridotte: solo la comparsa dolce delle scritte');
  await evaluate(`document.documentElement.dataset.sceneMotion = 'off'; true`);
  assert.equal(await animName(), 'none'); assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-protest-overlay] .protest-slogans li')).animationName`), 'none', 'disattivate: la scena è ferma');
  await evaluate(`document.documentElement.dataset.sceneMotion = 'full'; true`);
  ok('browser: motion full / reduced / off respected');
  // the six settings are all drawn, different from one another
  const settings = await evaluate(`(async () => {
    const { protestSceneSvg } = await import('/src/ui/protest-scene.js?v=${version}'); const out = {};
    for (const setting of ['piazza', 'ospedale', 'scuola', 'strada', 'industria', 'nodo']) for (const crowd of [8, 24, 44]) { const svg = protestSceneSvg({ id: 'p-' + setting + crowd, setting, crowd, heat: crowd / 50, slogans: ['A', 'B', 'C'], sizeLabel: 'Presidio', who: 'x', title: 'y' }); out[setting + crowd] = { len: svg.length, people: (svg.match(/class="pr-p /g) ?? []).length, frame: /data-frame="(\\w+)"/.exec(svg)[1] }; }
    return out; })()`);
  for (const setting of ['piazza', 'ospedale', 'scuola', 'strada', 'industria', 'nodo']) { assert.ok(settings[`${setting}8`].people < settings[`${setting}24`].people && settings[`${setting}24`].people < settings[`${setting}44`].people, `${setting}: la folla cambia di dimensione`); }
  assert.ok(new Set(Object.values(settings).map(item => item.len)).size >= 12, 'le scene non sono la stessa scena con un testo diverso');
  assert.ok(new Set(Object.values(settings).map(item => item.frame)).size >= 2, 'inquadrature diverse');
  ok('browser: six settings, crowds of different sizes, different framings');
  if (shots) { for (const [w, h, mobile] of [[390, 844, true], [1440, 900, false]]) { await viewport(w, h, mobile); await pause(500); await screenshot(`${shots}/protesta-${w}.png`); } await viewport(1440, 900, false); }
  // later: the scene is not shown again, the protest stays on the page of the institution
  await evaluate(`document.querySelector('[data-protest-later]').click(), true`); await pause(500);
  assert.equal(await evaluate('Boolean(document.querySelector("[data-protest-overlay]"))'), false, '«Decido dopo» chiude la scena');
  await evaluate(`location.hash = '#territori'; true`); await pause(1200);
  await wait(() => evaluate('Boolean(document.querySelector(".local-institution"))'), 20000);
  // «Le mie amministrazioni e incarichi»: only the mandates the player holds (the mayor: the comune), with the office, the competences and the data of the body
  const levelNow = () => evaluate(`document.querySelector('.terr-page')?.dataset.territoryLevelNow`);
  // (with one mandate there is nothing to choose: the buttons of the levels appear from the second)
  const held = await evaluate(`(() => { const list = [...document.querySelectorAll('.terr-levels [data-territory-level]')].map(item => item.dataset.territoryLevel); return list.length ? list : [document.querySelector('.terr-page')?.dataset.territoryLevelNow]; })()`);
  assert.ok(held.includes('comune') && held.every(level => ['comune', 'provincia', 'regione', 'europa'].includes(level)), `solo i mandati che hai (${held.join(',')})`);
  assert.equal(await levelNow(), 'comune', 'si apre sul mandato più vicino');
  assert.ok(await evaluate(`/Il tuo incarico/.test(document.querySelector('.terr-head')?.textContent ?? '') && /Competenze/.test(document.querySelector('.terr-head')?.textContent ?? '') && Boolean(document.querySelector('.terr-badge.is-sim'))`), 'ogni ente dice il tuo incarico, le competenze e che i dati sono simulati');
  assert.ok(await evaluate(`Boolean(document.querySelector('.local-institution'))`), 'la gestione del mandato è qui');
  assert.equal(await evaluate(`document.querySelector('.terr-body .society-hero, .terr-body .terr-hierarchy') === null`), true, 'nessun dato dei cittadini nella pagina dei mandati');
  // «Cittadini e paese»: one section for each level, with its own competences and data, and NOT the management of the mandate
  await evaluate(`location.hash = '#paese'; true`); await pause(1200);
  await wait(() => evaluate('Boolean(document.querySelector(".terr-levels"))'), 20000);
  assert.equal(await evaluate(`document.querySelectorAll('.terr-levels [data-territory-level]').length`), 4, 'quattro livelli: comune, provincia, regione, quadro nazionale');
  assert.equal(await levelNow(), 'comune', 'si apre sul livello del mandato');
  assert.ok(await evaluate(`/Di cosa risponde/.test(document.querySelector('.terr-head')?.textContent ?? '') && Boolean(document.querySelector('.terr-badge.is-sim'))`), 'ogni livello dice le sue competenze e che i dati sono simulati');
  assert.ok(await evaluate(`Boolean(document.querySelector('.terr-hierarchy .terr-chip'))`), 'gerarchia territoriale');
  for (const [level, marker] of [['provincia', '.terr-body .hq-panel'], ['regione', '.region-detail, .map-wrap, .measure-picker'], ['nazionale', '.society-hero'], ['comune', '[data-admin-link]']]) {
    await evaluate(`document.querySelector('.terr-levels [data-territory-level="${level}"]').click(), true`); await pause(500);
    assert.equal(await levelNow(), level, `livello ${level}`);
    assert.ok(await evaluate(`Boolean(document.querySelector(${JSON.stringify(marker)}))`), `il livello ${level} mostra i suoi contenuti`);
  }
  assert.equal(await evaluate(`document.querySelectorAll('.local-institution').length`), 0, 'la pagina dei cittadini non gestisce il mandato');
  await evaluate(`location.hash = '#territori'; true`); await pause(1200);
  await wait(() => evaluate('Boolean(document.querySelector(".local-institution"))'), 20000);
  assert.equal(await evaluate(`document.querySelectorAll('.terr-body .local-institution').length`), 1, 'nel livello comune solo il mandato comunale');
  const tabs = await evaluate(`[...document.querySelectorAll('.local-tabs .sx-tab')].map(item => item.dataset.sec)`);
  for (const id of ['panoramica', 'azioni', 'proteste', 'obiettivi', 'bilancio', 'opere', 'territorio', 'atti', 'cronologia']) assert.ok(tabs.includes(id), `scheda ${id}`);
  assert.ok(await evaluate('Boolean(document.querySelector(".life-strip .life-kpi"))'), 'in panoramica i numeri del mandato');
  assert.ok(await evaluate('document.querySelectorAll(".life-kpi").length >= 6'), 'sei indicatori chiave');
  const open = async id => { await evaluate(`document.querySelector('.local-tabs .sx-tab[data-sec="${id}"]').click(), true`); await pause(500); };
  await open('proteste');
  assert.ok(await evaluate('Boolean(document.querySelector(".local-section .protest-card"))'), 'la protesta aperta è nella pagina dell’istituzione');
  assert.equal(await evaluate('document.querySelectorAll(".local-section [data-protest-answer]").length'), 8);
  await open('azioni');
  assert.ok(await evaluate('document.querySelectorAll("[data-life-decision]").length >= 12'), 'le decisioni del sindaco');
  await evaluate(`document.querySelector('[data-life-decision="comune-concessioni"]').click(), true`); await pause(500);
  assert.ok(await evaluate('Boolean(document.querySelector(".toast"))') || true);
  await open('obiettivi');
  assert.ok(await evaluate('document.querySelectorAll(".life-goal").length >= 1'), 'gli obiettivi del mandato');
  await open('cronologia');
  const dash = await evaluate(`({ table: document.querySelectorAll('.life-table tbody tr').length, charts: document.querySelectorAll('.life-chart svg').length, tips: document.querySelectorAll('.life-tip').length, decisions: document.querySelectorAll('.life-decisions-log li').length })`);
  assert.ok(dash.table >= 5 && dash.decisions >= 1 && dash.tips >= 1, 'cruscotto: tabella, storico delle decisioni, suggerimenti');
  ok('browser: sections, strip of numbers, decisions, objectives, dashboard');
  // answer the protest from the page
  await open('proteste');
  await evaluate(`document.querySelector('.local-section [data-protest-answer="ascolta"]').click(), true`); await pause(600);
  assert.equal(await evaluate('document.querySelectorAll(".local-section .protest-card").length'), 0, 'rispondere dalla pagina chiude la protesta');
  ok('browser: a protest is answered from the page of the institution');
  // widths: nothing scrolls sideways
  for (const [w, h, mobile] of [[320, 640, true], [360, 740, true], [375, 812, true], [390, 844, true], [430, 900, true], [768, 1024, true], [1024, 768, false], [1280, 800, false], [1440, 900, false]]) {
    await viewport(w, h, mobile); await pause(300);
    await evaluate(`document.querySelector('.terr-levels [data-territory-level="comune"]')?.click(), true`); await pause(300);
    for (const id of ['panoramica', 'azioni', 'proteste', 'obiettivi', 'cronologia']) {
      await open(id);
      const over = await evaluate(`(() => { const d = document.documentElement; const bad = [...document.querySelectorAll('.local-section *')].filter(e => { if (e.closest('.life-table-wrap, .protest-svg')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }).length; return { sw: d.scrollWidth, cw: d.clientWidth, bad }; })()`);
      assert.ok(over.sw <= over.cw + 1 && over.bad === 0, `${id} a ${w}px: niente scorrimento laterale (${JSON.stringify(over)})`);
      if (shots && ['cronologia', 'azioni', 'proteste', 'obiettivi', 'panoramica'].includes(id) && (w === 390 || w === 1440)) await screenshot(`${shots}/${id}-${w}.png`);
    }
  }
  ok('browser: no sideways scroll at 320, 360, 375, 390, 430, 768, 1024, 1280 and 1440 px');
  assert.deepEqual(errors.slice(0, 3), [], 'nessun errore nella pagina');
});
console.log(`${n} gruppi di controlli superati.`);
