// The page of the regime (alternative scenarios): the form of State and who holds the power, the meters, the institutions as a table, the decision the regime asks for, the coup that matures,
// the transitions and the log. Everything shown comes from core/regime-engine.js (regimeView); the buttons only call the store.
import { ring, ringRow, ringTone } from './rings.js?v=20261207-2';
import { esc } from './charts.js?v=20261207-2';
import { modeProfile } from '../core/game-modes.js?v=20261207-2';

const tone = (item) => ringTone(item.value, { invert: item.good === 'low', good: item.good === 'low' ? 45 : 60, bad: item.good === 'low' ? 65 : 35 });
const bar = value => `<span class="rg-bar" role="img" aria-label="${Math.round(value)} su 100"><i style="width:${Math.max(0, Math.min(100, value))}%"></i></span>`;
export function renderRegimePage(state, view) {
  if (!state?.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere il regime.</p></section>';
  if (!view) return '<section class="hq-panel"><p class="quiet-copy">Questa carriera appartiene alla famiglia Classica: non ha un regime alternativo.</p></section>';
  const profile = modeProfile(state.career);
  const rings = ringRow(view.meters.map(item => ({ value: item.value, label: item.label, tone: tone(item) })), { label: 'Indicatori del regime' });
  const head = view.head ? `${esc(view.head.title)} <strong>${esc(view.head.name)}</strong>` : '';
  const ended = view.ended ? `<p class="rg-ended" role="status">Il regime è finito: ${esc(view.form)}. Gli indicatori restano consultabili, ma non cambiano più.</p>` : '';
  const decision = view.decision ? `<section class="rg-panel rg-decision" aria-labelledby="rg-dec-title"><span class="section-kicker">DECISIONE · ${view.decision.weeksLeft} SETTIMANE</span><h3 id="rg-dec-title">${esc(view.decision.title)}</h3><p>${esc(view.decision.text)}</p><p class="rg-note">Se non rispondi, lo staff sceglie per te l’opzione prudente.</p><div class="rg-options">${view.decision.options.map(option => `<button type="button" class="rg-option${option.default ? ' is-default' : ''}" data-regime-decide="${esc(option.id)}"${option.affordable ? '' : ' disabled'}><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small><em>${option.cost ? `Costo: ${option.cost} capitale politico${option.affordable ? '' : ' (non basta)'}` : 'Nessun costo'}${option.default ? ' · scelta dello staff' : ''}</em></button>`).join('')}</div></section>` : '';
  const coup = view.coup ? `<section class="rg-panel rg-coup"><span class="section-kicker">COLPO DI STATO</span><h3>${esc(view.coup.leader ?? 'Un gruppo di ufficiali')} prepara una svolta</h3><p>${esc(`Appoggi ai congiurati: ${view.coup.support}%.`)}</p>${bar(view.coup.support)}</section>` : '';
  const table = `<table class="rg-table"><caption class="visually-hidden">Istituzioni e poteri del regime</caption><thead><tr><th scope="col">Istituzione</th><th scope="col">Forza</th><th scope="col">Situazione</th></tr></thead><tbody>${view.institutions.map(item => `<tr><th scope="row">${esc(item.label)}</th><td>${bar(item.value)}<span class="rg-num">${item.value}</span></td><td>${esc(item.note)}</td></tr>`).join('')}</tbody></table>`;
  const transitions = view.transitions.length ? `<ol class="rg-timeline">${view.transitions.slice().reverse().map(item => `<li><time>${esc(item.date)}</time><span>${esc(item.why)}</span></li>`).join('')}</ol>` : '<p class="quiet-copy">Il regime non ha ancora cambiato forma.</p>';
  const log = view.log.length ? `<ul class="rg-log">${view.log.map(item => `<li data-kind="${esc(item.kind)}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun episodio per ora.</p>';
  const replay = view.lastScene ? `<button type="button" class="rg-replay" data-regime-scene>Rivedi la scena: ${esc(view.lastScene.title)}</button>` : '';
  const hints = `<details class="rg-hints"><summary>Che cosa significano gli indicatori</summary><dl>${view.meters.map(item => `<dt>${esc(item.label)}</dt><dd>${esc(item.hint)}</dd>`).join('')}</dl></details>`;
  return `<section class="rg-page" data-regime-form="${esc(state.regime?.form ?? '')}"><header class="rg-hero"><div><span class="section-kicker">${esc(profile.familyLabel.toUpperCase())} · ${esc(view.scenario ?? '')}</span><h2>${esc(view.form)}</h2><p>${head}</p></div>${replay}</header>${ended}${rings}${decision}${coup}<div class="rg-grid"><section class="rg-panel"><span class="section-kicker">POTERI E ISTITUZIONI</span>${table}</section><section class="rg-panel"><span class="section-kicker">CAMBI DI REGIME</span>${transitions}<span class="section-kicker">REGISTRO</span>${log}</section></div>${hints}</section>`;
}
