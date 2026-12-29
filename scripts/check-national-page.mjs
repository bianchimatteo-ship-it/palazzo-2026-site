// Elezioni → Nazionali (Fase 2.6): marchi dei partiti con fallback, voti e seggi, sistema elettorale, storico senza serie inventate, modalità della mappa dichiarata, e la matrice dei filtri
// nazionali × mapGroup × mapParty × mapScope × mapSel (ogni combinazione si disegna senza valori non validi e mostra davvero la scelta), con la regola del reset del territorio.
// Carriera reale (Node, nessun browser): la pagina è disegnata dalla panoramica del motore.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
import { renderNationalView, NATIONAL_MAP_VIEWS } from '../src/ui/national-view.js';

let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const clean = html => html.replace(/data-[a-z-]+="[^"]*"/g, '');
const { store } = await startCareer({ seed: 7, level: 'deputato', fast: true });
const state = store.getState();
const overview = store.nationalOverview();
const geography = store.electoralGeography();
ok(geography?.camera?.collegi?.length > 0, 'La mappa elettorale 2022 è caricata.');
ok(overview?.projection && overview.coalitions.length >= 1, 'La panoramica nazionale ha proiezione e coalizioni.');

// 1. marks: with a logo resolver the parties with a logo show it, the others their abbreviation on the colour; without a resolver everything falls back
const firstForce = overview.forces.forces[0];
const withLogo = renderNationalView(state, overview, { logoFor: party => (party?.id === firstForce.id ? 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22/%3E' : null) });
ok(new RegExp(`data-party-mark="${firstForce.id}" data-mark-kind="logo"`).test(withLogo), 'Un partito con logo mostra il logo.');
ok(/data-mark-kind="sigla"/.test(withLogo) && /class="emblem emblem-sm"[^>]*aria-hidden="true">[A-Z0-9]{1,3}</.test(withLogo), 'Senza logo: sigla sul colore del partito.');
const bare = renderNationalView(state, overview, {});
ok(!/data-mark-kind="logo"/.test(bare) && /data-mark-kind="sigla"/.test(bare), 'Senza risolutore dei loghi la pagina resta leggibile con le sigle.');
ok(!/undefined|NaN|\[object Object\]/.test(clean(withLogo)), 'Nessun valore non valido nella pagina.');

// 2. votes and seats, seat system, history without invented series
ok(/data-votes-seats="camera"/.test(bare) && /data-votes-seats="senato"/.test(bare), 'Voti e seggi a confronto per Camera e Senato.');
ok(/data-seat-system/.test(bare) && /3 per cento/.test(bare) && /10 per cento/.test(bare), 'Spiegazione di come i voti diventano seggi (collegi, proporzionale, soglie).');
const votes = overview.national.votes ?? [];
if (votes.filter(vote => vote.type === 'politiche').length < 2) ok(!/data-national-compare>/.test(bare), 'Con meno di due politiche giocate non compare alcun confronto inventato.');
const fake = structuredClone(overview);
fake.national.votes = [
  { id: 'v2', type: 'politiche', date: '2031-09-21', turnout: 61.2, winnerLabel: 'X', lists: [{ id: firstForce.id, label: firstForce.label, share: 27.1, seats: 190 }] },
  { id: 'v1', type: 'politiche', date: '2026-09-25', turnout: 63.9, winnerLabel: 'Y', lists: [{ id: firstForce.id, label: firstForce.label, share: 24.3, seats: 170 }] }
];
const compared = renderNationalView(state, fake, {});
ok(/data-national-compare>/.test(compared) && /27,1%|27\.1%/.test(compared) && /24,3%|24\.3%/.test(compared) && /61,2%|61\.2%/.test(compared), 'Con due politiche giocate: confronto di quote, seggi e affluenza, solo dai voti reali della partita.');

// 3. the filter matrix: every view, grouping, party, scope and selection draws a valid page that shows the choice
const parties = ['', firstForce.id];
const regions = ['', 'Lazio'];
let combos = 0;
for (const [view] of NATIONAL_MAP_VIEWS) for (const group of ['schieramenti', 'partiti']) for (const party of parties) for (const scope of ['regioni', 'province']) for (const selected of regions) {
  const html = renderNationalView(state, overview, { geography, view, map: { scope, group, party, selected, boundaries: null, municipalities: [] } });
  assert.ok(!/undefined|NaN|\[object Object\]/.test(clean(html)), `Valori non validi con ${view}/${group}/${party}/${scope}/${selected}`);
  const mode = html.match(/data-map-mode="([a-z0-9]+)"/)?.[1];
  assert.ok(mode && (mode === view || (view === 'voto' && !overview.national.lastPolitiche)), `La modalità della mappa dichiarata (${mode}) corrisponde alla scelta (${view}).`);
  combos++;
}
checks += combos;
ok(combos === NATIONAL_MAP_VIEWS.length * 2 * parties.length * 2 * regions.length, `Matrice dei filtri: ${combos} combinazioni.`);
// 4. the reset rule of the parent level, in the central handler: changing the scope clears the selection; the grouping by party offers the party filter
const app = await readFile(new URL('../src/ui/app.js', import.meta.url), 'utf8');
ok(/viewFilter === 'mapScope' && \(views\.filters\.mapScope \?\? 'regioni'\) !== viewFilterChoice\.dataset\.viewFilterValue\) views\.filters\.mapSel = ''/.test(app), 'Cambiare Regioni/Province azzera la selezione del territorio.');
const byParty = renderNationalView(state, overview, { geography, view: 'proiezione', map: { group: 'partiti', party: firstForce.id } });
ok(/data-view-filter="mapParty"|data-view-filter-select="mapParty"|mapParty/.test(byParty), 'Con il raggruppamento per partiti c’è il filtro del partito.');
// 5. mobile: the switches wrap instead of forcing a horizontal scroll
const css = await readFile(new URL('../src/sections.css', import.meta.url), 'utf8');
ok(/\.nv-map-switch \{ display: flex; flex-wrap: wrap;/.test(css) && /@media \(max-width:520px\) \{\s*\.nv-map-switch/.test(css), 'Su telefono i selettori della mappa vanno a capo, senza scorrimento orizzontale.');
console.log(`check-national-page: PASS (${checks} verifiche, ${combos} combinazioni di filtri)`);
