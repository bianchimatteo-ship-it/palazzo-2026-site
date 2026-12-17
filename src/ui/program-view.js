// The programme and the promises (program-engine.js): what the party proposes, what the player promised, how credible it is, how each promise is going against what the game really did,
// the commitments of the coalition, and what the rivals promise. Every button here calls the store (makePromise, modifyPromise, withdrawPromise, announcePromise): nothing is decorative.
import { AMBITIONS, COMMITMENT_KINDS, PROMISE_SCOPES, PROMISE_SETTLED, PROMISE_STATES, promiseLine } from '../core/program-engine.js?v=20261217-10';
import { AREA_BY_ID, INSTRUMENT_KINDS, POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261217-10';
import { badge, bar, card, empty, esc, kpi, num } from './sections-kit.js?v=20261217-10';
import { glyph, inkOn } from './visuals.js?v=20261217-10';
import { partyIdentity } from './party-identity.js?v=20261217-10';
import { allianceOf } from '../core/world-engine.js?v=20261217-10';
import { PLEDGE_KINDS, PRIORITIES, REVISION_REASONS } from '../core/program-engine.js?v=20261217-10';
import { FINANCING, TERRITORIES, DEADLINES } from '../core/program-proposals.js?v=20261217-10';
import { guidedFields } from './program-guide.js?v=20261217-10';

const TONE = { neutral: 'neutral', info: 'info', good: 'good', warning: 'warning', bad: 'bad' };
const stateChip = status => { const spec = PROMISE_STATES[status] ?? PROMISE_STATES['non-avviata']; return badge(spec.label, TONE[spec.tone] ?? 'neutral'); };
const options = (entries, selected = '') => entries.map(([id, label]) => `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');
const AREA_OPTIONS = POLICY_AREAS.map(area => [area.id, area.label]);
const INSTRUMENT_OPTIONS = Object.entries(INSTRUMENT_KINDS).map(([id, kind]) => [id, kind.label]);
const AMBITION_OPTIONS = Object.entries(AMBITIONS).map(([id, spec]) => [id, spec.label]);

function credibilityCard(view) {
  const quality = view.credibility;
  const tone = quality.score >= 65 ? 'good' : quality.score >= 45 ? 'warning' : 'bad';
  const notes = quality.notes.length ? `<ul class="program-notes">${quality.notes.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : '<p class="sx-note">Il programma è sostenibile: poche promesse, coperte dal bilancio e coerenti fra loro.</p>';
  return card({ kicker: 'CREDIBILITÀ', title: 'Quanto vale la tua parola', tone, body: `<div class="sx-kpis">
    ${kpi({ label: 'Credibilità', value: `${quality.score}/100`, ring: true, bar: quality.score, tone })}
    ${kpi({ label: 'Promesse aperte', value: String(quality.live), note: `un mandato ne regge ${4}` })}
    ${kpi({ label: 'Mantenute · non mantenute', value: `${num(quality.kept, 0)} · ${quality.broken}` })}
    ${kpi({ label: 'Costo delle aperte', value: `${num(quality.cost, 1)} mld`, note: `margine di bilancio ~${num(quality.room, 0)} mld` })}
  </div>${notes}<p class="sx-note">La credibilità vale in campagna (quanto pesa un annuncio) e dopo il voto (come ti giudicano elettori, giornali, alleati).</p>` });
}

function partyCard(view, premier) {
  const areas = view.partyAreas;
  const body = areas.length ? `<ul class="program-party">${areas.map(id => {
    const spec = AREA_BY_ID[id];
    const taken = view.promises.some(item => !PROMISE_SETTLED.includes(item.status) && item.area === id && item.scope === 'partito');
    return `<li><strong>${glyph(spec?.icon ?? 'target', 16)} ${esc(spec?.label ?? id)}</strong><small>${esc(spec?.national ?? '')}</small>${taken ? badge('Già promessa', 'good') : `<button type="button" class="ghost-button" data-promise-adopt="${esc(id)}">Fai tua questa proposta</button>`}</li>`;
  }).join('')}</ul><p class="sx-note">Sono le priorità fissate dal partito (Partito › Programma). Le proposte del partito e i tuoi impegni personali restano distinti: chi giudica è diverso.</p>`
    : '<p class="sx-empty">Il partito non ha ancora fissato un programma. Se sei segretario puoi farlo da Partito › Programma; altrimenti prendi impegni personali.</p>';
  void premier;
  return card({ kicker: 'IL PARTITO', title: 'Le proposte del partito', body });
}

// What the role can promise (program-engine.js: promiseFeasibility): the commitment is chosen among the ones the role can honour, and the page says why the others are not offered.
function commitmentField(view) {
  const f = view.feasibility;
  if (!f || f.unknown) return '';
  const choices = f.available.map(id => [id, COMMITMENT_KINDS[id].label]);
  const tone = f.difficulty >= 3 ? 'danger' : f.difficulty >= 2 ? 'warn' : 'ok';
  return `<label>Che impegno prendi<select name="commitment">${options(choices, f.default)}</select></label>
    <p class="sx-note program-feasibility is-${tone}" data-promise-feasibility><strong>${esc(f.label)}.</strong> ${esc(f.detail)}${f.available.length < 3 ? ' Non vengono offerti gli impegni che il tuo ruolo non può mantenere.' : ''}</p>`;
}
function makeForm(view, { premier, hasAccord }) {
  const scopes = Object.entries(PROMISE_SCOPES).filter(([id]) => id !== 'governo' || premier).filter(([id]) => id !== 'coalizione' || hasAccord || premier);
  return card({ kicker: 'NUOVA PROMESSA', title: 'Prendi un impegno', body: `<form class="program-form" data-promise-form>
    <label>Area politica<select name="area">${options(AREA_OPTIONS, 'sanita')}</select></label>
    <label>In nome di chi<select name="scope">${options(scopes.map(([id, spec]) => [id, spec.label]), 'candidato')}</select></label>
    <label>Con quale strumento<select name="instrument">${options(INSTRUMENT_OPTIONS, 'investimento')}</select></label>
    <label>Quanto ambiziosa<select name="ambition">${options(AMBITION_OPTIONS, 'media')}</select></label>
    <label>Che cosa prometti<select name="pledge">${options([['', 'Secondo lo strumento (consigliato)'], ...Object.entries(PLEDGE_KINDS).map(([id, spec]) => [id, spec.label])], '')}</select></label>
    <p class="sx-note">${Object.values(PLEDGE_KINDS).map(spec => `<b>${esc(spec.label)}</b><span aria-hidden="true">: </span><span>${esc(spec.detail)}</span>`).join(' ')}</p>
    ${commitmentField(view)}
    <button type="submit" class="primary-button">${glyph('target', 16)} Registra la promessa</button>
  </form>
  <p class="sx-note">Ogni promessa indica il problema, l’intervento, l’obiettivo, il costo stimato e la scadenza. Più sono ambiziose e numerose, meno sono credibili; dopo il voto vengono verificate sulle leggi davvero approvate e sugli indicatori del territorio.</p>` });
}

// The allies of the player's party in the accord (with the tie): who a promise can be negotiated with.
function alliesOf(state) {
  const world = state.world, own = world?.playerPartyId;
  const alliance = own ? allianceOf(world, own) : null;
  return (alliance?.partyIds ?? []).filter(id => id !== own).map(id => ({ id, label: world.parties.find(item => item.id === id)?.label ?? id }));
}
// The agenda of one promise: what is asked, by when, why it does not move and what to do next, with the button that opens the screen where it is done.
function agendaBlock(promise, agenda) {
  if (!agenda) return '';
  const area = AREA_BY_ID[promise.area]?.label ?? promise.area, instrument = INSTRUMENT_KINDS[promise.instrument]?.label ?? promise.instrument;
  const when = agenda.late > 0 ? `<b class="is-late">In ritardo di ${agenda.late} ${agenda.late === 1 ? 'settimana' : 'settimane'}</b>` : `<b>${Math.max(0, agenda.weeksLeft)} ${agenda.weeksLeft === 1 ? 'settimana' : 'settimane'} alla scadenza</b>`;
  return `<div class="program-agenda" data-promise-agenda="${esc(promise.id)}"><dl>
    <div><dt>Area e strumento</dt><dd>${esc(area)} · ${esc(instrument)}</dd></div><div><dt>Avanzamento</dt><dd>${num(promise.progress ?? 0, 0)}% · ${when}</dd></div>
    ${agenda.blocked ? `<div><dt>Perché è ferma</dt><dd>${esc(agenda.blocked)}</dd></div>` : ''}
    <div><dt>Prossima azione</dt><dd>${esc(agenda.next.text)}</dd></div></dl>
    <button type="button" class="secondary-button" data-ask-open="${esc(agenda.next.nav)}"${agenda.next.tab ? ` data-ask-tab="${esc(agenda.next.tab)}"` : ''}>Apri la schermata utile</button></div>`;
}
// The path of a promise, stage by stage, and what the percentage stands for: what is done, what is missing, why the verdict is (or is not yet) there.
function stagesBlock(promise, settled) {
  const stages = promise.stages ?? [];
  if (!stages.length) return '';
  const missing = stages.filter(stage => !stage.done);
  return `<div class="pp-stages" data-promise-stages="${esc(promise.id)}"><ol class="pp-steps">${stages.map(stage => `<li class="${stage.done ? 'is-done' : ''}"><span aria-hidden="true">${stage.done ? '✓' : '○'}</span> ${esc(stage.label)}</li>`).join('')}</ol>
    <p class="pp-verdict"><b>Che cosa indica la percentuale</b> ${esc(promise.meaning ?? '')}${!settled && missing.length ? ` <b>Manca</b> ${esc(missing.map(stage => stage.label.toLowerCase()).join(', '))}.` : ''}</p>
    <p class="pp-verdict"><b>Verdetto</b> ${esc(promise.verdict ?? 'Non ancora valutata.')}</p></div>`;
}
function promiseCard(promise, { campaign, allies = [], agenda = null }) {
  const settled = PROMISE_SETTLED.includes(promise.status);
  const weeksLeft = promise.dueWeek - (promise.currentWeek ?? promise.dueWeek);
  const scope = PROMISE_SCOPES[promise.scope]?.label ?? promise.scope;
  const commitment = promise.commitment && COMMITMENT_KINDS[promise.commitment] ? ` · ${COMMITMENT_KINDS[promise.commitment].label}` : '';
  const history = (promise.history ?? []).slice(-3).map(item => `<li>${esc(item.text)}</li>`).join('');
  const announced = (promise.announced ?? []).length;
  const actions = settled ? '' : `<div class="program-actions">
      ${campaign ? `<button type="button" class="primary-button" data-promise-announce="${esc(promise.id)}"${announced && promise.announced.some(item => item.campaignId === campaign.id) ? ' disabled' : ''}>${glyph('megaphone', 16)} Presenta agli elettori</button>` : ''}
      <details class="program-modify"><summary class="ghost-button">Modifica</summary>
        <form data-promise-modify-form data-promise-id="${esc(promise.id)}"><label>Ambizione<select name="ambition">${options(AMBITION_OPTIONS, promise.ambition)}</select></label>
        <label>Strumento<select name="instrument">${options(INSTRUMENT_OPTIONS, promise.instrument)}</select></label>
        <label>Tempo in più (settimane)<select name="extraWeeks">${options([['0', 'Nessuno'], ['8', '8'], ['16', '16'], ['26', '26']], '0')}</select></label>
        <label>Motivo della revisione<select name="reason">${options(Object.entries(REVISION_REASONS).map(([id, spec]) => [id, spec.label]), 'nessuno')}</select></label>
        <button type="submit" class="ghost-button">Registra la modifica</button><small>Cambiare la parola data costa reputazione, e ne resta traccia.</small></form></details>
      <label class="program-priority-pick">Priorità<select data-promise-priority="${esc(promise.id)}" aria-label="Priorità della promessa">${options(Object.entries(PRIORITIES).map(([id, spec]) => [id, spec.label]), promise.priority ?? 'media')}</select></label>
      ${allies.length ? `<form data-promise-negotiate-form data-promise-id="${esc(promise.id)}" class="program-negotiate"><label>Trattativa con un alleato<select name="ally">${options(allies.filter(ally => !(promise.backedBy ?? []).some(item => item.id === ally.id)).map(ally => [ally.id, ally.label]))}</select></label><button type="submit" class="ghost-button"${(promise.backedBy ?? []).length >= 2 ? ' disabled' : ''}>Chiedi sostegno (1 capitale)</button></form>` : ''}
      <button type="button" class="ghost-button" data-promise-withdraw="${esc(promise.id)}">Ritira</button></div>`;
  const now = promise.currentWeek ?? promise.dueWeek, span = Math.max(1, promise.dueWeek - promise.madeWeek);
  const elapsed = Math.max(0, Math.min(100, Math.round((now - promise.madeWeek) / span * 100)));
  const late = Math.max(0, now - promise.dueWeek);
  const timeLabel = settled ? (promise.outcome ? `Esito: ${promise.outcome}` : 'Chiusa') : late > 0 ? `In ritardo di ${late} ${late === 1 ? 'settimana' : 'settimane'}` : `${Math.max(0, weeksLeft)} ${weeksLeft === 1 ? 'settimana' : 'settimane'} alla scadenza`;
  const timeTone = settled ? 'good' : late > 0 ? 'bad' : elapsed >= 75 ? 'warning' : 'good';
  const progressTone = promise.status === 'non-mantenuta' ? 'bad' : promise.status === 'ritardata' ? 'warning' : 'good';
  const where = promise.region ? promise.region : 'Tutto il Paese';
  const who = `${scope}${commitment}`;
  const evidenceOk = settled ? promise.status === 'mantenuta' || promise.status === 'parzialmente-mantenuta' : Boolean(promise.progress);
  return `<article class="program-promise pp-card status-${esc(promise.status)}">
    <header class="pp-head"><div><span class="pp-kicker">${esc(who)}</span><strong>${esc(promise.label)}</strong><small>${esc(AMBITIONS[promise.ambition]?.label ?? '')} · ${esc(PRIORITIES[promise.priority]?.label ?? PRIORITIES.media.label)}</small></div>${stateChip(promise.status)}</header>
    <div class="pp-grid">
      <section class="pp-block"><h4>Che cosa hai promesso</h4><p>${esc(promise.intervention)}</p>${promise.problem ? `<small><b>Problema</b> ${esc(promise.problem)}</small>` : ''}</section>
      <section class="pp-block"><h4>A chi e dove</h4><p>${esc(where)}</p><small>${esc(PROMISE_SCOPES[promise.scope]?.detail ?? '')}</small></section>
      <section class="pp-block"><h4>Risultato atteso</h4><p>${esc(promise.objective)}</p><small><span>Costo stimato ~${num(promise.cost, 1)} mld</span>${(promise.backedBy ?? []).length ? ` · <span>Sostenuta da</span> ${esc(promise.backedBy.map(item => item.label).join(', '))}` : ''}${announced ? ' · <span>Presentata in campagna</span>' : ''}</small></section>
    </div>
    <div class="pp-meters">
      <div class="pp-meter"><span><b>Avanzamento effettivo</b><em>${num(promise.progress ?? 0, 0)}%</em></span>${bar(promise.progress ?? 0, progressTone)}</div>
      <div class="pp-meter"><span><b>Tempo</b><em class="is-${timeTone}">${esc(timeLabel)}</em></span>${bar(settled ? 100 : elapsed, timeTone === 'good' ? 'good' : timeTone)}</div>
    </div>
    ${stagesBlock(promise, settled)}
    <p class="pp-evidence ${evidenceOk ? 'is-ok' : ''}"><b>Evidenza</b> ${esc(promise.evidence ?? 'Nessun atto collegato.')}</p>
    ${!settled && promise.impediments?.length ? `<div class="pp-obstacles"><b>Ostacoli</b><ul class="program-impediments">${promise.impediments.map(line => `<li>${esc(line)}</li>`).join('')}</ul></div>` : '<p class="pp-obstacles is-none"><b>Ostacoli</b> nessuno al momento.</p>'}
    ${agendaBlock(promise, agenda)}
    ${history ? `<details class="program-history"><summary>Storia</summary><ul>${history}</ul></details>` : ''}${actions}</article>`;
}


// ---------- the programme editor: proposals (core/program-proposals.js) ----------
const COVERAGE = { solida: ['Coperta', 'good'], fragile: ['Copertura fragile', 'warning'], scoperta: ['Senza copertura', 'bad'] };
function proposalFields(view, values = {}) { return guidedFields(view, values); }
function proposalCard(view, item, index, count) {
  const [coverLabel, coverTone] = COVERAGE[item.assessment.level] ?? COVERAGE.fragile;
  const spec = AREA_BY_ID[item.area];
  const linked = item.linked ? `<p class="program-link"><b>Promessa collegata</b> ${esc(item.linked.intervention)} ${stateChip(item.linked.status)}</p>` : '';
  const linkForm = item.linked
    ? `<form data-proposal-link-form data-proposal-id="${esc(item.id)}"><input type="hidden" name="promise" value=""><button type="submit" class="ghost-button">Scollega la promessa</button></form>`
    : item.linkable.length ? `<form data-proposal-link-form data-proposal-id="${esc(item.id)}" class="program-link-form"><label>Collega a una tua promessa<select name="promise">${options(item.linkable.map(promise => [promise.id, `${promise.label}: ${promise.intervention}`]))}</select></label><button type="submit" class="ghost-button">Collega</button></form>` : '<small class="program-link-none">Nessuna tua promessa aperta in quest’area da collegare: la proposta resta una pagina del programma.</small>';
  // Closed by default: the preview is the title, the area and the state; opened, the card shows problem, objective, measures, cost and financing, deadline, territory, state and the links to promises and bills.
  const place = `${esc(TERRITORIES[item.territory] ?? '')}${item.municipality || item.region ? ` (${esc([item.municipality, item.region].filter(Boolean).join(', '))})` : ''}`;
  return `<details class="program-proposal state-${esc(item.status)}" data-proposal="${esc(item.id)}"><summary class="program-proposal-head"><span class="program-priority" aria-label="Priorità ${item.priority}">${item.priority}</span><span class="program-proposal-title"><strong>${esc(item.title)}</strong><small>${glyph(spec?.icon ?? 'target', 14)} ${esc(spec?.label ?? item.area)} · ${esc(item.status === 'pubblicata' ? 'Pubblicata' : 'Bozza')}</small></span><span class="program-badges">${badge(item.status === 'pubblicata' ? 'Pubblicata' : 'Bozza', item.status === 'pubblicata' ? 'info' : 'neutral')}${badge(coverLabel, coverTone)}</span></summary>
    <div class="program-proposal-body"><p class="program-where"><b>Territorio</b> ${place}</p>
    ${item.problem ? `<p class="program-problem"><b>Problema</b> ${esc(item.problem)}</p>` : ''}<p><b>Obiettivo</b> ${esc(item.objective)}</p>
    <ul class="program-measure-list">${item.measures.map(measure => `<li><b>${esc(INSTRUMENT_KINDS[measure.instrument]?.label ?? measure.instrument)}</b> ${esc(measure.text)}</li>`).join('')}</ul>
    <div class="program-meta"><span>Costo ~${num(item.cost, 1)} mld</span><span>${esc(FINANCING[item.financing]?.label ?? item.financing)}</span><span>${esc(DEADLINES[item.deadlineWeeks] ?? '')}</span>${item.indicator !== null ? `<span>Indicatore dell’area: ${num(item.indicator, 0)}/100</span>` : ''}</div>
    <ul class="program-notes">${item.assessment.notes.map(line => `<li>${esc(line)}</li>`).join('')}</ul>${linked}
    <div class="program-actions">
      <button type="button" class="ghost-button" data-proposal-move="${esc(item.id)}" data-dir="-1" aria-label="Sposta in alto"${index === 0 ? ' disabled' : ''}>↑</button><button type="button" class="ghost-button" data-proposal-move="${esc(item.id)}" data-dir="1" aria-label="Sposta in basso"${index === count - 1 ? ' disabled' : ''}>↓</button>
      <button type="button" class="${item.status === 'bozza' ? 'primary-button' : 'ghost-button'}" data-proposal-state="${esc(item.id)}" data-state="${item.status === 'bozza' ? 'pubblicata' : 'bozza'}">${item.status === 'bozza' ? 'Pubblica nel programma' : 'Riporta in bozza'}</button>
      <details class="program-modify"><summary class="ghost-button">Modifica</summary><form data-proposal-edit-form data-proposal-id="${esc(item.id)}">${proposalFields(view, item)}<button type="submit" class="primary-button">Salva le modifiche</button></form></details>
      ${item.status === 'pubblicata' && !item.billId ? `<button type="button" class="ghost-button" data-proposal-bill="${esc(item.id)}" title="Un disegno di legge vero: commissione, emendamenti, voti. Non diventa legge da solo e non è una promessa.">Presenta come disegno di legge</button>` : item.billId ? '<small class="program-link-none">Presentata come disegno di legge</small>' : ''}
      <button type="button" class="ghost-button" data-proposal-delete="${esc(item.id)}">Elimina</button></div>
    ${linkForm}</div></details>`;
}
function editorCard(view) {
  const info = view.proposals;
  if (!info) return '';
  const list = info.list;
  // 1. the section to write a new proposal (compact: a fold, closed when there are proposals — it closes by itself after one is added); 2. the saved proposals below, each a card closed by default.
  const form = `<details class="program-new" data-program-new${list.length ? '' : ' open'}><summary class="program-new-summary"><span class="section-kicker">SCRIVI UNA NUOVA PROPOSTA</span><small>${list.length}/${info.limit} nel programma</small></summary>
      <form class="program-form" data-proposal-form>${proposalFields(view)}<button type="submit" class="primary-button">${glyph('target', 16)} Aggiungi al programma</button></form></details>`;
  const saved = list.length ? `<h3 class="program-saved-title">Le tue proposte (${list.length})</h3><div class="program-list" data-program-saved>${list.map((item, index) => proposalCard(view, item, index, list.length)).join('')}</div>` : '<p class="sx-empty">Il programma è vuoto: scrivi la prima proposta qui sopra. Una proposta è una pagina del programma, non ancora una promessa.</p>';
  const body = `${form}${saved}
    <p class="sx-note">Le proposte pubblicate danno credibilità se la copertura regge e la tolgono se non c’è: gli avversari la attaccano nei dibattiti e la proposta entra nei comizi. Le bozze non contano. Una proposta si collega a una promessa solo se ce n’è una tua nella stessa area: la promessa resta separata e la verifica il gioco.</p>`;
  return card({ kicker: 'PROGRAMMA', title: 'L’editor del programma', body });
}
// The sheet the voters read is dressed in the main colour of the party (one colour only: the same the maps and the charts use) with the ink that reads on it, decided by the contrast.
function previewPaint(state) {
  const force = state.world?.parties?.find(item => item.isPlayer) ?? null;
  const party = state.game?.party ? { id: state.game.party.partyId, color: state.game.party.color ?? null } : null;
  const identity = partyIdentity({ party, force });
  const base = identity.colors?.primary ?? identity.accent;
  if (!/^#[\da-f]{6}$/i.test(base ?? '')) return '';
  const ink = inkOn(base);
  return ` style="--pp-bg:${base};--pp-ink:${ink};--pp-line:${ink === '#ffffff' ? 'rgba(255,255,255,.7)' : 'rgba(22,26,31,.6)'}"`;
}
function previewCard(view, state) {
  const preview = view.proposals?.preview;
  if (!preview) return '';
  const body = preview.items.length
    ? `<div class="program-preview" role="document"${previewPaint(state)}><header><strong>${esc(preview.party)}</strong><span>${esc(preview.player)}</span></header><ol>${preview.items.map(item => `<li><h4>${esc(item.title)}</h4><p class="program-preview-area">${esc(item.area)} · ${esc(item.territory)}</p>${item.problem ? `<p><b>Il problema.</b> ${esc(item.problem)}</p>` : ''}<p><b>L’obiettivo.</b> ${esc(item.objective)}</p><ul>${item.measures.map(measure => `<li>${esc(measure.text)}</li>`).join('')}</ul><p class="program-preview-cost">Costo stimato ${num(item.cost, 1)} miliardi · ${esc(item.financing)} · ${esc(item.deadline)}</p></li>`).join('')}</ol><footer>Costo complessivo del programma: ${num(preview.total, 1)} miliardi.</footer></div>${preview.drafts ? `<p class="sx-note">${preview.drafts} ${preview.drafts === 1 ? 'bozza non è inclusa' : 'bozze non sono incluse'} in questa anteprima.</p>` : ''}`
    : '<p class="sx-empty">Nessuna proposta pubblicata: gli elettori, per ora, non vedono un programma. Pubblica almeno una proposta.</p>';
  return card({ kicker: 'ANTEPRIMA', title: 'Come lo leggono gli elettori', body });
}

function accordCard(view) {
  if (!view.accord.length) return '';
  return card({ kicker: 'COALIZIONE', title: 'Gli impegni dell’accordo di governo', body: `<ul class="program-accord">${view.accord.map(item => `<li><strong>${esc(item.label)}</strong><span>${esc(item.objective)}</span>${stateChip(item.status)}</li>`).join('')}</ul><p class="sx-note">Li giudica l’accordo di governo (Parlamento › Governo): qui sono accanto alle tue promesse, senza essere contati due volte.</p>` });
}

function rivalsCard(view) {
  if (!view.campaign) return '';
  const mine = new Set(view.promises.filter(item => !PROMISE_SETTLED.includes(item.status)).map(item => item.area));
  const rows = view.campaign.rivals.map(rival => `<li><strong>${esc(rival.label)}</strong><span>${rival.areas.length ? rival.areas.map(id => `${esc(AREA_BY_ID[id]?.label ?? id)}${mine.has(id) ? ' <span class="program-star">★</span>' : ''}`).join(' · ') : 'Nessun programma noto'}</span></li>`).join('');
  return card({ kicker: 'AVVERSARI', title: 'Cosa promettono gli altri', body: `<ul class="program-rivals">${rows || '<li>Nessun avversario in campo.</li>'}</ul><p class="sx-note">★ = stesso tema di una tua promessa aperta: lo scontro in campagna e nei dibattiti passa da lì.</p>` });
}

function knownRivalsCard(view) {
  const known = view.known ?? [];
  if (!known.length) return '';
  const chips = (ids, tone = '') => ids.slice(0, 5).map(id => `<span class="dp-chip ${tone}">${esc(AREA_BY_ID[id]?.label ?? id)}</span>`).join('');
  const rows = known.slice(0, 6).map(item => `<li><strong>${esc(item.label)}</strong><span>${esc(item.personality ?? '')}${item.life?.moves ? ` · ${item.life.moves} ${item.life.moves === 1 ? 'mossa' : 'mosse'} risposte` : ''}</span>${badge(item.mood.hostility > item.mood.warmth ? 'Ostile' : item.mood.warmth > item.mood.hostility ? 'Cordiale' : 'Neutrale', item.mood.hostility > item.mood.warmth ? 'bad' : item.mood.warmth > item.mood.hostility ? 'good' : 'neutral')}
    ${item.areas?.length ? `<p class="program-compare"><b>Temi del suo programma</b> ${chips(item.areas)}</p>${item.shared.length ? `<p class="program-compare"><b>Gli stessi tuoi</b> ${chips(item.shared, 'is-shared')}</p>` : ''}${item.onlyMine.length ? `<p class="program-compare"><b>Solo tuoi</b> ${chips(item.onlyMine)}</p>` : ''}` : '<p class="program-compare">Programma non noto.</p>'}</li>`).join('');
  return card({ kicker: 'RIVALI CHE CONOSCI', title: 'Chi ti ricorda', body: `<ul class="program-rivals">${rows}</ul><p class="sx-note">Gli avversari delle campagne passate non spariscono: agiscono secondo il loro carattere e ricordano come hai risposto (le loro mosse arrivano in agenda).</p>` });
}

export function renderProgram(state, view) {
  if (!state.game) return empty('Crea prima un politico per costruire un programma.', '<button class="primary-button" data-action="new-career">Crea il politico</button>');
  const week = state.game.week.index;
  const promises = view.promises.map(item => ({ ...item, currentWeek: week }));
  const premier = state.parliament?.government?.primeMinister === 'player';
  const hasAccord = view.accord.length > 0;
  const live = promises.filter(item => !PROMISE_SETTLED.includes(item.status));
  const closed = promises.filter(item => PROMISE_SETTLED.includes(item.status)).sort((a, b) => (b.settledWeek ?? 0) - (a.settledWeek ?? 0));
  const compare = closed.length ? card({ kicker: 'VERIFICA', title: 'Promesso e realizzato', body: `<div class="sx-table-wrap"><table class="sx-table"><thead><tr><th scope="col">Area</th><th scope="col">Promesso</th><th scope="col">Stato</th><th scope="col">Realizzato</th></tr></thead><tbody>${closed.map(item => `<tr><td data-label="Area">${esc(item.label)}</td><td data-label="Promesso">${esc(item.intervention)}</td><td data-label="Stato">${stateChip(item.status)}</td><td data-label="Realizzato">${esc(item.evidence ?? '—')}${item.outcome ? ` · ${esc(item.outcome)}` : ''}</td></tr>`).join('')}</tbody></table></div>` }) : '';
  return `<div class="program-page">
    ${card({ kicker: 'AGENDA DEGLI IMPEGNI', title: 'Tutto ciò che hai promesso, in un posto solo', body: `<p>Promesse del programma, accordi presi negli incontri, richieste dei cittadini: scadenze, prossimo passo ed esito reale.</p><button class="secondary-button" data-section-tab="carriera" data-section-tab-value="impegni" data-commitments-agenda>Apri l’agenda degli impegni</button>` })}
    ${credibilityCard(view)}
    <div class="sx-grid two">${partyCard(view, premier)}${makeForm(view, { premier, hasAccord })}</div>
    ${editorCard(view)}${previewCard(view, state)}
    ${agendaSummary(view, live)}
    ${card({ kicker: 'IN CORSO', title: `Le tue promesse (${live.length})`, body: live.length ? `<div class="program-list">${live.map(item => promiseCard(item, { campaign: view.campaign, allies: alliesOf(state), agenda: view.agenda?.[item.id] ?? null })).join('')}</div>` : '<p class="sx-empty">Nessuna promessa aperta. Ogni impegno è una responsabilità: sceglili con cura.</p>' })}
    ${accordCard(view)}${rivalsCard(view)}${knownRivalsCard(view)}${compare}
    ${premier && view.suggestion.length ? card({ kicker: 'GOVERNO', title: 'Il programma di governo parte dalle tue promesse', body: `<p>Priorità suggerite dal tuo programma: ${view.suggestion.map(id => esc(AREA_BY_ID[id]?.label ?? id)).join(' · ')}.</p><p class="sx-note">Quando fissi il programma del Governo (Parlamento › Governo) senza scegliere le priorità, il gioco usa queste; ogni priorità diventa anche una promessa di governo.</p>` }) : ''}
  </div>`;
}
// The things to do first: the late promises, then the ones nearest to their deadline (at most four).
function agendaSummary(view, live) {
  const rows = live.map(item => ({ item, agenda: view.agenda?.[item.id] })).filter(row => row.agenda).sort((a, b) => (b.agenda.late - a.agenda.late) || (a.agenda.weeksLeft - b.agenda.weeksLeft)).slice(0, 4);
  if (!rows.length) return '';
  return card({ kicker: 'AGENDA', title: 'Da fare per le promesse', body: `<ul class="program-agenda-list" data-promise-agenda-list>${rows.map(({ item, agenda }) => `<li><span><b>${esc(item.label)}</b> · ${agenda.late > 0 ? `in ritardo di ${agenda.late} sett.` : `${Math.max(0, agenda.weeksLeft)} sett. alla scadenza`}<small>${esc(agenda.next.text)}</small></span><button type="button" class="secondary-button" data-ask-open="${esc(agenda.next.nav)}"${agenda.next.tab ? ` data-ask-tab="${esc(agenda.next.tab)}"` : ''}>Apri</button></li>`).join('')}</ul>` });
}
export { promiseLine };
