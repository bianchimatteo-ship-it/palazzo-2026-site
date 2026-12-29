// The number formats, the escaping and the categorical colours of the charts (ui/charts.js re-exports them): what the menu and the colours of the parties need from the first screen, without the charts.
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// number formats built once (a new one for each call made a redraw of the polls page slow)
const formats = new Map();
export const format = (min, max) => { const key = `${min}-${max}`; let nf = formats.get(key); if (!nf) { nf = new Intl.NumberFormat('it-IT', { minimumFractionDigits: min, maximumFractionDigits: max }); formats.set(key, nf); } return nf; };
export const num = (value, digits = 1) => value === null || value === undefined || Number.isNaN(Number(value)) ? '—' : format(0, digits).format(Number(value));
export const euro = value => `${format(0, 0).format(Math.round(Number(value) || 0))} €`;
export const signed = (value, digits = 1) => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${format(0, digits).format(Math.abs(Number(value) || 0))}`;

// Validated categorical slots (same order as the polls) and a single-hue sequential ramp.
export const SERIES = Object.freeze(['#8EC3D6', '#C4A66A', '#D0805F', '#6FAE8A', '#6F8F78', '#E3A58C', '#B9C2A0', '#D2BC85']);
