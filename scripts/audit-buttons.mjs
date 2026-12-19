// Audit of the buttons: for each page, every visible button/link-button whose background is green (hue 90–170°, saturation > 18%, not nearly black) is listed with its classes and text,
// so each green button is either intentional (a real game action: .scene-take, .hq-choice.is-main, .cta-hero, .advance-button, shop/reward) or fixed. Prints a summary by class.
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Audit pulsanti: Chrome non trovato.'); process.exit(0); }
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ['home', 'partito', 'persone', 'finanze', 'elezioni', 'sondaggi', 'istituzioni', 'leggi', 'paese', 'diplomazia', 'percorso', 'carriera', 'governo', 'parlamento', 'multiplayer'];
const found = new Map();
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 20, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor }); await viewport(1280, 900);
  for (const page of pages) {
    await evaluate(`location.hash = '#${page}'; true`); await pause(900);
    for (let i = 0; i < 3; i++) { await evaluate(`[...document.querySelectorAll('button')].find(b => /^(Chiudi|Continua)$/.test(b.innerText.trim()))?.click(); true`); await pause(200); }
    await evaluate(`document.querySelectorAll('details').forEach(d => d.setAttribute('open', '')); true`); await pause(300);
    const list = await evaluate(`(() => { const out = []; const hue = c => { const m = c.match(/rgba?\\((\\d+), (\\d+), (\\d+)(?:, ([\\d.]+))?\\)/); if (!m) return null; const [r, g, b] = [m[1], m[2], m[3]].map(x => x / 255); const a = m[4] === undefined ? 1 : Number(m[4]); if (a < .5) return null; const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2; if (max === min) return null; const d = max - min, s = l > .5 ? d / (2 - max - min) : d / (max + min); let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return { h, s, l }; }; for (const el of document.querySelectorAll('button, a.primary-button, a.secondary-button, [role=button]')) { const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; const cs = getComputedStyle(el); const imgs = cs.backgroundImage; const bgs = [cs.backgroundColor]; if (imgs && imgs !== 'none') for (const m of imgs.matchAll(/rgba?\\([^)]+\\)|#[0-9a-f]{6}/gi)) { let c = m[0]; if (c[0] === '#') c = 'rgb(' + [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(', ') + ')'; bgs.push(c); } const green = bgs.some(c => { const x = hue(c); return x && x.h >= 90 && x.h <= 170 && x.s > .18 && x.l > .1; }); if (green) out.push({ cls: (el.className || '').toString().trim().replace(/\\s+/g, '.'), text: el.innerText.trim().slice(0, 28), scope: el.closest('[class]')?.parentElement?.className.toString().slice(0, 24) }); } return out; })()`);
    for (const item of list) { const key = `${item.cls}`; const entry = found.get(key) ?? { pages: new Set(), texts: new Set() }; entry.pages.add(page); entry.texts.add(item.text); found.set(key, entry); }
  }
});
for (const [cls, entry] of [...found].sort((a, b) => b[1].pages.size - a[1].pages.size)) console.log(`${cls || '(nessuna classe)'} · ${[...entry.pages].join(',')} · «${[...entry.texts].slice(0, 3).join('», «')}»`);
console.log(`Pulsanti verdi distinti: ${found.size}`);
