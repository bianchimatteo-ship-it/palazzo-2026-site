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
    checks.push('sito di prova con accesso: la voce e la pagina compaiono');
    // 3. actions
    const before = await run(`const s = store.getState(); return { week: s.game.week.index, cap: s.game.resources.politicalCapital }`);
    await evaluate(`document.querySelector('[data-lab-advance="4"]').click(); true`); await pause(2500);
    const after = await run(`const s = store.getState(); return { week: s.game.week.index, lab: s.lab }`);
    assert.ok(after.week >= before.week + 3, `Il tempo avanza (da ${before.week} a ${after.week})`); assert.equal(after.lab.active, true, 'La carriera è segnata come lab');
    await evaluate(`const input = document.querySelector('[data-lab-form="resources"] input[name="politicalCapital"]'); input.value = '321'; document.querySelector('[data-lab-apply="resources"]').click(); true`); await pause(500);
    assert.equal(await run(`return store.getState().game.resources.politicalCapital`), 321, 'Le risorse si modificano');
    await evaluate(`document.querySelector('[data-lab-form="society"] input[name="trust"]').value = '11'; document.querySelector('[data-lab-apply="society"]').click(); true`); await pause(500);
    assert.equal(await run(`return store.getState().society.trust`), 11, 'Gli indicatori del Paese si modificano');
    await evaluate(`document.querySelector('[data-lab-form="regime"] input[name="legitimacy"]').value = '7'; document.querySelector('[data-lab-apply="regime"]').click(); true`); await pause(500);
    assert.equal(await run(`return store.getState().regime.meters.legitimacy`), 7, 'Gli indicatori del regime si modificano');
    await evaluate(`document.querySelector('select[name="kind"]').value = 'stretta'; document.querySelector('[data-lab-decision]').click(); true`); await pause(500);
    assert.equal(await run(`return store.getState().regime.pending?.kind`), 'stretta', 'La decisione del regime si provoca');
    await evaluate(`document.querySelector('[data-lab-apply="coup"]').click(); true`); await pause(500);
    assert.equal(await run(`return store.getState().regime.coup.stage`), 'plotting', 'Il colpo di Stato matura');
    await evaluate(`document.querySelector('input[name="seed"]').value = 'prova-1'; document.querySelector('[data-lab-seed]').click(); true`); await pause(400);
    assert.equal(await run(`return store.getState().lab.seed`), 'prova-1', 'Il seme si imposta');
    checks.push('tempo, risorse, Paese, regime, decisione, colpo di Stato, seme; la carriera è segnata «lab»');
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
  }, { serverPort: 8794 });
} finally { await local.close(); }
console.log(`Test Lab nel browser verificato: ${checks.join('; ')}.`);
