// The seasonal Christmas layer: active from 5 Dec 2026 to 6 Jan 2027 included, off at 00:00 of 7 Jan 2027 (Europe/Rome), by the REAL date of the device;
// confined to src/seasonal.css under html[data-season="natale"], with prefers-reduced-motion respected and no gameplay rule reading it. Then in Chrome: on and off look.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
const { activeSeason, applySeason, romeDay, untilChange } = await import('../src/core/season.js');
let n = 0; const ok = text => { n++; console.log(`  ok  ${text}`); };

// ---- dates (instants chosen at the Rome midnight, winter time = UTC+1) ----
const at = iso => new Date(iso);
assert.equal(activeSeason(at('2026-12-04T12:00:00Z')), null); ok('4 December: off');
assert.equal(activeSeason(at('2026-12-04T22:59:59Z')), null); ok('4 December 23:59:59 Rome: still off');
assert.equal(activeSeason(at('2026-12-04T23:00:00Z')), 'natale'); ok('5 December 00:00 Rome: on');
assert.equal(activeSeason(at('2026-12-05T12:00:00Z')), 'natale'); ok('5 December: on');
assert.equal(activeSeason(at('2026-12-25T12:00:00Z')), 'natale'); ok('25 December: on');
assert.equal(activeSeason(at('2027-01-06T12:00:00Z')), 'natale'); ok('6 January: on');
assert.equal(activeSeason(at('2027-01-06T22:59:59Z')), 'natale'); ok('6 January 23:59:59 Rome: still on (last day included)');
assert.equal(activeSeason(at('2027-01-06T23:00:00Z')), null); ok('7 January 00:00 Rome: off');
assert.equal(activeSeason(at('2027-01-07T12:00:00Z')), null); ok('7 January: off');
assert.equal(activeSeason(at('2027-07-15T12:00:00Z')), null); assert.equal(activeSeason(at('2026-11-30T12:00:00Z')), null); ok('summer and November: off');
assert.equal(romeDay(at('2026-12-04T23:30:00Z')), '2026-12-05'); ok('the day is the one of Europe/Rome, not of UTC');
{ const end = Date.parse('2027-01-06T23:00:00.000Z'); assert.deepEqual([end - 1, end, end + 1].map(ms => activeSeason(new Date(ms))), ['natale', null, null]); assert.deepEqual([untilChange(new Date(end - 1)), untilChange(new Date(end - 90_000)), untilChange(new Date(end - 86_400_000)), untilChange(new Date(end))], [1, 90_000, 600_000, 600_000]); ok('one millisecond before, at the instant, one after; an open page changes in that very moment'); }
const fake = { dataset: {} }; assert.equal(applySeason(fake, at('2026-12-10T12:00:00Z')), 'natale'); assert.equal(fake.dataset.season, 'natale'); applySeason(fake, at('2027-02-01T12:00:00Z')); assert.equal(fake.dataset.season, undefined); ok('applySeason sets and removes data-season');

// ---- the layer is separate, light and respects motion ----
const css = await readFile(new URL('../src/seasonal.css', import.meta.url), 'utf8');
const bodyOf = css.replace(/\/\*[\s\S]*?\*\//g, '');
const selectors = [...bodyOf.matchAll(/(?:^|[}{])\s*([^{}@]+?)\s*\{/g)].map(m => m[1].trim().replace(/\([^()]*\)/g, '()')).filter(sel => sel && !/^(to|from)$/.test(sel));
assert.ok(selectors.length > 5 && selectors.every(sel => sel.split(',').every(part => /^(html\[data-season="natale"\]|\.xmas-(lights|snow)|0%|50%|100%)/.test(part.trim()))), `Ogni regola di seasonal.css sta sotto html[data-season="natale"] (fuori: ${selectors.filter(sel => !sel.split(',').every(part => /^(html\[data-season="natale"\]|\.xmas-(lights|snow)|0%|50%|100%)/.test(part.trim()))).join(' | ')}).`); ok('every rule of seasonal.css is under html[data-season="natale"] (removable layer)');
assert.match(css, /prefers-reduced-motion: reduce\)[^}]*animation: none/); assert.match(css, /:not\(\[data-ui-motion="off"\]\)[^{]*\.xmas-snow \.far \{ animation:/); assert.ok(!/\.xmas-snow[^{]*\{[^}]*animation:[^}]*\}/.test(css.replace(/html\[data-season="natale"\]:not\(\[data-ui-motion="off"\]\)[^{]*\{[^}]*\}/g, '').replace(/@media[^{]*\{[^}]*\{[^}]*\}[^}]*\}/g, ''))); ok('prefers-reduced-motion and the interface motion setting stop the only animation');
assert.ok(!/@import|filter:\s*blur/.test(css) && [...css.matchAll(/url\("([^"]*)"\)/g)].every(m => /^data:image\/svg/.test(m[1])) && !/url\((?!\))/.test(css.replace(/url\("[^"]*"\)/g, 'url()')) && !/https?:\/\//.test(css.replace(/url\("[^"]*"\)/g, ''))); ok('only local inline SVG tiles, no imports, no blur, no network');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8'); assert.match(index, /seasonal\.css\?v=/); ok('one stylesheet link, one file');
const users = []; const walk = async dir => { for (const e of await readdir(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) { if (!/i18n|node_modules/.test(e.name)) await walk(p); } else if (/\.js$/.test(e.name) && /(?:core\/|\.\/)season\.js/.test(await readFile(p, 'utf8'))) users.push(p.split('/src/')[1]); } };
await walk(new URL('../src', import.meta.url).pathname); assert.deepEqual(users.filter(f => f !== 'core/season.js').sort(), ['core/settings.js', 'ui/app.js', 'ui/menu.js'], `solo app.js usa il livello stagionale (${users})`); ok('only the page shell reads the season (no gameplay module)');

// ---- Chrome: on, then off ----
if (chromeAvailable) {
  const shots = process.env.XMAS_SHOTS;
  await withBrowser(async ({ evaluate, viewport, screenshot, waitFor: wait, errors, goto, send, pause }) => {
    await viewport(390, 800, true);
    const season = () => evaluate(`document.documentElement.dataset.season ?? null`);
    const decor = () => evaluate(`document.querySelector('.xmas-lights') ? getComputedStyle(document.querySelector('.xmas-lights')).display : 'none'`);
    const flip = iso => evaluate(`(async () => { const m = await import('/src/core/season.js'); return m.applySeason(document.documentElement, new Date('${iso}')); })()`);
    assert.equal(await flip('2026-12-04T12:00:00Z'), null); assert.equal(await season(), null); assert.equal(await decor(), 'none'); ok('Chrome 4 December: no decoration');
    assert.equal(await flip('2026-12-05T12:00:00Z'), 'natale'); assert.equal(await season(), 'natale'); assert.notEqual(await decor(), 'none'); ok('Chrome 5 December: garland on');
    const overflow = await evaluate(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`); assert.equal(overflow, false); ok('no horizontal overflow with the theme on');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.xmas-snow')).pointerEvents`), 'none'); assert.equal(await evaluate(`getComputedStyle(document.querySelector('.xmas-lights')).pointerEvents`), 'none'); ok('snow and lights never capture a tap');
    assert.equal(await evaluate(`document.querySelectorAll('.xmas-snow i').length`), 3); ok('three snow depth layers');
    assert.equal(await evaluate(`document.documentElement.dataset.xmasSnow ?? 'on'`) !== 'off', true);
    await evaluate(`document.documentElement.dataset.xmasSnow = 'off'`); assert.equal(await evaluate(`getComputedStyle(document.querySelector('.xmas-snow')).display`), 'none'); assert.notEqual(await decor(), 'none'); ok('snow off: the snow disappears, lights and garland stay');
    await evaluate(`document.documentElement.dataset.xmasSnow = 'on'`); assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.xmas-snow')).display`), 'none'); ok('snow on again');
    if (shots) { await screenshot(`${shots}/natale-attivo-390.png`); }
    assert.equal(await flip('2027-01-07T00:00:00+01:00'), null); assert.equal(await decor(), 'none'); ok('Chrome 7 January 00:00: off again');
    // the real thing: the clock of the page stands two seconds before the end; the page is left open, then reloaded and moved around
    const END = Date.parse('2027-01-06T23:00:00.000Z');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const Real = Date, shift = ${END} + (Number(sessionStorage.getItem('prova-dopo')) || -8000) - Real.now(); globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + shift); } static now() { return Real.now() + shift; } }; })();` });
    const left = () => evaluate(`[document.documentElement.dataset.season ?? null, document.querySelectorAll('[class*="xmas"], [class*="natale"], [data-season="natale"]').length, document.getAnimations().filter(a => /xmas|neve|snow/i.test(a.animationName ?? '')).length]`);
    await goto(); assert.equal(await season(), 'natale'); ok('eight seconds before the end: still on after a reload');
    await wait(async () => (await season()) === null, 15000); assert.deepEqual(await left(), [null, 0, 0]); ok('at the end the open page loses lights, snow and animations by itself');
    await evaluate(`sessionStorage.setItem('prova-dopo', '1000')`); await goto(); assert.deepEqual(await left(), [null, 0, 0]); ok('a reload after the end: nothing comes back');
    for (const view of ['nuova', 'impostazioni', 'guida']) { await evaluate(`document.querySelector('[data-menu="${view}"]')?.click()`); await pause(400); assert.deepEqual(await left(), [null, 0, 0]); if (view === 'impostazioni') assert.ok(!/Neve natalizia/.test(await evaluate('document.body.innerText'))); await goto(); } ok('nor on the other screens; the snow setting goes away with the theme');
    assert.deepEqual(errors, [], 'Nessun errore in pagina.');
  }, { language: 'it' });
}
// the lights at the top fade out by themselves: every halo ends inside the drawing it belongs to, and the strip is as high as the drawing
{ const css = await readFile(new URL('../src/seasonal.css', import.meta.url), 'utf8'); let halos = 0;
  for (const rule of css.split('\n').filter(line => /xmas-lights/.test(line) && /data:image/.test(line))) { const svg = decodeURIComponent(rule.match(/url\("(data:[^"]+)"/)[1]), high = Number(svg.match(/viewBox="0 0 192 (\d+)"/)[1]); assert.ok(rule.includes(`192px ${high}px`) || /::(before|after)/.test(rule), 'tessera alta quanto il disegno'); for (const [, cy, r] of svg.matchAll(/cy="(\d+)" r="(\d+)" fill="url/g)) { halos++; assert.ok(Number(cy) + Number(r) <= high, `alone tagliato: ${cy}+${r} > ${high}`); } }
  assert.ok(halos >= 8); ok('the halo of the lights is never cut by its own drawing'); }
console.log(`Tema natalizio verificato: ${n} controlli (date simulate 4 dic spento, 5 dic acceso, 6 gen acceso, 7 gen spento; livello CSS separato; movimento rispettato).`);
