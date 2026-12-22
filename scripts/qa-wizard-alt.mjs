// QA of the creator for an ALTERNATIVE career and of the starting situations: the four screens (identity, scenario with office/date/situation, advanced, summary), no territory,
// no candidacy, no party screen; the career is created through the real buttons and starts on the desk of its role with the situation applied. Also a classic career with a
// starting situation from the advanced screen. Output folder: argv[2]; widths: QA_WIDTHS (default 1280,390).
import { withBrowser } from './lib/browser.mjs';
import assert from 'node:assert/strict';
const out = process.argv[2] ?? '.';
const WIDTHS = (process.env.QA_WIDTHS ?? '1280,390').split(',').map(Number);
await withBrowser(async b => {
  const { evaluate, viewport, goto, waitFor, pause, screenshot } = b;
  const confirmSel = '[data-confirm]';
  const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el?.click(); return Boolean(el); })()`);
  const next = async () => { await click('[data-wizard-action="next"]'); await pause(600); };
  const identity = async () => {
    for (const [sel, value] of [['[name=firstName]', 'Elena'], ['[name=lastName]', 'Corsini'], ['[name=birthDay]', '3'], ['[name=birthMonth]', '7'], ['[name=birthYear]', '1978']]) await set(sel, value);
    await evaluate(`(() => { const s = document.querySelector('[name=professionChoice], [name=previousProfession]'); if (s && s.tagName === 'SELECT') { s.selectedIndex = Math.min(1, s.options.length - 1); s.dispatchEvent(new Event('change', { bubbles: true })); } else if (s) { s.value = 'Avvocata'; s.dispatchEvent(new Event('input', { bubbles: true })); } return true; })()`);
  };
  const open = async () => {
    await goto(); await evaluate(`localStorage.clear(); localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it' })); localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })), true`); await goto();
    await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu=nuova]"))')); await pause(800);
    // the absolute monarchy and the regime crisis need their right: this visual check brings it (without it: check-mode-access.mjs)
    await evaluate(`(async () => { const stamp = document.querySelector('script[src*="main.js"]').src.split('?')[1]; (await import('/src/data/mode-access.js?' + stamp)).setModeRights(() => true); return true; })()`);
    await click('[data-menu=nuova]'); await waitFor(() => evaluate('Boolean(document.querySelector("[data-wizard-mode]"))'));
  };
  for (const width of WIDTHS) {
    await viewport(width, width < 500 ? 844 : 1000);
    // ---- alternative: absolute monarchy, the heir, regime crisis, three months later
    await open();
    await click('[data-wizard-mode="alt:monarchia-assoluta"]'); await waitFor(() => evaluate('Boolean(document.querySelector(".wizard-roles"))'));
    await click('[data-wizard-role="erede"]'); await pause(300); await click('[data-wizard-begin]'); await waitFor(() => evaluate('Boolean(document.querySelector("[name=birthDay]"))'));
    const chips = await evaluate(`[...document.querySelectorAll('.wizard-chips b')].map(e => e.innerText)`);
    assert.deepEqual(chips, ['Identità', 'Scenario', 'Avanzate', 'Riepilogo'], 'Quattro passaggi nella carriera alternativa');
    await identity(); await next();
    const scen = await evaluate(`({ title: document.querySelector('#wizard-title')?.innerText, roles: document.querySelectorAll('[data-wizard-role]').length, chosen: document.querySelector('[data-wizard-role].selected')?.dataset.wizardRole, situations: [...document.querySelectorAll('[name=situation]')].map(e => e.value), territory: Boolean(document.querySelector('[data-wizard-region]')), overflow: document.documentElement.scrollWidth > innerWidth })`);
    assert.equal(scen.chosen, 'erede'); assert.ok(scen.situations.includes('crisi-regime') && !scen.situations.includes('governo-caduto'), 'Situazioni compatibili con lo scenario'); assert.equal(scen.territory, false);
    await click('[name=situation][value="crisi-regime"]'); assert.equal(await evaluate(`document.querySelectorAll('[name=startDay], [name=startMonth], [name=startYear], [data-start-preset]').length`), 0, 'Nessuna scelta della data: è una sola per tutti.'); assert.ok(await evaluate(`Boolean(document.querySelector('[data-start-date] .wz-date-fixed b')?.textContent.trim())`), 'La data comune è mostrata.');
    await screenshot(`${out}/wizard-alt-scenario-${width}.png`);
    await next(); await next();
    const summary = await evaluate(`({ title: document.querySelector('#wizard-title')?.innerText, text: document.querySelector('.summary-sheet')?.innerText ?? '' })`);
    assert.match(summary.text, /Transizione o crisi di regime/); assert.match(summary.text, /Erede/);
    await screenshot(`${out}/wizard-alt-riepilogo-${width}.png`);
    await click('[data-wizard-action="finish"]'); await pause(800);
    await click('[data-confirm="ok"], [data-confirm="confirm"]');
    await waitFor(() => evaluate('Boolean(document.querySelector("[data-power-home]"))'), 90000); await pause(900);
    const created = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=' + (document.querySelector('script[src*="main.js"]')?.src.split('v=')[1] ?? '')); const s = store.getState(); return { role: s.regime?.playerRole, kind: document.querySelector('[data-power-home]')?.dataset.powerHome, date: s.clock.currentDate, start: s.career.start, decision: s.regime?.decision?.kind ?? null, meters: s.regime?.meters?.dissent }; })()`);
    console.log(width, JSON.stringify({ scen, created }));
    assert.equal(created.role, 'erede'); assert.equal(created.start.situation, 'crisi-regime');
    await evaluate(`document.querySelector('[data-power-home]').scrollIntoView(), true`); await pause(400);
    await screenshot(`${out}/wizard-alt-home-${width}.png`);
  }
  // ---- classic: the situation from the advanced screen (desktop only)
  await viewport(1280, 1000); await open();
  await click('[data-wizard-mode="realistica"]'); await click('[data-wizard-begin]'); await waitFor(() => evaluate('Boolean(document.querySelector("[name=birthDay]"))'));
  const classic = await evaluate(`[...document.querySelectorAll('.wizard-chips b')].map(e => e.innerText).length`);
  assert.equal(classic, 6, 'La carriera classica resta in sei passaggi');
  await identity(); await next();
  await set('[data-wizard-region]', 'Toscana'); await pause(700);
  await set('[data-wizard-municipality-search]', 'Sie'); await pause(700);
  await evaluate(`(() => { const o = [...document.querySelectorAll('[data-municipality-code]')].find(e => e.textContent.includes('Siena')); o?.click(); return Boolean(o); })()`); await pause(700);
  await next(); await next(); await next();
  await click('[data-wizard-toggle="situation"]'); await pause(400);
  const classicView = await evaluate(`({ title: document.querySelector('#wizard-title')?.innerText, situations: [...document.querySelectorAll('[name=situation]')].map(e => e.value) })`);
  console.log('classico', JSON.stringify(classicView));
  assert.ok(['governo-caduto', 'scissione', 'cambio-leadership', 'senza-maggioranza', 'elezioni-anticipate'].every(id => classicView.situations.includes(id)) && !classicView.situations.includes('crisi-regime'), 'Situazioni della carriera classica');
  await click('[name=situation][value="governo-caduto"]'); await evaluate(`document.querySelector('[data-wizard-situations]').scrollIntoView({ block: 'start' }), true`); await pause(300);
  await screenshot(`${out}/wizard-classica-situazione-1280.png`);
}, { language: 'it' });
