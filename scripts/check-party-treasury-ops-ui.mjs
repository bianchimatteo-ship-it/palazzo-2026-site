// The operations of the party treasury in the real interface (Chrome), as the leader of the party: the cards (cost from the treasury, days, time, what they may bring, consequences, risk), «Avvia» works and moves the money
// of the PARTY (not the player's), a started operation closes its button and the others keep their size, the register shows it, no horizontal scroll from 320 to 1280 px; in English with no Italian left.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Operazioni della tesoreria (pagina) saltate: Chrome non trovato.'); process.exit(0); }
for (const language of ['it', 'en']) {
  await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version, screenshot }) => {
    const T = (it, en) => language === 'en' ? en : it;
    await createCareerInPage({ evaluate, version }, { weeks: 2 });
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: '${language}', weeklyReport: 'off' })); true`);
    await openCareer({ evaluate, goto, waitFor: wait });
    await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); s.game.party.affiliation = 'founder'; s.game.party.rank = 5; s.game.party.org.treasury.balance = 30000; s.game.week.ap = 6; return true; })()`);
    await viewport(1280, 900, false); await pause(300);
    await evaluate(`location.hash = '#finanze'; true`); await pause(1200);
    await evaluate(`(() => { const d = document.querySelector('details[data-remember*="fin-tesoreria"], details[data-fold="fin-tesoreria"], #fin-tesoreria'); if (d && d.tagName === 'DETAILS') d.open = true; document.querySelectorAll('details').forEach(x => { if (/tesoreria del partito|party treasury/i.test(x.textContent.slice(0, 120))) x.open = true; }); return true; })()`); await pause(600);
    const cards = await evaluate(`document.querySelectorAll('.party-op-card').length`);
    assert.ok(cards >= 10, `Le schede delle operazioni del partito (${cards}).`);
    const card = await evaluate(`(() => { const c = document.querySelector('.party-op-card'); return { chips: [...c.querySelectorAll('.op-chips li')].map(li => li.querySelector('b').textContent.trim()), button: Boolean(c.querySelector('[data-party-op-start]')), note: c.querySelector('.invest-note').textContent }; })()`);
    assert.deepEqual(card.chips.slice(0, 2), [T('Costo', 'Cost'), T('Tempi', 'Timing')]); assert.ok(card.chips.includes(T('Rischio', 'Risk')) && card.button);
    if (language === 'en') {
      const text = await evaluate(`(async () => { const I = await import('/src/core/i18n.js?v=${version}'); const root = document.querySelector('.treasury-panel'); const t = root ? root.innerText : ''; return { residual: I.residualItalian(t), sanity: I.residualItalian('la tesoreria del partito che decide'), length: t.length }; })()`);
      assert.ok(text.length > 1000, 'Il pannello c’è.'); assert.ok(text.sanity, 'Il rilevatore dell’italiano è attivo.'); assert.equal(text.residual, null, `Nessun testo italiano nel pannello inglese (parola: ${text.residual}).`);
    }
    // start one: the party's money moves, the player's does not, the card closes and the other cards keep their size
    const before = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const g = store.getState().game; return { treasury: g.party.org.treasury.balance, funds: g.resources.funds, heights: [...document.querySelectorAll('.party-op-card')].map(c => Math.round(c.getBoundingClientRect().height)), id: document.querySelector('.party-op-card [data-party-op-start]:not([disabled])').dataset.partyOpStart }; })()`);
    await evaluate(`document.querySelector('[data-party-op-start="${before.id}"]').click(); true`); await pause(900);
    const after = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const g = store.getState().game; const c = document.querySelector('[data-party-op="${before.id}"]'); return { treasury: g.party.org.treasury.balance, funds: g.resources.funds, op: g.party.org.treasury.ops[0]?.opId, disabled: c?.querySelector('[data-party-op-start]')?.disabled, register: Boolean(document.querySelector('[data-party-ops-register]')), heights: [...document.querySelectorAll('.party-op-card')].map(c => Math.round(c.getBoundingClientRect().height)) }; })()`);
    assert.ok(after.treasury < before.treasury, 'La tesoreria del partito scende.'); assert.equal(after.funds, before.funds, 'I fondi personali no.'); assert.equal(after.op, before.id); assert.equal(after.disabled, true, 'Il pulsante si chiude: è in corso.'); assert.ok(after.register, 'Il registro mostra l’operazione.');
    assert.equal(after.heights.length, before.heights.length);
    const grew = after.heights.filter((h, i) => Math.abs(h - before.heights[i]) > 24).length;
    assert.ok(grew <= 1, `Avviare un’operazione non cambia la dimensione delle altre schede (${grew} cambiate oltre 24 px).`);
    for (const w of [320, 360, 375, 390, 430, 768, 1024, 1280]) {
      await viewport(w, w < 700 ? 844 : 900, w < 700); await pause(350);
      const m = await evaluate(`({ scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, out: [...document.querySelectorAll('.party-op-card')].some(c => c.getBoundingClientRect().right > innerWidth + 1) })`);
      assert.ok(m.scroll <= 1, `${w}px: nessuno scorrimento orizzontale (${m.scroll}).`); assert.ok(!m.out, `${w}px: nessuna scheda esce dallo schermo.`);
      if (process.env.QA_SHOT_DIR && [320, 390, 1280].includes(w)) { await evaluate(`document.querySelector('.party-op-card')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await pause(300); await screenshot(`${process.env.QA_SHOT_DIR}/tesoreria-operazioni-${language}-${w}.png`); }
    }
    assert.deepEqual(errors, [], 'Nessun errore JavaScript.');
  });
}
console.log('check-party-treasury-ops-ui: ok');
