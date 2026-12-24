// The six dashboards of the page «Cittadini e territori»: Conti pubblici, Sicurezza, Temi del Paese, Popolazione, Media nazionale, Fiducia — plus a summary that opens each. Every dashboard has its own KPIs (with the
// change over the chosen period and a sparkline), charts of different kinds (lines, bars, diverging bars, distribution, scatter, heat grid, donut, radar, ranges), comparisons over time (now / 13 / 26 / 52 weeks) and
// across the territories (a region against Italy and against the others), filters (period, region, group, sort, measure), tooltips on every mark and expandable details that keep the older panels whole.
// Everything here is SIMULATED (the engine of the society: core/society-engine.js); only the division into regions and its weights are real references. Nothing is invented on the page: a series that an older save does
// not have shows fewer points and says so.
import { INDICATORS, SEGMENTS } from '../data/simulation/society-rules.js?v=20261224-13';
import { AREA_GROUPS, EU_DEFICIT_LIMIT } from '../data/simulation/policy-rules.js?v=20261224-13';
import { areaTable, marginReport, nationalIndicators, regionPriorities } from '../core/society-engine.js?v=20261224-13';
import { donut, radar, rangeChart, stackedBar } from './chart-kit.js?v=20261224-13';
import { esc, levelState, lineChart, num, rampColor, SERIES, signed, sparkline, stateBadge } from './charts.js?v=20261224-13';
import { ring, ringRow } from './rings.js?v=20261224-13';

export const DASH_VIEWS = Object.freeze([['sintesi', 'Sintesi'], ['conti', 'Conti pubblici'], ['sicurezza', 'Sicurezza'], ['temi', 'Temi del Paese'], ['popolazione', 'Popolazione'], ['media', 'Media nazionale'], ['fiducia', 'Fiducia']]);
export const DASH_PERIODS = Object.freeze([[13, '3 mesi'], [26, '6 mesi'], [52, '1 anno'], [104, 'Tutto']]);
const DEMOGRAPHICS = Object.freeze([['giovani', 'Giovani'], ['famiglie', 'Famiglie'], ['anziani', 'Anziani'], ['imprese', 'Imprese'], ['fragili', 'Fragili']]);
const INDICATOR_LABEL = Object.fromEntries(INDICATORS.map(item => [item.id, item.label]));
const finite = value => Number.isFinite(Number(value)) && value !== null;
const round1 = value => Math.round(value * 10) / 10;
const mean = list => list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0;
const dev = list => { const m = mean(list); return Math.sqrt(mean(list.map(value => (value - m) ** 2))); };
const tip = text => `data-tip="${esc(text)}"`;

// ---------- the filters ----------
const periodOf = ui => DASH_PERIODS.some(([weeks]) => weeks === Number(ui.dashPeriod)) ? Number(ui.dashPeriod) : 26;
const viewOf = ui => DASH_VIEWS.some(([id]) => id === ui.dashView) ? ui.dashView : 'sintesi';
const chip = (key, value, label, on, extra = '') => `<button type="button" class="chip-button cd-chip${on ? ' active' : ''}" data-dash-set="${esc(key)}|${esc(value)}" aria-pressed="${on}"${extra}>${esc(label)}</button>`;
const periodBar = ui => `<div class="cd-filter" role="group" aria-label="Periodo"><span>Periodo</span>${DASH_PERIODS.map(([weeks, label]) => chip('dashPeriod', weeks, label, weeks === periodOf(ui))).join('')}</div>`;
function regionBar(society, ui) {
  const names = Object.keys(society.regions).sort((a, b) => a.localeCompare(b, 'it'));
  return `<label class="cd-filter cd-select"><span>Territorio</span><select data-dash-select="dashRegion" aria-label="Territorio da confrontare con l’Italia"><option value="">Italia (media nazionale)</option>${names.map(name => `<option value="${esc(name)}"${ui.dashRegion === name ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`;
}

// ---------- the numbers ----------
const histOf = (society, weeks) => (society.history ?? []).slice(-weeks);
const seriesOf = (hist, pick) => hist.map(item => { const value = pick(item); return finite(value) ? Number(value) : null; });
// the value `weeks` ago against now (null when the save does not go back so far or does not have the series)
function changeOf(society, pick, weeks) {
  const history = society.history ?? [], now = history.at(-1), old = history[history.length - 1 - weeks];
  if (!now || !old) return null;
  const a = pick(now), b = pick(old);
  return finite(a) && finite(b) ? Number(a) - Number(b) : null;
}
const regionsOf = society => Object.values(society.regions);
const weighted = (society, pick) => { const list = regionsOf(society), total = list.reduce((sum, region) => sum + region.weight, 0) || 1; return list.reduce((sum, region) => sum + pick(region) * region.weight, 0) / total; };
const tone = (delta, invert = false) => !delta || Math.abs(delta) < 0.05 ? 'flat' : (invert ? delta < 0 : delta > 0) ? 'up' : 'down';

// ---------- the marks ----------
function kpi({ label, value, unit = '', digits = 1, delta = null, weeks = 13, invert = false, series = [], note = '', hint = '', state = null }) {
  const change = delta === null ? '' : `<i class="cd-d is-${tone(delta, invert)}" ${tip(`${label}: ${signed(delta, digits)} in ${weeks} settimane`)}>${signed(delta, digits)}<small> / ${weeks} sett.</small></i>`;
  return `<article class="cd-kpi${state ? ` is-${esc(state)}` : ''}" ${tip(hint || `${label}: ${num(value, digits)}${unit}`)}><small>${esc(label)}</small><strong>${num(value, digits)}<em>${esc(unit)}</em></strong>${change}${sparkline(series)}${note ? `<span>${esc(note)}</span>` : ''}</article>`;
}
// Every box is an accordion that is always open on a computer and, on a phone, open only for the first one of each dashboard (the player opens the others; what is chosen is remembered): less scrolling to reach what is wanted.
let foldView = 'sintesi', foldCount = 0;
const card = (kicker, title, body, { wide = false, id = '' } = {}) => {
  const first = foldCount === 0, key = `dash-${foldView}-${foldCount++}`;
  return `<details class="cd-card${wide ? ' is-wide' : ''}"${id ? ` id="${esc(id)}"` : ''} data-remember="${key}" data-fold-responsive data-fold-start="${first ? 'open' : 'closed'}"${first ? ' open' : ''}><summary><span><span class="section-kicker">${esc(kicker)} · SIMULAZIONE</span><h3>${esc(title)}</h3></span></summary><div class="cd-card-body">${body}</div></details>`;
};
const more = (summary, body, key) => `<details class="cd-more" data-remember="dash-${esc(key)}"><summary>${esc(summary)}</summary><div class="cd-more-body">${body}</div></details>`;

// horizontal bars: rows [{ label, value, tip, hl, color }], `mark` draws a line at the national value
function hbars(rows, { min = 0, max = 100, mark = null, fmt = value => num(value, 0), markLabel = 'Italia' } = {}) {
  const x = value => Math.max(0, Math.min(100, (value - min) / ((max - min) || 1) * 100));
  return `<ul class="cd-bars">${rows.map(row => `<li class="${row.hl ? 'is-hl' : ''}" ${tip(row.tip ?? `${row.label}: ${fmt(row.value)}`)}><span class="cd-bl">${esc(row.label)}</span><b class="cd-track"><i style="width:${x(row.value).toFixed(1)}%;${row.color ? `background:${row.color}` : ''}"></i>${mark !== null ? `<u style="left:${x(mark).toFixed(1)}%" title="${esc(markLabel)} ${esc(fmt(mark))}"></u>` : ''}</b><em>${esc(fmt(row.value))}</em></li>`).join('')}</ul>`;
}
// bars that go left (worse) or right (better) of a centre: rows [{ label, value, tip, hl }]
function divbars(rows, { limit = null, fmt = value => signed(value, 1), invert = false } = {}) {
  const top = limit ?? Math.max(1, ...rows.map(row => Math.abs(row.value)));
  return `<ul class="cd-div">${rows.map(row => { const w = Math.min(50, Math.abs(row.value) / top * 50); const good = invert ? row.value < 0 : row.value > 0; return `<li class="${row.hl ? 'is-hl' : ''}" ${tip(row.tip ?? `${row.label}: ${fmt(row.value)}`)}><span class="cd-bl">${esc(row.label)}</span><b class="cd-dtrack"><i class="${good ? 'is-good' : 'is-bad'}" style="${row.value >= 0 ? `left:50%;width:${w.toFixed(1)}%` : `right:50%;width:${w.toFixed(1)}%`}"></i></b><em>${esc(fmt(row.value))}</em></li>`; }).join('')}</ul>`;
}
function scatter(points, { xLabel, yLabel, width = 420, height = 250, digits = 0, label = 'Confronto' } = {}) {
  const ok = points.filter(point => finite(point.x) && finite(point.y));
  if (ok.length < 3) return '<p class="quiet-copy">Servono almeno tre punti per il grafico.</p>';
  const pad = 34, xs = ok.map(point => point.x), ys = ok.map(point => point.y);
  const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 1;
  const sx = value => pad + (value - x0) / ((x1 - x0) || 1) * (width - pad - 12), sy = value => height - pad - (value - y0) / ((y1 - y0) || 1) * (height - pad - 12);
  const mx = mean(xs), my = mean(ys);
  const dots = ok.map(point => `<circle class="${point.hl ? 'is-hl' : ''}" cx="${sx(point.x).toFixed(1)}" cy="${sy(point.y).toFixed(1)}" r="${point.hl ? 7 : 4.5}" fill="${point.hl ? '#C4A66A' : '#8EC3D6'}" fill-opacity="${point.hl ? 1 : .75}" stroke="#0f1411" stroke-width="1.2" ${tip(`${point.label}: ${xLabel} ${num(point.x, digits)} · ${yLabel} ${num(point.y, digits)}`)}><title>${esc(point.label)}</title></circle>`).join('');
  const names = ok.filter(point => point.hl).map(point => `<text x="${(sx(point.x) + 9).toFixed(1)}" y="${(sy(point.y) - 8).toFixed(1)}" font-size="11" fill="currentColor" data-no-contrast>${esc(point.label)}</text>`).join('');
  return `<figure class="cd-scatter"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}"><line data-no-contrast x1="${pad}" x2="${width - 12}" y1="${height - pad}" y2="${height - pad}" stroke="rgba(255,255,255,.2)"/><line data-no-contrast x1="${pad}" x2="${pad}" y1="12" y2="${height - pad}" stroke="rgba(255,255,255,.2)"/><line data-no-contrast x1="${sx(mx).toFixed(1)}" x2="${sx(mx).toFixed(1)}" y1="12" y2="${height - pad}" stroke="rgba(255,255,255,.12)" stroke-dasharray="3 4"/><line data-no-contrast x1="${pad}" x2="${width - 12}" y1="${sy(my).toFixed(1)}" y2="${sy(my).toFixed(1)}" stroke="rgba(255,255,255,.12)" stroke-dasharray="3 4"/>${dots}${names}<text data-no-contrast x="${(width / 2).toFixed(0)}" y="${height - 6}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".75">${esc(xLabel)} →</text><text data-no-contrast x="10" y="${(height / 2).toFixed(0)}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".75" transform="rotate(-90 10 ${(height / 2).toFixed(0)})">${esc(yLabel)} →</text></svg><figcaption>Ogni punto è una regione; le linee tratteggiate sono le medie.</figcaption></figure>`;
}
function histogram(values, { bins = 10, min = 0, max = 100, label = 'Distribuzione', highlight = null } = {}) {
  const width = (max - min) / bins, counts = Array.from({ length: bins }, () => 0);
  for (const value of values) counts[Math.max(0, Math.min(bins - 1, Math.floor((value - min) / width)))]++;
  const peak = Math.max(1, ...counts);
  return `<div class="cd-hist" role="img" aria-label="${esc(label)}">${counts.map((count, index) => { const from = min + index * width; return `<span class="${highlight !== null && highlight >= from && highlight < from + width ? 'is-hl' : ''}" ${tip(`${num(from, 0)}–${num(from + width, 0)}: ${count} ${count === 1 ? 'tema' : 'temi'}`)}><i style="height:${(count / peak * 100).toFixed(0)}%"></i><b>${count || ''}</b><small>${num(from, 0)}</small></span>`; }).join('')}</div>`;
}
function heatGrid({ cols, rows, value, fmt = v => num(v * 100, 0), min = 0, max = 1, label = 'Mappa di calore' }) {
  return `<div class="cd-heat" role="table" aria-label="${esc(label)}" style="--cols:${cols.length}"><div class="cd-heat-head" role="row"><span></span>${cols.map(col => `<span role="columnheader">${esc(col.label)}</span>`).join('')}</div>${rows.map(row => `<div class="cd-heat-row" role="row"><span class="cd-bl" role="rowheader">${esc(row.label)}</span>${cols.map(col => { const v = value(row, col); return `<span role="cell" class="cd-cell" style="background:${rampColor(v, min, max)};color:${v > (min + max) * .55 ? '#08140c' : '#f2efe6'}" ${tip(`${row.label} · ${col.label}: ${fmt(v)}`)}>${esc(fmt(v))}</span>`; }).join('')}</div>`).join('')}</div>`;
}
// now / 13 / 26 / 52 weeks ago, with the best and worst of the history
function timeTable(society, rows) {
  const history = society.history ?? [];
  const head = '<tr><th scope="col">Indicatore</th><th scope="col">Ora</th><th scope="col">13 sett.</th><th scope="col">26 sett.</th><th scope="col">52 sett.</th><th scope="col">Minimo</th><th scope="col">Massimo</th></tr>';
  const cell = (row, weeks) => { const d = changeOf(society, row.pick, weeks); return d === null ? '<td class="cd-na" title="Serie non disponibile: salvataggio più recente di quel periodo">—</td>' : `<td class="is-${tone(d, row.invert)}">${signed(d, row.digits ?? 1)}</td>`; };
  const body = rows.map(row => { const list = history.map(row.pick).filter(finite); return `<tr><th scope="row">${esc(row.label)}</th><td><b>${num(row.pick(history.at(-1) ?? {}), row.digits ?? 1)}${esc(row.unit ?? '')}</b></td>${cell(row, 13)}${cell(row, 26)}${cell(row, 52)}<td>${list.length ? num(Math.min(...list), row.digits ?? 1) : '—'}</td><td>${list.length ? num(Math.max(...list), row.digits ?? 1) : '—'}</td></tr>`; }).join('');
  return `<div class="cd-table-wrap"><table class="cd-table"><caption>Confronto nel tempo: variazione rispetto a 13, 26 e 52 settimane fa</caption><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
const lines = (society, ui, defs, { unit = '', min = null, max = null, height = 220, label = 'Andamento', digits = 1 } = {}) => {
  const hist = histOf(society, periodOf(ui)), labels = hist.map(item => `S${item.week}`);
  return lineChart({ series: defs.map((def, index) => ({ label: def.label, short: def.short ?? def.label, color: def.color ?? SERIES[index], values: seriesOf(hist, def.pick), emphasis: index === 0 })), labels, unit, min, max, height, ariaLabel: label, digits });
};
// a chart that does not start from zero when the values stay in a narrow band (the deficit around its 3% limit): the axis is the band of the values (and of the reference) widened by a margin
const axisAround = (values, reference = null) => { const list = [...values.filter(finite), ...(reference === null ? [] : [reference])]; if (list.length < 2) return {}; const lo = Math.min(...list), hi = Math.max(...list), pad = Math.max(.4, (hi - lo) * .25); return { min: Math.max(0, Math.floor((lo - pad) * 2) / 2), max: Math.ceil((hi + pad) * 2) / 2 }; };
const facts = items => `<dl class="cd-facts">${items.map(([k, v, t]) => `<div ${t ? tip(t) : ''}><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const regionFocus = (society, ui) => society.regions[ui.dashRegion] ?? null;

// ---------- 1. Conti pubblici ----------
function contiView(state, ui, x) {
  const society = state.society, f = society.publicFinance, e = society.economy, weeks = 13;
  const hist = histOf(society, periodOf(ui));
  const report = marginReport(society);
  const k = (label, pick, opts = {}) => kpi({ label, value: pick(society.history.at(-1) ?? {}), delta: changeOf(society, pick, weeks), weeks, series: seriesOf(hist, pick), ...opts });
  const eu = { regolare: ['stabile', 'In regola'], richiamo: ['rischio', 'Richiamo europeo'], procedura: ['crisi', 'Procedura per deficit eccessivo'] }[f.euStatus] ?? ['stabile', f.euStatus];
  const kpis = [
    k('Deficit', item => item.deficit, { unit: '% PIL', digits: 2, invert: true, note: `soglia europea ${EU_DEFICIT_LIMIT}%`, hint: 'Deficit pubblico in % del PIL: sopra il 3% scatta il richiamo europeo.' }),
    k('Debito', item => item.debt, { unit: '% PIL', invert: true, hint: 'Debito pubblico in % del PIL (simulato).' }),
    k('Spread', item => item.spread, { unit: ' pt', digits: 0, invert: true, hint: 'Differenziale di rendimento sui titoli: più è alto, più costa finanziare il debito e meno margine resta.' }),
    k('Margine di bilancio', item => item.headroom, { unit: '/100', digits: 0, hint: 'Spazio per nuove misure di spesa o sgravi (non è la tesoreria del partito).' }),
    k('Crescita', item => item.growth, { unit: '%', hint: 'Crescita dell’economia: allarga il margine ogni settimana.' }),
    k('Inflazione', item => item.inflation, { unit: '%', invert: true, hint: 'Aumento dei prezzi (simulato).' }),
    kpi({ label: 'Margine già impegnato', value: f.committed ?? 0, unit: ' pt', digits: 1, series: seriesOf(hist, item => item.committed), note: 'misure e leggi in corso', hint: 'Parte del margine già assegnata da misure approvate.' }),
    kpi({ label: 'Fondi europei usati', value: f.euFundsUsed ?? 0, unit: '', digits: 0, note: eu[1], state: eu[0], hint: 'Stato nei confronti dell’Europa e fondi europei già impiegati.' })
  ].join('');
  const deficitLine = lines(society, ui, [{ label: 'Deficit', pick: item => item.deficit, color: SERIES[2] }, { label: 'Soglia europea', pick: () => EU_DEFICIT_LIMIT, color: SERIES[1], short: 'Soglia' }], { unit: '%', digits: 2, label: 'Deficit e soglia europea', ...axisAround(hist.map(item => item.deficit), EU_DEFICIT_LIMIT) });
  const ratio = Math.min(100, (e.deficit ?? 0) / EU_DEFICIT_LIMIT * 100);
  const euBlock = `${ringRow([{ value: ratio, display: `${num(e.deficit, 1)}%`, label: 'Deficit', sub: `soglia ${EU_DEFICIT_LIMIT}%`, size: 'md', tone: (e.deficit ?? 0) > EU_DEFICIT_LIMIT ? 'bad' : ratio > 75 ? 'warn' : 'good' }, { value: f.headroom, label: 'Margine', sub: 'spazio disponibile', size: 'md' }])}<p class="cd-state">${stateBadge(eu[0], eu[1])} ${f.euWeeks ? `<small>da ${f.euWeeks} settimane</small>` : ''}</p>`;
  const ledger = (report?.ledger ?? f.ledger ?? []).slice(0, 10).map(item => ({ label: `S${item.week} · ${item.label}`, value: item.delta, tip: `Settimana ${item.week}: ${item.label} ${signed(item.delta, 2)}` }));
  const allocations = Object.entries(f.allocations ?? {}).filter(([, level]) => level).map(([group, level]) => ({ label: AREA_GROUPS[group] ?? group, value: level, tip: `${AREA_GROUPS[group]}: ${level > 0 ? 'più risorse' : 'meno risorse'}` }));
  const nat = nationalIndicators(society), focus = regionFocus(society, ui);
  const econ = regionsOf(society).map(region => ({ label: region.name, value: region.indicators.economia, hl: region.name === ui.dashRegion, tip: `${region.name}: economia ${num(region.indicators.economia, 0)}/100 · occupazione ${num(region.indicators.occupazione, 0)}/100` })).sort((a, b) => b.value - a.value);
  const table = timeTable(society, [
    { label: 'Deficit (% PIL)', pick: item => item.deficit, digits: 2, invert: true }, { label: 'Debito (% PIL)', pick: item => item.debt, invert: true },
    { label: 'Spread', pick: item => item.spread, digits: 0, invert: true }, { label: 'Margine', pick: item => item.headroom, digits: 0 },
    { label: 'Crescita (%)', pick: item => item.growth }, { label: 'Inflazione (%)', pick: item => item.inflation, invert: true }, { label: 'Disoccupazione (%)', pick: item => item.unemployment, invert: true }]);
  return `<div class="cd-kpis">${kpis}</div>
  <div class="cd-grid">
    ${card('DEFICIT', 'Deficit e soglia europea', `${deficitLine}${euBlock}`, { wide: true })}
    ${card('DEBITO E CRESCITA', 'Quanto pesa il debito, quanto cresce il Paese', `${lines(society, ui, [{ label: 'Debito (% PIL)', pick: item => item.debt, color: SERIES[2], short: 'Debito' }], { unit: '%', label: 'Debito pubblico' })}${lines(society, ui, [{ label: 'Crescita', pick: item => item.growth, color: SERIES[3] }, { label: 'Inflazione', pick: item => item.inflation, color: SERIES[1] }, { label: 'Disoccupazione', pick: item => item.unemployment, color: SERIES[0] }], { unit: '%', height: 190, label: 'Crescita, inflazione e disoccupazione' })}`)}
    ${card('SPREAD E MARGINE', 'Il costo del debito e lo spazio per agire', `${lines(society, ui, [{ label: 'Spread', pick: item => item.spread, color: SERIES[2] }], { height: 170, digits: 0, label: 'Spread' })}${lines(society, ui, [{ label: 'Margine', pick: item => item.headroom, color: SERIES[3] }, { label: 'Impegnato', pick: item => item.committed, color: SERIES[1] }], { height: 170, digits: 0, label: 'Margine e impegni' })}`)}
    ${card('MOVIMENTI DEL MARGINE', 'Cosa lo ha mosso nelle ultime settimane', ledger.length ? divbars(ledger, { fmt: value => signed(value, 2) }) : '<p class="quiet-copy">Appariranno qui misure, leggi di bilancio e fatti che usano o restituiscono margine.</p>')}
    ${card('SPESA', 'Come il bilancio è orientato', allocations.length ? divbars(allocations, { limit: 1, fmt: value => value > 0 ? 'più risorse' : 'meno risorse' }) : '<p class="quiet-copy">Nessun capitolo è stato rafforzato o tagliato: il bilancio è neutro.</p>')}
    ${card('TERRITORI', `Economia nelle regioni${focus ? `: ${focus.name} contro l’Italia` : ''}`, `${hbars(econ, { mark: nat.economia })}${focus ? facts([['Economia', `${num(focus.indicators.economia, 0)} (Italia ${num(nat.economia, 0)})`], ['Occupazione', `${num(focus.indicators.occupazione, 0)} (Italia ${num(nat.occupazione, 0)})`]]) : ''}<p class="poll-footnote">I conti pubblici sono nazionali: il territorio è il contesto (economia e lavoro delle regioni), non un bilancio regionale.</p>`)}
    ${card('NEL TEMPO', 'Confronto con 13, 26 e 52 settimane fa', table, { wide: true })}
  </div>
  ${more('Il margine di bilancio nel dettaglio: cosa lo muove, cosa farà da solo, ultimi movimenti', x.marginPanel(society), 'conti-margine')}
  ${more('Conti pubblici: scheda completa (deficit, debito, spread, Europa)', x.publicFinancePanel(society), 'conti-scheda')}`;
}

// ---------- 2. Sicurezza ----------
function sicurezzaView(state, ui, x) {
  const society = state.society, s = society.security, weeks = 13, hist = histOf(society, periodOf(ui));
  const nat = nationalIndicators(society), focus = regionFocus(society, ui);
  const insecurity = item => finite(item.perceived) ? 100 - item.perceived : null;
  const gap = (100 - s.perceived) - s.crime;
  const k = (label, pick, opts = {}) => kpi({ label, value: pick(society.history.at(-1) ?? {}), delta: changeOf(society, pick, weeks), weeks, series: seriesOf(hist, pick), digits: 0, unit: '/100', ...opts });
  const kpis = [
    k('Criminalità', item => item.crime, { invert: true, hint: 'Criminalità simulata: segue disoccupazione, presidi e prevenzione. Più alto è peggio.' }),
    k('Sicurezza percepita', item => item.perceived, { hint: 'Segue la criminalità con ritardo e i fatti di cronaca.' }),
    k('Capacità operativa', item => item.capacity, { hint: 'Forze sul territorio: cresce con le risorse e con le operazioni.' }),
    k('Prevenzione', item => item.prevention, { hint: 'Scuole, lavoro e presidi sociali che riducono la criminalità nel tempo.' }),
    kpi({ label: 'Operazioni in corso', value: s.operations ?? 0, digits: 0, hint: 'Operazioni straordinarie decise dal governo.' }),
    kpi({ label: 'Scarto percezione', value: gap, digits: 0, unit: ' pt', invert: true, hint: 'Insicurezza percepita meno criminalità: positivo = la gente si sente meno sicura di quanto dicano i fatti.', note: gap > 4 ? 'la paura supera i fatti' : gap < -4 ? 'più sicuri di quanto sembri' : 'in linea con i fatti' }),
    k('Disoccupazione (leva)', item => item.unemployment, { unit: '%', digits: 1, invert: true, hint: 'Una delle leve della criminalità simulata.' })
  ].join('');
  const regs = regionsOf(society);
  const bars = regs.map(region => ({ label: region.name, value: region.indicators.sicurezza, hl: region.name === ui.dashRegion, tip: `${region.name}: sicurezza ${num(region.indicators.sicurezza, 0)}/100 (Italia ${num(nat.sicurezza, 0)})` })).sort((a, b) => b.value - a.value);
  const against = regs.map(region => ({ label: region.name, value: region.indicators.sicurezza - nat.sicurezza, hl: region.name === ui.dashRegion })).sort((a, b) => b.value - a.value);
  const points = regs.map(region => ({ label: region.name, x: region.indicators.occupazione, y: region.indicators.sicurezza, hl: region.name === ui.dashRegion }));
  const table = timeTable(society, [{ label: 'Criminalità', pick: item => item.crime, digits: 0, invert: true }, { label: 'Sicurezza percepita', pick: item => item.perceived, digits: 0 }, { label: 'Capacità operativa', pick: item => item.capacity, digits: 0 }, { label: 'Prevenzione', pick: item => item.prevention, digits: 0 }, { label: 'Disoccupazione (%)', pick: item => item.unemployment, invert: true }]);
  const [lvl, lvlLabel] = levelState(100 - s.crime, { crisis: 36, risk: 45, good: 60 });
  return `<div class="cd-kpis">${kpis}</div>
  <div class="cd-grid">
    ${card('FATTI E PERCEZIONE', 'Criminalità reale e insicurezza percepita', `${lines(society, ui, [{ label: 'Criminalità', pick: item => item.crime, color: SERIES[2] }, { label: 'Insicurezza percepita', pick: item => insecurity(item), color: SERIES[1], short: 'Insicurezza' }], { digits: 0, label: 'Criminalità e insicurezza percepita' })}<p class="cd-state">${stateBadge(lvl, lvlLabel)} <small>${gap > 4 ? 'La paura supera i fatti: contano di più la comunicazione e i fatti di cronaca.' : gap < -4 ? 'I cittadini si sentono più sicuri di quanto dicano i dati.' : 'Percezione e fatti viaggiano insieme.'}</small></p>`, { wide: true })}
    ${card('RISPOSTA DELLO STATO', 'Capacità operativa e prevenzione', lines(society, ui, [{ label: 'Capacità operativa', pick: item => item.capacity, color: SERIES[0], short: 'Capacità' }, { label: 'Prevenzione', pick: item => item.prevention, color: SERIES[3] }], { digits: 0, height: 200, label: 'Capacità e prevenzione' }))}
    ${card('TERRITORI', `Sicurezza regione per regione${focus ? `: ${focus.name}` : ''}`, `${hbars(bars, { mark: nat.sicurezza })}${focus ? facts([[focus.name, `${num(focus.indicators.sicurezza, 0)}/100`], ['Italia', `${num(nat.sicurezza, 0)}/100`], ['Scarto', signed(focus.indicators.sicurezza - nat.sicurezza, 1)]]) : ''}`)}
    ${card('CONFRONTO', 'Quanto ogni regione si scosta dalla media', `<div class="cd-scroll">${divbars(against, { limit: Math.max(8, ...against.map(row => Math.abs(row.value))) })}</div>`)}
    ${card('LAVORO E SICUREZZA', 'Dove il lavoro tiene alta la sicurezza', scatter(points, { xLabel: 'Occupazione', yLabel: 'Sicurezza', label: 'Occupazione e sicurezza per regione' }))}
    ${card('NEL TEMPO', 'Confronto con 13, 26 e 52 settimane fa', table, { wide: true })}
  </div>
  ${more('Sicurezza: scheda completa con le spiegazioni', x.securityPanel(society), 'sicurezza-scheda')}`;
}

// ---------- 3. Temi del Paese ----------
function temiView(state, ui) {
  const society = state.society, all = areaTable(society);
  const meanAreas = item => item.areas ? mean(Object.values(item.areas)) : null;
  const group = AREA_GROUPS[ui.dashGroup] ? ui.dashGroup : '';
  const sort = ['critici', 'trend', 'nome'].includes(ui.dashSort) ? ui.dashSort : 'critici';
  const onlyWeak = ui.dashWeak === 'si';
  const shown = all.filter(row => (!group || row.group === group) && (!onlyWeak || row.value < 42)).sort((a, b) => sort === 'nome' ? a.label.localeCompare(b.label, 'it') : sort === 'trend' ? b.trend - a.trend : a.value - b.value);
  const values = all.map(row => row.value);
  const avg = mean(values), critical = all.filter(row => row.value < 32), risky = all.filter(row => row.value >= 32 && row.value < 42), growing = all.filter(row => row.trend > 0.3), falling = all.filter(row => row.trend < -0.3);
  const best = [...all].sort((a, b) => b.value - a.value)[0], worst = [...all].sort((a, b) => a.value - b.value)[0];
  const kpis = [
    kpi({ label: 'Media dei 34 temi', value: avg, unit: '/100', digits: 1, delta: changeOf(society, meanAreas, 13), weeks: 13, series: seriesOf(histOf(society, periodOf(ui)), meanAreas), hint: 'Media semplice dei 34 indicatori dei temi.' }),
    kpi({ label: 'In crisi', value: critical.length, digits: 0, unit: ' temi', invert: true, state: critical.length ? 'crisi' : null, hint: 'Temi sotto 32/100.' }),
    kpi({ label: 'A rischio', value: risky.length, digits: 0, unit: ' temi', invert: true, state: risky.length ? 'rischio' : null, hint: 'Temi tra 32 e 42/100.' }),
    kpi({ label: 'In crescita', value: growing.length, digits: 0, unit: ' temi', hint: 'Temi con una tendenza positiva.' }),
    kpi({ label: 'In calo', value: falling.length, digits: 0, unit: ' temi', invert: true, hint: 'Temi con una tendenza negativa.' }),
    kpi({ label: 'Il migliore', value: best.value, unit: '/100', digits: 0, note: best.label, hint: `${best.label} (${best.groupLabel})` }),
    kpi({ label: 'Il più debole', value: worst.value, unit: '/100', digits: 0, note: worst.label, invert: true, hint: `${worst.label} (${worst.groupLabel})` })
  ].join('');
  const selected = all.find(row => row.id === ui.dashArea) ?? worst;
  const rank = [...all].sort((a, b) => b.value - a.value).findIndex(row => row.id === selected.id) + 1;
  const sameGroup = all.filter(row => row.group === selected.group);
  const nat = nationalIndicators(society), related = INDICATORS.find(item => item.id === selected.indicator || INDICATOR_LABEL[selected.indicator] === item.label)?.id ?? null;
  const regionRows = related ? regionsOf(society).map(region => ({ label: region.name, value: region.indicators[related], hl: region.name === ui.dashRegion })).sort((a, b) => b.value - a.value) : [];
  const tiles = shown.map(row => `<button type="button" class="cd-tile ${row.id === selected.id ? 'is-on' : ''} tone-${row.value < 32 ? 'crisi' : row.value < 42 ? 'rischio' : row.value > 62 ? 'crescita' : 'stabile'}" data-dash-set="dashArea|${esc(row.id)}" style="--fill:${rampColor(row.value, 20, 80)}" ${tip(`${row.label} · ${row.groupLabel}: ${num(row.value, 0)}/100 · tendenza ${signed(row.trend, 2)}${row.value < 42 ? ` · ${row.problem}` : ''}`)} aria-pressed="${row.id === selected.id}"><b>${esc(row.label)}</b><strong>${num(row.value, 0)}</strong><i class="${row.trend > 0.3 ? 'up' : row.trend < -0.3 ? 'down' : 'flat'}">${row.trend > 0.3 ? '▲' : row.trend < -0.3 ? '▼' : '■'} ${signed(row.trend, 1)}</i></button>`).join('');
  const movers = [...all].sort((a, b) => b.trend - a.trend);
  const moves = [...movers.slice(0, 5), ...movers.slice(-5)].map(row => ({ label: row.label, value: row.trend, tip: `${row.label}: tendenza ${signed(row.trend, 2)}` }));
  const groupAxes = Object.entries(AREA_GROUPS).map(([id, label]) => ({ label: label.split(' ')[0], value: mean(all.filter(row => row.group === id).map(row => row.value)) }));
  const groupBars = Object.entries(AREA_GROUPS).map(([id, label]) => ({ label, value: mean(all.filter(row => row.group === id).map(row => row.value)), hl: id === group, tip: `${label}: media ${num(mean(all.filter(row => row.group === id).map(row => row.value)), 1)}/100` })).sort((a, b) => b.value - a.value);
  const detail = `<div class="cd-detail">${ring({ value: selected.value, label: selected.label, sub: selected.groupLabel, size: 'md' })}${facts([['Posizione', `${rank}° su ${all.length}`], ['Tendenza', signed(selected.trend, 2)], ['Indicatore', esc(selected.indicator)], ['Ministero', esc(selected.portfolio)], ['Media del gruppo', `${num(mean(sameGroup.map(row => row.value)), 1)}/100`], ['Scarto dal gruppo', signed(selected.value - mean(sameGroup.map(row => row.value)), 1)]])}<p>${selected.value < 42 ? `<b>Problema tipico:</b> ${esc(selected.problem)}` : 'Nessun problema acuto: il tema è sopra la soglia di tolleranza.'}</p>${regionRows.length ? `<h4>Nelle regioni (${esc(INDICATOR_LABEL[related])})</h4>${hbars(regionRows.slice(0, 6).concat(regionRows.slice(-3)), { mark: nat[related] })}` : ''}</div>`;
  const filters = `<div class="cd-filter" role="group" aria-label="Gruppo di temi"><span>Gruppo</span>${chip('dashGroup', '', 'Tutti', !group)}${Object.entries(AREA_GROUPS).map(([id, label]) => chip('dashGroup', id, label, id === group)).join('')}</div><div class="cd-filter" role="group" aria-label="Ordine"><span>Ordina</span>${chip('dashSort', 'critici', 'Più critici', sort === 'critici')}${chip('dashSort', 'trend', 'Tendenza', sort === 'trend')}${chip('dashSort', 'nome', 'Nome', sort === 'nome')}${chip('dashWeak', onlyWeak ? 'no' : 'si', 'Solo sotto soglia', onlyWeak)}</div>`;
  const idsOf = groupId => all.filter(row => row.group === groupId).map(row => row.id);
  const groupMean = groupId => item => item.areas ? mean(idsOf(groupId).map(id => item.areas[id]).filter(finite)) : null;
  const timeLines = lines(society, ui, [{ label: selected.label, pick: item => item.areas?.[selected.id], color: SERIES[1] }, { label: `Media di «${selected.groupLabel}»`, short: 'Gruppo', pick: groupMean(selected.group), color: SERIES[0] }, { label: 'Media dei 34 temi', short: 'Tutti', pick: meanAreas, color: SERIES[3] }], { digits: 1, height: 210, label: 'Il tema scelto, il suo gruppo e la media dei temi' });
  const timeTbl = timeTable(society, [{ label: `Tema: ${selected.label}`, pick: item => item.areas?.[selected.id] }, ...Object.entries(AREA_GROUPS).map(([id, label]) => ({ label, pick: groupMean(id) })), { label: 'Media dei 34 temi', pick: meanAreas }]);
  return `<div class="cd-kpis">${kpis}</div><div class="cd-filters">${filters}</div>
  <div class="cd-grid">
    ${card('MAPPA DEI TEMI', `${shown.length} temi: tocca un tema per il dettaglio`, `<div class="cd-tiles">${tiles || '<p class="quiet-copy">Nessun tema con questi filtri.</p>'}</div>`, { wide: true })}
    ${card('DETTAGLIO', selected.label, detail)}
    ${card('NEL TEMPO', `${selected.label} contro il suo gruppo e la media`, timeLines)}
    ${card('DISTRIBUZIONE', 'Come si distribuiscono i 34 temi', `${histogram(values, { label: 'Distribuzione dei valori dei temi', highlight: selected.value })}<p class="poll-footnote">Barre = quanti temi cadono in ogni fascia di 10 punti; la fascia evidenziata contiene il tema scelto.</p>`)}
    ${card('TENDENZE', 'I cinque che salgono e i cinque che scendono', divbars(moves, { limit: Math.max(0.5, ...moves.map(row => Math.abs(row.value))), fmt: value => signed(value, 2) }))}
    ${card('GRUPPI', 'Media per gruppo di temi', `${radar(groupAxes, { size: 250, label: 'Media dei temi per gruppo' })}${hbars(groupBars, { fmt: value => num(value, 1) })}`)}
    ${card('CONFRONTO', 'Variazione dei gruppi nel tempo', timeTbl, { wide: true })}
  </div>`;
}

// ---------- 4. Popolazione ----------
function popolazioneView(state, ui, x) {
  const society = state.society, segments = society.segments, hist = histOf(society, periodOf(ui)), weeks = 13;
  const measure = DEMOGRAPHICS.some(([id]) => id === ui.dashDemo) ? ui.dashDemo : 'anziani';
  const regs = regionsOf(society), focus = regionFocus(society, ui);
  const best = [...segments].sort((a, b) => b.satisfaction - a.satisfaction)[0], worst = [...segments].sort((a, b) => a.satisfaction - b.satisfaction)[0];
  const segAt = segment => item => item.seg?.[segments.indexOf(segment)]?.[0] ?? null;
  const kpis = [
    kpi({ label: 'Soddisfazione dei cittadini', value: society.satisfaction, unit: '/100', digits: 1, delta: changeOf(society, item => item.satisfaction, weeks), weeks, series: seriesOf(hist, item => item.satisfaction) }),
    kpi({ label: 'Partecipazione', value: society.participation, unit: '/100', digits: 1, delta: changeOf(society, item => item.participation, weeks), weeks, series: seriesOf(hist, item => item.participation) }),
    kpi({ label: 'Il segmento più soddisfatto', value: best.satisfaction, unit: '/100', digits: 0, note: best.label, delta: changeOf(society, segAt(best), weeks), weeks, series: seriesOf(hist, segAt(best)) }),
    kpi({ label: 'Il meno soddisfatto', value: worst.satisfaction, unit: '/100', digits: 0, note: worst.label, invert: true, delta: changeOf(society, segAt(worst), weeks), weeks, series: seriesOf(hist, segAt(worst)) }),
    kpi({ label: 'Divario tra segmenti', value: best.satisfaction - worst.satisfaction, unit: ' pt', digits: 0, invert: true, hint: 'Distanza tra il segmento più e meno soddisfatto.', series: seriesOf(hist, item => item.seg?.length ? Math.max(...item.seg.map(row => row[0])) - Math.min(...item.seg.map(row => row[0])) : null) }),
    kpi({ label: 'Segmenti', value: segments.length, digits: 0, note: 'dell’elettorato simulato' })
  ].join('');
  const shareDonut = donut(segments.map((segment, index) => ({ label: segment.label, value: segment.share, color: SERIES[index] })), { size: 190, label: 'Quota di elettorato di ogni segmento', center: { value: '100%', label: 'elettorato' } });
  const grouped = `<ul class="cd-grouped">${segments.map((segment, index) => `<li><span class="cd-bl" style="--seg:${SERIES[index]}">${esc(segment.label)}</span>${[['Soddisfazione', segment.satisfaction], ['Fiducia', segment.trust], ['Partecipazione', segment.participation]].map(([name, value]) => `<b class="cd-track" ${tip(`${segment.label} · ${name}: ${num(value, 0)}/100`)}><i style="width:${Math.max(2, Math.min(100, value))}%;background:${SERIES[index]}"></i><small>${esc(name.slice(0, 4))}. ${num(value, 0)}</small></b>`).join('')}</li>`).join('')}</ul>`;
  const segHist = society.history.slice(-periodOf(ui));
  const hasSeg = segHist.some(item => item.seg);
  const segLines = hasSeg ? lineChart({ series: segments.map((segment, index) => ({ label: segment.label, short: segment.label.split(' ')[0], color: SERIES[index], values: segHist.map(item => item.seg?.[index]?.[0] ?? null), emphasis: index === 0 })), labels: segHist.map(item => `S${item.week}`), height: 210, digits: 1, ariaLabel: 'Soddisfazione per segmento' }) : '<p class="quiet-copy">L’andamento per segmento si costruisce da questa versione in poi: giocando qualche settimana compare qui.</p>';
  const ids = INDICATORS.map(item => item.id);
  const attention = heatGrid({ cols: segments.map(segment => ({ id: segment.id, label: segment.label.split(' ')[0] })), rows: ids.map(id => ({ id, label: INDICATOR_LABEL[id] })), value: (row, col) => segments.find(segment => segment.id === col.id).attention[row.id] ?? 0, fmt: value => value ? `${num(value * 100, 0)}%` : '·', min: 0, max: 0.45, label: 'A cosa dà peso ogni segmento' });
  const nat = Object.fromEntries(DEMOGRAPHICS.map(([id]) => [id, weighted(society, region => region.demography[id])]));
  const stackFor = demography => stackedBar(DEMOGRAPHICS.map(([id, label], index) => ({ label, value: demography[id], color: SERIES[index] })), { label: 'Composizione della popolazione', height: 18 });
  const ranking = regs.map(region => ({ label: region.name, value: region.demography[measure], hl: region.name === ui.dashRegion, tip: `${region.name}: ${DEMOGRAPHICS.find(([id]) => id === measure)[1]} ${num(region.demography[measure], 1)}%` })).sort((a, b) => b.value - a.value);
  const points = regs.map(region => ({ label: region.name, x: region.demography[measure], y: region.satisfaction, hl: region.name === ui.dashRegion }));
  const priorities = focus ? regionPriorities(society, focus.name, 4) : [];
  const demoBlock = `<div class="cd-filter" role="group" aria-label="Fascia di popolazione"><span>Fascia</span>${DEMOGRAPHICS.map(([id, label]) => chip('dashDemo', id, label, id === measure)).join('')}</div>`;
  const table = timeTable(society, [{ label: 'Soddisfazione', pick: item => item.satisfaction }, { label: 'Partecipazione', pick: item => item.participation }, ...segments.map((segment, index) => ({ label: `Soddisfazione · ${segment.label}`, pick: item => item.seg?.[index]?.[0] }))]);
  return `<div class="cd-kpis">${kpis}</div>
  <div class="cd-grid">
    ${card('CHI SONO', 'Il peso di ogni segmento', `<div class="cd-donut">${shareDonut}</div>`)}
    ${card('COME STANNO', 'Soddisfazione, fiducia e partecipazione per segmento', grouped)}
    ${card('NEL TEMPO', 'Soddisfazione dei segmenti', segLines, { wide: true })}
    ${card('PRIORITÀ', 'A cosa dà peso ogni segmento', `<div class="cd-scroll">${attention}</div>`)}
    ${card('TERRITORIO', focus ? `${focus.name}: chi ci vive, contro l’Italia` : 'La popolazione in una regione contro l’Italia', `${focus ? `<div class="cd-stack"><small>${esc(focus.name)}</small>${stackFor(focus.demography)}<small>Italia (media pesata)</small>${stackFor(nat)}</div>${priorities.length ? `<h4>Le priorità di ${esc(focus.name)}</h4>${hbars(priorities.map(item => ({ label: item.label, value: item.score, tip: `${item.label}: urgenza ${num(item.score, 0)}` })), { max: Math.max(...priorities.map(item => item.score)) })}` : ''}` : '<p class="quiet-copy">Scegli un territorio nel filtro per confrontarlo con l’Italia.</p>'}`)}
    ${card('CLASSIFICA', `Regioni per quota di ${DEMOGRAPHICS.find(([id]) => id === measure)[1].toLowerCase()}`, `${demoBlock}<div class="cd-scroll">${hbars(ranking, { min: 0, max: Math.max(...ranking.map(row => row.value)) * 1.05, mark: nat[measure], fmt: value => `${num(value, 1)}%` })}</div>`)}
    ${card('RELAZIONE', 'Quota della fascia e soddisfazione nelle regioni', scatter(points, { xLabel: `${DEMOGRAPHICS.find(([id]) => id === measure)[1]} (%)`, yLabel: 'Soddisfazione', digits: 1, label: 'Fascia di popolazione e soddisfazione' }))}
    ${card('CONFRONTO', 'Variazione nel tempo', table, { wide: true })}
  </div>
  ${more('Schede dei segmenti: attenzioni, soddisfazione, fiducia', x.segmentsPanel(society), 'popolazione-schede')}`;
}

// ---------- 5. Media nazionale ----------
function mediaView(state, ui, x) {
  const society = state.society, nat = nationalIndicators(society), regs = regionsOf(society), focus = regionFocus(society, ui), weeks = 13;
  const hist = histOf(society, periodOf(ui));
  const ind = INDICATORS.map(item => item.id);
  const chosen = ind.includes(ui.dashInd) ? ui.dashInd : 'economia';
  const kpis = INDICATORS.map(item => kpi({ label: item.label, value: nat[item.id], unit: '/100', digits: 1, delta: changeOf(society, h => h.ind?.[item.id], weeks), weeks, series: seriesOf(hist, h => h.ind?.[item.id]), hint: `Media nazionale di ${item.label.toLowerCase()}, pesata sulle regioni.` })).join('');
  const rows = INDICATORS.map(item => { const v = regs.map(region => region.indicators[item.id]); return { label: item.label, low: Math.min(...v), high: Math.max(...v), mid: nat[item.id] }; });
  const spread = INDICATORS.map(item => ({ label: item.label, value: dev(regs.map(region => region.indicators[item.id])), tip: `${item.label}: deviazione standard tra le regioni ${num(dev(regs.map(region => region.indicators[item.id])), 1)}` })).sort((a, b) => b.value - a.value);
  const extremes = INDICATORS.map(item => { const sorted = [...regs].sort((a, b) => b.indicators[item.id] - a.indicators[item.id]); return { item, top: sorted[0], low: sorted.at(-1) }; });
  const extremeTable = `<div class="cd-table-wrap"><table class="cd-table"><caption>La regione migliore e la peggiore, indicatore per indicatore</caption><thead><tr><th scope="col">Indicatore</th><th scope="col">Migliore</th><th scope="col">Peggiore</th><th scope="col">Divario</th></tr></thead><tbody>${extremes.map(({ item, top, low }) => `<tr><th scope="row">${esc(item.label)}</th><td>${esc(top.name)} <b>${num(top.indicators[item.id], 0)}</b></td><td>${esc(low.name)} <b>${num(low.indicators[item.id], 0)}</b></td><td>${num(top.indicators[item.id] - low.indicators[item.id], 0)}</td></tr>`).join('')}</tbody></table></div>`;
  const axes = INDICATORS.map(item => ({ label: item.label.split(' ')[0], value: nat[item.id], ...(focus ? { compare: focus.indicators[item.id] } : {}) }));
  const gapBars = focus ? INDICATORS.map(item => ({ label: item.label, value: focus.indicators[item.id] - nat[item.id], tip: `${focus.name}: ${item.label} ${num(focus.indicators[item.id], 0)} contro ${num(nat[item.id], 0)} in Italia` })) : [];
  const picker = `<div class="cd-filter" role="group" aria-label="Indicatore da seguire nel tempo"><span>Indicatore</span>${INDICATORS.map(item => chip('dashInd', item.id, item.label, item.id === chosen)).join('')}</div>`;
  const hasInd = hist.some(h => h.ind);
  const series = hasInd ? lineChart({ series: [{ label: `${INDICATOR_LABEL[chosen]} (media nazionale)`, short: 'Italia', color: SERIES[1], values: seriesOf(hist, h => h.ind?.[chosen]), emphasis: true }], labels: hist.map(h => `S${h.week}`), height: 210, digits: 1, ariaLabel: `${INDICATOR_LABEL[chosen]}: media nazionale nel tempo` }) : '<p class="quiet-copy">La serie nel tempo della media nazionale si costruisce da questa versione in poi: giocando qualche settimana compare qui.</p>';
  const ranking = regs.map(region => ({ label: region.name, value: region.indicators[chosen], hl: region.name === ui.dashRegion, tip: `${region.name}: ${INDICATOR_LABEL[chosen]} ${num(region.indicators[chosen], 0)}/100 (Italia ${num(nat[chosen], 0)})` })).sort((a, b) => b.value - a.value);
  const heat = heatGrid({ cols: INDICATORS.map(item => ({ id: item.id, label: item.label.slice(0, 5) })), rows: regs.map(region => ({ id: region.name, label: region.name })).sort((a, b) => a.label.localeCompare(b.label, 'it')), value: (row, col) => society.regions[row.id].indicators[col.id], fmt: value => num(value, 0), min: 25, max: 85, label: 'Regioni per indicatore' });
  const table = timeTable(society, INDICATORS.map(item => ({ label: item.label, pick: h => h.ind?.[item.id], digits: 1 })));
  return `<div class="cd-kpis cd-kpis-9">${kpis}</div>
  <div class="cd-grid">
    ${card('NEL TEMPO', `${INDICATOR_LABEL[chosen]} nella media nazionale`, `${picker}${series}`, { wide: true })}
    ${card('DISUGUAGLIANZE', 'Dal territorio più indietro al più avanti', `${rangeChart(rows, { label: 'Intervallo tra le regioni e media nazionale', min: 0, max: 100, digits: 0 })}<p class="poll-footnote">La linea è l’intervallo tra la regione peggiore e la migliore; il cerchio è la media nazionale.</p>`)}
    ${card('PROFILO', focus ? `${focus.name} contro l’Italia` : 'Il profilo nazionale', `${radar(axes, { size: 260, label: 'Profilo degli indicatori', compareLabel: focus ? focus.name : '' })}${focus ? divbars(gapBars, { limit: 15 }) : '<p class="quiet-copy">Scegli un territorio per sovrapporlo alla media nazionale.</p>'}`)}
    ${card('CLASSIFICA', `${INDICATOR_LABEL[chosen]}: le regioni a confronto`, `<div class="cd-scroll">${hbars(ranking, { mark: nat[chosen] })}</div>`)}
    ${card('DISPERSIONE', 'Su cosa le regioni sono più diverse', hbars(spread, { max: Math.max(...spread.map(row => row.value)) * 1.1, fmt: value => num(value, 1) }))}
    ${card('MAPPA DI CALORE', 'Tutte le regioni, tutti gli indicatori', `<div class="cd-scroll">${heat}</div>`, { wide: true })}
    ${card('ESTREMI', 'Migliori e peggiori', extremeTable)}
    ${card('NEL TEMPO', 'Confronto con 13, 26 e 52 settimane fa', table)}
  </div>
  ${more('Come si calcola la media nazionale', `<p>Ogni regione pesa per il suo peso reale di riferimento${society.weightSource === 'camera' ? ' (seggi della Camera)' : ''}; gli indicatori sono simulati. Scheda per indicatore:</p>${x.nationalBars(society)}`, 'media-metodo')}`;
}

// ---------- 6. Fiducia ----------
function fiduciaView(state, ui, x) {
  const society = state.society, regs = regionsOf(society), focus = regionFocus(society, ui), weeks = 13, hist = histOf(society, periodOf(ui));
  const natTrust = weighted(society, region => region.trust);
  const topTrust = [...regs].sort((a, b) => b.trust - a.trust), lowTrust = topTrust.at(-1);
  const approval = state.parliament?.government && ['active', 'crisis'].includes(state.parliament.government.status) ? state.world?.polls?.at(-1)?.government?.approval ?? society.executive?.approval : society.executive?.approval;
  const k = (label, pick, opts = {}) => kpi({ label, value: pick(society.history.at(-1) ?? {}), delta: changeOf(society, pick, weeks), weeks, series: seriesOf(hist, pick), unit: '/100', ...opts });
  const kpis = [
    k('Fiducia nelle istituzioni', item => item.trust, { hint: 'Fiducia dei cittadini nelle istituzioni (simulata).' }), k('Soddisfazione', item => item.satisfaction), k('Partecipazione', item => item.participation),
    kpi({ label: 'Gradimento dell’esecutivo', value: approval ?? 0, unit: '/100', digits: 0 }),
    kpi({ label: 'Regione più fiduciosa', value: topTrust[0].trust, unit: '/100', digits: 0, note: topTrust[0].name }), kpi({ label: 'Regione meno fiduciosa', value: lowTrust.trust, unit: '/100', digits: 0, note: lowTrust.name, invert: true }),
    kpi({ label: 'Divario tra regioni', value: topTrust[0].trust - lowTrust.trust, unit: ' pt', digits: 0, invert: true })
  ].join('');
  const trendChart = lines(society, ui, [{ label: 'Fiducia', pick: item => item.trust, color: SERIES[1] }, { label: 'Soddisfazione', pick: item => item.satisfaction, color: SERIES[0] }, { label: 'Partecipazione', pick: item => item.participation, color: SERIES[3] }], { digits: 1, label: 'Fiducia, soddisfazione e partecipazione' });
  const bars = regs.map(region => ({ label: region.name, value: region.trust, hl: region.name === ui.dashRegion, tip: `${region.name}: fiducia ${num(region.trust, 0)}/100 (Italia ${num(natTrust, 0)})` })).sort((a, b) => b.value - a.value);
  const first = society.history.at(-1 - periodOf(ui)) ?? society.history[0], hasReg = first?.reg && society.history.at(-1)?.reg;
  const moves = hasReg ? regs.map(region => ({ label: region.name, value: region.trust - (first.reg[region.name]?.[1] ?? region.trust), hl: region.name === ui.dashRegion })).sort((a, b) => b.value - a.value) : [];
  const points = regs.map(region => ({ label: region.name, x: region.satisfaction, y: region.trust, hl: region.name === ui.dashRegion }));
  const segs = [...society.segments].sort((a, b) => b.trust - a.trust).map((segment, index) => ({ label: segment.label, value: segment.trust, tip: `${segment.label}: fiducia ${num(segment.trust, 0)}/100`, color: SERIES[index] }));
  const why = society.lastWhy?.causes ?? [];
  const whyBars = why.length ? divbars(why.map(item => ({ label: item.label, value: item.delta, tip: `${item.label}: ${signed(item.delta, 2)}` })), { fmt: value => signed(value, 2) }) : '<p class="quiet-copy">Qui compaiono i motivi dell’ultima variazione.</p>';
  const weekBars = (society.trustHistory ?? []).slice(-8).map(entry => ({ label: `Settimana ${entry.week}`, value: entry.delta, tip: `Settimana ${entry.week}: ${num(entry.from, 1)} → ${num(entry.to, 1)} (${signed(entry.delta, 2)})` }));
  const table = timeTable(society, [{ label: 'Fiducia', pick: item => item.trust }, { label: 'Soddisfazione', pick: item => item.satisfaction }, { label: 'Partecipazione', pick: item => item.participation }]);
  return `<div class="cd-kpis">${kpis}</div>
  <div class="cd-grid">
    ${card('NEL TEMPO', 'Fiducia, soddisfazione e partecipazione', trendChart, { wide: true })}
    ${card('MAPPA', `La fiducia regione per regione${focus ? `: ${focus.name}` : ''}`, `${x.map(society, 'trust', ui.dashRegion)}${focus ? facts([[focus.name, `${num(focus.trust, 0)}/100`], ['Italia', `${num(natTrust, 0)}/100`], ['Scarto', signed(focus.trust - natTrust, 1)]]) : ''}`, { wide: true })}
    ${card('CLASSIFICA', 'Le regioni a confronto con l’Italia', `<div class="cd-scroll">${hbars(bars, { mark: natTrust })}</div>`)}
    ${card('VARIAZIONE', `Dove la fiducia è cambiata (${DASH_PERIODS.find(([weeks]) => weeks === periodOf(ui))[1].toLowerCase()})`, moves.length ? `<div class="cd-scroll">${divbars(moves, { limit: Math.max(1, ...moves.map(row => Math.abs(row.value))) })}</div>` : '<p class="quiet-copy">Le serie regionali nel tempo si costruiscono da questa versione in poi: giocando qualche settimana compaiono qui.</p>')}
    ${card('RELAZIONE', 'Soddisfazione e fiducia nelle regioni', scatter(points, { xLabel: 'Soddisfazione', yLabel: 'Fiducia', label: 'Soddisfazione e fiducia per regione' }))}
    ${card('SEGMENTI', 'Chi si fida di più', hbars(segs, { mark: society.trust }))}
    ${card('PERCHÉ CAMBIA', 'Le cause dell’ultima variazione e le ultime settimane', `${whyBars}${weekBars.length ? `<h4>Ultime settimane</h4>${divbars(weekBars, { fmt: value => signed(value, 2) })}` : ''}`)}
    ${card('NEL TEMPO', 'Confronto con 13, 26 e 52 settimane fa', table, { wide: true })}
  </div>
  ${more('Perché cambia la fiducia: settimana per settimana, con i motivi', x.trustPanel(society), 'fiducia-motivi')}`;
}

// ---------- the summary ----------
function sintesiView(state, ui, x) {
  const society = state.society, hist = histOf(society, periodOf(ui)), e = society.economy, s = society.security, nat = nationalIndicators(society), all = areaTable(society);
  const tile = (id, title, headline, value, unit, note, pick, [kind, label]) => `<button type="button" class="cd-sum" data-dash-set="dashView|${id}" ${tip(`${title}: apri il cruscotto`)}><header><span>${esc(title)}</span>${stateBadge(kind, label)}</header><strong>${num(value, 1)}<em>${esc(unit)}</em></strong><small>${esc(headline)}</small>${sparkline(seriesOf(hist, pick))}<i>${esc(note)} ›</i></button>`;
  const weak = all.filter(row => row.value < 42).length;
  const worstSegment = [...society.segments].sort((a, b) => a.satisfaction - b.satisfaction)[0];
  return `<div class="cd-sums">
    ${tile('conti', 'Conti pubblici', 'Deficit in % del PIL', e.deficit, '%', `debito ${num(e.debt, 0)}% · spread ${num(society.publicFinance.spread, 0)}`, item => item.deficit, e.deficit > EU_DEFICIT_LIMIT ? ['crisi', 'Sopra soglia'] : e.deficit > EU_DEFICIT_LIMIT * .8 ? ['rischio', 'Vicino alla soglia'] : ['solida', 'In regola'])}
    ${tile('sicurezza', 'Sicurezza', 'Criminalità simulata', s.crime, '/100', `percepita ${num(s.perceived, 0)} · capacità ${num(s.capacity, 0)}`, item => item.crime, levelState(100 - s.crime, { crisis: 36, risk: 45, good: 60 }))}
    ${tile('temi', 'Temi del Paese', 'Media dei 34 temi', mean(all.map(row => row.value)), '/100', `${weak} sotto soglia`, () => null, weak > 5 ? ['rischio', `${weak} a rischio`] : ['stabile', 'Nella media'])}
    ${tile('popolazione', 'Popolazione', 'Soddisfazione dei cittadini', society.satisfaction, '/100', `meno soddisfatti: ${worstSegment.label.split(' ')[0]}`, item => item.satisfaction, levelState(society.satisfaction, { crisis: 38, risk: 46, good: 62 }))}
    ${tile('media', 'Media nazionale', 'Economia, media pesata', nat.economia, '/100', `sanità ${num(nat.sanita, 0)} · servizi ${num(nat.servizi, 0)}`, item => item.ind?.economia, levelState(nat.economia, { crisis: 36, risk: 45, good: 62 }))}
    ${tile('fiducia', 'Fiducia', 'Fiducia nelle istituzioni', society.trust, '/100', `partecipazione ${num(society.participation, 0)}`, item => item.trust, levelState(society.trust, { crisis: 36, risk: 45, good: 62 }))}
  </div>`;
}

// ---------- the entry point ----------
// `x`: the older renderers the dashboards keep inside their expandable details (so nothing that was on the page is lost), given by society-mode.js.
export function renderCountryDashboards(state, ui = {}, x = {}) {
  const society = state.society;
  if (!society?.history) return '';
  const view = viewOf(ui);
  foldView = view; foldCount = 0;
  const nav = `<nav class="cd-nav" role="tablist" aria-label="Cruscotti del Paese">${DASH_VIEWS.map(([id, label]) => `<button type="button" role="tab" class="cd-tab${id === view ? ' active' : ''}" data-dash-set="dashView|${id}" aria-selected="${id === view}">${esc(label)}</button>`).join('')}</nav>`;
  const filters = view === 'sintesi' ? `<div class="cd-filters">${periodBar(ui)}</div>` : `<div class="cd-filters">${periodBar(ui)}${['popolazione', 'media', 'fiducia', 'sicurezza', 'conti', 'temi'].includes(view) ? regionBar(society, ui) : ''}</div>`;
  const body = { sintesi: sintesiView, conti: contiView, sicurezza: sicurezzaView, temi: temiView, popolazione: popolazioneView, media: mediaView, fiducia: fiduciaView }[view](state, ui, x);
  const temiMore = view === 'temi' ? more('Elenco completo dei 34 temi: indicatore, ministero e problema tipico', `<div class="areas-grid">${x.areasPanel(society)}</div>`, 'temi-elenco-completo') : '';
  return `<section class="cd-root" data-country-dashboards data-dash-view="${view}" aria-label="Cruscotti del Paese">${nav}${filters}<div class="cd-body" role="tabpanel">${body}${temiMore}</div><p class="poll-footnote cd-foot">Cittadini, territori, economia, conti pubblici, sicurezza e temi sono interamente simulati. Reale è solo la suddivisione in regioni e il suo peso. Le variazioni sono calcolate sulle settimane giocate: dove un salvataggio non risale abbastanza indietro la cella mostra «—».</p></section>`;
}
