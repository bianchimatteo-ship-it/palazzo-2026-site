// The mandates of a career and the administrations of a territory, drawn from the registers (core/mandate-register.js): what was held, for how long, how it ended and which results belong to that office. Nothing is worked out here.
import { administrationsOf, mandateRows } from '../core/mandate-register.js?v=20261224-10';
import { administrationSummary } from '../core/local-engine.js?v=20261224-10';
import { FORMS, REGIME_ROLES } from '../core/game-modes.js?v=20261224-10';
import { formatDate } from '../core/time.js?v=20261224-10';
import { officeIcon, glyph } from './visuals.js?v=20261224-10';
import { esc } from './charts.js?v=20261224-10';

const day = date => formatDate(date, { month: 'short', year: 'numeric' }), num = value => String(Math.round(Number(value) * 10) / 10).replace('.', ',');
const span = (from, to) => { const months = Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 2629800000)); return months < 1 ? 'meno di un mese' : months < 12 ? `${months} ${months === 1 ? 'mese' : 'mesi'}` : `${Math.floor(months / 12)} ${Math.floor(months / 12) === 1 ? 'anno' : 'anni'}${months % 12 ? ` e ${months % 12} ${months % 12 === 1 ? 'mese' : 'mesi'}` : ''}`; };
const LESS = new Set(['debt', 'dissent', 'broken']);
const OFFICE_LEVEL = { comune: 'comunale', provincia: 'provinciale', regione: 'regionale', europa: 'europee', nazionale: 'deputato', partito: 'partito', regime: 'presidente' };
const titleOf = row => row.title ?? REGIME_ROLES[row.regimeRole]?.label ?? 'Ruolo nel regime', placeOf = row => row.entityName ?? FORMS[row.form]?.label ?? '';
const measure = item => `<li><span>${esc(item.label)}</span><b>${num(item.value)}</b>${item.delta ? `<i class="${(item.delta > 0) !== LESS.has(item.key) ? 'is-up' : 'is-down'}">${item.delta > 0 ? '+' : '−'}${num(Math.abs(item.delta))}</i>` : ''}</li>`;

export function mandatesPanel(state) {
  const rows = mandateRows(state); if (!rows.length) return '';
  const today = state.clock.currentDate, one = row => `<li class="mr-row${row.end ? '' : ' is-now'}"><details${row.end ? '' : ' open'}><summary><span class="mr-icon">${glyph(officeIcon({ title: titleOf(row), level: OFFICE_LEVEL[row.scope] }), 18)}</span><span class="mr-name"><strong>${esc(titleOf(row))}</strong><small>${esc(placeOf(row))}${row.term > 1 ? ` · ${row.term}º mandato` : ''}</small></span><span class="mr-time"><b>${esc(day(row.start))} – ${row.end ? esc(day(row.end)) : 'oggi'}</b><small>${esc(row.end ? row.reason : span(row.start, today))}</small></span></summary>
    <div class="mr-body"><p><b>${esc(row.attribution.label)}.</b> ${esc(row.attribution.text)}</p>${row.compact ? '<p class="sx-note">Mandato lontano: restano carica, date ed esito.</p>' : row.measures.length ? `<ul class="mr-measures">${row.measures.map(measure).join('')}</ul><small class="sx-note">${row.end ? 'Valori alla fine del mandato, con la variazione dal primo giorno.' : 'Valori di oggi, con la variazione dall’inizio del mandato.'}</small>` : ''}</div></details></li>`;
  return `<ol class="mr-list">${rows.slice(0, 12).map(one).join('')}</ol>${rows.length > 12 ? `<details class="cp-past"><summary>Mandati precedenti (${rows.length - 12})</summary><ol class="mr-list">${rows.slice(12).map(one).join('')}</ol></details>` : ''}`;
}

export function administrationsPanel(inst) {
  if (!inst || inst.kind === 'europa') return '';
  const now = { ...administrationSummary(inst), current: true }, list = [...administrationsOf(inst), now].reverse(), pair = ([from, to]) => (to == null ? '—' : from == null || from === to ? num(to) : `${num(from)} → ${num(to)}`);
  return `<div class="mr-admins">${list.map(item => `<article class="mr-admin${item.current ? ' is-now' : ''}"><header><strong>${item.leaderId === 'player' ? 'La tua amministrazione' : item.leader ? `<span data-no-translate>${esc(item.leader)}</span>` : 'Amministrazione precedente'}</strong><small>${esc(day(item.since))} – ${item.current ? 'oggi' : esc(day(item.until))}</small></header><dl><div><dt>Servizi</dt><dd>${pair(item.services)}</dd></div><div><dt>Soddisfazione</dt><dd>${pair(item.satisfaction)}</dd></div><div><dt>Debito</dt><dd>${num(item.debt)}</dd></div><div><dt>Opere finite</dt><dd>${item.works.completed}</dd></div><div><dt>Cantieri ${item.current ? 'aperti' : 'lasciati'}</dt><dd>${item.works.open}</dd></div><div><dt>Impegni mantenuti</dt><dd>${item.promises.kept} su ${item.promises.kept + item.promises.broken + item.promises.left}</dd></div></dl></article>`).join('')}</div>`;
}
