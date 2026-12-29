// The chosen language when a file of its dictionary does not arrive (a slow or unstable network): one lost request, or three, do not leave the game in Italian for the whole session; a dictionary that is
// missing for good leaves a working game in Italian, which takes the chosen language back by itself when the file is there again — and never against a player who has chosen Italian meanwhile.
import assert from 'node:assert/strict';
import { withBrowser } from './lib/browser.mjs';

let count = 0; const ok = (value, label) => { assert.ok(value, label); count++; };
// (the case of the player who changes their mind runs in a browser of its own: a file already read once can come from the memory of the browser, and nothing would be lost)
for (const [lang, file, word, part] of [['en', 'en-ui-8.js', 'New game', 'lost'], ['en', 'en-ui-8.js', 'New game', 'choice'], ['fr', 'fr-ui-book.js', 'Nouvelle partie', 'lost'], ['fr', 'fr-ui-book.js', 'Nouvelle partie', 'choice']]) {
  await withBrowser(async ({ evaluate, send, goto, pause, version }) => {
    let lost = 0, budget = 0;
    send.onEvent = data => { if (data.method !== 'Fetch.requestPaused') return false; const id = data.params.requestId; if (lost < budget) { lost++; send('Fetch.failRequest', { requestId: id, errorReason: 'ConnectionReset' }).catch(() => {}); } else send('Fetch.continueRequest', { requestId: id }).catch(() => {}); return true; };
    await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Fetch.enable', { patterns: [{ urlPattern: `*${file}*` }] });
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: '${lang}' })); true`);
    const seen = async () => evaluate(`(async () => { const m = await import('/src/core/i18n.js?v=${version}'); return { lang: m.getLanguage(), html: document.documentElement.lang, text: document.querySelector('[data-menu="nuova"]')?.textContent ?? '', saved: JSON.parse(localStorage.getItem('politicando.settings.v1')).language }; })()`);
    const until = async (test, ms) => { const end = Date.now() + ms; for (;;) { const now = await seen(); if (test(now) || Date.now() > end) return now; await pause(250); } };
    if (part === 'lost') {
    for (const times of [0, 1, 2]) {
      lost = 0; budget = times; await goto('');
      const now = await until(state => state.text.toLowerCase().includes(word.toLowerCase()), 9000);
      ok(lost === times, `${lang}: ${times} richieste perse davvero (${lost})`);
      ok(now.lang === lang && now.html === lang && now.text.toLowerCase().includes(word.toLowerCase()), `${lang}: con ${times} richieste perse il gioco si apre nella lingua scelta (${JSON.stringify(now)})`);
    }
    // missing for longer than the first attempts: Italian, the choice kept, then the language comes back alone
    lost = 0; budget = 3; await goto('');
    const italian = await until(state => /nuova partita/i.test(state.text), 9000);
    ok(italian.lang === 'it' && /nuova partita/i.test(italian.text) && italian.saved === lang, `${lang}: senza dizionario il gioco funziona in italiano e la scelta resta (${JSON.stringify(italian)})`);
    const back = await until(state => state.text.toLowerCase().includes(word.toLowerCase()), 14000);
    ok(back.lang === lang && back.html === lang && back.text.toLowerCase().includes(word.toLowerCase()), `${lang}: la lingua scelta torna da sola (${JSON.stringify(back)})`);
    return;
    }
    // a player who chooses Italian meanwhile keeps Italian
    budget = 3; await goto('');
    const before = await seen(); ok(lost === 3 && before.lang === 'it', `${lang}: tre richieste perse, si parte in italiano (${lost}, ${before.lang})`);
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it' })); true`); await pause(7000);
    const kept = await seen(); ok(kept.lang === 'it' && kept.saved === 'it' && /nuova partita/i.test(kept.text), `${lang}: chi ha scelto l’italiano resta in italiano (${JSON.stringify(kept)})`);
  });
}
console.log(`Dizionario perso in rete: ${count} controlli superati (inglese e francese; una, due e tre richieste perse).`);
