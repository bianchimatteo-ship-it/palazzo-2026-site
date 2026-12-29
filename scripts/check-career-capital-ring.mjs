// «Capitale politico» in the career hero is a ring like the other indicators (0–100, colour by level, the sentence «serve per sfide e trattative» kept), shows the capital really available and is not repeated in the hero.
import assert from 'node:assert/strict';
import { startCareer } from './lib/long-run.mjs';
import { renderCareerPage } from '../src/ui/career-page.js';
let n = 0; const ok = text => { n++; console.log(`  ok  ${text}`); };
const { store } = await startCareer({ seed: 'capitale', level: 'deputato' });
const heroOf = html => html.match(/<section class="sx-hero[\s\S]*?<\/section>/)?.[0] ?? html.slice(0, 6000);
const kpiOf = hero => [...hero.matchAll(/<div class="sx-kpi[^"]*"[^>]*>[\s\S]*?<\/div>(?=<div class="sx-kpi|<\/div>)/g)].map(m => m[0]).find(item => /Capitale politico/.test(item)) ?? '';
for (const [capital, tone] of [[0, 'bad'], [24, 'bad'], [37, 'warn'], [51, 'good'], [88, 'good'], [140, 'good']]) {
  const save = JSON.parse(store.exportSave()); save.game.resources.politicalCapital = capital; store.loadGame(save);
  const state = store.getState();
  assert.equal(state.game.resources.politicalCapital, capital);
  const hero = heroOf(renderCareerPage(state));
  const kpi = kpiOf(hero);
  const shown = Math.min(100, capital);
  assert.ok(kpi, `il KPI c'è (${capital})`);
  assert.match(kpi, /has-ring/); assert.match(kpi, new RegExp(`style="--p:${shown}`)); assert.match(kpi, new RegExp(`tone-${tone}`), `tono ${tone} a ${capital}`);
  assert.match(kpi, new RegExp(`<b>${shown}</b>|>${shown}<`)); assert.doesNotMatch(kpi, /\/100|<small>\d+<\/small>/);
  assert.match(kpi, /serve per sfide e trattative/);
  assert.equal((hero.match(/Capitale politico/g) ?? []).length, 1, 'il dato non è duplicato nella hero');
}
ok('the capital is a ring 0–100 (clamped), with the colour of its level, the sentence kept and no duplicate in the hero');
console.log(`career capital ring: ${n} checks passed`);
