// Every circular avatar of the game is a perfect circle (ZIP50): on the pages that draw people (Persone e liste, Vita di partito, Profilo, Home), at desktop and phone widths, each circle is as wide as it is tall
// (within one pixel), has a border radius of at least half its side, is not squeezed by its row (flex-shrink 0 or a fixed square) and a photo inside it is covered, never stretched (object-fit: cover).
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Avatar circolari: Chrome non trovato, controllo saltato.'); process.exit(0); }
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const CIRCLES = '.pp-avatar,.pp-face,.player-avatar,.admin-avatar,.hero-avatar,.cl-avatar,.eh-cand-avatar,.avatar,.identity-portrait,.pa-avatar,.mp-friend-badge,.mp-mark:not(.has-logo)';
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 20, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  let seen = 0;
  for (const [w, h] of [[1280, 900], [390, 844], [320, 700]]) {
    for (const route of ['#persone', '#partito', '#profilo', '#home']) {
      await viewport(w, h); await evaluate(`location.hash = ${JSON.stringify(route)}; true`); await pause(900);
      for (let i = 0; i < 3; i++) { await evaluate(`[...document.querySelectorAll('button')].find(b => /^(Chiudi|Continua)$/.test(b.innerText.trim()))?.click(); true`); await pause(200); }
      const bad = await evaluate(`(() => { const out = []; let count = 0; for (const el of document.querySelectorAll(${JSON.stringify(CIRCLES)})) { const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue; count++; const cs = getComputedStyle(el); const radius = parseFloat(cs.borderTopLeftRadius) || 0; const pct = /%/.test(cs.borderTopLeftRadius) ? parseFloat(cs.borderTopLeftRadius) : (radius / Math.min(r.width, r.height)) * 100; if (Math.abs(r.width - r.height) > 1.01 || pct < 49) out.push(el.className + ' ' + Math.round(r.width * 10) / 10 + 'x' + Math.round(r.height * 10) / 10 + ' r' + Math.round(pct)); for (const img of el.querySelectorAll('img')) { if (getComputedStyle(img).objectFit !== 'cover') out.push('img ' + el.className + ' ' + getComputedStyle(img).objectFit); } } return { out, count }; })()`);
      seen += bad.count;
      ok(bad.out.length === 0, `${route} a ${w} px: tutti i cerchi sono cerchi (${bad.out.slice(0, 4).join(' | ')})`);
    }
  }
  ok(seen >= 20, `avatar circolari esaminati: ${seen}`);
  ok(errors.length === 0, `nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
});
console.log(`Avatar circolari verificati: ${n} controlli superati.`);
