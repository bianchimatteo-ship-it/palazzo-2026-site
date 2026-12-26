// The roster of candidates in the real interface (Chrome): for a secretary, each territorial race shows cards side by side with the same figures, the card marks the choice (and the select that «Conferma» reads follows it),
// confirming fields the person and the candidate is kept; the cards keep their size when one is chosen; no horizontal scroll from 320 to 1280 px; Italian and English.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Rosa dei candidati (pagina) saltata: Chrome non trovato.'); process.exit(0); }
for (const language of ['it', 'en']) {
  await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version, screenshot }) => {
    const T = (it, en) => language === 'en' ? en : it;
    await createCareerInPage({ evaluate, version }, { weeks: 2 });
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: '${language}', weeklyReport: 'off' })); true`);
    await openCareer({ evaluate, goto, waitFor: wait });
    await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); s.game.party.affiliation = 'founder'; s.game.party.rank = 5; return true; })()`);
    const find = async () => { for (let i = 0; i < 60; i++) { const n = await evaluate(`document.querySelectorAll('[data-race-roster]').length`); if (n) return n; await evaluate(`location.hash = '#elezioni'; true`); await pause(600); await evaluate(`document.querySelector('[data-section-tab="elezioni"][data-section-tab-value="candidatura"]')?.click(); true`); await pause(600); } return 0; };
    await viewport(1280, 900, false); await pause(400);
    const rosters = await find(); assert.ok(rosters >= 1, 'Almeno una corsa mostra la rosa dei candidati.');
    const data = await evaluate(`(() => { const r = document.querySelector('[data-race-roster]'); const cards = [...r.querySelectorAll('.eh-cand')]; const h = cards.map(c => Math.round(c.getBoundingClientRect().height)); return { n: cards.length, fields: cards[0].querySelectorAll('.eh-cand-stats li').length, fit: Boolean(cards[0].querySelector('.eh-cand-fit b')), foot: cards[0].querySelector('.eh-cand-foot')?.textContent ?? '', hasTable: Boolean(r.querySelector('.eh-compare table')), selectKept: Boolean(document.querySelector('[data-race-pick]')), heights: h }; })()`);
    assert.ok(data.n >= 3, `Una rosa di almeno tre persone (${data.n}).`); assert.equal(data.fields, 6, 'Sei cifre confrontabili su ogni scheda.'); assert.ok(data.fit, 'L’idoneità è su ogni scheda.'); assert.ok(data.hasTable && data.selectKept);
    assert.match(data.foot, T(/simulati/, /simulated/), 'Dice che i valori sono simulati.');
    // choosing a card marks it, the select follows, nothing changes size
    const before = await evaluate(`(() => { const r = document.querySelector('[data-race-roster]'); return [...r.querySelectorAll('.eh-cand')].map(c => Math.round(c.getBoundingClientRect().height)); })()`);
    const pick = await evaluate(`(() => { const r = document.querySelector('[data-race-roster]'); const card = [...r.querySelectorAll('.eh-cand')].find(c => c.getAttribute('aria-disabled') !== 'true' && c.dataset.candValue !== 'none'); card.click(); const select = document.querySelector('[data-race-pick="' + r.dataset.raceRoster + '"]'); return { value: card.dataset.candValue, select: select.value, pressed: card.getAttribute('aria-pressed'), raceId: r.dataset.raceRoster }; })()`);
    assert.equal(pick.select, pick.value, 'Il selettore segue la scheda.'); assert.equal(pick.pressed, 'true');
    const after = await evaluate(`(() => { const r = document.querySelector('[data-race-roster]'); return [...r.querySelectorAll('.eh-cand')].map(c => Math.round(c.getBoundingClientRect().height)); })()`);
    assert.deepEqual(after, before, 'Scegliere una scheda non cambia la dimensione di nessuna scheda.');
    // confirming decides: the candidate is kept in the race
    await evaluate(`document.querySelector('[data-race-action="confirm"][data-race-id="${pick.raceId}"]').click(); true`); await pause(900);
    const saved = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const race = store.races().find(r => r.id === ${JSON.stringify(pick.raceId)}); return { status: race.status, kind: race.candidacy?.kind, hasProfile: Boolean(race.candidacy?.profile), fit: race.candidacy?.profile?.fit }; })()`);
    assert.equal(saved.status, 'confirmed'); assert.ok(saved.hasProfile && Number.isInteger(saved.fit), 'La candidatura conserva il profilo.');
    // widths: no horizontal scroll, no card out of the screen
    for (const w of [320, 360, 375, 390, 430, 768, 1024, 1280]) {
      await viewport(w, w < 700 ? 844 : 900, w < 700); await pause(350);
      const m = await evaluate(`(() => { const r = document.querySelector('[data-race-roster]'); const box = r?.getBoundingClientRect(); return { scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, out: [...(r?.querySelectorAll('.eh-cand') ?? [])].some(c => c.getBoundingClientRect().right > innerWidth + 1) , cols: r ? getComputedStyle(r.querySelector('.eh-cands')).gridTemplateColumns.split(' ').length : 0 }; })()`);
      assert.ok(m.scroll <= 1, `${w}px: nessuno scorrimento orizzontale della pagina (${m.scroll}).`); assert.ok(!m.out, `${w}px: nessuna scheda esce dallo schermo.`);
      if (w <= 480) assert.equal(m.cols, 1, `${w}px: una colonna`);
      if (process.env.QA_SHOT_DIR && [320, 390, 1280].includes(w)) { await evaluate(`document.querySelector('[data-race-roster]')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); true`); await pause(300); await screenshot(`${process.env.QA_SHOT_DIR}/rosa-candidati-${language}-${w}.png`); }
    }
    assert.deepEqual(errors, [], 'Nessun errore JavaScript.');
  });
}
console.log('check-candidate-roster-ui: ok');
