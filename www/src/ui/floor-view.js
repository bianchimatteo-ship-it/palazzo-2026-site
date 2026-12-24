// The sitting of an OPEN vote (core/lawmaking-engine.js `openVotesOf`): the assembly, the measure (title, description, content, proposer), the President who opens the vote, and the player's own ballot —
// Favorevole, Contrario or Astenuto, chosen and then confirmed. Nothing is counted before the confirmation: the window has no result to show until then. Two ways to attend, one resolution:
//   «SEGUI IN DIRETTA»  the sitting opens whole (the President's words and the ballot at once), the player votes, and the count is then followed seat by seat in the Aula (ui/aula-view.js);
//   «SIMULA VOTAZIONE»  the same sitting in short: the player votes, and the result is shown at the end.
// The window can be left at any moment before the confirmation (the vote stays open, and so does the way chosen to attend it). Loaded only when a vote is open.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const BALLOT_LABELS = Object.freeze({ favorevole: 'Favorevole', contrario: 'Contrario', astenuto: 'Astenuto' });
// Who proposes, by what the data prove (core/lawmaking-engine.js `proposerParts`): the institution, the group, the party it belongs to, the first signatory.
const PROPOSER_LABELS = Object.freeze({ institution: 'Proponente istituzionale', 'group-parlamentare': 'Gruppo parlamentare proponente', 'group-consiliare': 'Gruppo consiliare proponente', party: 'Partito di riferimento', signatory: 'Primo firmatario', proposer: 'Proponente' });
const partsOf = vote => (vote.proposerParts?.length ? vote.proposerParts : [{ role: 'proposer', value: vote.proposer }]).filter(item => item.value);
const proposerLine = vote => { const first = partsOf(vote)[0]; return `<span>${esc(PROPOSER_LABELS[first?.role] ?? PROPOSER_LABELS.proposer)}:</span> <b>${esc(first?.value ?? vote.proposer)}</b>`; };
const proposerBlock = vote => `<dl class="floor-proposers">${partsOf(vote).map(item => `<div><dt>${esc(PROPOSER_LABELS[item.role] ?? PROPOSER_LABELS.proposer)}</dt><dd>${esc(item.value)}</dd></div>`).join('')}</dl>`;
const LINE_LABELS = Object.freeze({ favorevole: 'a favore', contrario: 'contro', astenuto: 'per l’astensione' });

// The notice of an open vote, with the two ways to attend it: on Home, in the bill's card, in the act's card. It names the measure and the assembly; it never tells a result (there is none yet).
export function floorOffer(vote, { mode = null, compact = false, row = false } = {}) {
  const resume = mode ? `<small data-floor-resume>${mode === 'diretta' ? 'Avevi scelto la diretta: la seduta riprende dal tuo voto.' : 'Avevi scelto la simulazione: manca solo il tuo voto.'}</small>` : '';
  const text = compact ? '' : `<small>${esc(vote.summary)}</small>`;
  const about = `<small class="floor-meta"><span>${esc(vote.kindLabel)}</span> · ${proposerLine(vote)}</small>`;
  const lead = row ? `<details class="floor-more" data-remember="floor-${esc(vote.id)}"><summary>Di che cosa si tratta</summary>${text}${about}</details>` : `${text}${about}<small>L’Aula attende il tuo voto: Favorevole, Contrario o Astenuto. La settimana non si chiude finché non hai votato.</small>`;
  return `<section class="floor-offer${compact ? ' is-compact' : ''}${row ? ' is-row' : ''}" data-floor-offer="${esc(vote.id)}" data-floor-scope="${esc(vote.scope)}" aria-label="Votazione aperta">
    <div><span class="section-kicker"><span>Votazione aperta</span> · <span>${esc(vote.reading)}</span></span><b class="floor-where"><span>${esc(vote.assemblyName)}</span>${vote.place ? ` · <span>${esc(vote.place)}</span>` : ''}</b><strong>${esc(vote.title)}</strong>${lead}${resume}</div>
    <div class="floor-offer-actions">${vote.deferred ? '' : `<button type="button" class="primary-button floor-live" data-floor-open="${esc(vote.id)}" data-floor-mode="diretta">SEGUI IN DIRETTA</button>`}<button type="button" class="${vote.deferred ? 'primary-button floor-live' : 'secondary-button'}" data-floor-open="${esc(vote.id)}" data-floor-mode="simulata">${vote.deferred ? 'ESPRIMI IL TUO VOTO' : 'SIMULA VOTAZIONE'}</button></div>
  </section>`;
}
// All the open votes, as a band (Home): the first one in full, the others as short rows (the measure, the assembly, the two ways to vote; what it is about opens with a touch), so several votes in a week do not push the rest of Home away.
export function floorBand(votes, modeOf = () => null) {
  if (!votes.length) return '';
  return `<div class="floor-band" data-floor-band data-floor-count="${votes.length}">${votes.map((vote, index) => floorOffer(vote, { mode: modeOf(vote.id), row: index > 0 })).join('')}</div>`;
}

import { trapFocus } from './focus-trap.js?v=20261224-13';
let current = null, previousFocus = null;
// Whether the floor-vote overlay is on screen right now (app.js: the ad banner is never shown while it is).
export function isFloorOpen() { return current !== null; }
export function closeFloor() {
  if (!current) return;
  for (const id of current.timers) clearTimeout(id);
  const release = current.release;
  current.root.remove();
  current = null;
  // the page behind is reachable again and the focus returns to the control that opened the sitting (the fallback is the one saved at the opening)
  if (release) release(); else { try { previousFocus?.focus?.({ preventScroll: true }); } catch { /* the opener may be gone */ } }
}
// Escape closes the sitting except while the vote is being counted (the vote is already cast): the shared trap calls this
function onEscape() { if (current && current.root.dataset.floorPhase !== 'conteggio') { const done = current.onClose; closeFloor(); done?.(); } }

// «presentato dal governo», «dalla commissione», «da Tu…»: the article joins the preposition (a name of the data keeps its own capital).
const presentedBy = name => /^Il /.test(name) ? `dal ${name.slice(3)}` : /^La /.test(name) ? `dalla ${name.slice(3)}` : /^Governo /.test(name) ? `dal ${name}` : /^Tu\b/.test(name) ? 'da te, primo firmatario' : `da ${name}`;
const presidentLines = vote => [
  `${vote.president} apre la seduta: all’ordine del giorno la votazione di «${vote.title}».`,
  `${vote.president}: il testo è presentato ${presentedBy(vote.proposer)}.`,
  vote.confidence && vote.scope !== 'fiducia' ? `${vote.president}: sul provvedimento è posta la questione di fiducia.` : '',
  `${vote.president}: dichiaro aperta la votazione. Ciascuno esprima il proprio voto.`
].filter(Boolean);

function resultHtml(vote, out) {
  const result = out.result;
  if (out.deferred) return `<p class="floor-outcome is-wait" data-floor-outcome="registrato">Il tuo voto è registrato: ${esc(BALLOT_LABELS[out.choice])}.</p><p>La chiama nominale si tiene alla chiusura della settimana: l’esito arriva con il riepilogo.</p>`;
  if (!result) return `<p class="floor-outcome is-wait" data-floor-outcome="ritirato">La votazione non si è tenuta: il testo è stato ritirato prima del voto.</p>`;
  if (result.valid === false) return `<p class="floor-outcome is-wait" data-floor-outcome="rinviata">Manca il numero legale: la seduta è rinviata in seconda convocazione.</p><p>Il tuo voto (${esc(BALLOT_LABELS[out.choice])}) è stato espresso; alla nuova seduta l’aula tornerà a votare.</p>`;
  const cell = (key, label, value, cls) => `<div class="aula-count ${cls}"><small>${label}</small><strong data-floor-count="${key}">${Number(value ?? 0)}</strong></div>`;
  const absent = Number(result.absent ?? 0);
  const voted = Number(result.yes ?? 0) + Number(result.against ?? 0) + Number(result.abstain ?? 0);
  return `<p class="floor-outcome ${result.passed ? 'is-yes' : 'is-no'}" data-floor-outcome="${result.passed ? 'approvato' : 'respinto'}">${result.passed ? 'APPROVATO' : 'RESPINTO'}</p>
    <div class="aula-board floor-board">${cell('yes', 'Favorevoli', result.yes, 'is-yes')}${cell('against', 'Contrari', result.against, 'is-no')}${cell('abstain', 'Astenuti', result.abstain, 'is-abs')}${cell('absent', 'Assenti', absent, 'is-absent')}${cell('voted', 'Hanno votato', voted, 'is-voted')}${cell('total', 'Seggi', result.total, 'is-total')}</div>
    <p class="floor-mine" data-floor-mine="${esc(out.choice)}"><span>Il tuo voto:</span> <b>${esc(BALLOT_LABELS[out.choice])}</b>${result.decisive ? ' <span>— decisivo.</span>' : ''} ${result.needed ? `<span>Voti favorevoli necessari: ${Number(result.needed)}.</span>` : ''}</p>`;
}

// Opens the sitting. `cast(choice)` counts the vote in the game (the store) and returns what the store returns; `aulaOf(out)` gives the Aula of the vote just counted (null when the assembly has no
// hemicycle to show: a committee, an act withdrawn); `play(aula)` follows the count live, seat by seat; `review(aula)` opens it on the result.
export function openFloor(vote, { mode = 'simulata', motion = 'full', cast, aulaOf = () => null, play = null, review = null, onClose = null } = {}) {
  if (!vote || typeof cast !== 'function') return false;
  closeFloor();
  previousFocus = document.activeElement;
  const live = mode === 'diretta' && !vote.deferred;
  const root = document.createElement('div');
  root.className = 'aula-overlay floor-overlay';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'floor-title');
  root.dataset.floorId = vote.id; root.dataset.floorMode = live ? 'diretta' : 'simulata'; root.dataset.floorPhase = 'seduta'; root.dataset.floorAssembly = vote.assembly;
  const content = vote.content.length ? `<dl class="floor-content">${vote.content.map(item => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`).join('')}</dl>` : '';
  const choices = Object.entries(BALLOT_LABELS).map(([id, label]) => `<button type="button" class="floor-choice is-${id}" data-floor-choice="${id}" aria-pressed="false">${label}</button>`).join('');
  root.innerHTML = `<div class="aula-window floor-window"><header><div><span class="section-kicker"><span>${live ? 'In diretta' : vote.deferred ? 'Voto di fiducia' : 'Votazione simulata'}</span> · <span>${esc(vote.reading)}</span></span><p class="floor-assembly" data-floor-assembly-name>${esc(vote.assemblyName)}</p><small>${esc(vote.hall)}${vote.place ? ` · ${esc(vote.place)}` : ''}</small></div><button type="button" class="ghost-button" data-floor-close>Chiudi</button></header>
    <section class="floor-text"><span class="floor-kind">${esc(vote.kindLabel)}</span><h2 id="floor-title">${esc(vote.title)}</h2><p class="floor-summary">${esc(vote.summary)}</p>${content}${proposerBlock(vote)}</section>
    <ol class="aula-said floor-said" aria-live="polite"></ol>
    <section class="floor-ballot" data-floor-ballot hidden><h3>IL TUO VOTO</h3><p>Voti di persona: scegli e conferma. L’astensione è un voto espresso, non un’assenza.</p><div class="floor-choices" role="group" aria-label="Il tuo voto">${choices}</div><p class="floor-hint" data-floor-hint>Il tuo gruppo è orientato a votare ${esc(LINE_LABELS[vote.line] ?? vote.line)}: la scelta resta tua.</p><div class="floor-confirm"><button type="button" class="primary-button cta-hero" data-floor-confirm disabled>CONFERMA IL VOTO</button><small data-floor-picked>Nessun voto scelto.</small></div></section>
    <section class="floor-result" data-floor-result hidden></section></div>`;
  document.body.appendChild(root);
  current = { root, timers: [], onClose };
  current.release = trapFocus(root, { onEscape });   // Tab stays in the window, the page behind is inert; the ballot takes the focus below when it opens
  const said = root.querySelector('.floor-said'), ballot = root.querySelector('[data-floor-ballot]'), confirm = root.querySelector('[data-floor-confirm]'), picked = root.querySelector('[data-floor-picked]');
  const lines = presidentLines(vote);
  const openBallot = () => { ballot.hidden = false; root.dataset.floorPhase = 'voto'; if (vote.intention) pick(vote.intention, true); (root.querySelector('.floor-choice[aria-pressed="true"]') ?? root.querySelector('.floor-choice'))?.focus?.({ preventScroll: true }); };
  const say = index => { const li = document.createElement('li'); li.textContent = lines[index]; said.appendChild(li); };
  let choice = null;
  function pick(id, quiet = false) {
    if (!BALLOT_LABELS[id] || root.dataset.floorPhase !== 'voto') return;
    choice = id;
    root.querySelectorAll('[data-floor-choice]').forEach(button => { const on = button.dataset.floorChoice === id; button.setAttribute('aria-pressed', String(on)); button.classList.toggle('is-picked', on); });
    confirm.disabled = false;
    picked.textContent = quiet ? `La tua intenzione di voto: ${BALLOT_LABELS[id]}. Confermala o cambiala.` : `Hai scelto: ${BALLOT_LABELS[id]}. Puoi cambiare finché non confermi.`;
    root.dataset.floorPicked = id;
  }
  // The sitting opens whole: the three words of the President are all there at once and the ballot is ready — choose and confirm without waiting. What is followed seat by seat is the count that comes after.
  lines.forEach((_, index) => say(index)); openBallot();
  root.addEventListener('click', event => {
    if (event.target.closest('[data-floor-close]') || (event.target === root && root.dataset.floorPhase !== 'conteggio')) { const done = current?.onClose; closeFloor(); done?.(); return; }
    const option = event.target.closest('[data-floor-choice]');
    if (option) { pick(option.dataset.floorChoice); return; }
    if (event.target.closest('[data-floor-confirm]') && choice && root.dataset.floorPhase === 'voto') {
      // One confirmation, one count: the buttons are spent at once, so a second tap cannot vote again.
      root.dataset.floorPhase = 'conteggio';
      confirm.disabled = true; root.querySelectorAll('[data-floor-choice]').forEach(button => { button.disabled = true; });
      let out;
      try { out = cast(choice); } catch (error) { root.dataset.floorPhase = 'voto'; confirm.disabled = false; root.querySelectorAll('[data-floor-choice]').forEach(button => { button.disabled = false; }); picked.textContent = error.message; return; }
      const li = document.createElement('li'); li.className = 'is-result'; li.textContent = `Hai votato: ${BALLOT_LABELS[choice]}.`; said.appendChild(li);
      root.dataset.floorCast = choice;
      let aula = null;
      try { aula = out?.result && out.result.valid !== false && !out.deferred ? aulaOf(out) : null; } catch { aula = null; }
      // Live: the count is followed in the Aula, seat by seat (the result comes out there, at the end). Simulated, or with no hemicycle to show: the result here.
      if (live && aula && play) { const done = current?.onClose; current.onClose = null; closeFloor(); play(aula, done); return; }
      ballot.hidden = true;
      const box = root.querySelector('[data-floor-result]');
      box.innerHTML = `${resultHtml(vote, out)}<div class="floor-result-actions">${aula && review ? '<button type="button" class="secondary-button" data-floor-review>Rivedi il voto in Aula</button>' : ''}<button type="button" class="primary-button" data-floor-close>Chiudi</button></div>`;
      box.hidden = false;
      root.dataset.floorPhase = 'esito';
      current.out = out; current.aula = aula;
      box.querySelector('[data-floor-close]')?.focus?.({ preventScroll: true });
      return;
    }
    if (event.target.closest('[data-floor-review]') && current?.aula && review) { const aula = current.aula, done = current.onClose; current.onClose = null; closeFloor(); review(aula, done); }
  });
  return true;
}
