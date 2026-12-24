// «La carta del territorio»: the chart of core/territory-model.js on the page. Every entry wears its kind (real with its source, estimate with its method, simulated, not available), and the tabs keep only one kind on the page.
import { FACT_GROUPS, FACT_KINDS, territoryChart } from '../core/territory-model.js?v=20261224-13';
import { municipalPopulationIndex } from '../core/municipal-rules.js?v=20261224-13';
import { nationalIndicators } from '../core/society-engine.js?v=20261224-13';
import { INDICATORS } from '../data/simulation/society-rules.js?v=20261224-13';
import { formatDate } from '../core/time.js?v=20261224-13';
import { esc } from './charts.js?v=20261224-13';
const it = (value, digits = 0) => Number(value).toLocaleString('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: 'always' });
const RACE_LEVEL = { comune: 'comunale', provincia: 'provinciale', regione: 'regionale' };

// what the game knows of this territory, for the model
export function chartOf(state, level, { local = null, regionName = null } = {}) {
  const society = state.society, place = { ...(state.game?.place ?? {}) };
  if (level === 'regione' && regionName) place.region = regionName;
  const region = society?.regions?.[place.region] ?? null, national = society ? nationalIndicators(society) : null;
  const spot = { comune: place.municipality, provincia: place.provinceName, regione: place.region }[level];
  const votes = level === 'nazionale' ? [] : (state.races?.items ?? []).filter(item => item?.result?.winner && item.electionDate && item.level === RACE_LEVEL[level] && item.territory?.name === spot).sort((a, b) => a.electionDate.localeCompare(b.electionDate)).map(item => ({ winner: item.result.winner.label, note: `${it(item.result.winner.percent, 1)}%, ${formatDate(item.electionDate)}` }));
  return territoryChart({
    level, place, index: municipalPopulationIndex(), weeks: Math.max(0, (state.game?.week?.index ?? 1) - 1), local, votes,
    region: region ? { satisfaction: region.satisfaction, trust: region.trust, shown: Object.fromEntries(INDICATORS.filter(item => ['servizi', 'sanita', 'trasporti', 'istruzione'].includes(item.id)).map(item => [item.id, { label: item.label, value: region.indicators[item.id] }])) } : null,
    national: society ? { satisfaction: society.satisfaction, trust: society.trust, indicators: national, deficit: society.economy?.deficit, debt: society.economy?.debt } : null
  });
}

const shown = item => {
  if (item.value === null || item.value === undefined) return '—';
  if (item.text) return esc(item.value);
  const sign = item.signed && item.value > 0 ? '+' : item.value < 0 ? '−' : '', body = `${sign}${it(Math.abs(item.value), item.digits)}`;
  return item.unit === '€' ? `${body} €` : item.unit === '%' ? `${body}%` : item.unit === '/100' ? `${it(item.value)}<i>/100</i>` : body;
};
const suffix = item => item.value !== null && ['anni', 'per mille', '% del PIL', 'punti'].includes(item.unit) ? ` <i>${esc(item.unit)}</i>` : '';
function row(item) {
  const facts = [item.scope ? `Dato di: ${item.scope}` : '', item.note ?? '', item.how ? `Calcolo: ${item.how}` : '', item.kind === 'assente' ? item.why ?? '' : ''].filter(Boolean).map(text => `<span>${esc(text)}</span>`).join('');
  const delta = Number.isFinite(item.delta) && Math.abs(item.delta) >= 0.05 ? `<em class="${item.delta > 0 ? 'good' : 'bad'}">${item.delta > 0 ? '+' : '−'}${it(Math.abs(item.delta), 1)} dall’inizio</em>` : '';
  return `<li class="tc-row is-${item.kind}" data-fact="${esc(item.id)}" data-fact-kind="${item.kind}"><span class="tc-name">${esc(item.label)}</span><strong>${shown(item)}${suffix(item)}</strong><small>${facts}${delta}${item.source ? `<a href="${esc(item.source.url)}" target="_blank" rel="noopener noreferrer" data-fact-source="${esc(item.source.id)}">${esc(item.source.name)} ${esc(item.source.year)}</a>` : ''}</small></li>`;
}
// arrivals and births to the right, departures and deaths to the left, per thousand inhabitants; the mark is Italy
function movement(chart) {
  if (!chart.movement.length) return '';
  const top = Math.max(...chart.movement.flatMap(item => [Math.abs(item.per), Math.abs(item.italy)])) * 1.08, at = value => 50 + value / top * 50, same = chart.level === 'nazionale';
  return `<figure class="tc-move" data-territory-movement><figcaption>Come cambia la popolazione <small>in un anno, ogni mille abitanti${chart.area ? ` · ${esc(chart.area)}` : ''}</small></figcaption>${chart.movement.map(item => `<div class="tc-bar" role="img" aria-label="${esc(`${item.label}: ${it(Math.abs(item.per), 1)} ogni mille${same ? '' : `, in Italia ${it(Math.abs(item.italy), 1)}`}`)}"><span>${esc(item.label)}</span><b><i class="${item.per < 0 ? 'is-out' : 'is-in'}" style="left:${Math.min(50, at(item.per)).toFixed(1)}%;width:${Math.abs(at(item.per) - 50).toFixed(1)}%"></i>${same ? '' : `<u style="left:${at(item.italy).toFixed(1)}%"></u>`}</b><strong>${it(Math.abs(item.per), 1)}</strong></div>`).join('')}${same ? '' : '<p class="tc-legend"><u></u> media italiana</p>'}</figure>`;
}
export function renderTerritoryChart(state, level, { local = null, filter = 'tutti', regionName = null } = {}) {
  const chart = chartOf(state, level, { local, regionName });
  const kinds = Object.keys(FACT_KINDS).filter(kind => chart.counts[kind]), kind = kinds.includes(filter) ? filter : 'tutti';
  const rows = kind === 'tutti' ? chart.rows : chart.rows.filter(item => item.kind === kind);
  const chip = (id, label, count) => `<button type="button" class="tc-chip${id === kind ? ' is-on' : ''}${id === 'tutti' ? '' : ` is-${id}`}" data-view-filter="terrFacts" data-view-filter-value="${id}" aria-pressed="${id === kind}">${esc(label)} <b>${count}</b></button>`;
  return `<section class="hq-panel tc-panel" data-territory-chart="${esc(level)}"><div class="home-section-heading"><div><span class="section-kicker">La carta del territorio</span><h2>${esc(chart.name ?? 'Il tuo territorio')}</h2></div></div>
    <div class="tc-chips" role="group" aria-label="Che tipo di dati mostrare">${chip('tutti', 'Tutti', chart.rows.length)}${kinds.map(id => chip(id, FACT_KINDS[id], chart.counts[id])).join('')}</div>
    <div class="tc-grid">${kind === 'tutti' ? movement(chart) : ''}${Object.entries(FACT_GROUPS).map(([id, label]) => { const list = rows.filter(item => item.group === id); return list.length ? `<details class="tc-group" data-remember="carta-${esc(level)}-${id}"${id === 'popolazione' ? '' : ' data-fold-default="desktop"'} open><summary>${esc(label)}</summary><ul>${list.map(row).join('')}</ul></details>` : ''; }).join('')}</div>
    <p class="poll-footnote">I dati reali hanno fonte e anno e non cambiano durante la partita. Le stime partono da quei dati e dicono come sono calcolate. I simulati li muove il gioco, settimana dopo settimana.</p></section>`;
}
