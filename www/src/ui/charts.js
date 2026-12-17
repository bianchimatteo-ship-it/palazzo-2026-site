// Shared building blocks for the simulation screens: numbers, state badges, meters and charts.
// Charts follow the same rules as the polls page: thin marks, one axis, legend + direct labels,
// hover tooltips through data-trend / data-tip, text in ink rather than in the series colour.
import { glyph } from './visuals.js?v=20261217-10';
import { accentAsGraphic } from './party-identity.js?v=20261217-10';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// number formats built once (a new one for each call made a redraw of the polls page slow)
const formats = new Map();
const format = (min, max) => { const key = `${min}-${max}`; let nf = formats.get(key); if (!nf) { nf = new Intl.NumberFormat('it-IT', { minimumFractionDigits: min, maximumFractionDigits: max }); formats.set(key, nf); } return nf; };
export const num = (value, digits = 1) => value === null || value === undefined || Number.isNaN(Number(value)) ? '—' : format(0, digits).format(Number(value));
export const euro = value => `${format(0, 0).format(Math.round(Number(value) || 0))} €`;
export const signed = (value, digits = 1) => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${format(0, digits).format(Math.abs(Number(value) || 0))}`;

// Validated categorical slots (same order as the polls) and a single-hue sequential ramp.
export const SERIES = Object.freeze(['#8EC3D6', '#C4A66A', '#D0805F', '#6FAE8A', '#6F8F78', '#E3A58C', '#B9C2A0', '#D2BC85']);
export const INCOME_COLOR = '#4C8F6B';
export const EXPENSE_COLOR = '#C4684B';
// Sequential ramp for the dark surface: low values recede toward the background, high values light up.
export const GREEN_RAMP = Object.freeze(['#1e382a', '#2c503d', '#3a674f', '#487f61', '#569574', '#6aa786', '#82b499', '#9ac2ac', '#b1cfbf', '#c9ddd2', '#e0ebe5']);
export const rampColor = (value, min = 0, max = 100) => GREEN_RAMP[Math.max(0, Math.min(GREEN_RAMP.length - 1, Math.round((value - min) / ((max - min) || 1) * (GREEN_RAMP.length - 1))))];
// The text colour that reads best on a ramp colour (near-black ink or white ink, whichever has the higher contrast with that very cell): a heat table must stay readable in the middle of its ramp too.
export const inkOn = hex => {
  const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  const dark = 0.0030, light = 1;   // luminance of #050B08 and of white: in the middle of the ramp only the extremes reach 4.5:1
  return (L + 0.05) / (dark + 0.05) >= (light + 0.05) / (L + 0.05) ? '#050B08' : '#FFFFFF';
};

// Visual states shared by every system: growth, decline, risk, crisis, stable.
const STATE_ICONS = { crescita: 'trendUp', calo: 'trendDown', rischio: 'alert', crisi: 'alert', stabile: 'steady', solida: 'shield', maggioranza: 'users', opposizione: 'flag' };
export function stateBadge(kind, label) {
  return `<span class="state-badge state-${esc(kind)}">${glyph(STATE_ICONS[kind] ?? 'steady', 13, 2)}${esc(label)}</span>`;
}
// Functional states, the same everywhere: what needs the player now (urgent), what to watch (attention), what is on offer (opportunity), what is done (done), what is just information.
// The colour comes with a glyph and a word: never the colour alone (the tokens are --status-* in styles.css).
export const STATUS_KINDS = Object.freeze({
  urgente: { icon: 'alert', label: 'Urgente' },
  attenzione: { icon: 'clock', label: 'Da seguire' },
  opportunita: { icon: 'star', label: 'Opportunità' },
  completato: { icon: 'trophy', label: 'Fatto' },
  informazione: { icon: 'news', label: 'Informazione' }
});
export function statusChip(kind, text = null, extraClass = '') {
  const status = STATUS_KINDS[kind] ?? STATUS_KINDS.informazione;
  return `<span class="status-chip is-${esc(kind in STATUS_KINDS ? kind : 'informazione')} ${esc(extraClass)}">${glyph(status.icon, 13, 2)}<b>${esc(text ?? status.label)}</b></span>`;
}
export function trendState(delta, { threshold = 0.3, invert = false } = {}) {
  const value = invert ? -delta : delta;
  return value > threshold ? 'crescita' : value < -threshold ? 'calo' : 'stabile';
}
export function levelState(value, { crisis = 36, risk = 45, good = 65 } = {}) {
  return value < crisis ? ['crisi', 'Crisi'] : value < risk ? ['rischio', 'A rischio'] : value >= good ? ['solida', 'Buono'] : ['stabile', 'Nella media'];
}
export function meter(value, tone = '', max = 100) {
  return `<b class="hq-bar ${tone}"><i style="width:${Math.max(0, Math.min(100, (Number(value) || 0) / max * 100))}%"></i></b>`;
}
export function delta(value, { digits = 1, invert = false, suffix = '' } = {}) {
  const good = invert ? value < 0 : value > 0;
  const tone = !value ? 'flat' : good ? 'up' : 'down';
  return `<span class="delta delta-${tone}">${signed(value, digits)}${suffix}</span>`;
}

export function sparkline(values, color = 'var(--party-accent)') {
  const points = values.filter(value => Number.isFinite(value));
  if (points.length < 2) return '';
  const min = Math.min(...points), max = Math.max(...points), span = max - min || 1;
  const coords = points.map((value, index) => [4 + index * 112 / (points.length - 1), 28 - (value - min) / span * 22]);
  const [lx, ly] = coords.at(-1);
  // The line is drawn in the light stroke of the interface (--spark-line), the last point in the colour of the series lifted to 3:1 against the dark cards, with a ring of the card's colour.
  // A colour given as a CSS variable (the party accent) cannot be measured here: it is lightened towards white in CSS, which keeps its hue and clears 3:1 on the dark cards.
  const dot = /^#[\da-f]{6}$/i.test(color) ? accentAsGraphic(color) : `${color};fill:color-mix(in srgb, ${color} 55%, #ffffff)`;
  return `<svg class="sparkline" viewBox="0 0 120 32" aria-hidden="true"><polyline points="${coords.map(point => point.join(',')).join(' ')}" /><circle cx="${lx}" cy="${ly}" r="3.5" style="fill:${esc(dot)}" /></svg>`;
}

// Lines drawn together must be told apart: when two series have colours too close to read, the later one takes
// the next validated palette slot that is far enough from all the others (the entity keeps its colour elsewhere).
function rgb(hex) { const value = /^#([\da-f]{6})$/i.exec(hex ?? '')?.[1]; return value ? [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16)) : null; }
function colorGap(a, b) {
  const x = rgb(a), y = rgb(b);
  if (!x || !y) return 999;
  const mean = (x[0] + y[0]) / 2;
  const [dr, dg, db] = [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  return Math.sqrt((2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db);
}
export function distinctSeries(series, minimum = 150) {
  const used = [];
  return series.map(item => {
    let color = item.color;
    if (used.some(other => colorGap(other, color) < minimum)) color = SERIES.find(candidate => used.every(other => colorGap(other, candidate) >= minimum)) ?? color;
    used.push(color);
    return { ...item, color };
  });
}
// Round tick spacing (1, 2, 5 × 10ⁿ) whatever the magnitude of the data.
function niceStep(raw) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const normal = raw / magnitude;
  return (normal <= 1 ? 1 : normal <= 2 ? 2 : normal <= 5 ? 5 : 10) * magnitude;
}
const compact = value => Math.abs(value) >= 10000 ? `${num(value / 1000, 1)}k` : num(value, 1);
// Multi-series line chart with legend, direct end labels and a crosshair tooltip. It is drawn three times, at three widths, and the stylesheet shows the one that fits the block:
// narrow (300 units, up to 380 px), medium (440 units, up to 600 px) and wide (640 units, the end labels in a column on the right). A single drawing scaled to a phone would shrink
// its text to 5 px (and scaled up to a tablet it would swell): each one is shown at a scale between 0.85 and 1.4, so the ticks stay between 11.5 and 19 px. The legend (HTML) carries the
// names and, in the narrow and medium drawings, the last value of each series.
const CHART_VARIANTS = Object.freeze({
  wide: { W: 640, L: 40, T: 14, B: 30, ticks: 6 },
  mid: { W: 440, L: 38, R: 16, T: 14, B: 30, ticks: 5 },
  narrow: { W: 300, L: 34, R: 12, T: 14, B: 30, ticks: 4 }
});
function lineSvg(variant, { series, labels, height, right, low, high, step, digits, unit }) {
  const geometry = CHART_VARIANTS[variant];
  const { W, L, T, B } = geometry;
  const R = variant === 'wide' ? right : geometry.R;
  const H = height, length = labels.length;
  const plotW = W - L - R, plotH = H - T - B;
  const span = high - low || 1;
  const x = i => L + i * plotW / (length - 1);
  const y = v => T + (1 - (v - low) / span) * plotH;
  const ticks = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) ticks.push(v);
  const grid = ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${compact(v)}</text>`).join('');
  const every = Math.max(1, Math.ceil(length / geometry.ticks));
  const xTicks = labels.map((label, i) => i % every === 0 || i === length - 1 ? `<text class="tick" x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === length - 1 ? 'end' : 'middle'}">${esc(label)}</text>` : '').join('');
  // A force that enters or leaves the survey has gaps: every stretch starts with its own move.
  const lines = series.map(item => `<path class="series ${item.emphasis ? 'is-player' : ''}" d="${item.values.map((v, i) => Number.isFinite(v) ? `${i === 0 || !Number.isFinite(item.values[i - 1]) ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}` : '').join(' ')}" style="stroke:${esc(item.color)}"/>`).join('');
  const last = item => { for (let i = item.values.length - 1; i >= 0; i--) if (Number.isFinite(item.values[i])) return [i, item.values[i]]; return null; };
  const ends = series.map(item => ({ ...item, end: last(item) })).filter(item => item.end).map(item => ({ ...item, endX: x(item.end[0]), endY: y(item.end[1]) })).sort((a, b) => a.endY - b.endY);
  let endLabels = '';
  if (variant === 'wide') {
    let cursor = T;
    for (const item of ends) { item.labelY = Math.max(item.endY, cursor); cursor = item.labelY + 16; }
    const overflow = cursor - 16 - (H - B);
    if (overflow > 0) for (const item of ends) item.labelY -= overflow;
    endLabels = ends.map(item => `<circle class="end-dot" cx="${item.endX}" cy="${item.endY}" r="4" style="fill:${esc(item.color)}"/><line class="leader" x1="${item.endX + 6}" y1="${item.endY}" x2="${W - R + 10}" y2="${item.labelY}"/><text class="end-label ${item.emphasis ? 'is-player' : ''}" x="${W - R + 14}" y="${item.labelY + 4}">${esc(item.short ?? item.label)} ${num(item.end[1], digits)}${esc(unit)}</text>`).join('');
  } else endLabels = ends.map(item => `<circle class="end-dot" cx="${item.endX}" cy="${item.endY}" r="4" style="fill:${esc(item.color)}"/>`).join('');
  return { svg: `<svg class="lc-${variant}" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">${grid}${xTicks}${lines}${endLabels}<line class="crosshair" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>`, fractions: labels.map((_, i) => x(i) / W) };
}
export function lineChart({ series: input, labels, tips = labels, unit = '', min = null, max = null, height = 230, ariaLabel = 'Andamento', digits = 1, right = 150 }) {
  const series = distinctSeries(input);
  const length = labels.length;
  if (length < 2) return '<p class="quiet-copy">Il grafico compare dalla seconda settimana: chiudi la settimana per vedere l’andamento.</p>';
  const values = series.flatMap(item => item.values.filter(Number.isFinite));
  if (!values.length) return '<p class="quiet-copy">Nessun dato disponibile per questo grafico.</p>';
  // A history is drawn only with at least two real observations: with one, the chart would invent a trend; the current value is said instead.
  if (!series.some(item => item.values.filter(Number.isFinite).length >= 2)) {
    const now = series.map(item => ({ label: item.label ?? '', value: item.values.filter(Number.isFinite).at(-1) })).filter(item => Number.isFinite(item.value));
    return `<p class="quiet-copy chart-one-point" role="status">Una sola osservazione finora${now.length ? `: ${now.slice(0, 3).map(item => `${esc(item.label)} ${Number(item.value).toFixed(digits)}${esc(unit)}`.trim()).join(' · ')}` : ''}. Lo storico compare dalla seconda.</p>`;
  }
  const low = min ?? Math.floor(Math.min(...values) - 2);
  const high = max ?? Math.ceil(Math.max(...values) + 2);
  const step = niceStep((high - low || 1) / 5);
  const options = { series, labels, height, right, low, high, step, digits, unit };
  const wide = lineSvg('wide', options), mid = lineSvg('mid', options), narrow = lineSvg('narrow', options);
  const payload = { x: wide.fractions, xm: mid.fractions, xn: narrow.fractions, weeks: tips, unit, series: series.map(item => ({ label: item.label, color: item.color, values: item.values })) };
  const lastOf = item => { for (let i = item.values.length - 1; i >= 0; i--) if (Number.isFinite(item.values[i])) return item.values[i]; return null; };
  const legend = series.length > 1 ? `<div class="trend-legend">${series.map(item => { const value = lastOf(item); return `<span class="legend-item ${item.emphasis ? 'is-player' : ''}"><i style="background:${esc(item.color)}"></i>${esc(item.label)}${value === null ? '' : ` <b class="legend-value">${num(value, digits)}${esc(unit)}</b>`}</span>`; }).join('')}</div>` : '';
  return `<div class="trend-block">${legend}<div class="trend-chart" data-trend="${esc(JSON.stringify(payload))}" tabindex="0" aria-label="${esc(ariaLabel)}">${wide.svg}${mid.svg}${narrow.svg}</div></div>`;
}

// Income above the baseline, spending below: one € axis, thin bars with rounded data ends.
export function flowChart(rows, { height = 210 } = {}) {
  if (!rows.length) return '<p class="quiet-copy">Il primo bilancio settimanale compare alla chiusura della settimana.</p>';
  const W = 660, H = height, L = 52, R = 14, T = 12, B = 26;
  const plotW = W - L - R, plotH = H - T - B;
  const top = Math.max(100, ...rows.map(row => Math.max(row.income, row.expense)));
  const step = top > 4000 ? 2000 : top > 2000 ? 1000 : top > 800 ? 500 : 200;
  const high = Math.ceil(top / step) * step;
  const zero = T + plotH / 2;
  const scale = (plotH / 2) / high;
  const slot = plotW / rows.length;
  const bar = Math.min(12, slot / 2 - 3);
  const ticks = [-high, -high / 2, 0, high / 2, high].map(v => `<line class="grid ${v === 0 ? 'baseline' : ''}" x1="${L}" x2="${W - R}" y1="${zero - v * scale}" y2="${zero - v * scale}"/><text class="tick" x="${L - 6}" y="${zero - v * scale + 3.5}" text-anchor="end">${v === 0 ? '0' : `${v > 0 ? '' : '−'}${Math.abs(v) >= 1000 ? `${num(Math.abs(v) / 1000, 1)}k` : num(Math.abs(v), 0)}`}</text>`).join('');
  const every = Math.max(1, Math.ceil(rows.length / 8));
  const bars = rows.map((row, i) => {
    const cx = L + slot * i + slot / 2;
    const up = row.income > 0 ? Math.max(4, row.income * scale) : 0, down = row.expense > 0 ? Math.max(4, row.expense * scale) : 0;
    const tip = `${row.label}: entrate ${euro(row.income)} · uscite ${euro(row.expense)} · saldo ${signed(row.income - row.expense, 0)} €`;
    return `<g class="flow-mark" data-tip="${esc(tip)}" tabindex="0"><rect class="hit" x="${cx - slot / 2}" y="${T}" width="${slot}" height="${plotH}"/>${up ? `<path d="M${cx - bar - 1},${zero - 1} v${-(up - 4)} a4,4 0 0 1 4,-4 h${bar - 8 > 0 ? bar - 8 : 0} a4,4 0 0 1 4,4 v${up - 4} z" style="fill:${INCOME_COLOR}"/>` : ''}${down ? `<path d="M${cx + 1},${zero + 1} v${down - 4} a4,4 0 0 0 4,4 h${bar - 8 > 0 ? bar - 8 : 0} a4,4 0 0 0 4,-4 v${-(down - 4)} z" style="fill:${EXPENSE_COLOR}"/>` : ''}${i % every === 0 || i === rows.length - 1 ? `<text class="tick" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(row.short ?? row.label)}</text>` : ''}</g>`;
  }).join('');
  return `<div class="trend-legend"><span class="legend-item"><i style="background:${INCOME_COLOR}"></i>Entrate</span><span class="legend-item"><i style="background:${EXPENSE_COLOR}"></i>Uscite</span></div><div class="flow-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Entrate e uscite settimanali">${ticks}${bars}</svg></div>`;
}

// Horizontal thin bars for a breakdown (categories, segments): value in ink, colour only on the mark.
export function breakdown(rows, { color = 'var(--party-accent)', format = value => num(value), max = null } = {}) {
  const top = max ?? Math.max(1, ...rows.map(row => Math.abs(row.value)));
  return `<div class="breakdown">${rows.map(row => `<div class="breakdown-row" data-tip="${esc(`${row.label}: ${format(row.value)}`)}" tabindex="0"><span>${esc(row.label)}</span><b><i style="width:${Math.abs(row.value) / top * 100}%;background:${esc(row.color ?? color)}"></i></b><strong>${format(row.value)}</strong></div>`).join('')}</div>`;
}
