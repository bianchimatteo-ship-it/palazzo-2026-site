// Shared building blocks of the main sections (Elezioni, Carriera, Partito, Agenda): hero, internal tabs,
// indicators, cards and tables with the same visual language as the rest of POLITICANDO 2026.
import { glyph, resText } from './visuals.js?v=20261226-2';
import { ring } from './rings.js?v=20261226-2';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const numFormats = new Map();
export const num = (value, digits = 1) => { if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'; let nf = numFormats.get(digits); if (!nf) { nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: digits }); numFormats.set(digits, nf); } return nf.format(Number(value)); };
export const pct = (value, digits = 1) => value === null || value === undefined ? '—' : `${num(value, digits)}%`;
export const euro = value => `${Math.round(Number(value) || 0).toLocaleString('it-IT')} €`;
export const signed = (value, digits = 1) => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(Number(value) || 0).toLocaleString('it-IT', { maximumFractionDigits: digits })}`;
export const arrow = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

// Section hero: kicker, title, a short sentence, key figures and the main action.
export function sectionHero({ kicker, title, lead = '', icon = 'star', tone = 'default', kpis = [], actions = '', aside = '' }) {
  return `<section class="sx-hero tone-${esc(tone)}" data-hero="${esc(String(kicker ?? '').split(/[\s·]/)[0].toLowerCase())}">
    <div class="sx-hero-main"><span class="sx-hero-icon">${glyph(icon, 22)}</span><div><span class="section-kicker">${esc(kicker)}</span><h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}${actions ? `<div class="sx-hero-actions">${actions}</div>` : ''}</div>${aside ? `<div class="sx-hero-aside">${aside}</div>` : ''}</div>
    ${kpis.length ? `<div class="sx-kpis">${kpis.map(kpi).join('')}</div>` : ''}
  </section>`;
}
// A key figure: label, value, an optional note and bar.
export function kpi({ label, value, note = '', tone = '', bar = null, title = '', ring: asRing = false }) {
  if (asRing && bar !== null && Number.isFinite(Number(bar))) {
    const shown = String(value).replace(/<i>.*?<\/i>/g, '').replace(/<[^>]+>/g, '').replace(/\/100$/, '');
    return `<div class="sx-kpi has-ring ${tone ? `tone-${esc(tone)}` : ''}" ${title ? `title="${esc(title)}"` : ''}>${ring({ value: Number(bar), display: shown, tone: ['good', 'warn', 'bad'].includes(tone) ? tone : null, size: 'sm', label: '' })}<span class="sx-kpi-copy"><small>${resText(label)}</small>${note ? `<em>${note}</em>` : ''}</span></div>`;
  }
  return `<div class="sx-kpi ${tone ? `tone-${esc(tone)}` : ''}" ${title ? `title="${esc(title)}"` : ''}><small>${resText(label)}</small><strong>${value}</strong>${bar !== null ? `<b class="sx-bar ${tone ? `tone-${esc(tone)}` : ''}"><i style="width:${Math.max(0, Math.min(100, Number(bar) || 0))}%"></i></b>` : ''}${note ? `<em>${note}</em>` : ''}</div>`;
}
// The management strip: tiles with the value, the change since the last reading (an arrow and a signed figure, green when it is good news), a bar and a note.
export function fmKpi({ label, value, delta = null, goodUp = true, deltaLabel = '', note = '', bar = null, tone = '', icon = '', title = '', ring: asRing = false }) {
  const moved = delta !== null && delta !== undefined && Number.isFinite(Number(delta));
  const change = moved ? Number(delta) : 0;
  const good = change === 0 ? '' : (change > 0) === goodUp ? 'good' : 'bad';
  const trend = moved ? `<span class="fm-trend ${change === 0 ? 'is-flat' : change > 0 ? 'is-up' : 'is-down'} ${good}"><b aria-hidden="true">${change === 0 ? '■' : change > 0 ? '▲' : '▼'}</b> ${change === 0 ? '<span>stabile</span>' : `${signed(change, 1)}`}${deltaLabel ? ` <span>${esc(deltaLabel)}</span>` : ''}</span>` : '';
  if (asRing && bar !== null && Number.isFinite(Number(bar))) {
    const shown = String(value).replace(/<i>.*?<\/i>/g, '').replace(/<[^>]+>/g, '').replace(/\/100$/, '');
    return `<div class="fm-kpi has-ring ${tone ? `tone-${esc(tone)}` : ''}" ${title ? `title="${esc(title)}"` : ''}>${ring({ value: Number(bar), display: shown, tone: ['good', 'warn', 'bad'].includes(tone) ? tone : null, size: 'sm', label: '' })}<span class="fm-kpi-copy"><span class="fm-kpi-label">${icon ? glyph(icon, 14) : ''}<span>${icon ? esc(label) : resText(label)}</span></span>${trend}${note ? `<span class="fm-kpi-note">${esc(note)}</span>` : ''}</span></div>`;
  }
  return `<div class="fm-kpi ${tone ? `tone-${esc(tone)}` : ''}" ${title ? `title="${esc(title)}"` : ''}><span class="fm-kpi-label">${icon ? glyph(icon, 14) : ''}<span>${icon ? esc(label) : resText(label)}</span></span><strong class="fm-kpi-value${/^[^<\d]{9,}$/.test(String(value)) ? ' is-text' : ''}">${value}</strong>${trend}${bar !== null ? `<b class="sx-bar ${tone ? `tone-${esc(tone)}` : ''}"><i style="width:${Math.max(0, Math.min(100, Number(bar) || 0))}%"></i></b>` : ''}${note ? `<span class="fm-kpi-note">${esc(note)}</span>` : ''}</div>`;
}
export function kpiStrip(items = [], { label = 'Indicatori', className = '' } = {}) {
  const list = items.filter(Boolean);
  return list.length ? `<section class="fm-kpis ${esc(className)}" aria-label="${esc(label)}">${list.map(fmKpi).join('')}</section>` : '';
}
// Internal navigation of a section: the choice is kept by the caller (views state) and survives redraws.
export function sectionTabs(name, tabs, active) {
  return `<nav class="sx-tabs" role="tablist" aria-label="Sezioni interne">${tabs.map(([id, label, count]) => `<button type="button" role="tab" class="sx-tab ${active === id ? 'active' : ''}" data-section-tab="${esc(name)}" data-section-tab-value="${esc(id)}" aria-selected="${active === id}">${esc(label)}${count ? `<span class="sx-tab-count">${esc(count)}</span>` : ''}</button>`).join('')}</nav>`;
}
// `fold`: { id, icon, start } makes the card a responsive accordion. On a phone it is a panel that opens and closes (title, icon and kicker on the summary; the state is remembered by the
// interface, `start` says whether it opens at first); on a computer it is the card it always was, whole and open, with no control to hide it. One markup for both: the same content, never two versions.
export function card({ kicker = '', title = '', body = '', action = '', tone = '', className = '', id = '', fold = null }) {
  const head = kicker || title || action ? `<header class="sx-card-head"><div>${kicker ? `<span class="section-kicker">${esc(kicker)}</span>` : ''}${title ? `<h3>${esc(title)}</h3>` : ''}</div>${action}</header>` : '';
  if (fold?.id) {
    const summary = `<summary class="card-fold-head">${fold.icon ? `<span class="fold-icon">${glyph(fold.icon, 18)}</span>` : ''}<span class="fold-title">${kicker ? `<span class="section-kicker">${esc(kicker)}</span>` : ''}<strong>${esc(title)}</strong></span><span class="fold-chevron" aria-hidden="true"></span></summary>`;
    return `<section class="sx-card is-foldable ${tone ? `tone-${esc(tone)}` : ''} ${esc(className)}" ${id ? `id="${esc(id)}"` : ''}><details class="card-fold" data-remember="${esc(fold.id)}" data-fold-responsive data-fold-start="${fold.start === 'open' ? 'open' : 'closed'}">${summary}<div class="card-fold-body">${head}${body}</div></details></section>`;
  }
  return `<section class="sx-card ${tone ? `tone-${esc(tone)}` : ''} ${esc(className)}" ${id ? `id="${esc(id)}"` : ''}>${head}${body}</section>`;
}
// A block that is a panel to open on a phone (title, a line on what is inside, the arrow that says whether it is open) and the block it always was on a computer. The state is remembered (ui/app.js, restoreDetails);
// `lead` is the heading of the block on a computer, hidden on a phone where the summary already says it.
export function phoneFold(id, { title, hint = '', icon = '', start = 'closed', lead = '', className = '', wide = '' }, body) {
  return `<details class="ph-fold ${wide ? 'is-page ' : ''}${esc(className)}"${wide ? ` data-fold-wide="${wide === 'open' ? 'open' : 'closed'}"` : ''} data-remember="tenda-${esc(id)}" data-fold-responsive data-fold-start="${start === 'open' ? 'open' : 'closed'}"><summary>${icon ? `<span class="ph-ico">${glyph(icon, 20)}</span>` : ''}<span class="ph-text"><strong>${esc(title)}</strong>${hint ? `<small>${esc(hint)}</small>` : ''}</span><span class="fold-chevron" aria-hidden="true"></span></summary><div class="ph-body">${lead ? `<div class="ph-lead">${lead}</div>` : ''}${body}</div></details>`;
}
// The accordions of a page (`wide` in phoneFold): panels one opens and closes at every width, with the first ones already open, and the two commands for all of them (ui/app.js, data-fold-all)
export const foldTools = (label = 'Sezioni della pagina') => `<div class="fold-tools" role="group" aria-label="${esc(label)}"><button type="button" class="text-button" data-fold-all="open">Apri tutte</button><button type="button" class="text-button" data-fold-all="closed">Chiudi tutte</button></div>`;
export function badge(label, tone = 'neutral') {
  return `<span class="sx-badge tone-${esc(tone)}">${esc(label)}</span>`;
}
export function bar(value, tone = '', max = 100) {
  return `<b class="sx-bar ${tone ? `tone-${esc(tone)}` : ''}"><i style="width:${Math.max(0, Math.min(100, (Number(value) || 0) / (max || 1) * 100))}%"></i></b>`;
}
// A table that becomes a list of cards on small screens (every cell carries its column label).
// a column is [key, label, align]; or only its label, and then the rows are lists in the same order
export function table(heads, rows, { empty = 'Nessun dato.', className = '' } = {}) {
  const columns = heads.map((head, i) => (typeof head === 'string' ? [i, head] : head));
  if (!rows.length) return `<p class="sx-empty">${esc(empty)}</p>`;
  return `<div class="sx-table-wrap ${esc(className)}"><table class="sx-table"><thead><tr>${columns.map(([, label, align]) => `<th ${align ? `class="${align}"` : ''} scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr class="${row._class ?? ''}">${columns.map(([key, label, align]) => `<td ${align ? `class="${align}"` : ''} data-label="${esc(label)}">${row[key] ?? '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
export function empty(text, action = '') {
  return `<div class="sx-empty-block"><p>${esc(text)}</p>${action}</div>`;
}
export function weeksLabel(count) {
  return `${count} ${count === 1 ? 'settimana' : 'settimane'}`;
}

// A secondary block that opens and closes (details[data-remember]: the state survives every redraw and is kept by the interface, never by the game data). `open`: 'desktop' (open on a computer,
// folded on a phone until the player opens it), 'always' (starts open) or 'closed'. The summary carries a title, an icon and a short summary, so what is folded stays readable.
export function foldPanel({ id, title, kicker = '', summary = '', body = '', icon = '', tone = '', open = 'desktop', className = '' }) {
  return `<details class="fold-panel ${esc(className)}" ${tone ? `data-tone="${esc(tone)}"` : ''} data-remember="${esc(id)}" data-fold-default="${esc(open)}" ${open === 'always' ? 'open' : ''}><summary class="fold-head">${icon ? `<span class="fold-icon">${glyph(icon, 18)}</span>` : ''}<span class="fold-title">${kicker ? `<span class="section-kicker">${esc(kicker)}</span>` : ''}<strong>${esc(title)}</strong></span>${summary ? `<span class="fold-summary">${summary}</span>` : ''}<span class="fold-chevron" aria-hidden="true"></span></summary><div class="fold-body">${body}</div></details>`;
}
// What the chronicle of the career recorded, in words: the engine keeps a short code («fiducia-ottenuta»), a page never shows it. A text already written for the reader stays as it is.
const CHRONICLE = {
  'accordo-concessione': 'Accordo', 'accordo-firmato': 'Accordo firmato', 'accordo-impegno': 'Impegno dell’accordo', 'accordo-risposta': 'Accordo', 'accordo-trattativa': 'Trattativa', 'adesione-gruppo': 'Adesione al gruppo',
  'cambio-gruppo': 'Cambio di gruppo', 'cambio-maggioranza': 'Cambio di maggioranza', 'coalizione-modificata': 'Coalizione modificata', compromesso: 'Compromesso', 'crisi-governo': 'Crisi di governo', 'crisi-spontanea': 'Crisi di governo',
  'decreto-adottato': 'Decreto adottato', 'decreto-decaduto': 'Decreto decaduto', 'dimissioni-governo': 'Dimissioni del governo', 'dissenso-maggioranza': 'Dissenso in maggioranza', 'dossier-aperto': 'Dossier aperto', 'dossier-esito': 'Dossier concluso',
  'dossier-rinvio': 'Dossier rinviato', emendamento: 'Emendamento', 'emendamento-approvato': 'Emendamento approvato', 'emendamento-contenuto': 'Emendamento', 'emendamento-respinto': 'Emendamento respinto', fallen: 'Governo caduto',
  'fiducia-negata': 'Fiducia negata', 'fiducia-ottenuta': 'Fiducia ottenuta', 'fiducia-posta': 'Questione di fiducia', 'fiducia-richiesta': 'Fiducia richiesta', 'fine-mandato': 'Fine del mandato', 'governo-proposto': 'Governo proposto',
  'governo-riferimento': 'Governo in carica', 'incarico-conquistato': 'Incarico ottenuto', ingresso: 'Ingresso in Aula', 'intervento-aula': 'Intervento in Aula', 'legge-arenata': 'Legge arenata', 'legge-in-vigore': 'Legge in vigore',
  'legge-presentata': 'Legge presentata', 'legge-proposta': 'Legge proposta', 'legge-rinviata': 'Legge rinviata', 'legge-ritirata': 'Legge ritirata', negoziato: 'Negoziato', 'negoziato-rifiutato': 'Negoziato rifiutato',
  'nomina-ministro': 'Nomina di un ministro', 'nomina-ministro-giocatore': 'Nomina a ministro', 'nuovo-ministro': 'Nuovo ministro', ostruzionismo: 'Ostruzionismo', 'programma-bilancio': 'Programma di bilancio', 'programma-governo': 'Programma di governo',
  'revisione-spesa': 'Revisione della spesa', 'richiesta-accolta': 'Richiesta accolta', 'richiesta-alleato': 'Richiesta di un alleato', 'richiesta-incarico-respinta': 'Richiesta respinta', 'richiesta-respinta': 'Richiesta respinta', rielezione: 'Rielezione',
  rimpasto: 'Rimpasto', 'seconda-lettura': 'Seconda lettura', sfiducia: 'Sfiducia', 'sostegno-esterno': 'Sostegno esterno', 'sostegno-governo': 'Sostegno al governo', 'sostegno-negato': 'Sostegno negato',
  'sostegno-respinto': 'Sostegno respinto', 'verifica-maggioranza': 'Verifica di maggioranza', 'vertice-maggioranza': 'Vertice di maggioranza'
};
export const chronicleLabel = status => { const code = String(status ?? ''); if (Object.hasOwn(CHRONICLE, code)) return CHRONICLE[code]; return /^[a-zà-ù]+(-[a-zà-ù]+)*$/.test(code) ? code.charAt(0).toUpperCase() + code.slice(1).replaceAll('-', ' ') : code; };
// (and the days it wrote as «2029-05-21» are read as days)
const CHRONICLE_MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const chronicleText = text => String(text ?? '').replace(/\b(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g, (whole, year, month, day) => `${Number(day)} ${CHRONICLE_MONTHS[month - 1]} ${year}`);
// a button that opens the window of the cards to share (ui/share-card.js): a moment of the career by its id, or something this page shows (kind, headline, big, text, rows)
export const shareButton = (what, { label = 'Condividi', className = 'secondary-button' } = {}) => `<button type="button" class="${className}" ${typeof what === 'string' ? `data-share-card="${esc(what)}"` : `data-share-json="${esc(JSON.stringify(what))}"`}>${label}</button>`;
