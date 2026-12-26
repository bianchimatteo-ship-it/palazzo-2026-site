// Sandbox + a new party in the real interface (Chrome): every one of the nine general orientations lets the wizard go on (also the one shown at first, never touched), the choice survives going back
// and forward and a redraw, and the career is created with that orientation. A missing field of the new party shows a clear message (never a silent block).
import assert from 'node:assert/strict';
import { withBrowser, chromeAvailable } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Sandbox e nuovo partito saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
const ORIENTATIONS = ['Centrismo civico', 'Progressista', 'Conservatore', 'Liberale', 'Socialdemocratico', 'Ecologista', 'Popolare', 'Autonomista', 'Altro'];
const checks = [];
// how the choice is made: a change event (desktop), input then change (Android WebView picker), and the option shown at first left as it is
for (const [how, list] of [['change', ORIENTATIONS], ['input+change', ORIENTATIONS], ['predefinita', [ORIENTATIONS[0]]]]) {
  for (const orientation of list) {
    await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version }) => {
      await viewport(390, 844, true);
      await evaluate(`localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })); true`);
      await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu]"))')); await pause(600);
      await evaluate(`document.querySelector('[data-menu="nuova"]:not([disabled])').click(); true`);
      await wait(() => evaluate('Boolean(document.querySelector(".wizard-mode-gate"))'));
      await evaluate(`document.querySelector('[data-wizard-mode="sandbox"]').click(); document.querySelector('[data-wizard-begin]')?.click(); true`);
      await wait(() => evaluate('Boolean(document.querySelector(".career-wizard [name=firstName]"))'));
      const set = (selector, value, events = ['input']) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; for (const e of ${JSON.stringify(events)}) el.dispatchEvent(new Event(e, { bubbles: true })); return true; })()`);
      const next = async () => { await evaluate(`document.querySelector('.wizard-footer [data-wizard-action="next"]').click(); true`); await pause(450); };
      const back = async () => { await evaluate(`document.querySelector('.wizard-footer [data-wizard-action="back"]').click(); true`); await pause(450); };
      const step = () => evaluate(`document.querySelector('.career-wizard').dataset.step`);
      await set('.career-wizard [name="firstName"]', 'Anna'); await set('.career-wizard [name="lastName"]', 'Bianchi'); await set('.career-wizard [name="birthDate"]', '1985-04-12', ['input', 'change']);
      await set('.career-wizard [name="professionChoice"]', 'Insegnante', ['input', 'change']); await pause(300); await next();
      await wait(() => evaluate('Boolean(document.querySelector("[data-wizard-region]"))'));
      await set('[data-wizard-region]', 'Toscana', ['change']); await wait(() => evaluate('Boolean(document.querySelector("[data-wizard-municipality-search]"))'));
      await set('[data-wizard-municipality-search]', 'Siena'); await wait(() => evaluate('Boolean(document.querySelector("[data-municipality-code=\\"052032\\"]"))'));
      await evaluate(`document.querySelector('[data-municipality-code="052032"]').click(); true`); await pause(300);
      await next(); await evaluate(`document.querySelector('[data-level="comunale"]').click(); true`); await pause(300); await next();
      assert.equal(await step(), '4', 'Si arriva al passo del partito');
      await evaluate(`document.querySelector('[data-party-mode="new"]').click(); true`); await wait(() => evaluate('Boolean(document.querySelector("[name=partyOrientation]"))'));
      await set('[name="partyName"]', 'Lista Civica Prova'); await set('[name="partyAbbreviation"]', 'LCP'); await set('[name="partyDescription"]', 'Un partito di prova per il test.');
      // the orientation is the field in question: left empty first, the message must say which field is missing
      const options = await evaluate(`[...document.querySelector('[name=partyOrientation]').options].map(o => o.value)`);
      assert.deepEqual(options, ORIENTATIONS, 'Il selettore offre le nove opzioni');
      if (how !== 'predefinita') {
        const idx = ORIENTATIONS.indexOf(orientation);
        await evaluate(`(() => { const el = document.querySelector('[name=partyOrientation]'); el.selectedIndex = ${idx}; ${how === 'input+change' ? "el.dispatchEvent(new Event('input', { bubbles: true }));" : ''} el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
        await pause(250);
      }
      // the draft holds the choice; it is still the one shown after a redraw (a step back and forward)
      await next();
      const after = await step();
      const message = await evaluate(`document.querySelector('.wizard-errors, [role=alert], .wizard-error')?.textContent ?? ''`);
      assert.equal(after, '5', `${how} · ${orientation}: il wizard prosegue (messaggio: ${message.slice(0, 120)})`);
      await back();
      assert.equal(await step(), '4');
      const shown = await evaluate(`document.querySelector('[name=partyOrientation]').value`);
      assert.equal(shown, orientation, `${how} · ${orientation}: dopo il ritorno la scelta è quella fatta (${shown})`);
      await next(); await next(); // advanced, summary
      assert.equal(await step(), '6');
      await evaluate(`document.querySelector('.wizard-footer [data-wizard-action="finish"]').click(); true`);
      await wait(() => evaluate('Boolean(document.querySelector(".page-wrap"))'), 30000);
      const saved = await evaluate(`(async () => { const s = (await import('/src/core/store.js?v=${version}')).store.getState(); const found = []; const walk = (v, depth) => { if (!v || typeof v !== 'object' || depth > 7) return; if (v.name === 'Lista Civica Prova' && v.orientation) found.push(v.orientation); for (const x of Object.values(v)) walk(x, depth + 1); }; walk(s, 0); return { mode: s.career.gameMode, orientation: found[0] }; })()`);
      assert.equal(saved.mode, 'sandbox'); assert.equal(saved.orientation, orientation, `${how} · ${orientation}: il partito creato ha l’orientamento scelto`);
      assert.deepEqual(errors, [], 'Nessun errore JavaScript');
    });
  }
  checks.push(`${how}: ${list.length} orientament${list.length > 1 ? 'i' : 'o'}`);
}
// a field of the new party left empty: a clear message that names it
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport }) => {
  await viewport(390, 844, true);
  await evaluate(`localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })); true`);
  await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu]"))')); await pause(600);
  await evaluate(`document.querySelector('[data-menu="nuova"]:not([disabled])').click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".wizard-mode-gate"))'));
  await evaluate(`document.querySelector('[data-wizard-mode="sandbox"]').click(); document.querySelector('[data-wizard-begin]')?.click(); true`);
  await wait(() => evaluate('Boolean(document.querySelector(".career-wizard [name=firstName]"))'));
  const set = (selector, value, events = ['input']) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; for (const e of ${JSON.stringify(events)}) el.dispatchEvent(new Event(e, { bubbles: true })); return true; })()`);
  const next = async () => { await evaluate(`document.querySelector('.wizard-footer [data-wizard-action="next"]').click(); true`); await pause(450); };
  await set('.career-wizard [name="firstName"]', 'Anna'); await set('.career-wizard [name="lastName"]', 'Bianchi'); await set('.career-wizard [name="birthDate"]', '1985-04-12', ['input', 'change']);
  await set('.career-wizard [name="professionChoice"]', 'Insegnante', ['input', 'change']); await pause(300); await next();
  await wait(() => evaluate('Boolean(document.querySelector("[data-wizard-region]"))'));
  await set('[data-wizard-region]', 'Toscana', ['change']); await wait(() => evaluate('Boolean(document.querySelector("[data-wizard-municipality-search]"))'));
  await set('[data-wizard-municipality-search]', 'Siena'); await wait(() => evaluate('Boolean(document.querySelector("[data-municipality-code=\\"052032\\"]"))'));
  await evaluate(`document.querySelector('[data-municipality-code="052032"]').click(); true`); await pause(300);
  await next(); await evaluate(`document.querySelector('[data-level="comunale"]').click(); true`); await pause(300); await next();
  await evaluate(`document.querySelector('[data-party-mode="new"]').click(); true`); await wait(() => evaluate('Boolean(document.querySelector("[name=partyOrientation]"))'));
  await set('[name="partyName"]', 'Lista Civica Prova'); await set('[name="partyAbbreviation"]', 'LCP'); // no description
  await next();
  assert.equal(await evaluate(`document.querySelector('.career-wizard').dataset.step`), '4', 'Con la descrizione mancante non si prosegue');
  const text = await evaluate(`document.querySelector('.career-wizard').textContent`);
  assert.ok(/Inserisci una descrizione/.test(text), 'Il messaggio dice quale campo manca');
  // the message is in view (the form is long, the message sits above it) and the field is marked and focused
  const view = await evaluate(`(() => { const b = document.querySelector('.career-wizard .wizard-body').getBoundingClientRect(), e = document.querySelector('.career-wizard .wizard-errors').getBoundingClientRect(), f = document.querySelector('[name=partyDescription]'); return { inView: e.bottom > b.top && e.top < b.bottom, invalid: f.getAttribute('aria-invalid'), focused: document.activeElement === f }; })()`);
  assert.deepEqual(view, { inView: true, invalid: 'true', focused: true }, 'Il messaggio è visibile e il campo è evidenziato');
  checks.push('campo mancante: messaggio chiaro');
});
console.log(`Sandbox e nuovo partito verificati nel browser: ${checks.join(' · ')}.`);
