// The Test Lab in the real interface (Chrome + the local Worker with TEST_LAB_ENABLED): the page and its entry exist ONLY once the server says «allowed» (public site: nothing, and the store refuses the
// actions); time, resources, the country, the regime, a government crisis and a reproducible seed work on a real career; the career is marked as lab; scenarios are saved on the server, restored and
// cloned; the Director studio opens (clean view, save, nothing left behind).
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Test Lab nel browser saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
globalThis.location = new URL('http://127.0.0.1:8794/');
const client = await import('../src/data/repositories/account-sync.js');
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const local = await startLocalWorker({ port: 8794 });
const proof = await client.passwordProof('lab.tester', 'password-lab-1234');
const reg = await local.worker.fetch(new Request(`${local.origin}/api/account/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.90' }, body: JSON.stringify({ username: 'lab.tester', proof }) }), local.env);
assert.equal(reg.status, 201);
const checks = [];
try {
  await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, version }) => {
    await viewport(1280, 900, false);
    const run = code => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${code} })()`);
    await createCareerInPage({ evaluate, version }, { weeks: 3, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura' } });
    // 1. the server says «not enabled» (public site): no page, and the store refuses
    await goto(''); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); await evaluate('document.querySelector("[data-menu=continua]").click(), true'); await wait(() => evaluate('Boolean(document.querySelector(".page-wrap"))'));
    local.env.TEST_LAB_ENABLED = undefined; delete local.env.TEST_LAB_ENABLED;
    await evaluate('globalThis.__politicandoRefreshLab().then(() => true)'); await pause(300);
    assert.equal(await evaluate('Boolean(document.querySelector("[data-nav=lab]"))'), false, 'Sito pubblico: nessuna voce del Test Lab');
    const refused = await run(`try { store.labApply('resources', { politicalCapital: 500 }); return 'ok'; } catch (error) { return error.message; }`);
    assert.match(refused, /non è disponibile/, 'Lo store rifiuta le azioni del lab se il server non le abilita');
    const untouched = await run(`return { lab: store.getState().lab ?? null, capital: store.getState().game.resources.politicalCapital }`);
    assert.equal(untouched.lab, null, 'Nessun segno del lab nella carriera');
    checks.push('sito pubblico: nessuna voce, azioni rifiutate, carriera intatta');
    // 2. TEST site, signed in
    local.env.TEST_LAB_ENABLED = '1';
    await evaluate(`(async () => { const c = await import('/src/data/repositories/account-sync.js?v=${version}'); await c.login('lab.tester', 'password-lab-1234'); await globalThis.__politicandoRefreshLab(); return true; })()`);
    await wait(() => evaluate('Boolean(document.querySelector("[data-nav=lab]"))'), 20000);
    await run(`store.navigate('lab'); return true;`);
    await wait(() => evaluate('Boolean(document.querySelector("[data-lab]"))'), 15000);
    const nav = await evaluate(`({ open: [...document.querySelectorAll('.nav-section.is-open > .nav-item')].map(el => el.getAttribute('aria-label')), subs: [...document.querySelectorAll('.nav-section.is-open .nav-sub-item')].map(el => el.textContent.trim()), pages: [...document.querySelectorAll('.nav-section.is-open .nav-sub-item')].map(el => el.getAttribute('data-nav')), active: document.querySelector('.nav-section.is-open .nav-sub-item.active')?.textContent.trim() })`);
    assert.deepEqual(nav.open, ['Test Lab'], `Il Test Lab è una destinazione separata, solo sul sito di prova: ${JSON.stringify(nav)}`); assert.ok(!nav.pages.includes('parlamento'), 'Il Test Lab non sta dentro Istituzioni');
    checks.push('sito di prova con accesso: la voce separata «Test Lab» e la pagina compaiono');
    // 3. actions
    const before = await run(`const s = store.getState(); return { week: s.game.week.index, cap: s.game.resources.politicalCapital }`);
    // each panel is a command: set its fields, press «Applica»
    const cmd = async (id, values = {}) => { await evaluate(`(() => { for (const [name, value] of Object.entries(${JSON.stringify(values)})) { const el = document.querySelector('[data-lab-cmd-form="${id}"] [name="' + name + '"]'); if (!el) throw new Error('campo ' + name); el.value = value; } document.querySelector('[data-lab-cmd="${id}"]').click(); return true; })()`); await pause(id === 'advance' ? 3000 : 500); };
    await cmd('advance', { unit: 'settimane', amount: '4' });
    const after = await run(`const s = store.getState(); return { week: s.game.week.index, lab: s.lab }`);
    assert.ok(after.week >= before.week + 3, `Il tempo avanza (da ${before.week} a ${after.week})`); assert.equal(after.lab.active, true, 'La carriera è segnata come lab');
    await cmd('resources', { politicalCapital: '321' });
    assert.equal(await run(`return store.getState().game.resources.politicalCapital`), 321, 'Le risorse si modificano');
    await cmd('society', { trust: '11' });
    assert.equal(await run(`return store.getState().society.trust`), 11, 'Gli indicatori del Paese si modificano');
    await cmd('regime-meters', { legitimacy: '7' });
    assert.equal(await run(`return store.getState().regime.meters.legitimacy`), 7, 'Gli indicatori del regime si modificano');
    await cmd('regime-decision', { kind: 'stretta' });
    assert.equal(await run(`return store.getState().regime.pending?.kind`), 'stretta', 'La decisione del regime si provoca');
    await cmd('regime-coup', { support: '60' });
    assert.equal(await run(`return store.getState().regime.coup.stage`), 'plotting', 'Il colpo di Stato matura');
    await cmd('seed', { seed: 'prova-1' });
    assert.equal(await run(`return store.getState().lab.seed`), 'prova-1', 'Il seme si imposta');
    // the panels show the CURRENT values, are searchable and by category
    const panels = await evaluate(`({ cards: document.querySelectorAll('[data-lab-card]').length, trust: document.querySelector('[data-lab-cmd-form="society"] [name="trust"]').value, cats: [...document.querySelectorAll('[data-lab-filter]')].length })`);
    assert.ok(panels.cards >= 20 && panels.cats >= 7, `Il centro di controllo ha i pannelli e le categorie: ${JSON.stringify(panels)}`); assert.equal(panels.trust, '11', 'Il pannello mostra il valore attuale');
    await evaluate(`(() => { const box = document.querySelector('[data-lab-search]'); box.value = 'protest'; box.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    const found = await evaluate(`[...document.querySelectorAll('[data-lab-card]')].filter(el => !el.hidden).map(el => el.dataset.labCard)`);
    assert.ok(found.includes('protest-local') && !found.includes('economy'), `La ricerca filtra i pannelli: ${found}`);
    await evaluate(`(() => { const box = document.querySelector('[data-lab-search]'); box.value = ''; box.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-lab-filter="regime"]').click(); return true; })()`);
    assert.ok((await evaluate(`[...document.querySelectorAll('[data-lab-card]')].filter(el => !el.hidden).every(el => ['regime', 'tempo', 'carriera'].includes(el.dataset.labCat))`)), 'La categoria filtra i pannelli'); await evaluate(`document.querySelector('[data-lab-filter="all"]').click(); true`);
    // validation: a value outside its range, a choice not among the options or an unknown command change NOTHING
    const refusals = await run(`const out = []; const snap = JSON.stringify(store.getState().society); for (const [id, p] of [['society', { trust: 150 }], ['society', { trust: 'abc' }], ['regime-decision', { kind: 'eval(1)' }], ['clock', { paused: 'forse' }], ['nope', {}], ['seed', { seed: '' }]]) { try { store.labRun(id, p); out.push('ok:' + id); } catch (error) { out.push('no'); } } return { out, same: JSON.stringify(store.getState().society) === snap }; `);
    assert.deepEqual(refusals.out, ['no', 'no', 'no', 'no', 'no', 'no'], 'Valori non validi, scelte fuori elenco e comandi sconosciuti sono rifiutati'); assert.equal(refusals.same, true, 'Un rifiuto non cambia nulla');
    // protests, strikes and the movement are events of the game world, not only numbers
    const pressure0 = await run(`return store.getState().radical?.pressure ?? 25`);
    await cmd('civic-mobilization', { group: 'studenti', severity: '70' });
    const civic = await run(`const s = store.getState(); return { pending: s.civic.pending?.kind, group: s.civic.pending?.group, stance: s.civic.groups.studenti.stance, pressure: s.radical.pressure, log: s.civic.log.at(-1)?.kind }`);
    assert.deepEqual([civic.pending, civic.group, civic.stance, civic.log], ['sciopero', 'studenti', -70, 'sciopero'], 'Lo sciopero apre una decisione vera, un atteggiamento e una voce nel registro');
    assert.ok(civic.pressure > pressure0 + 10, `La pressione sul sistema sale (${pressure0} → ${civic.pressure})`);
    await cmd('radical-episode', { phase: 'crisi' });
    assert.equal(await run(`return store.getState().radical.episode.phase`), 'crisi', 'La Rivoluzione cambia fase');
    await cmd('radical-restore');
    const restored = await run(`const s = store.getState(); return { episode: s.radical.episode, pending: s.civic.pending, pressure: s.radical.pressure }`);
    assert.deepEqual(restored, { episode: null, pending: null, pressure: 25 }, 'La situazione iniziale si ripristina');
    await cmd('discontent');
    const discontent = await run(`const s = store.getState(); return { pending: s.civic.pending?.kind, pressure: s.radical.pressure, trust: s.society.trust }`);
    assert.deepEqual([discontent.pending, discontent.trust], ['sciopero', 24], 'Lo scontento apre uno sciopero e abbassa la fiducia'); assert.ok(discontent.pressure >= 70);
    // a dictatorship has no elections in the calendar: they come back, once each, when power is given back
    assert.deepEqual(await run(`return store.getState().game.elections.filter(x => x.status === 'upcoming').length`), 0, 'Nella dittatura non ci sono elezioni in calendario');
    await cmd('regime-decision', { kind: 'transizione' });
    await run(`store.regimeDecide('elezioni'); return true;`);
    assert.deepEqual(await run(`const list = store.getState().game.elections.filter(x => x.status === 'upcoming').map(x => x.type); return [list.length > 0, new Set(list).size === list.length]`), [true, true], 'Con la transizione il calendario riparte senza doppioni');
    const date = await run(`const s = store.getState(); const e = s.game.elections.find(x => x.status === 'upcoming' && x.type === 'regionale') ?? s.game.elections.find(x => x.status === 'upcoming'); return { id: e.id, date: e.electionDate, today: s.clock.currentDate }`);
    // free time: an election moved to a chosen date, refused when it is too close
    const closeTry = await run(`try { store.labRun('election-date', { id: ${JSON.stringify(date.id)}, date: ${JSON.stringify(date.today)} }); return 'ok'; } catch (error) { return error.message; }`);
    assert.match(closeTry, /dal \d{4}-\d{2}-\d{2} in poi/, 'Una data troppo vicina è rifiutata');
    const target = await run(`const d = new Date(store.getState().clock.currentDate + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 400); return d.toISOString().slice(0, 10)`);
    await run(`store.labRun('election-date', { id: ${JSON.stringify(date.id)}, date: ${JSON.stringify(target)} }); return true;`);
    const moved = await run(`const e = store.getState().game.elections.find(x => x.id === ${JSON.stringify(date.id)}); return [e.electionDate, e.early]`);
    assert.deepEqual(moved, [target, true], 'L’elezione si sposta alla data scelta');
    // custom scenarios: coherent starting situations composed with the same commands
    await run(`store.labRun('preset-economic-crisis'); return true;`);
    const crisis = await run(`const s = store.getState(); return { growth: s.society.economy.growth, debt: s.society.economy.debt, trust: s.society.trust, unemployment: s.society.economy.unemployment, pressure: s.radical.pressure, log: s.lab.log.at(-1).text }`);
    assert.deepEqual([crisis.growth, crisis.debt, crisis.trust, crisis.unemployment, crisis.pressure], [-4.2, 168, 30, 14, 70], 'Lo scenario «crisi economica» imposta dati coerenti'); assert.match(crisis.log, /Crisi economica/);
    await run(`store.labRun('preset-early-elections'); return true;`);
    const early = await run(`const s = store.getState(); const next = s.game.elections.filter(e => e.status === 'upcoming').find(e => e.early); return next ? next.electionDate : null`);
    assert.ok(early, 'Lo scenario «elezioni anticipate» sposta un’elezione');
    // undo restores the state before the last change
    const capitalBefore = await run(`return store.getState().game.resources.politicalCapital`); assert.notEqual(capitalBefore, 55);
    await run(`store.labRun('resources', { politicalCapital: 55 }); return true;`); await run(`store.labUndo(); return true;`);
    assert.equal(await run(`return store.getState().game.resources.politicalCapital`), capitalBefore, 'Annulla riporta lo stato precedente');
    checks.push('pannelli per comando con valori attuali, ricerca e categorie; tempo, risorse, Paese, regime, decisione, colpo di Stato, seme, sciopero, Rivoluzione, scontento, data di un’elezione, annulla; valori non validi rifiutati; la carriera è segnata «lab»');
    // 4. reproducibility: same seed + same state → same weeks
    const trace = await run(`const snap = store.exportSave(); const out = []; for (const round of [0, 1]) { store.loadGame(snap, 'x', { exact: true }); store.labApply('seed', { seed: 'ripetibile' }); store.labAdvance(3); const s = store.getState(); out.push([s.society.trust, s.society.satisfaction, s.regime.meters.legitimacy, s.regime.meters.dissent, s.game.week.index]); } return out;`);
    assert.deepEqual(trace[0], trace[1], 'Stesso seme e stesso stato: stessi risultati');
    checks.push('seme riproducibile: due esecuzioni identiche');
    // 5. scenarios on the server
    await run(`store.navigate('lab'); return true;`); await wait(() => evaluate('Boolean(document.querySelector("[data-lab-save]"))'));
    await evaluate(`document.querySelector('input[name="scenarioName"]').value = 'Crisi al quarto anno'; document.querySelector('[data-lab-save]').click(); true`);
    await wait(() => evaluate('Boolean(document.querySelector("[data-lab-load]"))'), 20000);
    const keys = [...local.kvData.keys()];
    assert.ok(keys.length === 1 && keys[0].startsWith('lab:'), 'Lo scenario sta nel KV di prova sotto «lab:»');
    const weekSaved = await run(`return store.getState().game.week.index`);
    await run(`store.labAdvance(3); return true;`); await pause(600);
    await run(`store.navigate('lab'); return true;`); await wait(() => evaluate('Boolean(document.querySelector("[data-lab-load]"))'));
    await evaluate(`document.querySelector('[data-lab-load]').click(); true`); await pause(2500);
    assert.equal(await run(`return store.getState().game.week.index`), weekSaved, 'Lo scenario ripristinato riporta lo stato salvato');
    await run(`store.navigate('lab'); return true;`); await wait(() => evaluate('Boolean(document.querySelector("[data-lab-clone]"))'));
    await evaluate(`document.querySelector('[data-lab-clone]').click(); true`); await wait(() => evaluate('document.querySelectorAll("[data-lab-load]").length === 2'), 20000);
    await evaluate(`document.querySelector('[data-lab-delete]').click(); true`); await wait(() => evaluate('document.querySelectorAll("[data-lab-load]").length === 1'), 20000);
    checks.push('scenari: salva, ripristina, clona, elimina (sul server di prova)');
    // 6. the Director studio
    await evaluate(`document.querySelector('[data-lab-director]').click(); true`); await wait(() => evaluate('Boolean(document.querySelector(".dir-host .dir-studio"))'), 10000);
    assert.equal(await evaluate('document.querySelector(".dir-kicker").textContent'), 'DIRECTOR MODE · TEST');
    await evaluate(`document.querySelector('[data-seq-field="title"]').value = 'Promo elezioni'; document.querySelector('[data-seq-field="title"]').dispatchEvent(new Event('change', { bubbles: true })); true`); await pause(300);
    await evaluate(`document.querySelector('[data-seq-save]').click(); true`); await pause(1500);
    assert.ok([...local.kvData.keys()].some(key => key.startsWith('lab:') && key.includes(':sequence:')), 'La sequenza è salvata sul server di prova');
    assert.match(await evaluate('document.querySelector(".dir-message")?.textContent ?? ""'), /server TEST/);
    await evaluate(`document.querySelector('[data-dir-clean]').click(); true`); await pause(300);
    assert.equal(await evaluate('document.querySelector(".dir-host").dataset.clean'), '1', 'Vista pulita');
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".dir-controls")).display'), 'none', 'Nella vista pulita non ci sono pannelli tecnici');
    await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); document.querySelector('[data-dir-close]')?.click(); true`); await pause(400);
    assert.equal(await evaluate('Boolean(document.querySelector(".dir-host"))'), false);
    checks.push('Director studio: modifica, salva sul server di prova, vista pulita, chiusura');
    // a protest in a chosen territory: the same object the weekly generator makes, with its answers and consequences
    await createCareerInPage({ evaluate, version }, { level: 'comunale', weeks: 2 });
    await run(`store.navigate('lab'); return true;`); await wait(() => evaluate('Boolean(document.querySelector("[data-lab]"))'), 15000);
    const lacks = await evaluate(`document.querySelector('[data-lab-card="protest-local"] [data-lab-cmd]') ? 'ok' : 'no'`);
    assert.equal(lacks, 'ok', 'Con una carica locale il pannello della protesta è attivo');
    const inst = await run(`const i = store.getState().local.institutions.find(x => x.status === 'active'); return { id: i.id, name: i.name, kind: i.kind }`);
    await cmd('protest-local', { inst: inst.id, cause: 'trasporti', setting: 'nodo', heat: '85', weeks: '5' });
    const made = await run(`const i = store.getState().local.institutions.find(x => x.id === ${JSON.stringify(inst.id)}); const p = i.life.protests.active.find(x => x.lab); return p ? { cause: p.cause, setting: p.setting, heat: p.heat, size: p.size, crowd: p.crowd, open: p.state, seen: p.seen, expires: p.expiresAt, signs: p.signs.length, history: i.history.at(-1).type } : null`);
    assert.ok(made && made.cause === 'trasporti' && made.setting === 'nodo' && made.heat === 0.85 && made.open === 'aperta' && made.signs > 0 && made.history === 'protesta', `La protesta è un oggetto vero del mandato: ${JSON.stringify(made)}`);
    const refusedCause = await run(`try { store.labRun('protest-local', { inst: ${JSON.stringify(inst.id)}, cause: 'sanita', setting: 'ospedale', heat: 60, weeks: 4 }); return 'ok'; } catch (error) { return error.message; }`);
    if (inst.kind === 'comune') assert.match(refusedCause, /non riguarda/, 'Una causa che non appartiene al livello è rifiutata');
    // it survives the weeks, shows in the mandate page and can be answered with the real answers
    await run(`store.advanceTurn(1); return true;`);
    const open = await run(`const i = store.getState().local.institutions.find(x => x.id === ${JSON.stringify(inst.id)}); return i.life.protests.active.some(x => x.lab)`);
    assert.equal(open, true, 'La protesta resta aperta nelle settimane successive');
    const answers = await run(`const s = store.getState(); const i = s.local.institutions.find(x => x.id === ${JSON.stringify(inst.id)}); const p = i.life.protests.active.find(x => x.lab); const { protestResponses } = await import('/src/core/local-life-engine.js?v=${version}'); return protestResponses(i, p).map(a => a.id)`);
    assert.ok(answers.length >= 3, `Le risposte vere sono disponibili: ${answers}`);
    await run(`const i = store.getState().local.institutions.find(x => x.id === ${JSON.stringify(inst.id)}); const p = i.life.protests.active.find(x => x.lab); store.respondLocalProtest(i.id, p.id, ${JSON.stringify(answers[0])}); return true;`);
    const closed = await run(`const i = store.getState().local.institutions.find(x => x.id === ${JSON.stringify(inst.id)}); return { active: i.life.protests.active.some(x => x.lab), history: i.life.protests.history.some(x => x.id === ${JSON.stringify('')} || x.cause === 'trasporti') }`);
    assert.equal(closed.active, false, 'Dopo la risposta la protesta si chiude con il suo esito'); assert.equal(closed.history, true);
    checks.push('protesta in un territorio scelto (causa, luogo, intensità, durata): oggetto vero del mandato, resta aperta, si risponde con le risposte reali, causa non del livello rifiutata');
  }, { serverPort: 8794 });
} finally { await local.close(); }
console.log(`Test Lab nel browser verificato: ${checks.join('; ')}.`);
