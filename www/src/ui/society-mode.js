// Country, territories, citizens and media: the simulated society as the player sees it.
import { formatDate } from '../core/time.js?v=20261225-4';
import { INDICATORS, MEDIA_OUTLETS, SEGMENTS } from '../data/simulation/society-rules.js?v=20261225-4';
import { marginReport, nationalIndicators, regionPriorities, societyMood } from '../core/society-engine.js?v=20261225-4';
import { illustration } from './illustrations.js?v=20261225-4';
import { radar, rangeChart } from './chart-kit.js?v=20261225-4';
import { artTile, contrastRatio, glyph } from './visuals.js?v=20261225-4';
const weeks = count => `${count} ${count === 1 ? 'settimana' : 'settimane'}`;
import { breakdown, esc, levelState, lineChart, inkOn, meter, num, rampColor, SERIES, signed, sparkline, stateBadge, trendState, GREEN_RAMP } from './charts.js?v=20261225-4';
import { areasPanel, publicFinancePanel, securityPanel } from './policy-mode.js?v=20261225-4';
import { renderInstitutions } from './local-mode.js?v=20261225-4';
import { kpiStrip } from './local-life-view.js?v=20261225-4';
import { dashboardOf } from '../core/local-life-engine.js?v=20261225-4';
import { administrationsStrip, countryStrip } from './fm-strips.js?v=20261225-4';
import { placeFigures } from '../core/territory-model.js?v=20261225-4';
import { municipalPopulationIndex } from '../core/municipal-rules.js?v=20261225-4';
import { renderTerritoryChart } from './territory-chart-view.js?v=20261225-4';
import { ringRow } from './rings.js?v=20261225-4';
import { renderCountryDashboards } from './country-dashboards.js?v=20261225-4';

// Tile cartogram of the regions: a recognisable boot, one tile per region.
const TILES = Object.freeze({
  'Valle d’Aosta': [0, 0, 'VDA'], Lombardia: [1, 0, 'LOM'], 'Trentino-Alto Adige': [2, 0, 'TAA'], 'Friuli-Venezia Giulia': [3, 0, 'FVG'],
  Piemonte: [0, 1, 'PIE'], 'Emilia-Romagna': [1, 1, 'EMR'], Veneto: [2, 1, 'VEN'], Liguria: [0, 2, 'LIG'], Toscana: [1, 2, 'TOS'], Marche: [2, 2, 'MAR'],
  Umbria: [1, 3, 'UMB'], Abruzzo: [2, 3, 'ABR'], Sardegna: [0, 4, 'SAR'], Lazio: [1, 4, 'LAZ'], Molise: [2, 4, 'MOL'], Puglia: [3, 4, 'PUG'],
  Campania: [2, 5, 'CAM'], Basilicata: [3, 5, 'BAS'], Calabria: [3, 6, 'CAL'], Sicilia: [2, 7, 'SIC']
});
export const MAP_MEASURES = Object.freeze([{ id: 'satisfaction', label: 'Soddisfazione' }, { id: 'trust', label: 'Fiducia' }, ...INDICATORS.map(item => ({ id: item.id, label: item.label }))]);
const indicatorLabel = id => INDICATORS.find(item => item.id === id)?.label ?? id;
const regionValue = (region, measure) => measure === 'satisfaction' ? region.satisfaction : measure === 'trust' ? region.trust : region.indicators[measure];
const historyOf = (society, key, count = 26) => society.history.slice(-count).map(item => item[key]);
const change = (society, key, weeks = 4) => { const list = society.history; const now = list.at(-1)?.[key]; const then = list.at(-1 - weeks)?.[key] ?? list[0]?.[key]; return Number.isFinite(now) && Number.isFinite(then) ? Math.round((now - then) * 10) / 10 : 0; };
const TREND_LABELS = { crescita: 'In crescita', calo: 'In calo', stabile: 'Stabile' };
const SHORT_SEGMENTS = { giovani: 'Giovani', famiglie: 'Famiglie', anziani: 'Pensionati', imprese: 'Autonomi e imprese', fragili: 'Redditi bassi' };

export function territoryMap(society, { measure = 'satisfaction', selected = null, home = null, compact = false } = {}) {
  const issues = new Set(society.issues.filter(item => item.region).map(item => item.region));
  // The colour scale follows the spread of the data, so differences between regions stay visible.
  const values = Object.values(society.regions).map(region => regionValue(region, measure));
  const middle = (Math.min(...values) + Math.max(...values)) / 2;
  const low = Math.floor(Math.min(Math.min(...values), middle - 8));
  const high = Math.ceil(Math.max(Math.max(...values), middle + 8));
  const tiles = Object.values(society.regions).map(region => {
    const [col, row, code] = TILES[region.name] ?? [0, 0, region.name.slice(0, 3).toUpperCase()];
    const value = regionValue(region, measure);
    const fill = rampColor(value, low, high);
    // the ink with the better contrast on this very fill: over the whole ramp the worse tone still has 4.6:1 (a fixed cut-off in the ramp left two tones under 4:1)
    const ink = contrastRatio(fill, '#ffffff') >= contrastRatio(fill, '#08140c') ? '#ffffff' : '#08140c';
    const tip = `${region.name}: ${MAP_MEASURES.find(item => item.id === measure)?.label ?? ''} ${num(value, 0)}/100${issues.has(region.name) ? ' · problema aperto' : ''}`;
    return `<button class="map-tile ${region.name === selected ? 'is-selected' : ''} ${region.name === home ? 'is-home' : ''}" style="grid-column:${col + 1};grid-row:${row + 1};background:${fill};color:${ink}" ${compact ? 'tabindex="-1" ' : ''}data-territory-region="${esc(region.name)}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"><b>${code}</b>${compact ? '' : `<small>${num(value, 0)}</small>`}${issues.has(region.name) ? `<i class="map-alert" aria-hidden="true">${glyph('alert', 11, 2.4)}</i>` : ''}</button>`;
  }).join('');
  const scale = compact ? '' : `<div class="region-scale"><span>${low}</span><i style="background:linear-gradient(90deg,${GREEN_RAMP.join(',')})"></i><span>${high}</span></div>`;
  return `<div class="tile-map ${compact ? 'is-compact' : ''}">${tiles}</div>${scale}`;
}

function kpi(label, value, deltaValue, series, note = '', { invert = false, unit = '' } = {}) {
  const state = trendState(deltaValue, { invert });
  return `<div class="society-kpi"><span>${esc(label)}</span><strong>${value}${unit}</strong>${stateBadge(state, `${TREND_LABELS[state]} ${deltaValue ? signed(deltaValue) : ''}`.trim())}${sparkline(series)}${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}
function economyStrip(society) {
  const economy = society.economy;
  const item = (label, value, key, invert, unit = '%') => { const d = change(society, key); const state = trendState(d, { threshold: 0.05, invert }); return `<div class="economy-item"><small>${label}</small><strong>${num(value, 1)}${unit}</strong>${stateBadge(state, TREND_LABELS[state])}</div>`; };
  return `<div class="economy-strip">${item('Crescita del PIL', economy.growth, 'growth', false)}${item('Disoccupazione', economy.unemployment, 'unemployment', true)}${item('Inflazione', economy.inflation, 'inflation', true)}${item('Deficit / PIL', economy.deficit, 'deficit', true)}<div class="economy-item"><small>Debito / PIL</small><strong>${num(economy.debt, 1)}%</strong></div>${item('Margine di bilancio', society.publicFinance.headroom, 'headroom', false, '/100')}</div>`;
}

function regionDetail(society, name, home, deputies = null) {
  const region = society.regions[name] ?? Object.values(society.regions)[0];
  const effects = society.effects.filter(effect => effect.region === region.name);
  const incoming = Object.values(effects.reduce((acc, effect) => { const key = `${effect.indicator}|${effect.cause}`; acc[key] ??= { indicator: effect.indicator, cause: effect.cause, total: 0, weeks: effect.remaining }; acc[key].total += effect.perWeek * effect.remaining; return acc; }, {}));
  const issues = society.issues.filter(item => item.region === region.name);
  const bars = INDICATORS.map(indicator => {
    const value = region.indicators[indicator.id];
    const [state] = levelState(value);
    return `<div class="indicator-row state-row-${state}" data-tip="${esc(`${indicator.label} in ${region.name}: ${num(value, 0)}/100`)}" tabindex="0"><span>${glyph(indicator.icon, 15)}${esc(indicator.label)}</span>${meter(value, state === 'crisi' ? 'danger' : state === 'rischio' ? 'gold' : state === 'solida' ? 'good' : '')}<strong>${num(value, 0)}</strong></div>`;
  }).join('');
  // where the region stands: each indicator against the national mean and its rank among the regions, read from the same simulated values (no invented statistics)
  const nat = nationalIndicators(society);
  const allRegions = Object.values(society.regions);
  const standing = INDICATORS.map(indicator => {
    const value = region.indicators[indicator.id];
    const rank = 1 + allRegions.filter(other => other.indicators[indicator.id] > value).length;
    return { label: indicator.label, value, gap: value - (nat[indicator.id] ?? value), rank };
  });
  const best = [...standing].sort((x, y) => y.gap - x.gap)[0], worst = [...standing].sort((x, y) => x.gap - y.gap)[0];
  const standingHtml = `<div class="region-standing"><small>COME SI COLLOCA RISPETTO AL PAESE · SIMULAZIONE</small><p><span>Punto di forza</span> <b>${esc(best.label)}</b> <span>${signed(best.gap)} sulla media</span> · <span>Punto debole</span> <b>${esc(worst.label)}</b> <span>${signed(worst.gap)} sulla media</span></p><div class="region-rank">${standing.map(item => `<span class="rank-chip ${item.gap >= 2 ? 'is-above' : item.gap <= -2 ? 'is-below' : ''}" title="${esc(`${item.label}: ${num(item.value, 0)}/100`)}"><i>${esc(item.label)}</i><b>${item.rank}°</b><em>${signed(item.gap)}</em></span>`).join('')}</div></div>`;
  const [satState, satLabel] = levelState(region.satisfaction, { crisis: 38, risk: 46, good: 62 });
  return `<article class="region-detail">
    <header>${artTile('map', region.name === home ? 'var(--party-accent)' : '#318a5b', 'md')}<div><span class="section-kicker">${region.name === home ? 'LA TUA REGIONE' : 'REGIONE'}</span><h3>${esc(region.name)}</h3><p class="section-subtitle">Fiducia nelle istituzioni ${num(region.trust, 0)}/100${deputies ? ` · ${deputies} deputati in carica per questa regione (dato reale)` : ''}</p></div>${stateBadge(satState, `Soddisfazione ${num(region.satisfaction, 0)} · ${satLabel}`)}</header>
    ${ringRow([{ value: region.satisfaction, label: 'Soddisfazione', size: 'sm' }, { value: region.trust, label: 'Fiducia', size: 'sm' }, { value: region.participation ?? 0, display: `${num(region.participation ?? 0, 0)}%`, label: 'Partecipazione', size: 'sm' }], { size: 'sm', label: 'Indicatori della regione' })}
    <div class="region-facts"><div><small>Partecipazione attesa</small><strong>${num(region.participation ?? 0, 0)}%</strong></div><div><small>Priorità dei cittadini</small><strong>${regionPriorities(society, region.name).map(item => esc(item.label)).join(' · ')}</strong></div></div>
    ${region.demography ? `<div class="demography"><small>CHI CI VIVE · SIMULAZIONE</small><div class="demography-bar">${SEGMENTS.map((segment, index) => `<i style="flex:${region.demography[segment.id]};background:${SERIES[index]}" data-tip="${esc(`${segment.label}: ${num(region.demography[segment.id], 1)}%`)}" tabindex="0"></i>`).join('')}</div><div class="demography-legend">${SEGMENTS.map((segment, index) => `<span><i style="background:${SERIES[index]}"></i>${esc(SHORT_SEGMENTS[segment.id] ?? segment.label)} ${num(region.demography[segment.id], 0)}%</span>`).join('')}</div></div>` : ''}
    <div class="indicator-list">${bars}</div>
    ${standingHtml}
    <div class="region-radar"><small>LA FORMA DELLA REGIONE · SIMULAZIONE</small>${radar(standing.map(item => ({ label: item.label, value: item.value, compare: item.value - item.gap })), { size: 300, label: region.name, compareLabel: 'Media nazionale' })}</div>
    <p class="prov-strip"><span class="obs-tag is-reale">Dato reale</span> <span>deputati in carica e ripartizione per regioni</span> <span class="obs-tag is-simulato">Simulazione</span> <span>indicatori, problemi e andamento</span> <span class="obs-tag is-stima">Percezione</span> <span>soddisfazione, fiducia e priorità dei cittadini simulati</span></p>
    ${issues.length ? `<div class="issue-list">${issues.map(issue => `<div class="issue-row">${stateBadge(issue.severity >= 6 ? 'crisi' : 'rischio', issue.severity >= 6 ? 'Crisi' : 'A rischio')}<span>${esc(indicatorLabel(issue.indicator))}: sotto la soglia di guardia</span></div>`).join('')}</div>` : ''}
    ${incoming.length ? `<div class="incoming"><small>EFFETTI IN ARRIVO DALLE LEGGI</small>${incoming.slice(0, 5).map(item => `<div>${glyph('law', 14)}<span>${esc(indicatorLabel(item.indicator))} ${signed(item.total)} in ${weeks(item.weeks)} · ${esc(item.cause)}</span></div>`).join('')}</div>` : '<p class="quiet-copy">Nessuna legge in fase di attuazione in questa regione.</p>'}
  </article>`;
}

function segmentsPanel(society) {
  return `<div class="segment-list">${society.segments.map((segment, index) => {
    const top = Object.entries(segment.attention).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => indicatorLabel(id).toLowerCase()).join(' e ');
    const [state, label] = levelState(segment.satisfaction, { crisis: 38, risk: 46, good: 62 });
    return `<article class="segment-card" style="--seg:${SERIES[index]}"><header><strong>${esc(segment.label)}</strong><small>${segment.share}% dell’elettorato</small></header><div class="segment-values"><span>Soddisfazione</span>${meter(segment.satisfaction, state === 'crisi' ? 'danger' : state === 'solida' ? 'good' : '')}<b>${num(segment.satisfaction, 0)}</b><span>Fiducia</span>${meter(segment.trust)}<b>${num(segment.trust, 0)}</b><span>Partecipazione</span>${meter(segment.participation)}<b>${num(segment.participation, 0)}%</b></div><footer>${stateBadge(state, label)}<small>Guardano a ${esc(top)}${segment.mood ? ` · umore ${signed(segment.mood)}` : ''}</small></footer></article>`;
  }).join('')}</div>`;
}

function lawsApplied(society) {
  const rows = society.lawsApplied.slice(0, 8);
  if (!rows.length) return '<p class="quiet-copy">Nessuna misura ancora in vigore: le leggi approvate in Parlamento e i provvedimenti dell’esecutivo compariranno qui con i loro effetti.</p>';
  const segment = id => SEGMENTS.find(item => item.id === id)?.label ?? id;
  return `<div class="measure-list">${rows.map(item => `<article class="measure-row">${artTile(item.origin === 'esecutivo' ? 'ministry' : 'law', item.covered ? '#4C8F6B' : '#C4574A', 'sm')}<div><strong>${esc(item.title)}</strong><small>${item.origin === 'esecutivo' ? 'Esecutivo di scenario' : 'Legge approvata in Parlamento'} · settimana ${item.week} · ${esc(item.category)}</small><span>${item.covered ? 'Coperture trovate' : 'Coperture insufficienti: effetti ridotti'} · costo ${num(item.cost, 1)} punti di margine · più effetti in ${item.topRegions.map(region => esc(region.name)).join(', ')}</span>${item.pleased.length || item.displeased.length ? `<em>${item.pleased.length ? `Soddisfatti: ${item.pleased.map(segment).join(', ')}` : ''}${item.displeased.length ? ` · Scontenti: ${item.displeased.map(segment).join(', ')}` : ''}</em>` : ''}</div></article>`).join('')}</div>`;
}

// Region × indicator heat table (simulated data): every cell is the 0–100 indicator of the region, coloured on the same ramp as the national bars; the player's region is marked.
function regionHeat(society, home, selected) {
  const cols = INDICATORS.slice(0, 7);
  const names = Object.keys(society.regions).sort((a, b) => a.localeCompare(b));
  if (!names.length) return '<p class="quiet-copy">La tabella si riempie con il quadro regionale.</p>';
  const head = cols.map(item => `<th scope="col" class="num" title="${esc(item.label)}">${esc(item.label.length > 11 ? `${item.label.slice(0, 10)}…` : item.label)}</th>`).join('');
  const rows = names.map(name => `<tr class="${name === home ? 'is-home' : ''}${name === selected ? ' is-selected' : ''}"><th scope="row">${esc(name)}</th>${cols.map(item => { const value = society.regions[name].indicators?.[item.id]; return Number.isFinite(value) ? `<td class="num" style="background:${rampColor(value, 25, 85)};color:${inkOn(rampColor(value, 25, 85))}">${num(value, 0)}</td>` : '<td class="num">—</td>'; }).join('')}</tr>`).join('');
  return `<div class="rh-wrap" role="region" aria-label="Indicatori per regione, scorri per vedere tutte le regioni" tabindex="0"><table class="rh"><thead><tr><th scope="col">Regione</th>${head}</tr></thead><tbody>${rows}</tbody></table></div><p class="poll-footnote"><span>Valori da 0 a 100, interamente simulati. Chiaro = indicatore migliore.</span>${home ? ' <span>La tua regione è evidenziata.</span>' : ''}</p>`;
}
function nationalAndRegionalBlocks(state, ui = {}, { part = 'tutto' } = {}) {
  const society = state.society;
  if (!society) return `${renderInstitutions(state, ui)}<p class="quiet-copy">La simulazione del Paese si attiva alla prossima settimana.</p>`;
  const home = state.game?.place?.region ?? null;
  const measure = MAP_MEASURES.some(item => item.id === ui.measure) ? ui.measure : 'satisfaction';
  const selected = society.regions[ui.region] ? ui.region : society.regions[home] ? home : Object.keys(society.regions)[0];
  const labels = society.history.slice(-26).map(item => `S${item.week}`);
  const mood = societyMood(society);
  const panel = (kicker, title, body, extra = '', cls = '') => `<section class="hq-panel ${cls}"><div class="home-section-heading"><div><span class="section-kicker">${kicker}</span><h2>${title}</h2></div>${extra}</div>${body}</section>`;
  const national = nationalIndicators(society);
  const executive = society.executive;
  const governing = ['active', 'crisis'].includes(state.parliament?.government?.status);
  const heroHtml = `    <section class="society-hero" id="il-paese">
      ${illustration('borgo', 'hero-art')}<div class="society-hero-main"><span class="section-kicker">IL PAESE · SETTIMANA ${society.week}</span><h2>Umore del Paese: ${num(mood, 0)}/100</h2><p class="section-subtitle">Cittadini, territori ed economia si muovono ogni settimana, con o senza di te: leggi, crisi, media e scelte del governo cambiano i numeri qui sotto.</p></div>
      <div class="society-kpis">${kpi('Soddisfazione dei cittadini', num(society.satisfaction, 1), change(society, 'satisfaction'), historyOf(society, 'satisfaction'))}${kpi('Fiducia nelle istituzioni', num(society.trust, 1), change(society, 'trust'), historyOf(society, 'trust'))}${kpi('Partecipazione attesa', num(society.participation, 1), change(society, 'participation'), historyOf(society, 'participation'), '', { unit: '%' })}</div>
      ${economyStrip(society)}
    </section>`;
  const mapHtml = `    <div class="society-grid">
      ${panel('MAPPA DEI TERRITORI · SIMULATA', 'L’Italia regione per regione', `<label class="tc-pick is-phone"><span>Che cosa mostra la mappa</span><select data-territory-measure-select>${MAP_MEASURES.map(item => `<option value="${esc(item.id)}"${item.id === measure ? ' selected' : ''}>${esc(item.label)}</option>`).join('')}</select></label><div class="measure-picker is-desk" role="group" aria-label="Indicatore della mappa">${MAP_MEASURES.map(item => `<button class="chip-button ${item.id === measure ? 'active' : ''}" data-territory-measure="${esc(item.id)}">${esc(item.label)}</button>`).join('')}</div>${territoryMap(society, { measure, selected, home })}<p class="poll-footnote">Scegli una regione per il dettaglio. Il segnale rosso indica un problema aperto; il bordo dorato la tua regione.</p>`, '', 'map-panel')}
      ${panel('DETTAGLIO', 'Indicatori, problemi, effetti', regionDetail(society, selected, home, ui.deputies?.[selected] ?? null))}
    </div>
    ${panel('CONFRONTO TRA REGIONI · SIMULATO', 'Le regioni a confronto, indicatore per indicatore', regionHeat(society, home, selected))}`;
  const restHtml = `
    ${panel('CRUSCOTTI DEL PAESE · SIMULATI', 'Conti pubblici, sicurezza, temi, popolazione, media e fiducia', renderCountryDashboards(state, ui, { marginPanel, trustPanel, publicFinancePanel, securityPanel, segmentsPanel, areasPanel: society => `${areasPanel(society)}<p class="poll-footnote">Ogni tema ha un indicatore, un problema tipico, un ministero responsabile e strumenti di intervento (investimenti, riforme, sostegni, regole) nella sezione Leggi e, per il Presidente del Consiglio, nella sezione Governo.</p>`, nationalBars: society => breakdown(INDICATORS.map(indicator => ({ label: indicator.label, value: national[indicator.id], color: rampColor(national[indicator.id], 25, 85) })), { max: 100, format: value => `${num(value, 0)}/100` }), map: (society, measure, region) => territoryMap(society, { measure, selected: region || null, home }) }), '', 'cd-panel')}
    <div class="society-grid">
      ${panel('LEGGI E PROVVEDIMENTI', 'Cosa arriva sui territori', lawsApplied(society))}
      ${panel(governing ? 'GOVERNO IN CARICA' : 'ESECUTIVO DI SCENARIO', governing ? 'Il governo della simulazione' : esc(executive.label), `<dl class="hq-facts"><div><dt>Gradimento</dt><dd>${num(governing ? state.world?.polls?.at(-1)?.government?.approval : executive.approval, 0)}/100</dd></div><div><dt>Margine di bilancio</dt><dd>${num(society.publicFinance.headroom, 0)}/100 ${meter(society.publicFinance.headroom, society.publicFinance.headroom < 20 ? 'danger' : '')}</dd></div><div><dt>Risorse già impegnate</dt><dd>${num(society.publicFinance.committed, 0)} punti</dd></div></dl><p class="parliament-note">${governing ? 'Il governo formato in Parlamento risponde ai cittadini: la sua stabilità pesa sull’economia e l’umore del Paese pesa sul suo gradimento.' : 'Finché in Parlamento non nasce un governo della simulazione, un esecutivo di scenario interviene ogni sei settimane sul problema più urgente, se i conti lo consentono. Non rappresenta il governo reale.'}</p>`)}
    </div>
    <p class="poll-footnote">Popolazione, territori, economia, conti pubblici e media di questa pagina sono interamente simulati: non sono statistiche ufficiali né dati reali.${society.weightSource === 'camera' ? ' Le medie nazionali pesano ogni regione per il numero di deputati in carica eletti nelle sue circoscrizioni (dato reale della Camera).' : ''}</p>`;
  if (part === 'regione') return `<div class="society-page">${mapHtml}</div>`;
  return `<div class="society-page">${heroHtml}${restHtml}</div>`;
}

// ---------- the page «Territori e cittadini»: one section for each level (comune, provincia, regione, quadro nazionale) ----------
// Every level has its own competences, its own data and its own institution; the simulated data and the real references are told apart; nothing loads the 7,894 comuni: only the territory of the player.
const LEVELS = Object.freeze([['comune', 'Comune', 'town'], ['provincia', 'Provincia', 'pin'], ['regione', 'Regione', 'map'], ['nazionale', 'Quadro nazionale', 'flag']]);
const COMPETENCES = Object.freeze({
  comune: { text: 'Servizi alla persona, scuole dell’infanzia e primarie, urbanistica e casa, rifiuti, trasporto locale, polizia locale, tributi e tariffe locali.', real: 'Codice e popolazione del comune: dati reali di riferimento. Servizi, problemi e andamento: simulazione.' },
  provincia: { text: 'Strade provinciali e ponti, scuole superiori, ambiente e frane di area vasta, pianificazione del territorio, trasporto extraurbano, servizi ai comuni. Nessun tributo di peso.', real: 'Codice della provincia: dato reale di riferimento. Servizi, problemi e andamento: simulazione.' },
  regione: { text: 'Sanità, trasporti regionali, formazione e lavoro, agricoltura, sviluppo economico, welfare, programmazione delle infrastrutture.', real: 'Ripartizione per regioni: riferimento reale. Indicatori, problemi e andamento: simulazione.' },
  nazionale: { text: 'Economia, conti pubblici, sicurezza, leggi e Governo: il quadro che incornicia i territori.', real: 'Tutti i dati di questa pagina sono simulati, tranne i riferimenti territoriali dichiarati.' }
});
const KIND_OF = { comune: 'comune', provincia: 'provincia', regione: 'regione', nazionale: 'europa' };   // (the European Parliament sits in the national picture)
function levelNav(level, state) {
  const active = new Set((state.local?.institutions ?? []).filter(item => item.status === 'active').map(item => item.kind));
  return `<nav class="terr-levels" role="tablist" aria-label="Livello territoriale">${LEVELS.map(([id, label, ico]) => `<button type="button" role="tab" class="terr-level${id === level ? ' is-on' : ''}" data-territory-level="${id}" aria-selected="${id === level}" data-level="${id}">${glyph(ico, 18)}<span>${esc(label)}</span>${active.has(KIND_OF[id]) ? '<i class="terr-dot" title="Hai un mandato qui" aria-label="Hai un mandato qui"></i>' : ''}</button>`).join('')}</nav>`;
}
function hierarchyLine(state) {
  const place = state.game?.place ?? {};
  const chips = [['comune', place.municipality], ['provincia', place.provinceName], ['regione', place.region]].filter(([, name]) => name).map(([id, name]) => `<button type="button" class="terr-chip" data-territory-level="${id}"><small>${id === 'comune' ? 'Comune' : id === 'provincia' ? 'Provincia' : 'Regione'}</small><b>${esc(name)}</b></button>`).join('<span class="terr-arrow" aria-hidden="true">›</span>');
  return chips ? `<div class="terr-hierarchy" aria-label="Gerarchia territoriale">${chips}</div>` : '';
}
// The operational path of a level: Problem → Competence → Action → Cost → Consequence → Result. Each step says something true about THIS level now (the weakest indicator, who answers, what the player can do from here,
// what it costs, where the effect shows, where the verdict is read); the data is the simulated one, and the step of the problem says so.
const COMPETENT = Object.freeze({ comune: 'Consiglio e giunta comunale', provincia: 'Consiglio e presidente della Provincia', regione: 'Consiglio e giunta regionale', nazionale: 'Governo e Parlamento' });
function pathStrip(level, state) {
  const mine = (state.local?.institutions ?? []).filter(item => item.status === 'active' && item.kind === KIND_OF[level]);
  const region = state.game?.place?.region;
  let problem = null;
  if ((level === 'comune' || level === 'provincia') && mine[0]) {
    const weak = [...dashboardOf(mine[0], { date: state.clock?.currentDate ?? null, capital: 0 }).domains].sort((a, b) => a.now - b.now)[0];
    if (weak) problem = `${weak.label}: ${Math.round(weak.now)}/100`;
  } else if (level === 'nazionale' && state.society?.regions) {
    const national = nationalIndicators(state.society), id = Object.keys(national).sort((a, b) => national[a] - national[b])[0];
    if (id) problem = `${INDICATORS.find(item => item.id === id)?.label ?? id}: ${Math.round(national[id])}/100`;
  } else if (level === 'regione' && region && state.society?.regions?.[region]) {
    const top = regionPriorities(state.society, region, 1)[0];
    if (top) problem = `${top.label}: ${Math.round(state.society.regions[region].indicators[top.id])}/100`;
  }
  const holds = mine.length > 0 || (level === 'nazionale' && Boolean(state.parliament?.player?.chamber));
  const act = mine.length ? `<button type="button" class="pp-link" data-nav="territori">Le mie amministrazioni</button>` : level === 'nazionale' ? `<button type="button" class="pp-link" data-nav="governo">Governo e leggi</button>` : `<button type="button" class="pp-link" data-nav="societa">Convoca un’assemblea pubblica</button>`;
  const steps = [
    ['Problema', problem ? `${esc(problem)} (dato simulato, il più basso)` : 'nessuna misura ancora per questo livello'],
    ['Competenza', `${esc(COMPETENT[level])}${holds ? ' · qui hai un mandato' : ' · qui non hai un mandato'}`],
    ['Che cosa fai', act],
    ['Costo', 'capitale politico e giorni, scritti su ogni pulsante'],
    ['Conseguenza', 'gli indicatori si muovono alla chiusura della settimana'],
    ['Risultato', '<button type="button" class="pp-link" data-nav="attuazione">Verdetti di leggi e promesse</button>']
  ];
  return `<ol class="terr-path" data-territory-path aria-label="Dal problema al risultato">${steps.map(([title, body], index) => `<li><span class="tp-n" aria-hidden="true">${index + 1}</span><b>${esc(title)}</b><small>${body}</small></li>`).join('')}</ol>`;
}
function levelHeader(level, state) {
  const [, label] = LEVELS.find(([id]) => id === level);
  const info = COMPETENCES[level];
  return `<header class="terr-head" data-level="${level}"><div><span class="section-kicker">${esc(label.toUpperCase())}</span><h2>${esc(level === 'nazionale' ? 'Il quadro nazionale' : `${level === 'comune' ? 'Il comune' : level === 'provincia' ? 'La provincia' : 'La regione'}: competenze, dati e mandato`)}</h2></div><p><b>Di cosa risponde:</b> ${esc(info.text)}</p><p class="terr-real"><span class="terr-badge is-sim">Simulato</span> ${esc(info.real)}</p></header>`;
}
// The country page does not manage a mandate: it points to the page of the administrations the player holds.
const adminLink = inst => `<p class="terr-admin-link" data-admin-link>Qui leggi i dati dei cittadini e del territorio. Per governare o fare opposizione in ${esc(inst.name)} apri <button type="button" class="secondary-button" data-nav="territori" data-scroll="istituzione-${esc(inst.id)}">Le mie amministrazioni</button>.</p>`;
// Comune and provincia: where the territory of the player stands against the other regions and against the country, indicator by indicator. The values are the simulation's own (never real statistics);
// a local unit has no indicators of its own, so the comparison is made at the level of its region and says so.
function territoryVsCountry(state, level) {
  const society = state.society, home = state.game?.place?.region;
  const own = society?.regions?.[home]?.indicators;
  if (!own) return '';
  const names = Object.keys(society.regions);
  const rows = INDICATORS.slice(0, 7).map(item => {
    const values = names.map(name => society.regions[name].indicators?.[item.id]).filter(Number.isFinite);
    if (!values.length || !Number.isFinite(own[item.id])) return null;
    return { label: item.label, low: Math.min(...values), high: Math.max(...values), mid: own[item.id] };
  }).filter(Boolean);
  if (!rows.length) return '';
  return `<section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">CONFRONTO · SIMULATO</span><h2>Dove si colloca la tua regione</h2></div></div>${rangeChart(rows, { label: 'La tua regione rispetto al minimo e al massimo delle regioni', min: 0, max: 100, digits: 0 })}<p class="poll-footnote"><span>${level === 'comune' ? 'Il punto è la tua regione, la barra va dalla regione più debole alla più forte. Valori simulati da 0 a 100, non statistiche reali: il singolo comune non ha indicatori propri.' : 'Il punto è la tua regione, la barra va dalla regione più debole alla più forte. Valori simulati da 0 a 100, non statistiche reali: la singola provincia non ha indicatori propri.'}</span></p></section>`;
}
// The services of the local mandate, from the start of the mandate to today.
function mandateRange(board) {
  const rows = board.domains.map(item => ({ label: item.label, low: Math.min(item.now, item.now - item.delta), high: Math.max(item.now, item.now - item.delta), mid: item.now }));
  return rangeChart(rows, { label: 'Servizi: dall’inizio del mandato a oggi', min: 0, max: 100, digits: 0 });
}
function levelSection(level, state, ui, { admin = false } = {}) {
  const kind = KIND_OF[level];
  const mine = (state.local?.institutions ?? []).filter(item => item.status === 'active' && item.kind === kind);
  const scoped = { ...state, local: { ...(state.local ?? {}), institutions: mine } };
  const panel = (kicker, title, body) => `<section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">${kicker}</span><h2>${title}</h2></div></div>${body}</section>`;
  if (level === 'comune' || level === 'provincia') {
    if (!mine.length) {
      const home = state.game?.place ?? {};
      return `${panel(`${level === 'comune' ? 'COMUNE' : 'PROVINCIA'} · NESSUN MANDATO`, level === 'comune' ? `Non amministri ${home.municipality ? `il comune di ${esc(home.municipality)}` : 'un comune'}` : `Non amministri ${home.provinceName ? `la provincia di ${esc(home.provinceName)}` : 'una provincia'}`, `<p class="quiet-copy">Qui compaiono i servizi, i problemi, le opere, le decisioni e il cruscotto del mandato quando sei ${level === 'comune' ? 'consigliere, assessore o sindaco' : 'consigliere provinciale o presidente della provincia'}. ${level === 'provincia' ? 'La Provincia è un ente di area vasta: strade, scuole superiori e ambiente, senza tributi di peso. ' : ''}Il contesto della tua regione è nella sezione «Regione».</p><button type="button" class="secondary-button" data-territory-level="regione">Vai alla Regione</button>`)}${territoryVsCountry(state, level)}`;
    }
    const inst = mine[0];
    const board = dashboardOf(inst, { date: state.clock?.currentDate ?? null, capital: state.game?.resources?.politicalCapital ?? 0 });
    const weak = [...board.domains].sort((a, b) => a.now - b.now).slice(0, 3);
    const problems = weak.filter(item => item.now < 55).map(item => `<li><b>${esc(item.label)}</b>: ${Math.round(item.now)}/100 (${item.delta > 0 ? '+' : ''}${item.delta} dall’inizio)</li>`).join('');
    return `${admin && ui.localSection && ui.localSection !== 'panoramica' ? kpiStrip(inst, state) : ''}${panel('PROBLEMI DEL TERRITORIO · SIMULATI', 'Dove i cittadini soffrono di più', problems ? `<ul class="local-commitments">${problems}</ul>` : '<p class="quiet-copy">Nessun servizio sotto la soglia di tolleranza.</p>')}${panel('SERVIZI · SIMULATI', 'Come sono cambiati dall’inizio del mandato', mandateRange(board))}${territoryVsCountry(state, level)}${admin ? renderInstitutions(scoped, ui) : adminLink(inst)}`;
  }
  if (level === 'regione') return `${mine.length ? (admin ? renderInstitutions(scoped, ui) : adminLink(mine[0])) : ''}${nationalAndRegionalBlocks(state, ui, { part: 'regione' })}`;
  return `${nationalAndRegionalBlocks(state, ui, { part: 'nazionale' })}`;
}
// The fiscal margin of the PUBLIC budget (not the party treasury, not the player's own money): what it is now, what is committed, the deficit and the spread that bear on it, what the next week will do to it by itself and the
// movements of the last weeks, each with its reason — how much every measure used or gave back. The values and thresholds are the engine's own (marginReport.docs).
function marginPanel(society) {
  const report = marginReport(society);
  if (!report) return '';
  const sign = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${num(Math.abs(value), Math.abs(value) < 1 ? 2 : 1)}`;
  const tile = (label, value, note = '') => `<div class="margin-tile"><small>${esc(label)}</small><strong>${value}</strong>${note ? `<span>${esc(note)}</span>` : ''}</div>`;
  const euWord = { regolare: 'regolare', richiamo: 'richiamo europeo', procedura: 'procedura europea' }[report.euStatus] ?? report.euStatus;
  const rows = report.ledger.slice(0, 8).map(item => `<li><span><small>S${item.week}</small> ${esc(item.label)}</span><b class="${item.delta < 0 ? 'bad' : 'good'}">${sign(item.delta)}</b></li>`).join('');
  const next = report.next.map(item => `<li><span>${esc(item.label)}</span><b class="${item.delta < 0 ? 'bad' : 'good'}">${sign(item.delta)}</b></li>`).join('');
  return `${ringRow([{ value: report.value, label: 'Margine', sub: 'spazio disponibile', size: 'md' }, { value: Math.min(100, report.deficit / report.euLimit * 100), display: `${num(report.deficit, 1)}%`, label: 'Deficit', sub: `soglia ${num(report.euLimit, 0)}%`, size: 'md', tone: report.deficit > report.euLimit ? 'bad' : report.deficit / report.euLimit > 0.85 ? 'warn' : 'good' }], { size: 'md', label: 'Bilancio pubblico in sintesi' })}<div class="margin-tiles" data-margin-report>${tile('Margine disponibile', `${num(report.value, 1)}<small>/100</small>`, 'spazio per nuove misure e opere')}${tile('Risorse impegnate', num(report.committed, 1), 'punti di spesa già assegnati')}${tile('Deficit', `${num(report.deficit, 2)}%`, `soglia europea ${num(report.euLimit, 0)}%`)}${tile('Spread', num(report.spread, 0), `stato: ${euWord}`)}</div>
    <h4 class="margin-sub">Da solo, la prossima settimana: <b class="${report.nextTotal < 0 ? 'bad' : 'good'}">${sign(report.nextTotal)}</b></h4><ul class="margin-list" data-margin-next>${next || '<li><span>Nessun movimento atteso</span><b>0</b></li>'}</ul>
    <h4 class="margin-sub">Ultimi movimenti, con il motivo</h4>${rows ? `<ul class="margin-list" data-margin-ledger>${rows}</ul>` : '<p class="quiet-copy">Appariranno qui le misure, le leggi di bilancio e i fatti che usano o restituiscono margine.</p>'}
    <p class="poll-footnote">Il margine non è la tesoreria del partito né i tuoi fondi personali: è lo spazio del bilancio pubblico. Parte da ${report.docs.initial}, tende a ${report.docs.normal} (${num(report.docs.refill * 100, 1)}% della distanza ogni settimana), cresce con l’economia (+${num(report.docs.growth, 1)} per punto di crescita), cala con il deficit oltre il ${report.docs.deficitAbove}% e con uno spread oltre ${report.docs.spreadAbove}. Una misura ne impegna una quota secondo come è coperta: deficit tutto, tagli un quarto, fondi europei il 30%, recupero dell’evasione il 45%.</p>`;
}
// Why trust in the institutions moved: the last weeks, each with the reasons (the satisfaction of the citizens, the stability of the Government, the pull back toward the mean, a European procedure, and every shock by
// name). Shocks that lower it count less when it is already low and cannot take more than six points together in a week: the page says so.
function trustPanel(society) {
  const history = (society.trustHistory ?? []).slice(-6).reverse();
  if (!history.length) return '<p class="quiet-copy">Qui compariranno i motivi di ogni variazione, settimana dopo settimana.</p>';
  const sign = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${num(Math.abs(value), Math.abs(value) < 1 ? 2 : 1)}`;
  const rows = history.map(entry => `<li class="trust-week" data-trust-week="${entry.week}"><header><strong>Settimana ${entry.week}</strong><span>${num(entry.from, 1)} → ${num(entry.to, 1)} <b class="${entry.delta < 0 ? 'bad' : entry.delta > 0 ? 'good' : ''}">${sign(entry.delta)}</b></span></header><ul>${[...entry.parts].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 5).map(part => `<li><span>${esc(part.label)}</span><b class="${part.delta < 0 ? 'bad' : part.delta > 0 ? 'good' : ''}">${sign(part.delta)}</b></li>`).join('')}</ul></li>`).join('');
  return `<ol class="trust-weeks">${rows}</ol><p class="poll-footnote">I colpi che abbassano la fiducia pesano meno quando è già bassa e, tutti insieme, non possono toglierne più di sei punti in una settimana. Quando è bassa, risale un po’ più in fretta.</p>`;
}
// the chart reads the dashboard of the entity the player sits in at that level (the European Parliament has none)
function chartFor(level, state, ui) {
  const inst = level === 'nazionale' ? null : (state.local?.institutions ?? []).find(item => item.status === 'active' && item.kind === KIND_OF[level]);
  const own = level !== 'regione' || !ui.region || ui.region === state.game?.place?.region;
  return renderTerritoryChart(state, level, { filter: ui.facts, group: ui.factGroup, regionName: level === 'regione' ? ui.region : null, local: inst && own ? dashboardOf(inst, { date: state.clock?.currentDate ?? null, capital: state.game?.resources?.politicalCapital ?? 0 }) : null });
}
export function renderTerritoriesPage(state, ui = {}) {
  const society = state.society;
  if (!society) return `<p class="quiet-copy">La simulazione del Paese si attiva alla prossima settimana.</p>`;
  const mine = new Set((state.local?.institutions ?? []).filter(item => item.status === 'active').map(item => item.kind));
  // the level at first: the one of the mandate the player holds (the lowest), else the region
  const first = ['comune', 'provincia', 'regione', 'europa'].map(kind => kind === 'europa' ? 'nazionale' : kind).find(id => mine.has(KIND_OF[id])) ?? 'regione';
  const level = LEVELS.some(([id]) => id === ui.level) ? ui.level : first;
  return `${countryStrip(state)}<div class="society-page terr-page" data-territory-level-now="${level}">${hierarchyLine(state)}${levelNav(level, state)}${levelHeader(level, state)}${pathStrip(level, state)}<div class="terr-body" role="tabpanel">${chartFor(level, state, ui)}${levelSection(level, state, ui)}</div></div>`;
}

// ---------- the page «Le mie amministrazioni e incarichi»: only the entities the player really holds a mandate in ----------
const MANDATES = Object.freeze([['comune', 'Comune', 'town'], ['provincia', 'Provincia', 'pin'], ['regione', 'Regione', 'map'], ['europa', 'Parlamento europeo', 'flag']]);
const MANDATE_COMPETENCES = Object.freeze({ ...Object.fromEntries(['comune', 'provincia', 'regione'].map(id => [id, COMPETENCES[id].text])), europa: 'Come deputato europeo voti i testi in commissione e in aula, scrivi relazioni e presenti emendamenti; non governi un territorio: rappresenti un mandato europeo.' });
// Without a mandate the page still says where one can be won: the four levels of the own territory, the next vote of each from the calendar of the career and what the seat decides.
function routesToOffice(state) {
  const place = state.game?.place ?? {}, today = state.clock?.currentDate ?? '';
  const next = type => (state.game?.elections ?? []).filter(item => item.type === type && item.electionDate >= today && item.status !== 'closed').sort((a, b) => a.electionDate.localeCompare(b.electionDate))[0] ?? null;
  const rows = [['comune', 'comunale', place.municipality, 'town'], ['provincia', 'provinciale', place.provinceName ?? place.province, 'pin'], ['regione', 'regionale', place.region, 'map'], ['europa', 'europee', 'Parlamento europeo', 'flag']].map(([kind, type, name, ico]) => {
    const vote = next(type) ?? (type === 'europee' ? next('europea') : null), residents = kind === 'europa' ? null : placeFigures(kind, place, municipalPopulationIndex()).residents;
    return name ? `<li data-office-route="${kind}">${glyph(ico, 20)}<div><b>${esc(name)}</b><small>${esc(MANDATE_COMPETENCES[kind])}</small></div><dl>${residents ? `<div><dt>Residenti</dt><dd>${residents.toLocaleString('it-IT')}</dd></div>` : ''}<div><dt>Prossimo voto</dt><dd>${vote ? esc(formatDate(vote.electionDate)) : 'non ancora in calendario'}</dd></div></dl></li>` : '';
  }).join('');
  return `<section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">Dove puoi ottenere un incarico</span><h2>Gli enti del tuo territorio</h2></div></div><ul class="terr-routes">${rows}</ul></section>`;
}
export function renderAdministrationsPage(state, ui = {}) {
  const active = (state.local?.institutions ?? []).filter(item => item.status === 'active');
  const held = MANDATES.filter(([id]) => active.some(item => item.kind === id));
  if (!held.length) return `${administrationsStrip(state)}<div class="society-page terr-page" data-admin-page="vuota">${routesToOffice(state)}<section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">LE MIE AMMINISTRAZIONI E INCARICHI</span><h2>Non hai ancora un incarico in un ente</h2></div></div><p class="quiet-copy">Qui compaiono solo gli enti in cui hai davvero un mandato: Comune, Provincia, Regione o Parlamento europeo, con il tuo ruolo, le competenze, il consiglio, il bilancio, i progetti e le decisioni. Per ottenerne uno candidati dalla Centrale elettorale. I dati dei cittadini e del territorio sono nella pagina «Cittadini e paese».</p><button type="button" class="secondary-button" data-nav="paese">Apri Cittadini e paese</button> <button type="button" class="secondary-button" data-nav="elezioni">Vai alla Centrale elettorale</button></section></div>`;
  const level = held.some(([id]) => id === ui.level) ? ui.level : held[0][0];
  const nav = held.length < 2 ? '' : `<nav class="terr-levels" role="tablist" aria-label="I miei mandati">${held.map(([id, label, ico]) => `<button type="button" role="tab" class="terr-level${id === level ? ' is-on' : ''}" data-territory-level="${id}" aria-selected="${id === level}" data-level="${id}">${glyph(ico, 18)}<span>${esc(label)}</span></button>`).join('')}</nav>`;
  const mine = active.filter(item => item.kind === level);
  const scoped = { ...state, local: { ...(state.local ?? {}), institutions: mine } };
  const label = held.find(([id]) => id === level)[1];
  const inst = mine[0];
  const head = `<header class="terr-head" data-level="${level}"><div><span class="section-kicker">${esc(label.toUpperCase())}</span><h2>${esc(inst.name)}</h2></div><p><b>Il tuo incarico:</b> ${esc(inst.playerRole ?? (inst.executive?.leader === 'player' ? 'Guida l’esecutivo' : inst.kind === 'europa' ? 'Deputato europeo' : 'Consigliere'))}${inst.playerDelega ? ` · delega ${esc(inst.playerDelega.portfolio)}` : ''}${inst.kind !== 'europa' ? ` · ${inst.executive?.leader === 'player' || inst.playerSide === 'maggioranza' || inst.playerInMajority ? 'maggioranza' : 'opposizione'}` : ''}${inst.until ? ` · mandato fino al voto del ${esc(formatDate(inst.until))}` : ''}</p><p><b>Competenze:</b> ${esc(MANDATE_COMPETENCES[level])}</p><p class="terr-real"><span class="terr-badge is-sim">Simulato</span> I dati dell’ente sono della simulazione; i riferimenti territoriali reali sono dichiarati nella pagina «Cittadini e paese».</p></header>`;
  const body = renderInstitutions(scoped, { ...ui, inPage: true });
  return `${administrationsStrip(state)}<div class="society-page terr-page" data-territory-level-now="${level}" data-admin-page="mandati">${nav}${head}<div class="terr-body" role="tabpanel">${body}</div><p class="terr-admin-link">Per capire come stanno i cittadini e il territorio apri <button type="button" class="secondary-button" data-nav="paese">Cittadini e paese</button>.</p></div>`;
}

// Compact cards for the Home dashboard.
export function renderCountryCard(state) {
  const society = state.society;
  if (!society) return '';
  const mood = societyMood(society);
  const d = change(society, 'satisfaction');
  const state1 = mood < 40 ? 'crisi' : mood < 47 ? 'rischio' : trendState(d);
  const labels = { crisi: 'Malcontento diffuso', rischio: 'Clima teso', crescita: 'Umore in crescita', calo: 'Umore in calo', stabile: 'Clima stabile' };
  const top = society.issues.slice(0, 3);
  return `<div class="dash-body"><div class="dash-number"><strong>${num(mood, 0)}</strong><small>/100 umore</small>${stateBadge(state1, labels[state1])}</div>${sparkline(historyOf(society, 'satisfaction'))}<dl class="dash-facts"><div><dt>Fiducia</dt><dd>${num(society.trust, 0)}</dd></div><div><dt>Crescita</dt><dd>${num(society.economy.growth, 1)}%</dd></div><div><dt>Disoccup.</dt><dd>${num(society.economy.unemployment, 1)}%</dd></div><div><dt>Inflazione</dt><dd>${num(society.economy.inflation, 1)}%</dd></div></dl>${top.length ? `<ul class="dash-issues">${top.map(issue => `<li>${glyph('alert', 13, 2)}${esc(issue.scope === 'regionale' ? `${indicatorLabel(issue.indicator)} · ${issue.region}` : issue.topic)}</li>`).join('')}</ul>` : '<p class="dash-quiet">Nessun problema sopra la soglia di guardia.</p>'}</div>`;
}
export function renderTerritoryCard(state) {
  const society = state.society;
  const home = state.game?.place?.region;
  const region = society?.regions?.[home];
  if (!region) return '<p class="dash-quiet">Nessuna regione di riferimento.</p>';
  const weakest = INDICATORS.map(item => [item, region.indicators[item.id]]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const [state1, label] = levelState(region.satisfaction, { crisis: 38, risk: 46, good: 62 });
  return `<div class="dash-body dash-territory">${territoryMap(society, { measure: 'satisfaction', selected: home, home, compact: true })}<div><div class="dash-number"><strong>${num(region.satisfaction, 0)}</strong><small>/100 soddisfazione</small>${stateBadge(state1, label)}</div><ul class="dash-weak">${weakest.map(([indicator, value]) => `<li><span>${esc(indicator.label)}</span>${meter(value, value < 36 ? 'danger' : value < 45 ? 'gold' : '')}<b>${num(value, 0)}</b></li>`).join('')}</ul><small class="dash-note">Fiducia ${num(region.trust, 0)} · ${society.effects.filter(effect => effect.region === home).length ? 'leggi in attuazione' : 'nessuna legge in attuazione'}</small></div></div>`;
}

export function renderMediaPanel(state, { compact = false } = {}) {
  const media = state.society?.media;
  if (!media) return '';
  const sentiment = media.sentiment;
  const tone = sentiment > 8 ? ['crescita', 'Stampa favorevole'] : sentiment < -8 ? ['calo', 'Stampa ostile'] : ['stabile', 'Copertura neutra'];
  const outlets = [...media.outlets].sort((a, b) => b.attention - a.attention);
  const coverage = media.coverage.slice(0, compact ? 3 : 8).map(item => `<article class="coverage-row tone-${esc(item.tone)}">${glyph(MEDIA_OUTLETS.find(outlet => outlet.id === item.outletId)?.icon ?? 'news', 16)}<div><strong>${esc(item.headline)}</strong><small>${esc(item.outlet)} · S${item.week}</small></div></article>`).join('');
  if (compact) return coverage ? `<div class="coverage-list">${coverage}</div>` : '';
  return `<div class="media-summary"><div class="media-gauge"><small>VISIBILITÀ</small><strong>${num(media.visibility, 0)}<i>/100</i></strong>${meter(media.visibility, 'gold')}</div><div class="media-gauge"><small>TONO DELLA COPERTURA</small><strong>${signed(sentiment, 0)}</strong><span class="sentiment-scale"><i style="left:${(sentiment + 100) / 2}%"></i></span>${stateBadge(tone[0], tone[1])}</div></div>
    <div class="outlet-list">${outlets.map(outlet => `<div class="outlet-row" data-tip="${esc(`${outlet.label}: attenzione ${num(outlet.attention, 0)}, orientamento ${signed(outlet.stance, 0)}`)}" tabindex="0">${glyph(outlet.icon, 16)}<span><strong>${esc(outlet.name ? `${outlet.name} · ${outlet.label}` : outlet.label)}</strong><small>Pubblico potenziale ${outlet.reach}/100 · ${outlet.stance > 5 ? 'favorevole' : outlet.stance < -5 ? 'critico' : 'neutrale'}${Number.isFinite(outlet.credibility) ? ` · credibilità ${Math.round(outlet.credibility)}` : ''}</small></span>${meter(outlet.attention)}<b>${num(outlet.attention, 0)}</b></div>`).join('')}</div>
    <div class="home-section-heading"><div><span class="section-kicker">TITOLI RECENTI</span></div></div>${coverage ? `<div class="coverage-list">${coverage}</div>` : '<p class="quiet-copy">Nessun titolo ancora: interviste, social, talk e iniziative sul territorio finiscono qui.</p>'}
    <p class="poll-footnote">Canali generici e titoli simulati: nessuna testata reale. La visibilità segue la notorietà, il tono della copertura pesa sulla reputazione e sui sondaggi del partito.</p>`;
}
