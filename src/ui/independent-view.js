// «Senza partito»: the card that says to who has no party what can be done now, what opens later and why, with the preparation in progress. Every road is open and none is compulsory. Shown on the Home,
// in Carriera and in Partito from the same model (core/independent-path.js).
import { independentPath } from '../core/independent-path.js?v=20261224-11';
import { formatDate } from '../core/time.js?v=20261224-11';
import { glyph } from './visuals.js?v=20261224-11';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const arrow = '<span aria-hidden="true">→</span>';
const weeks = n => `${n} ${n === 1 ? 'settimana' : 'settimane'}`;
const euro = value => `${Math.round(value).toLocaleString('it-IT')} €`;
const ROAD_TEXT = Object.freeze({
  persona: ['user', 'Candidatura personale', 'Ti presenti da solo, senza liste: comitato, volontari, firme e fondi sono tuoi.'],
  lista: ['users', 'Lista civica, movimento o alleanza', 'Costruisci una lista attorno a te o tratti il sostegno di un partito. Nessun partito nasce da solo.'],
  partito: ['flag', 'Entrare in un partito o fondarne uno', 'Puoi farlo quando vuoi, anche dopo una candidatura. Con la tessera arrivano liste e incarichi interni, ma anche una leadership.']
});
const whenOf = vote => !vote ? 'Nessun voto in calendario ammette questa strada.' : vote.isOpen ? `${vote.label}: candidature aperte` : `${vote.label}: candidature tra ${weeks(vote.opensIn)}`;
const goTo = (vote, label, cls = 'secondary-button') => `<button type="button" class="${cls}" data-campaign-goto="${esc(vote.type)}" data-campaign-goto-id="${esc(vote.id)}">${esc(label)} ${arrow}</button>`;
function roadCard(road, work) {
  const [icon, title, text] = ROAD_TEXT[road.id];
  const foot = road.id === 'partito'
    ? `<small>${esc(road.found.ok ? 'Fondare un partito: requisiti raggiunti.' : `Fondare un partito: servono ${euro(road.found.funds)} e ${road.found.capital} di capitale politico (ne hai ${euro(road.found.haveFunds)} e ${road.found.haveCapital}).`)}</small><button type="button" class="secondary-button" data-nav="partito">Vedi i partiti ${arrow}</button>`
    : `<small>${esc(whenOf(road.vote))}</small>${road.vote ? goTo(road.vote, road.chosen ? 'Continua la preparazione' : 'Prepara la candidatura') : ''}`;
  return `<li class="ip-road${road.chosen ? ' is-chosen' : ''}" data-road="${road.id}"><span class="ip-icon">${glyph(icon, 18)}</span><div><strong>${esc(title)}</strong><p>${esc(text)}</p>${foot}</div></li>`;
}
export function renderIndependentPath(state, { compact = false } = {}) {
  const view = independentPath(state);
  if (!view) return '';
  const { work } = view;
  const progress = work ? `<div class="ip-work" data-independent-work><div><strong>${esc(work.label)}</strong><small>${esc(work.election ?? '')}${work.election ? ' · ' : ''}${esc(work.filed ? (work.isOpen ? 'candidatura pronta: puoi aprire la campagna' : `candidatura pronta: la campagna si apre tra ${weeks(work.opensIn ?? 0)}`) : work.missing[0] ?? 'Presenta le liste per completare la candidatura.')}</small></div><b class="ip-bar" role="img" aria-label="Preparazione al ${work.progress}%"><i style="width:${work.progress}%"></i></b><span>${work.progress}%</span></div>` : '';
  const later = [...new Map(view.votes.flatMap(vote => vote.closed.map(item => [item.reason, `${vote.label}: ${item.reason}`]))).values()].slice(0, 4);
  const soon = view.votes[0];
  const more = compact ? '' : `<div class="ip-cols"><div><h4>Adesso puoi</h4><ul class="sx-list"><li>Cercare sostenitori e volontari, raccogliere fondi e costituire il comitato, in qualsiasi settimana.</li><li>Fare attività sul territorio e nei media: notorietà e radicamento pesano sulla candidatura.</li><li>Cambiare strada: metà della rete costruita resta con te.</li></ul></div>
      <div><h4>Si sblocca più avanti</h4><ul class="sx-list">${soon ? `<li>${esc(soon.status === 'open' ? `La campagna per ${soon.label}: appena la candidatura è presentata.` : `La campagna per ${soon.label}: dal ${formatDate(soon.windowOpensAt)}.`)}</li>` : ''}${later.map(item => `<li>${esc(item)}</li>`).join('')}<li>Incarichi di partito e correnti: solo con una tessera.</li></ul></div></div>
      <div class="ip-goals"><h4>Obiettivi facoltativi</h4><ul>${view.goals.map(goal => `<li class="${goal.done ? 'is-done' : ''}"><span aria-hidden="true">${goal.done ? '✓' : '○'}</span> ${esc(goal.label)}</li>`).join('')}</ul><small>Nessuna sequenza obbligata: servono solo a orientarti.</small></div>`;
  return `<section class="ip-card${compact ? ' is-compact' : ''}" data-independent-path><header><span class="section-kicker">SENZA PARTITO · SIMULAZIONE</span><h3>Tre strade, tutte aperte</h3><p>Puoi fare politica senza tessera: scegli una strada, cambiala quando vuoi o lascia per dopo.</p></header>${progress}<ol class="ip-roads">${view.roads.map(road => roadCard(road, work)).join('')}</ol>${more}</section>`;
}
