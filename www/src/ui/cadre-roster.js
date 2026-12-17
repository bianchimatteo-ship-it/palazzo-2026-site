// The shortlist of candidates for the leader of a committee (core/party-life-engine.js cadreRoster): three to five cards, each with a person, a profile and values of his own (competence, organisation,
// ambition, loyalty, discontent, rootedness, influence), strengths and weaknesses; the player compares them and chooses. There is no automatic hire any more. Loaded only when the dialog is opened.
import { esc } from './charts.js?v=20261217-10';
import { CADRE_INTERESTS } from '../data/simulation/party-life-rules.js?v=20261217-10';

const LEVEL = { comune: 'Comune', provincia: 'Provincia', regione: 'Regione' };
const BARS = [['competence', 'Competenza'], ['organization', 'Capacità organizzative'], ['ambition', 'Ambizione'], ['loyalty', 'Fedeltà'], ['grievance', 'Malcontento'], ['rootedness', 'Radicamento territoriale'], ['influence', 'Influenza']];
const BAD_HIGH = new Set(['ambition', 'grievance']);
const tone = (key, value) => BAD_HIGH.has(key) ? (value >= 65 ? 'is-warn' : value <= 30 ? 'is-good' : '') : (value >= 70 ? 'is-good' : value <= 40 ? 'is-warn' : '');
export function renderCadreRoster(roster, { replace = false, cost = '' } = {}) {
  const interest = id => CADRE_INTERESTS[id]?.label ?? CADRE_INTERESTS[id] ?? id;
  const cards = roster.candidates.map(item => `<article class="cr-card" data-cadre-candidate="${esc(item.id)}"><header><span class="cr-kind">${esc(item.label)}</span><h3>${esc(item.person.displayName)}</h3><small>${item.age} anni · ruolo preferito: ${esc(item.preferredRole)} · interesse: ${esc(String(interest(item.interest)).toLowerCase())}</small></header>
    <dl class="cr-bars">${BARS.map(([key, label]) => `<div class="${tone(key, item[key])}"><dt>${esc(label)}</dt><dd><b class="cr-bar" role="img" aria-label="${esc(`${label} ${item[key]} su 100`)}"><i style="width:${item[key]}%"></i></b><span>${item[key]}</span></dd></div>`).join('')}</dl>
    <p class="cr-pro"><b>Punti di forza</b> ${esc(item.pros)}</p><p class="cr-con"><b>Debolezze</b> ${esc(item.cons)}</p>
    <button type="button" class="primary-button" data-cadre-choose="${esc(item.id)}">${replace ? 'Scegli come successore' : 'Reclutalo'}${cost ? ` · ${esc(cost)}` : ''}</button></article>`).join('');
  const rows = BARS.map(([key, label]) => `<tr><th scope="row">${esc(label)}</th>${roster.candidates.map(item => `<td class="${tone(key, item[key])}">${item[key]}</td>`).join('')}</tr>`).join('');
  return `<div class="cr-sheet"><header><div><span class="section-kicker">${esc(LEVEL[roster.committee.level] ?? 'Comitato')} · ${esc(roster.committee.name)}</span><h2>${replace ? 'Scegli il successore' : 'Scegli il dirigente da reclutare'}</h2><p>${replace ? `Sostituisci ${esc(roster.holder?.name ?? 'il dirigente in carica')}: ` : ''}Quattro candidati, profili diversi: chi è più competente può essere anche più ambizioso o meno fedele. Confronta e scegli.</p></div><button type="button" class="ghost-button" data-cadre-cancel aria-label="Chiudi senza scegliere">×</button></header>
    <div class="cr-grid">${cards}</div>
    <details class="cr-compare"><summary>Confronta i profili</summary><div class="cr-table-wrap"><table><thead><tr><th></th>${roster.candidates.map(item => `<th scope="col">${esc(item.person.displayName.split(' ').slice(-1)[0])}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></details></div>`;
}
// Resolves with the id of the candidate chosen, or null.
export function openCadreRoster(roster, options = {}, doc = globalThis.document) {
  return new Promise(resolve => {
    doc.querySelector('.cadre-roster')?.remove();
    const root = doc.createElement('div');
    root.className = 'cadre-roster'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Candidati a dirigente');
    root.innerHTML = renderCadreRoster(roster, options);
    const finish = value => { root.remove(); doc.removeEventListener('keydown', onKey, true); resolve(value); };
    const onKey = event => { if (event.key === 'Escape') { event.stopPropagation(); finish(null); } };
    doc.addEventListener('keydown', onKey, true);
    root.addEventListener('click', event => { const t = event.target; if (t === root || t.closest('[data-cadre-cancel]')) return finish(null); const pick = t.closest('[data-cadre-choose]'); if (pick) finish(pick.dataset.cadreChoose); });
    doc.body.append(root);
    root.querySelector('[data-cadre-choose]')?.focus({ preventScroll: true });
  });
}
