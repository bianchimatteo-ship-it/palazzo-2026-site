// Shared circular indicator (Football-Manager style): a proportional ring, the value in the middle, a label under it and a colour
// that follows the meaning (good / warn / bad / neutral). Used for normalised 0–100 figures only: percentages, levels, indices.
// Absolute amounts, populations and vote counts stay traditional KPIs.
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
export const ringTone = (value, { invert = false, good = 60, bad = 35 } = {}) => {
  const v = invert ? 100 - value : value;
  return v >= good ? 'good' : v < bad ? 'bad' : 'warn';
};
// `value` 0–100 (clamped); `display` overrides the centre text (e.g. «52%»); `sub` is a second small line.
export function ring({ value, label, sub = '', display = null, tone = null, size = 'md', title = '', color = '' } = {}) {
  const raw = Number(value);
  const known = Number.isFinite(raw);
  const pct = known ? Math.max(0, Math.min(100, raw)) : 0;
  const colour = tone ?? (known ? ringTone(pct) : 'neutral');
  const centre = display ?? (known ? Math.round(pct) : '—');
  const text = `${label ?? ''}: ${known ? `${Math.round(pct)} su 100` : 'dato non disponibile'}`;
  return `<div class="rg rg-${size} tone-${colour}" style="--p:${pct}${color ? `;--rg-col:${escape(color)}` : ''}" ${title ? `title="${escape(title)}"` : ''}><span class="rg-dial${String(centre).length > 4 ? ' is-long' : ''}" role="img" aria-label="${escape(text)}"><b>${escape(centre)}</b></span>${label ? `<span class="rg-label">${escape(label)}</span>` : ''}${sub ? `<small class="rg-sub">${escape(sub)}</small>` : ''}</div>`;
}
export const ringRow = (items, { size = 'md', label = '' } = {}) => `<div class="rg-row" ${label ? `role="group" aria-label="${escape(label)}"` : ''}>${items.filter(Boolean).map(item => ring({ size, ...item })).join('')}</div>`;
