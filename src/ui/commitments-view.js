// AGENDA DEGLI IMPEGNI — everything the player has bound himself to, in one page (Carriera → Impegni), with the next step, the deadline and the real outcome; and what his role lets him promise.
import { commitmentAgenda } from '../core/commitments.js?v=20261224-13';
import { COMMITMENT_STATES, COMMITMENT_SOURCES } from '../core/commitments.js?v=20261224-13';
import { COMMITMENT_TYPES, commitmentMenu } from '../core/powers.js?v=20261224-13';
import { powerProfile } from '../core/powers.js?v=20261224-13';
import { badge, card, empty, esc, num } from './sections-kit.js?v=20261224-13';

const stateBadge = state => { const spec = COMMITMENT_STATES[state] ?? COMMITMENT_STATES.aperto; return badge(spec.label, spec.tone); };
const deadline = item => item.weeksLeft === null || item.weeksLeft === undefined ? '' : item.weeksLeft < 0 ? `scaduto da ${-item.weeksLeft} sett.` : item.weeksLeft === 0 ? 'scade questa settimana' : `entro ${item.weeksLeft} sett.`;
// every piece of a line is its own element: the English book translates each text, never a sentence glued together
const bits = list => list.filter(Boolean).map(text => `<span>${esc(text)}</span>`).join('<i aria-hidden="true"> · </i>');
const NAV = { programma: ['elezioni', 'programma'], agenda: ['calendario', null], territori: ['territori', null], istituzioni: ['parlamento', null] };
function goButton(item) {
  const target = item.go?.page ? NAV[item.go.page] : null;
  if (!target) return '';
  return target[1] ? `<button class="secondary-button" data-section-tab="${esc(target[0])}" data-section-tab-value="${esc(target[1])}">Vai</button>` : `<button class="secondary-button" data-nav="${esc(target[0])}">Vai</button>`;
}
function openRow(item) {
  return `<li class="cm-row" data-commitment="${esc(item.id)}" data-commitment-state="${esc(item.state)}">
    <div class="cm-head"><b>${esc(item.title)}</b>${stateBadge(item.state)}</div>
    <p class="cm-meta">${bits([COMMITMENT_SOURCES[item.source] ?? item.source, COMMITMENT_TYPES[item.type]?.label ?? item.type, item.areaLabel, item.territory, item.recipient, deadline(item)])}</p>
    ${item.next ? `<p class="cm-next"><b>Prossimo passo.</b> <span>${esc(item.next)}</span></p>` : ''}${goButton(item)}
    ${item.history?.length ? `<ul class="cm-history">${item.history.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
  </li>`;
}
function closedRow(item) {
  return `<tr><td>${esc(item.title)}</td><td>${esc(COMMITMENT_SOURCES[item.source] ?? item.source)}</td><td>${esc(COMMITMENT_TYPES[item.type]?.label ?? item.type)}</td><td>${stateBadge(item.state)}</td><td>${esc(item.outcome ?? '—')}</td></tr>`;
}
function powersCard(state) {
  const profile = powerProfile(state);
  const menu = commitmentMenu(profile);
  const rows = menu.map(entry => `<li class="cm-power ${entry.allowed ? 'is-ok' : 'is-no'}"><b>${esc(entry.label)}</b> <i aria-hidden="true">—</i> ${entry.allowed ? '<span>puoi prenderlo</span>' : `<span>non puoi:</span> <span>${esc(entry.reason ?? '')}</span>${entry.alternative ? ` <span>Puoi invece:</span> <span>${esc(COMMITMENT_TYPES[entry.alternative]?.label ?? entry.alternative)}</span>` : ''}`}</li>`).join('');
  return card({ kicker: 'IL TUO RUOLO', title: 'Che cosa puoi promettere', body: `<p class="cm-role"><b>${esc(profile.label)}</b></p><p>Ascoltare, chiedere documenti o dare un parere non è una promessa: vincola solo ciò che dici di fare. Il gioco ti lascia prendere solo gli impegni che il tuo incarico ti permette di mantenere.</p><ul class="cm-powers">${rows}</ul>` });
}
export function renderCommitmentAgenda(state) {
  if (!state.game) return empty('Crea prima un politico per tenere l’agenda degli impegni.', '<button class="primary-button" data-action="new-career">Crea il politico</button>');
  const agenda = commitmentAgenda(state);
  const tile = (label, value, tone = '') => `<div class="sx-card cm-tile ${tone ? `tone-${tone}` : ''}"><span class="section-kicker">${esc(label)}</span><strong>${num(value)}</strong></div>`;
  const summary = `<div class="cm-tiles">${tile('Aperti', agenda.open.length)}${tile('In ritardo', agenda.late, agenda.late ? 'bad' : '')}${tile('In scadenza (3 sett.)', agenda.near, agenda.near ? 'warn' : '')}${tile('Mantenuti', agenda.kept, 'good')}${tile('Non mantenuti', agenda.broken, agenda.broken ? 'bad' : '')}</div>`;
  const open = agenda.open.length ? `<ul class="cm-list" data-commitment-list>${agenda.open.map(openRow).join('')}</ul>` : '<p class="sx-empty">Nessun impegno aperto. Le promesse del programma, gli accordi presi negli incontri e le richieste che prendi in carico compaiono qui.</p>';
  const closed = agenda.closed.length ? `<div class="sx-table-wrap"><table class="sx-table"><thead><tr><th scope="col">Impegno</th><th scope="col">Origine</th><th scope="col">Tipo</th><th scope="col">Esito</th><th scope="col">Perché</th></tr></thead><tbody>${agenda.closed.slice(0, 40).map(closedRow).join('')}</tbody></table></div>` : '<p class="sx-empty">Nessun impegno ancora chiuso.</p>';
  return `<div class="commitments-page">${summary}${card({ kicker: 'DA FARE', title: `Impegni aperti (${agenda.open.length})`, body: open })}${powersCard(state)}${card({ kicker: 'STORICO', title: 'Impegni chiusi e come sono andati', body: closed })}</div>`;
}
