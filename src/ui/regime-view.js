// The page of the regime (alternative scenarios), composed as a palace: the seal with the form of State and who holds the power, the balance of powers (legitimacy against dissent, the apparatus against the
// opposition, stability against resentment), the institutions as an organisation chart under the head, the decision the regime asks for as a dispatch, the coup that matures, the changes of regime and the log.
// Everything shown comes from core/regime-engine.js (regimeView); the buttons only call the store.
import { ringTone } from './rings.js?v=20261207-2';
import { esc } from './charts.js?v=20261207-2';
import { modeProfile } from '../core/game-modes.js?v=20261207-2';

const tone = item => ringTone(item.value, { invert: item.good === 'low', good: item.good === 'low' ? 45 : 60, bad: item.good === 'low' ? 65 : 35 });
const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const bar = value => `<span class="rg-bar" role="img" aria-label="${Math.round(value)} su 100"><i data-grow style="width:${clamp(value)}%"></i></span>`;
// The balance: the two forces pull from the centre, each towards its side; the longer arm is the one that prevails.
const DUELS = Object.freeze([['legitimacy', 'dissent'], ['loyalty', 'opposition'], ['stability', 'resentment']]);
const duel = (a, b) => `<li class="rg-duel" data-pair="${esc(a.id)}-${esc(b.id)}"><span class="rg-duel-name">${esc(a.label)}</span><div class="rg-duel-track" role="img" aria-label="${esc(a.label)} ${a.value}, ${esc(b.label)} ${b.value}"><i class="rg-arm is-left" style="width:${clamp(a.value) / 2}%"></i><i class="rg-arm is-right" style="width:${clamp(b.value) / 2}%"></i></div><span class="rg-duel-name is-right">${esc(b.label)}</span><b class="rg-duel-num">${a.value}</b><b class="rg-duel-num is-right">${b.value}</b></li>`;
export function renderRegimePage(state, view) {
  if (!state?.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere il regime.</p></section>';
  if (!view) return '<section class="hq-panel"><p class="quiet-copy">Questa carriera appartiene alla famiglia Classica: non ha un regime alternativo.</p></section>';
  const profile = modeProfile(state.career);
  const byId = Object.fromEntries(view.meters.map(item => [item.id, item]));
  const pairs = DUELS.filter(([a, b]) => byId[a] && byId[b]);
  const used = new Set(pairs.flat());
  const balance = `<section class="rg-balance"><span class="section-kicker">BILANCIA DEI POTERI</span><ul class="rg-duels">${pairs.map(([a, b]) => duel(byId[a], byId[b])).join('')}</ul>${view.meters.filter(item => !used.has(item.id)).map(item => `<p class="rg-lone" data-tone="${tone(item)}"><span>${esc(item.label)}</span>${bar(item.value)}<b>${item.value}</b></p>`).join('')}</section>`;
  const head = view.head ? `${esc(view.head.title)} <strong>${esc(view.head.name)}</strong>` : '';
  const ended = view.ended ? `<p class="rg-ended" role="status">Il regime è finito: ${esc(view.form)}. Gli indicatori restano consultabili, ma non cambiano più.</p>` : '';
  const decision = view.decision ? `<section class="cv-dispatch rg-decision" aria-labelledby="rg-dec-title"><span class="section-kicker">DECISIONE · ${view.decision.weeksLeft} SETTIMANE</span><h3 id="rg-dec-title">${esc(view.decision.title)}</h3><p>${esc(view.decision.text)}</p><p class="rg-note">Se non rispondi, lo staff sceglie per te l’opzione prudente.</p><div class="rg-options">${view.decision.options.map(option => `<button type="button" class="rg-option${option.default ? ' is-default' : ''}" data-regime-decide="${esc(option.id)}"${option.affordable ? '' : ' disabled'}><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small><em>${option.cost ? `Costo: ${option.cost} capitale politico${option.affordable ? '' : ' (non basta)'}` : 'Nessun costo'}${option.default ? ' · scelta dello staff' : ''}</em></button>`).join('')}</div></section>` : '';
  const coup = view.coup ? `<section class="rg-alert rg-coup"><span class="section-kicker">COLPO DI STATO</span><h3>${esc(view.coup.leader ?? 'Un gruppo di ufficiali')} prepara una svolta</h3><p>${esc(`Appoggi ai congiurati: ${view.coup.support}%.`)}</p>${bar(view.coup.support)}</section>` : '';
  const tiles = view.institutions.map(item => `<li class="rg-org-tile" data-tone="${ringTone(item.value)}"><strong>${esc(item.label)}</strong>${bar(item.value)}<b class="rg-org-num" data-count="${item.value}">${item.value}</b><small>${esc(item.note)}</small></li>`).join('');
  const chart = `<section class="rg-org"><span class="section-kicker">POTERI E ISTITUZIONI</span><ul class="rg-org-tree">${tiles}</ul></section>`;
  const transitions = view.transitions.length ? `<ol class="rg-timeline">${view.transitions.slice().reverse().map(item => `<li><time>${esc(item.date)}</time><span>${esc(item.why)}</span></li>`).join('')}</ol>` : '<p class="quiet-copy">Il regime non ha ancora cambiato forma.</p>';
  const log = view.log.length ? `<ul class="rg-log">${view.log.map(item => `<li data-kind="${esc(item.kind)}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun episodio per ora.</p>';
  const replay = view.lastScene ? `<button type="button" class="rg-replay" data-regime-scene>Rivedi la scena: ${esc(view.lastScene.title)}</button>` : '';
  const hints = `<details class="rg-hints"><summary>Che cosa significano gli indicatori</summary><dl>${view.meters.map(item => `<dt>${esc(item.label)}</dt><dd>${esc(item.hint)}</dd>`).join('')}</dl></details>`;
  return `<section class="rg-page" data-regime-form="${esc(state.regime?.form ?? '')}"><header class="rg-palace"><div class="rg-crest" aria-hidden="true"><b>${esc((view.head?.name ?? view.form).slice(0, 1))}</b></div><div class="rg-palace-body"><span class="section-kicker">${esc(profile.familyLabel.toUpperCase())} · ${esc(view.scenario ?? '')}</span><h2>${esc(view.form)}</h2><p>${head}</p></div>${replay}</header>${ended}${decision}${coup}<div class="rg-stage">${balance}${chart}</div><div class="rg-grid"><section class="rg-panel"><span class="section-kicker">CAMBI DI REGIME</span>${transitions}</section><section class="rg-panel"><span class="section-kicker">REGISTRO</span>${log}</section></div>${hints}</section>`;
}
