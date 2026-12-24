// Four shared charts of the Master Upgrade (the only new ones: lines, bars, rings, heat maps and flows already exist in charts.js / territory-charts.js):
//   donut()        — a ring cut in parts that add up to a whole (turnout, undecided and abstention; the seats of a chamber)
//   stackedBar()   — one horizontal bar of 100% cut in parts (the composition of a list, of a council, of a vote)
//   rangeChart()   — one row per item, a segment from the lowest to the highest reading and a dot for the average (the institutes against each other, a region against the country)
//   radar()        — up to eight attributes of one person or one place on a polygon, with an optional second polygon to compare
// Every chart is an SVG with its own width and height (it reads even without the stylesheet), a text for the screen readers and the same classes the data motion of evolution.css animates
// (transform / opacity only). They draw what they are given: no chart invents a number, and a missing value is a gap, not a zero.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (value, digits = 1) => Number.isFinite(Number(value)) ? Number(value).toLocaleString('it-IT', { maximumFractionDigits: digits, minimumFractionDigits: 0 }) : '—';
// A row label of 20 characters at most, never a half sentence: «Coalizione guidata da X» becomes «X e alleati» (translated whole), with only the name shortened (P2-ALL-5).
const RANGE_LED = /^(?:Coalizione|Alleanza) guidata da (.+)$/;
const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
// («Intesa simulata Fratelli d’Italia – Lega» becomes «Fratell… – Lega»: who is in it, not the word «intesa» cut before the first name)
const PAIR = /^(?:Intesa simulata|Alleanza) (.+?) – (.+)$/;
export const pairLabel = label => { const pair = PAIR.exec(String(label ?? '')); return pair ? `${clip(pair[1], 8)} – ${clip(pair[2], 8)}` : null; };
const rangeLabel = label => { const text = String(label ?? ''), pair = pairLabel(text); if (pair) return pair; const led = RANGE_LED.exec(text); return led ? `${clip(led[1], 10)} e alleati` : clip(text, 20); };
export const KIT_COLORS = Object.freeze(['#C4A66A', '#8EC3D6', '#6FAE8A', '#B86F52', '#6F8F78', '#E3A58C', '#B5BDA9', '#D2BC85']);
const colorAt = (item, index) => item.color ?? KIT_COLORS[index % KIT_COLORS.length];

// parts: [{ label, value, color? }]. `center`: { value, label } written in the hole. The parts are drawn in the order given, clockwise from the top.
export function donut(parts, { size = 168, thickness = 22, label = 'Composizione', center = null, unit = '%' } = {}) {
  const rows = parts.filter(item => Number(item.value) > 0);
  const total = rows.reduce((sum, item) => sum + Number(item.value), 0);
  if (!total) return '<p class="quiet-copy">Nessun dato da rappresentare.</p>';
  const r = (size - thickness) / 2, c = size / 2, length = 2 * Math.PI * r;
  let offset = 0;
  const arcs = rows.map((item, index) => {
    const share = Number(item.value) / total, dash = Math.max(0, share * length - (rows.length > 1 ? 2 : 0));
    const arc = `<circle class="kit-arc" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${colorAt(item, index)}" stroke-width="${thickness}" stroke-dasharray="${dash.toFixed(2)} ${(length - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${c} ${c})" style="--i:${index}"><title>${fmt(item.value)}${unit}</title></circle>`;
    offset += share * length;
    return arc;
  }).join('');
  const hole = center ? `<text x="${c}" y="${c - 2}" text-anchor="middle" class="kit-center-value" font-size="${Math.round(size / 6.2)}" font-weight="750" fill="currentColor">${esc(center.value)}</text><text x="${c}" y="${c + size / 9}" text-anchor="middle" class="kit-center-label" font-size="${Math.max(12, Math.round(size / 15))}" fill="currentColor" opacity=".7">${esc(center.label ?? '')}</text>` : '';
  const legend = `<ul class="kit-legend">${rows.map((item, index) => `<li tabindex="0"><i style="background:${colorAt(item, index)}"></i><span>${esc(item.label)}</span><b>${fmt(item.value)}${unit}</b></li>`).join('')}</ul>`;
  return `<figure class="kit-donut"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${thickness}" data-no-contrast/>${arcs}${hole}</svg>${legend}</figure>`;
}

// parts: [{ label, value, color? }] (the values are shares of the same whole: they are cut in proportion, whatever they add up to).
export function stackedBar(parts, { label = 'Composizione', height = 16, unit = '%', showLegend = true } = {}) {
  const rows = parts.filter(item => Number(item.value) > 0);
  const total = rows.reduce((sum, item) => sum + Number(item.value), 0);
  if (!total) return '<p class="quiet-copy">Nessun dato da rappresentare.</p>';
  const cells = rows.map((item, index) => `<i class="kit-seg" style="flex:${(Number(item.value) / total * 100).toFixed(3)} 1 0;background:${colorAt(item, index)};--i:${index}" title="${esc(item.label)}: ${fmt(item.value)}${unit}"></i>`).join('');
  const legend = showLegend ? `<ul class="kit-legend kit-legend-inline">${rows.map((item, index) => `<li tabindex="0"><i style="background:${colorAt(item, index)}"></i><span>${esc(item.label)}</span><b>${fmt(item.value)}${unit}</b></li>`).join('')}</ul>` : '';
  return `<figure class="kit-stack"><div class="kit-bar" role="img" aria-label="${esc(label)}" style="height:${height}px">${cells}</div>${legend}</figure>`;
}

// rows: [{ label, low, high, mid?, color?, note? }]; the scale goes from `min` to `max` (default: the data, widened a little). `mid` is the average (a dot), low and high the extremes (the segment).
export function rangeChart(rows, { label = 'Confronto', unit = '', min = null, max = null, digits = 1, width = 520 } = {}) {
  const valid = rows.filter(item => Number.isFinite(item.low) && Number.isFinite(item.high));
  if (!valid.length) return '<p class="quiet-copy">Nessun dato da confrontare.</p>';
  const lo = min ?? Math.floor(Math.min(...valid.map(item => item.low)) * 0.9), hi = max ?? Math.ceil(Math.max(...valid.map(item => item.high)) * 1.08);
  const left = 132, right = 54, rowH = 30, top = 6, plot = width - left - right, h = top + valid.length * rowH + 22;
  const x = value => left + (Math.min(hi, Math.max(lo, value)) - lo) / ((hi - lo) || 1) * plot;
  const grid = [0, 0.25, 0.5, 0.75, 1].map(step => { const v = lo + (hi - lo) * step; return `<line data-no-contrast x1="${x(v).toFixed(1)}" x2="${x(v).toFixed(1)}" y1="${top}" y2="${h - 18}" stroke="rgba(255,255,255,.08)"/><text x="${x(v).toFixed(1)}" y="${h - 4}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${fmt(v, digits)}${unit}</text>`; }).join('');
  const body = valid.map((item, index) => {
    const y = top + index * rowH + rowH / 2, color = colorAt(item, index);
    const mid = Number.isFinite(item.mid) ? `<circle cx="${x(item.mid).toFixed(1)}" cy="${y}" r="5" fill="#0f1411" stroke="${color}" stroke-width="2.2"><title>${fmt(item.mid, digits)}${unit}</title></circle>` : '';
    return `<g class="kit-range-row"><text x="${left - 8}" y="${y + 4}" font-size="11.5" text-anchor="end" fill="currentColor">${esc(rangeLabel(item.label))}</text><line class="kit-range" x1="${x(item.low).toFixed(1)}" x2="${x(item.high).toFixed(1)}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="7" stroke-linecap="round" opacity=".55" style="--i:${index}"><title>${fmt(item.low, digits)}–${fmt(item.high, digits)}${unit}</title></line>${mid}<text x="${width - right + 8}" y="${y + 4}" font-size="11" fill="currentColor" opacity=".85">${fmt(item.mid ?? (item.low + item.high) / 2, digits)}${unit}</text></g>`;
  }).join('');
  return `<figure class="kit-range-chart"><svg viewBox="0 0 ${width} ${h}" width="${width}" height="${h}" role="img" aria-label="${esc(label)}">${grid}${body}</svg></figure>`;
}

// axes: [{ label, value (0–100), compare? (0–100) }], 3 to 8 axes. One polygon for the person or place, a thinner one for what it is compared with.
export function radar(axes, { size = 240, label = 'Profilo', compareLabel = '' } = {}) {
  const list = axes.filter(item => Number.isFinite(item.value));
  if (list.length < 3) return '<p class="quiet-copy">Servono almeno tre attributi.</p>';
  const c = size / 2, R = size / 2 - 38, n = list.length;
  const point = (i, v) => { const angle = -Math.PI / 2 + i * 2 * Math.PI / n, radius = R * Math.max(0, Math.min(100, v)) / 100; return [c + radius * Math.cos(angle), c + radius * Math.sin(angle)]; };
  const ring = level => `<polygon data-no-contrast points="${list.map((_, i) => point(i, level).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,${level === 100 ? .16 : .08})"/>`;
  const spokes = list.map((_, i) => { const [px, py] = point(i, 100); return `<line data-no-contrast x1="${c}" y1="${c}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="rgba(255,255,255,.08)"/>`; }).join('');
  const poly = (key, cls, stroke, fill) => list.every(item => Number.isFinite(item[key])) ? `<polygon class="${cls}" points="${list.map((item, i) => point(i, item[key]).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>` : '';
  const dots = list.map((item, i) => { const [px, py] = point(i, item.value); return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.2" fill="#C4A66A"><title>${fmt(item.value, 0)}</title></circle>`; }).join('');
  const names = list.map((item, i) => { const [px, py] = point(i, 118); const anchor = Math.abs(px - c) < 6 ? 'middle' : px > c ? 'start' : 'end'; return `<text x="${px.toFixed(1)}" y="${(py + 4).toFixed(1)}" font-size="11" text-anchor="${anchor}" fill="currentColor" opacity=".85">${esc(item.label)}</text>`; }).join('');
  return `<figure class="kit-radar"><svg viewBox="-48 0 ${size + 96} ${size}" width="${size + 96}" height="${size}" role="img" aria-label="${esc(label)}">${[25, 50, 75, 100].map(ring).join('')}${spokes}${poly('compare', 'kit-poly-compare', '#8EC3D6', 'rgba(74,157,184,.12)')}${poly('value', 'kit-poly', '#C4A66A', 'rgba(201,162,74,.24)')}${dots}${names}</svg>${compareLabel ? `<figcaption><i class="kit-key kit-key-main"></i> ${esc(label)} <i class="kit-key kit-key-compare"></i> ${esc(compareLabel)}</figcaption>` : ''}</figure>`;
}
