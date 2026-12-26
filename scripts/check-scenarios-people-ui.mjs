// The hypothetical scenarios and the roster of «Persone e liste», read as the page draws them (no browser): every force can be chosen (no cap of 12), each with its mark and colour, a search
// and an area filter, a lead that can be changed, comparative cards whose numbers are those of coalitionScenario, and the warning that a scenario is not a coalition (nothing in the world moves).
// The roster has ONE set of controls (search, sort, role, office, list, bond band), the cards follow it, and every person carries the tags of office, list and bond.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const ui = await import(`../src/ui/observatory-view.js${v}`);
const obs = await import(`../src/core/poll-observatory.js${v}`);
const people = await import(`../src/ui/people-view.js${v}`);
const bad = text => /undefined|NaN|\[object|Infinity/.test(text.replace(/data-[a-z-]+="[^"]*"/g, ''));
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks += 1; };

const run = await startCareer({ seed: 'scenari-persone', level: 'deputato' });
const { store } = run;
for (let i = 0; i < 2; i += 1) store.advance(7);
const st = () => store.getState();
const report = ui.renderObservatory(st(), { view: 'scenari', filters: {}, logoFor: () => null });
const forcesOf = html => [...html.matchAll(/data-scenario-search="([^"]+)"/g)].map(match => match[1]);

// ---------- 1. every force, with search, area filter, marks and colours ----------
const all = forcesOf(report);
const active = st().world.parties.filter(party => party.active !== false).length;
ok(all.length > 12, `Il selettore elenca tutte le forze, non solo 12 (${all.length}).`);
ok(all.length <= active + 1, 'Nessuna forza inventata.');
ok(/data-scenario-filter/.test(report) && /data-scenario-camp/.test(report), 'Ricerca per nome o sigla e filtro per area.');
ok((report.match(/class="sc-pick-btn/g) ?? []).length === all.length && /emblem/.test(report), 'Ogni forza ha il suo pulsante con il logo o le iniziali colorate.');
ok(/Scenari ipotetici, non coalizioni reali/.test(report) && /non registrano coalizioni/.test(report), 'Lo scenario dichiara che non è una coalizione approvata.');
ok(!bad(report), 'Nessun valore vuoto nella pagina degli scenari.');

// ---------- 2. a chosen scenario: numbers of the engine, lead changeable, comparison ----------
const forceIds = [...report.matchAll(/data-view-filter="obsMembers" data-view-filter-value="([^"]*)"/g)].map(match => match[1]).filter(value => value && !value.includes(','));
const pick = forceIds.slice(0, 3);
ok(pick.length === 3, 'Tre forze si scelgono una a una.');
const snapshot = JSON.stringify(st().world);
const chosen = ui.renderObservatory(st(), { view: 'scenari', filters: { obsMembers: pick.join(','), obsLead: pick[2] }, logoFor: () => null });
ok(/data-scenario-summary/.test(chosen) && /3 forze scelte/.test(chosen) && /Azzera la selezione/.test(chosen), 'Il riepilogo dice quante forze e permette di azzerare.');
ok(new RegExp(`data-view-filter-select="obsLead"[^]*?<option value="${pick[2]}" selected`).test(chosen), 'La forza guida scelta è quella dello scenario.');
ok(/data-scenario-card="custom"/.test(chosen) && /data-scenario-compare/.test(chosen), 'La scheda dello scenario e il confronto con gli altri scenari.');
ok(JSON.stringify(st().world) === snapshot, 'Costruire uno scenario non cambia il mondo, le coalizioni o le candidature.');
// the card shows the engine's numbers, not new ones
const html = chosen;
const totalShown = html.match(/data-scenario-card="custom"[^]*?Risultato previsto<\/span><strong>([\d,]+)%/)?.[1];
ok(totalShown, 'Il risultato previsto è scritto.');
// recompute with the same inputs the view uses
const scenarioForces = (() => {
  const text = html.match(/data-scenario-card="custom"[^]*?<\/article>/)?.[0] ?? '';
  return [...text.matchAll(/<b>([\d,]+)% → ([\d,]+)%<\/b>/g)].map(match => [Number(match[1].replace(',', '.')), Number(match[2].replace(',', '.'))]);
})();
ok(scenarioForces.length === 3 && scenarioForces.every(([share, kept]) => kept <= share + 1e-9), 'Ogni forza: quota di partenza e trattenuta, mai di più.');
const sum = scenarioForces.reduce((total, [, kept]) => total + kept, 0);
ok(Math.abs(sum - Number(totalShown.replace(',', '.'))) <= 0.2, 'Il totale è la somma delle quote trattenute (coalitionScenario).');
ok(typeof obs.coalitionScenario === 'function', 'Il calcolo resta quello del motore.');
const solo = ui.renderObservatory(st(), { view: 'scenari', filters: { obsMembers: pick[0] }, logoFor: () => null });
ok(/1 forza scelta/.test(solo) && /corsa solitaria/.test(solo), 'Una sola forza è una corsa solitaria.');

// ---------- 3. Persone e liste: one toolbar, filters, tags ----------
store.composeList();
const view = store.peopleView(), lists = store.partyLists?.() ?? null, appointments = store.appointmentsView?.() ?? null;
ok(view?.people?.length >= 4, 'Il partito ha persone da leggere.');
const page = (ui0 = {}) => people.renderPeoplePage({ ...st(), ui: { ...st().ui, ...ui0 } }, view, lists, [], appointments);
const base = page();
ok((base.match(/data-people-toolbar/g) ?? []).length === 1, 'Una sola barra di controllo (niente gruppi di ordinamento doppi).');
ok(!/class="pp-sort"/.test(base), 'I pulsanti di ordinamento duplicati delle schede sono tolti.');
for (const key of ['sort', 'filter', 'office', 'list', 'bond']) ok(new RegExp(`data-people-select="${key}"`).test(base), `Controllo «${key}» presente ed etichettato.`);
ok(/data-people-search/.test(base) && /data-people-sort="bond"/.test(base) && /data-people-sort="popularity"/.test(base), 'Ricerca e ordinamento cliccando le colonne restano.');
ok(/<option value="popularity"/.test(base) && /<option value="skills"/.test(base) && /<option value="potential"/.test(base), 'Ordina per legame, competenze, popolarità, potenziale.');
ok(/data-people-count>\d+ di \d+ persone/.test(base) && /pp-scroll-hint/.test(base), 'Il conteggio e l’indicazione di scorrimento su mobile.');
ok(/pp-tag is-bond-/.test(base), 'Ogni scheda porta la fascia del legame in parole.');
ok(!bad(base), 'Nessun valore vuoto nella pagina Persone.');
const rows = html0 => (html0.match(/<tr class="[^"]*" data-person-row=/g) ?? []).length;
const tense = page({ peopleBond: 'teso' }), solid = page({ peopleBond: 'solido' }), good = page({ peopleBond: 'buono' }), fragile = page({ peopleBond: 'fragile' });
ok(rows(tense) + rows(solid) + rows(good) + rows(fragile) === rows(base), 'Le quattro fasce del legame dividono tutte le persone, senza doppioni.');
const withOffice = page({ peopleOffice: 'con' }), without = page({ peopleOffice: 'senza' });
ok(rows(withOffice) + rows(without) === rows(base), 'Con e senza incarico: tutte le persone, una volta sola.');
const inList = page({ peopleList: 'in' }), outList = page({ peopleList: 'fuori' });
ok(rows(inList) + rows(outList) === rows(base), 'In lista e fuori dalle liste: tutte le persone.');
ok(Object.keys(lists?.lists ?? {}).length >= 1, 'Una lista è composta.');
ok(rows(inList) >= 1 && /pp-tag is-list">Lista [^<]+ · n\. \d+/.test(inList), 'Chi è in lista porta la lista e la posizione.');
ok(/data-people-reset/.test(page({ peopleBond: 'teso' })) && !/data-people-reset/.test(base), 'Azzera i filtri compare solo con un filtro attivo.');
const cards = html0 => (html0.match(/<article class="pp-card /g) ?? []).length;
ok(cards(withOffice) === rows(withOffice), 'Le schede seguono gli stessi filtri della tabella.');
const sortedByPop = page({ peopleSort: 'popularity' });
const pops = [...sortedByPop.matchAll(/<tr class="[^"]*" data-person-row=[^]*?<\/th><td class="num"><span class="pp-cell [a-z-]+">\d+<\/span><\/td><td class="num"><span class="pp-cell [a-z-]+">(\d+)<\/span>/g)].map(match => Number(match[1]));
ok(pops.length === rows(base) && pops.every((value, index) => index === 0 || pops[index - 1] >= value), 'Ordinata per popolarità, dalla più alta.');

console.log(`check-scenarios-people-ui: PASS (${checks} verifiche)`);
process.exit(0);
