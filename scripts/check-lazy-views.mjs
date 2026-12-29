// The lazy pages of ui/lazy-views.js (seventh round: civic, people, regime, laboratory, plan tray, news, scenes, policy forms, logo editor, weekly paper, floor): every wrapper points at a real export of a
// real module, the constant PLAN_MAX copied there equals the real one, every loader is in the list prefetched when a career opens, and app.js / menu.js no longer import these modules directly (that would put
// them back into the first screen). Without this a renamed function would only fail when the page is opened.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const source = await readFile(new URL('src/ui/lazy-views.js', root), 'utf8');
const stamp = source.match(/\?v=([0-9-]+)/)[1];
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; };
const loaders = [...source.matchAll(/^\s*'([a-z-]+)': \(\) => import\('\.\/([a-z-]+)\.js/gm)].map(item => [item[1], item[2]]);
ok(loaders.length >= 40, `I caricatori sono ${loaders.length}.`);
for (const [name, file] of loaders) ok(name === file || name === 'guide-manual', `${name}: il nome è quello del file (${file}).`);
const wrappers = [...source.matchAll(/export const (\w+) = (?:html|sync|syncOr)\('([a-z-]+)', '(\w+)'/g)].map(item => ({ exported: item[1], module: item[2], fn: item[3] }));
ok(wrappers.length >= 60, `Le funzioni avvolte sono ${wrappers.length}.`);
const loaded = new Map();
for (const item of wrappers) {
  ok(loaders.some(([name]) => name === item.module), `${item.exported}: il modulo «${item.module}» ha un caricatore.`);
  if (!loaded.has(item.module)) loaded.set(item.module, await import(new URL(`src/ui/${item.module === 'guide-manual' ? '../data/guide-manual' : item.module}.js?v=${stamp}`, root).href));
  ok(typeof loaded.get(item.module)[item.fn] === 'function', `${item.exported}: «${item.fn}» esiste in ${item.module}.js.`);
}
const plan = await import(new URL(`src/ui/plan-view.js?v=${stamp}`, root).href);
const lazy = await import(new URL(`src/ui/lazy-views.js?v=${stamp}`, root).href);
ok(lazy.PLAN_MAX === plan.PLAN_MAX, `PLAN_MAX: ${lazy.PLAN_MAX} nel caricamento pigro, ${plan.PLAN_MAX} nel modulo.`);
const order = source.match(/const ORDER = \[([^\]]+)\]/)[1].match(/'([a-z-]+)'/g).map(item => item.replaceAll("'", ''));
const SEVENTH = ['civic-view', 'country-scene-view', 'floor-view', 'lab-view', 'logo-editor-view', 'news-view', 'people-view', 'plan-view', 'policy-mode', 'regime-view', 'regime-people-view', 'weekly-paper'];
for (const name of SEVENTH) ok(order.includes(name), `${name}: è tra le pagine caricate in anticipo quando si apre una carriera.`);
const app = await readFile(new URL('src/ui/app.js', root), 'utf8'), menu = await readFile(new URL('src/ui/menu.js', root), 'utf8');
for (const module of ['civic-view', 'country-scene-view', 'floor-view', 'lab-view', 'logo-editor-view', 'news-view', 'people-view', 'plan-view', 'policy-mode', 'regime-view', 'regime-people-view', 'director-controller', 'weekly-paper', 'i18n-auto']) {
  ok(!new RegExp(`from '[./a-z]*/${module}\\.js`).test(app + menu), `${module}: né app.js né menu.js lo importano più all’avvio.`);
}
console.log(`Pagine pigre: ${checks} controlli superati.`);
