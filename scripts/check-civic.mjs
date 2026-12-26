// The civic layer (core/civic-engine.js, pages «Società e istituzioni» and «Cruscotto delle conseguenze»): meters stay in 0–100 over many seeds and years, the same seed gives the same history, each of the
// four kinds of decision costs and does what it says (and the staff answers after the deadline), the wellbeing index moves with the economy; in Chrome a classic career (a save made before this layer
// has no state.civic) gets the layer at its first week, the pages are drawn without overflow, a decision is answered with its cost, and export/import keeps everything.
import assert from 'node:assert/strict';
import { BES_DOMAINS, CIVIC_DECISIONS, DECISION_DEADLINE_WEEKS, GROUPS, advanceCivic, civicView, createCivic, decideCivic, wellbeingIndex } from '../src/core/civic-engine.js';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

const rng = seed => { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const dateOf = week => new Date(Date.UTC(2026, 9, 26) + week * 7 * 86400000).toISOString().slice(0, 10);
const checks = [];
const inRange = (civic, label) => {
  const all = [...Object.values(civic.administration), ...Object.values(civic.media).filter(Number.isFinite), civic.justice.independence, civic.justice.courtBacklog, civic.justice.oversight, civic.participation.civic, ...Object.values(civic.wellbeing), ...Object.values(civic.groups).flatMap(g => [g.strength])];
  for (const value of all) assert.ok(Number.isFinite(value) && value >= 0 && value <= 100, `${label}: valore fuori da 0–100 (${value})`);
  for (const g of Object.values(civic.groups)) assert.ok(g.stance >= -100 && g.stance <= 100, `${label}: rapporto del gruppo fuori scala`);
  assert.ok(civic.justice.openProbes >= 0, `${label}: fascicoli negativi`);
};
// 1. long runs under three economies
const economies = { buona: { satisfaction: 65, trust: 62, unemployment: 5, inflation: 1.5 }, media: { satisfaction: 50, trust: 50, unemployment: 7, inflation: 2 }, crisi: { satisfaction: 25, trust: 22, unemployment: 14, inflation: 8 } };
const finals = {}, kinds = new Set(); let staffAnswers = 0;
for (const [name, society] of Object.entries(economies)) for (let seed = 0; seed < 20; seed++) {
  const rand = rng(`s${seed}${name}`); let civic = createCivic({ date: dateOf(0), week: 0, rand });
  inRange(civic, 'inizio');
  for (let week = 1; week <= 260; week++) {
    const out = advanceCivic(civic, { date: dateOf(week), week, rand, society, governing: true }); civic = out.civic; inRange(civic, `${name}/${seed}/${week}`);
    for (const key of ['trust', 'satisfaction', 'stability']) assert.ok(Math.abs(out.fx[key] ?? 0) <= 1.5, 'Gli effetti settimanali restano piccoli');
    if (civic.pending) kinds.add(civic.pending.kind); if (out.lines.some(line => line.startsWith('Lo staff decide'))) staffAnswers++;
    assert.ok(civic.log.length <= 120 && civic.history.length <= 60, 'Registro e storico limitati');
  }
  (finals[name] ??= []).push(wellbeingIndex(civic));
}
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
assert.ok(mean(finals.buona) > mean(finals.media) + 1 && mean(finals.media) > mean(finals.crisi) + 1, `Il benessere segue l’economia (buona ${mean(finals.buona).toFixed(1)} > media ${mean(finals.media).toFixed(1)} > crisi ${mean(finals.crisi).toFixed(1)})`);
assert.ok(kinds.size >= 3, `Compaiono almeno tre tipi di decisione (${[...kinds].join(', ')})`); assert.ok(staffAnswers > 0, 'Lo staff risponde alle decisioni lasciate in sospeso');
checks.push(`60 percorsi da 5 anni sotto tre economie: indicatori in 0–100, benessere ${mean(finals.buona).toFixed(0)} / ${mean(finals.media).toFixed(0)} / ${mean(finals.crisi).toFixed(0)}, decisioni viste: ${[...kinds].sort().join(', ')}`);
// 2. determinism
const run = seed => { const rand = rng(seed); let civic = createCivic({ date: dateOf(0), week: 0, rand }); const out = []; for (let w = 1; w <= 80; w++) { civic = advanceCivic(civic, { date: dateOf(w), week: w, rand, society: economies.media, governing: true }).civic; out.push([civic.wellbeing.salute, civic.administration.backlog, civic.pending?.kind ?? null]); } return out; };
assert.deepEqual(run('fisso'), run('fisso')); assert.notDeepEqual(run('a'), run('b'));
checks.push('determinismo');
// 3. decisions
for (const [kind, definition] of Object.entries(CIVIC_DECISIONS)) {
  assert.equal(definition.options.filter(o => o.default).length, 1, `${kind}: una sola scelta dello staff`);
  const ctx = { kind, week: 5, group: 'sindacati' };
  for (const option of definition.options) {
    const base = { ...createCivic({ date: dateOf(0), week: 5, rand: rng(kind) }), pending: ctx, week: 5 };
    const result = decideCivic(base, option.id, { date: dateOf(5), week: 5 });
    assert.equal(result.civic.pending, null, `${kind}/${option.id}: chiude la decisione`); assert.equal(result.cost, option.cost); assert.ok(result.line && result.civic.log.length === 1, `${kind}/${option.id}: nel registro`);
    inRange(result.civic, `${kind}/${option.id}`);
  }
}
const sc = { ...createCivic({ date: dateOf(0), week: 5, rand: rng('x') }), pending: { kind: 'sciopero', week: 5, group: 'sindacati' }, week: 5 };
const tavolo = decideCivic(sc, 'tavolo', {}), ignora = decideCivic(sc, 'ignora', {});
assert.ok(tavolo.civic.groups.sindacati.stance > sc.groups.sindacati.stance && ignora.civic.groups.sindacati.stance < sc.groups.sindacati.stance, 'Ascoltare avvicina il gruppo, ignorarlo lo allontana');
assert.ok(tavolo.cost > ignora.cost && ignora.fx.trust < 0, 'Ignorare è gratis ma costa fiducia');
assert.throws(() => decideCivic({ ...sc, pending: null }, 'tavolo', {}), /Nessuna decisione/); assert.throws(() => decideCivic(sc, 'inesistente', {}), /Scelta non valida/);
let waiting = { ...sc };
for (let w = 6; w <= 5 + DECISION_DEADLINE_WEEKS; w++) waiting = advanceCivic(waiting, { date: dateOf(w), week: w, rand: rng(`q${w}`), society: economies.media, governing: true }).civic;
assert.equal(waiting.pending?.kind === 'sciopero' && waiting.pending.week === 5, false, 'Scaduto il termine lo staff ha risposto'); assert.ok(waiting.log.some(item => item.kind === 'staff'));
const view = civicView({ ...sc, week: 7 }, { capital: 4 });
assert.equal(view.decision.options.find(o => o.id === 'misura').affordable, false, 'Con 4 di capitale la misura mirata (9) non è disponibile'); assert.equal(view.groups.length, Object.keys(GROUPS).length); assert.equal(view.wellbeing.length, Object.keys(BES_DOMAINS).length);
checks.push('decisioni: costo, effetto, registro, validazioni, scelta dello staff alla scadenza');

// 4. in Chrome
if (chromeAvailable) {
  await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version }) => {
    await viewport(1280, 900, false);
    await createCareerInPage({ evaluate, version }, { weeks: 2 });
    const run = code => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${code} })()`);
    assert.equal(await run(`return Boolean(store.getState().civic)`), true, 'Una carriera classica ha il livello civico dalla prima settimana');
    // a save made before the layer: no state.civic → loads, advances, gets it
    const old = await run(`const save = JSON.parse(store.exportSave()); delete save.civic; store.loadGame(JSON.stringify(save), 'x', { exact: true }); const before = Boolean(store.getState().civic); store.advanceTurn(1); return { before, after: Boolean(store.getState().civic) };`);
    assert.deepEqual(old, { before: false, after: true }, 'Un salvataggio senza livello civico si carica e lo riceve alla settimana successiva');
    await run(`store.advanceTurn(8); return true;`);
    await openCareer({ evaluate, goto, waitFor: wait });
    for (const [page, selector] of [['societa', '.cv-room .cv-groups'], ['cruscotto', '.cv-ticker']]) {
      await run(`store.navigate(${JSON.stringify(page)}); return true;`); await wait(() => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`), 15000); await pause(300);
      for (const [w, h] of [[1280, 900], [390, 844], [320, 700]]) { await viewport(w, h, w < 500); await pause(250); assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth + 2'), true, `${page} a ${w}px: nessuno scorrimento orizzontale`); }
      await viewport(1280, 900, false);
    }
    assert.ok(await evaluate('document.querySelectorAll(".cv-ticker").length') >= 4, 'Il cruscotto mostra fiducia, soddisfazione, benessere, capitale');
    // «Società e istituzioni» is the operating centre: the open situations, the actions of every area (groups, administration, media, justice, participation, wellbeing) and the folded register of the consequences
    const centre = await evaluate(`({ open: Boolean(document.querySelector('[data-cv-open]')), areas: [...new Set([...document.querySelectorAll('[data-civic-act]')].map(el => el.closest('[data-area]')?.dataset.area))].sort(), buttons: document.querySelectorAll('[data-civic-act]').length, register: Boolean(document.querySelector('#conseguenze details')) })`);
    assert.ok(centre.open && centre.register, 'Società: situazioni aperte e registro delle conseguenze');
    assert.deepEqual(centre.areas, ['benessere', 'giustizia', 'gruppi', 'media', 'pa', 'partecipazione'], `Società: azioni in ogni area (${centre.areas})`);
    assert.ok(centre.buttons >= 14, `Società: pulsanti di azione (${centre.buttons})`);
    // an action costs political capital, changes the numbers, is logged and has a pause of weeks
    const act = await run(`const g = store.getState().game; const capital0 = g.resources.politicalCapital; const civic0 = store.getState().civic.administration.backlog; const res = store.civicAct('pa-audizione'); const s = store.getState(); let again = null; try { store.civicAct('pa-audizione'); } catch (e) { again = e.message; } return { cost: capital0 - s.game.resources.politicalCapital, price: res.cost, backlog: civic0 - s.civic.administration.backlog, logged: s.civic.log.some(item => item.kind === 'azione'), again };`);
    assert.equal(act.cost, act.price, 'L’azione civica costa capitale politico'); assert.ok(act.backlog > 0 && act.logged, 'L’azione civica cambia i numeri e resta nel registro'); assert.match(act.again ?? '', /Di nuovo disponibile/, 'L’azione civica ha una pausa di settimane');
    // the Home carries «Conseguenze delle tue decisioni»: the week, the why, the decisions, the groups and territories, the results; the Cruscotto is no longer a page of its own
    await run(`store.navigate('panoramica'); return true;`); await wait(() => evaluate('Boolean(document.querySelector("[data-cv-summary]"))'), 15000);
    const home = await evaluate(`({ blocks: ['week', 'why', 'decisions', 'involved', 'results'].map(key => Boolean(document.querySelector('[data-cv-sum-' + key + ']'))), link: Boolean(document.querySelector('[data-cv-summary] [data-nav="societa"]')), title: document.querySelector('.hqc-foldwrap-consequences')?.textContent.includes('Conseguenze delle tue decisioni') })`);
    assert.deepEqual(home.blocks, [true, true, true, true, true], 'La Home riassume le conseguenze: settimana, perché, decisioni, gruppi e territori, esiti'); assert.ok(home.link && home.title, 'La Home rimanda a Società e istituzioni');
    assert.equal(await run(`store.navigate('cruscotto'); return store.getState().ui.activePage`), 'societa', 'Il vecchio indirizzo del Cruscotto porta a Società e istituzioni');
    // the Cruscotto answers WHY: the causes of the trust, the decisions that weighed, the groups and territories involved, the results that happened (read from what the simulation keeps)
    const why = await evaluate(`({ blocks: ['why', 'decisions', 'involved', 'results'].map(key => Boolean(document.querySelector('[data-cv-' + key + ']'))), parts: document.querySelectorAll('.cv-why li').length })`);
    assert.deepEqual(why.blocks, [true, true, true, true], 'Il Cruscotto ha cause, decisioni, gruppi e territori, esiti'); assert.ok(why.parts >= 1, `Le cause della fiducia hanno almeno una voce (${why.parts})`);
    // a decision answered through the page
    await run(`const save = JSON.parse(store.exportSave()); const week = save.game.week.index; save.civic.pending = { kind: 'riformaPa', week }; save.game.resources.politicalCapital = 50; store.loadGame(JSON.stringify(save), 'x', { exact: true }); store.navigate('societa'); return true;`);
    await wait(() => evaluate('Boolean(document.querySelector("[data-civic-decide]"))'), 15000);
    const before = await run(`return store.getState().game.resources.politicalCapital`);
    await evaluate(`document.querySelector('[data-civic-decide="digitale"]').click(); true`); await pause(500);
    const after = await run(`const s = store.getState(); return { cap: s.game.resources.politicalCapital, pending: s.civic.pending, log: s.civic.log.at(-1)?.text, digital: s.civic.administration.digital }`);
    assert.equal(after.pending, null); assert.equal(before - after.cap, 10, 'La scelta costa 10 di capitale'); assert.match(after.log, /digitalizzazione/);
    const kept = await run(`const text = store.exportSave(); store.loadGame(text, 'x', { exact: true }); const s = store.getState(); return { log: s.civic.log.length, groups: Object.keys(s.civic.groups).length }`);
    assert.deepEqual(kept, { log: 2, groups: 6 }, 'Esportazione e importazione JSON mantengono il livello civico');
    assert.deepEqual(errors, [], 'Nessun errore JavaScript');
    checks.push('Chrome: carriera classica con livello civico, vecchio salvataggio, pagine senza scorrimento a 1280/390/320, decisione con costo, export/import');
  });
} else console.log('Parte browser saltata: Chrome non trovato.');
console.log(`Livello civico verificato: ${checks.join('; ')}.`);
