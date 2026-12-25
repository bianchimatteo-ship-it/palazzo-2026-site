// «La carta del territorio»: the chart of core/territory-model.js on the page. Every entry wears its kind (real with its source, estimate with its method, simulated, not available), and the tabs keep only one kind on the page.
import { FACT_GROUPS, FACT_KINDS, territoryChart } from '../core/territory-model.js?v=20261225-8';
import { municipalPopulationIndex } from '../core/municipal-rules.js?v=20261225-8';
import { nationalIndicators } from '../core/society-engine.js?v=20261225-8';
import { INDICATORS } from '../data/simulation/society-rules.js?v=20261225-8';
import { formatDate } from '../core/time.js?v=20261225-8';
import { esc } from './charts.js?v=20261225-8';
import { foldTools } from './sections-kit.js?v=20261225-8';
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
export function renderTerritoryChart(state, level, { local = null, filter = 'tutti', group = 'tutte', regionName = null, levels = [], regions = [] } = {}) {
  const chart = chartOf(state, level, { local, regionName });
  const kinds = Object.keys(FACT_KINDS).filter(kind => chart.counts[kind]), kind = kinds.includes(filter) ? filter : 'tutti';
  // the choices are menus in one row, at every width: the level and (for a region) which one, the subject (the groups of the chart) and the kind of figure. The counts follow the other choice, so an option never leads to an empty page by surprise.
  const groups = Object.keys(FACT_GROUPS).filter(id => chart.rows.some(item => item.group === id)), subject = groups.includes(group) ? group : 'tutte';
  const ofGroup = subject === 'tutte' ? chart.rows : chart.rows.filter(item => item.group === subject), ofKind = kind === 'tutti' ? chart.rows : chart.rows.filter(item => item.kind === kind);
  const rows = ofGroup.filter(item => kind === 'tutti' || item.kind === kind), many = (list, key, id) => list.filter(item => item[key] === id).length;
  const menu = (name, label, options, picked, cls = '') => `<label class="tc-pick ${cls}"><span>${label}</span><select data-view-filter-select="${name}">${options.map(([id, text, count]) => `<option value="${esc(id)}"${id === picked ? ' selected' : ''}>${esc(text)} (${count})</option>`).join('')}</select></label>`;
  const place = (attr, label, options, picked) => `<label class="tc-pick"><span>${label}</span><select ${attr}>${options.map(([id, text]) => `<option value="${esc(id)}"${id === picked ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  // the first subject is open, the others wait closed with their number; one subject alone, or one kind alone, is shown at once
  const wait = subject === 'tutte' && kind === 'tutti';
  return `<section class="hq-panel tc-panel" data-fold-group data-territory-chart="${esc(level)}"><div class="home-section-heading"><div><span class="section-kicker">La carta del territorio</span><h2>${esc(chart.name ?? 'Il tuo territorio')}</h2></div></div>
    <div class="tc-picks">${levels.length ? place('data-territory-level-select', 'Livello', levels, level) : ''}${level === 'regione' && regions.length ? place('data-territory-region-select', 'Regione', regions.map(name => [name, name]), chart.name) : ''}${menu('terrGroup', 'Argomento', [['tutte', 'Tutti gli argomenti', ofKind.length], ...groups.map(id => [id, FACT_GROUPS[id], many(ofKind, 'group', id)])], subject)}${menu('terrFacts', 'Tipo di dato', [['tutti', 'Tutti', ofGroup.length], ...kinds.map(id => [id, FACT_KINDS[id], many(ofGroup, 'kind', id)])], kind)}</div>
    <div class="tc-line"><p class="tc-count" role="status">${rows.length === chart.rows.length ? `${rows.length} dati` : `${rows.length} dati su ${chart.rows.length}`}</p>${wait ? foldTools('Argomenti della carta') : ''}</div>
    ${rows.length ? '' : '<p class="tc-empty">Nessun dato di questo tipo per questo argomento: scegli un altro tipo.</p>'}
    <div class="tc-grid" id="tc-dati">${kind === 'tutti' && ['tutte', 'movimento'].includes(subject) ? movement(chart) : ''}${groups.map(id => { const list = rows.filter(item => item.group === id); return list.length ? `<details class="tc-group" data-remember="carta-${wait ? '' : 'scelta-'}${esc(level)}-${id}"${!wait || id === groups[0] ? ' open' : ''}><summary>${esc(FACT_GROUPS[id])} <small>${list.length}</small></summary><ul>${list.map(row).join('')}</ul></details>` : ''; }).join('')}</div>
    <p class="poll-footnote">I dati reali hanno fonte e anno e non cambiano durante la partita. Le stime partono da quei dati e dicono come sono calcolate. I simulati li muove il gioco, settimana dopo settimana.</p></section>`;
}
