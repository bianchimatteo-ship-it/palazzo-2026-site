// VITA INTERNA — the people behind the currents, what they ask, the agreements, the congress, the local leaders, the
// rebuilding of the party and the way it is founded, merged or renamed. All simulated: no real person appears here.
import { costProblem, lifeOverview, partyOpsAvailability } from '../core/career-engine.js?v=20261225-8';
import { avatarOf } from '../core/avatar.js?v=20261225-8';
import { avatarSvg } from './avatar-svg.js?v=20261225-8';
import { mergeCandidates } from '../core/world-engine.js?v=20261225-8';
import { OP_COSTS } from '../core/party-ops-engine.js?v=20261225-8';
import { POSITIONS as PEOPLE_POSITIONS, SKILLS } from '../core/people-engine.js?v=20261225-8';
import { CADRE_ACTIONS, REBUILD_FOCUS, RENAME_STYLES } from '../data/simulation/party-life-rules.js?v=20261225-8';
import { PARTY_LINES } from '../data/simulation/career-rules.js?v=20261225-8';
import { AREA_BY_ID } from '../data/simulation/policy-rules.js?v=20261225-8';
import { badge, bar, card, empty, esc, euro, foldPanel, num, weeksLabel } from './sections-kit.js?v=20261225-8';
import { glyph, territoryTile, territoryVisual } from './visuals.js?v=20261225-8';
import { planAddButton } from './plan-view.js?v=20261225-8';
import { renderNewPartyFields } from './career-wizard.js?v=20261225-8';
import { LOGO_SHAPES, LOGO_SYMBOLS, LOGO_SECONDARY_PALETTE } from './party-logo.js?v=20261225-8';
import { NAME_MODES } from '../core/merger-identity.js?v=20261225-8';
import { DISSOLVE_COST, dissolutionPlan, mergerCases } from '../core/merger-dissolution.js?v=20261225-8';

const STANCE = { alleata: ['good', 'Alleata'], neutrale: ['neutral', 'Neutrale'], ostile: ['bad', 'Ostile'] };
const PACT_STATUS = { attivo: ['good', 'In vigore'], scaduto: ['neutral', 'Scaduto'], rotto: ['bad', 'Rotto'], rinnovato: ['good', 'Rinnovato'] };
const TREND = { crescita: ['good', 'In crescita'], stabile: ['neutral', 'Stabile'], declino: ['bad', 'In declino'], volatile: ['warn', 'Volatile'] };
const tone = (value, low, high, invert = false) => { const good = invert ? value <= low : value >= high; const bad = invert ? value >= high : value <= low; return good ? 'good' : bad ? 'bad' : ''; };
const costChips = cost => Object.entries(cost ?? {}).map(([key, value]) => `<span class="hq-cost-chip">${key === 'ap' ? `${value} giorn${value === 1 ? 'o' : 'i'}` : key === 'capital' ? `${glyph('res:capital', 13)}${value} cap. politico` : key === 'funds' ? `${glyph('res:funds', 13)}${euro(value)}` : key === 'treasury' ? `${glyph('res:treasury', 13)}${euro(value)} dal partito` : `${value} ${esc(key)}`}</span>`).join(' ');
// The identity of an internal area: a colour and an icon fixed by its id (never by the order in which it is drawn), the same on its card, on its delegates and on the congress projection. The
// three areas of the game have their own; an area that is not among them (a new one) takes a pair from a fixed pool by a hash of its id. The name and the numbers are always written out.
const AREA_IDENTITY = Object.freeze({ riformisti: { color: '#5b9bd5', icon: 'scales' }, territori: { color: '#5fb58a', icon: 'pin' }, movimento: { color: '#e0875a', icon: 'megaphone' } });
const AREA_POOL = Object.freeze([{ color: '#9a85e0', icon: 'star' }, { color: '#d06aa1', icon: 'heart' }, { color: '#3db5c4', icon: 'globe' }, { color: '#c4a66a', icon: 'flag' }]);
const hashOf = text => [...String(text)].reduce((n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0, 2166136261);
export const areaIdentity = id => AREA_IDENTITY[id] ?? AREA_POOL[hashOf(id ?? '') % AREA_POOL.length];
const areaMark = id => { const identity = areaIdentity(id); return `<span class="pl-area-mark" style="--area:${identity.color}" aria-hidden="true">${glyph(identity.icon, 14)}</span>`; };
const meterRow = (label, value, toneName = '') => `<div class="pl-meter"><span>${esc(label)}</span>${bar(value, toneName)}<b>${num(value, 0)}</b></div>`;

function vitalsCard(view) {
  const vitals = view.vitals;
  if (!vitals) return '';
  const [trendTone, trendLabel] = TREND[vitals.trend] ?? TREND.stabile;
  return card({ className: 'pl-cat-stato', kicker: 'STATO DI SALUTE DEL PARTITO · SIMULAZIONE', title: 'Stabilità, slancio e capacità di mobilitazione', action: badge(trendLabel, trendTone), body: `<div class="pl-vitals">
    <div><small>STABILITÀ</small><strong>${vitals.stability}</strong>${bar(vitals.stability, tone(vitals.stability, 40, 65))}<em>coesione, disciplina e malcontento delle aree</em></div>
    <div><small>VOLATILITÀ</small><strong>${vitals.volatility}</strong>${bar(vitals.volatility, tone(vitals.volatility, 30, 60, true))}<em>quanto il partito può cambiare in poche settimane</em></div>
    <div><small>SLANCIO</small><strong>${num(vitals.momentum, 1)}</strong>${bar((vitals.momentum + 10) * 5, tone(vitals.momentum, -2, 2))}<em>crescita degli iscritti e clima interno (−10 / +10)</em></div>
    <div><small>MOBILITAZIONE</small><strong>${vitals.mobilization}</strong>${bar(vitals.mobilization, tone(vitals.mobilization, 30, 60))}<em>militanti, comitati e quadri pronti a muoversi</em></div>
  </div>` });
}

function requestButtons(item) {
  const counter = item.stage === 'trattativa';
  const negotiable = item.kind !== 'rinnovo';
  const btn = (choice, label, extra = '', primary = false) => `<button type="button" class="${primary ? 'primary-button' : 'secondary-button'}" data-life-request="${esc(item.id)}" data-life-choice="${choice}" ${extra}>${label}</button>`;
  return counter
    ? `${btn('accetta-controfferta', 'Accetta la controfferta', '', true)}${btn('rifiuta', 'Rifiuta')}${btn('tempo', 'Prendi tempo')}`
    : `${btn('accetta', 'Accetta', '', true)}${negotiable ? btn('tratta', `Tratta <small>${item.kind === 'ultimatum' ? '3' : '1'} cap.</small>`) : ''}${btn('rifiuta', 'Rifiuta')}${btn('tempo', 'Prendi tempo')}`;
}
function requestsCard(view) {
  if (!view.requests.length) return card({ className: 'pl-cat-richieste', kicker: 'RICHIESTE', title: 'Nessuna richiesta aperta', body: '<p class="sx-note">Le aree, i dirigenti locali e le altre forze si fanno vivi quando hanno qualcosa da chiedere: dipende da quanto pesano, da quanto sono scontenti e da cosa hai concesso. Le richieste compaiono anche nell’agenda della settimana.</p>' });
  return card({ className: 'pl-cat-richieste', kicker: 'RICHIESTE → RISPOSTA → TRATTATIVA → ACCORDO', title: `${view.requests.length} ${view.requests.length === 1 ? 'richiesta aperta' : 'richieste aperte'}`, body: `<div class="pl-requests">${view.requests.map(item => `<article class="pl-request ${item.kind === 'ultimatum' ? 'is-urgent' : ''}"><header>${badge(item.label, item.kind === 'ultimatum' ? 'bad' : item.stage === 'trattativa' ? 'warn' : 'neutral')}<small>${item.stage === 'trattativa' ? 'in trattativa · ' : ''}scade tra ${weeksLabel(item.weeksLeft)}</small></header><h4>${esc(item.title)}</h4><p>${esc(item.body)}</p><div class="pl-actions">${requestButtons(item)}</div></article>`).join('')}</div><p class="sx-note">Ogni risposta ha conseguenze: chi ottiene ricorda, chi viene respinto ricorda di più, le altre aree guardano. Accettare crea un accordo con condizioni e durata.</p>` });
}

function areasCard(view, party) {
  const rows = [...view.currents].sort((a, b) => b.strength - a.strength).map(item => {
    const [stanceTone, stanceLabel] = STANCE[item.stance] ?? STANCE.neutrale;
    const badges = [item.ruling ? badge('Guida il partito', 'good') : '', item.aligned ? badge('La tua area', 'neutral') : '', badge(stanceLabel, stanceTone), item.leaving ? badge('Valuta la rottura', 'bad') : ''].join(' ');
    return `<article class="pl-area ${item.aligned ? 'is-mine' : ''}" data-area="${esc(item.id)}" style="--area:${areaIdentity(item.id).color}"><header><div class="pl-area-name">${areaMark(item.id)}<div><strong>${esc(item.label)}</strong><small>${esc(item.leader ?? '')}</small></div></div><div class="pl-badges">${badges}</div></header>
      <p class="pl-trait">${esc(item.persona ? `${item.persona[0].toUpperCase()}${item.persona.slice(1)}: ${item.trait}` : '')}${item.line ? ` · linea «${esc(PARTY_LINES[item.line]?.label ?? item.line)}»` : ''}${item.areas.length ? ` · temi: ${esc(item.areas.map(id => (AREA_BY_ID[id]?.label ?? id).toLowerCase()).join(', '))}` : ''}</p>
      ${meterRow(`Peso nel partito ${item.share}%`, item.share * 1.6)}${meterRow(`Seggi negli organi ${item.seats}/${view.organs.total}`, item.seats / view.organs.total * 100)}${meterRow('Lealtà', item.loyalty, tone(item.loyalty, 35, 65))}${meterRow('Malcontento', item.grievance, tone(item.grievance, 35, 65, true))}
      <footer><small>Richieste accolte ${item.granted} · respinte ${item.refused} · rapporto con te ${item.relation}/100${item.pacts.length ? ` · accordi: ${esc(item.pacts.join(', '))}` : ''}</small>${!view.secretary && !item.aligned && party.affiliation === 'member' ? `<button type="button" class="secondary-button" data-party-current="${esc(item.id)}" title="Costa 1 punto azione: rapporto con quest’area +6, con le altre −3${item.ruling ? ', con la dirigenza +3' : ''}">Schierati</button>` : ''}</footer></article>`;
  }).join('');
  const mine = view.currents.find(item => item.aligned);
  const explain = `<details class="pl-explain" data-areas-explain${view.currents.length && !mine ? ' open' : ''}><summary>Come leggere le aree e che cosa cambia schierandosi</summary><ul>
    <li><b>Identità e temi</b>: ogni area ha una linea politica e dei temi che le stanno a cuore; chiede ciò che le manca (seggi, linea, liste, fondi).</li>
    <li><b>Peso nel partito</b>: la quota di delegati al congresso. <b>Seggi negli organi</b>: la rappresentanza nella direzione e nei comitati.</li>
    <li><b>Lealtà</b>: quanto l’area sostiene la dirigenza. <b>Malcontento</b>: cresce se le richieste restano senza risposta e, oltre una certa soglia, porta a valutare la rottura.</li>
    <li><b>Influenza</b>: l’area più forte guida il partito; al congresso il suo peso sposta i delegati, e nelle liste e nelle candidature interne pesa il rapporto che hai con le aree.</li>
    <li><b>«Schierati»</b>: costa 1 punto azione; il rapporto con quell’area sale di 6 e quello con le altre scende di 3 (se l’area guida il partito sale di 3 anche il rapporto con la dirigenza). Al congresso la tua area ti porta i suoi delegati e può sostenerti con un accordo; le altre se lo ricordano.</li>
  </ul></details>`;
  return card({ className: 'pl-cat-aree', kicker: 'LE AREE E I LORO CAPI · SIMULATI', title: 'Obiettivi, forza, lealtà e memoria', body: `<div class="pl-areas">${rows}</div>${explain}<p class="sx-note">Ogni area agisce sullo stato reale della partita: chiede ciò che le manca (seggi, linea, liste, fondi), si scontenta se ignorata e può arrivare a lasciare il partito. I capi sono ruoli simulati, non persone.</p>` });
}

function pactsCard(view) {
  // title, counterpart, what is promised and what is given back in four separate cells; the action never shares a cell with text
  const rows = view.pacts.map(pact => {
    const [statusTone, statusLabel] = PACT_STATUS[pact.status] ?? ['neutral', pact.status];
    return { accordo: `<strong>${esc(pact.title)}</strong>`, con: esc(pact.actor), termini: pact.gives ? esc(pact.gives) : '<small>—</small>', contropartite: pact.asks ? esc(pact.asks) : '<small>—</small>', durata: pact.status === 'attivo' ? `${weeksLabel(pact.weeksLeft)}${pact.renewals ? `<small>rinnovato ${pact.renewals}×</small>` : ''}` : `dalla sett. ${pact.since}`, stato: badge(statusLabel, statusTone), azione: pact.status === 'attivo' ? `<button type="button" class="secondary-button pl-pact-break" data-life-pact-break="${esc(pact.id)}" title="Costa 1 punto di capitale politico: l’area se lo ricorderà">Denuncia</button>` : '' };
  });
  const columns = [['accordo', 'Accordo'], ['con', 'Interlocutore'], ['termini', 'Condizioni'], ['contropartite', 'Contropartite'], ['durata', 'Durata'], ['stato', 'Stato'], ['azione', '']];
  return card({ className: 'pl-cat-accordi', kicker: 'ACCORDI · CONDIZIONI, DURATA, ROTTURA, RINNOVO', title: 'Cosa hai promesso e cosa ti è dovuto', body: `<div class="pl-pacts">${table(columns, rows, 'Nessun accordo: nasce quando accetti una richiesta o chiudi una trattativa.')}</div><p class="sx-note">Un accordo che non rispetti si rompe da solo e costa lealtà; uno che sta per scadere torna come richiesta di rinnovo, spesso a condizioni più pesanti per chi è cresciuto.</p>` });
}
function table(columns, rows, emptyText) {
  if (!rows.length) return `<p class="sx-empty">${esc(emptyText)}</p>`;
  return `<div class="sx-table-wrap"><table class="sx-table"><thead><tr>${columns.map(([, label]) => `<th scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${columns.map(([key, label]) => `<td data-label="${esc(label)}">${row[key] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// What the player can do about the congress now: every action with its cost (days, his money, the party's treasury, capital), what it does, what can go wrong and, when it cannot be done, why.
// The ones that are pointed at something (a region, an area) have their choice next to the button.
function congressWork(view, congress, party, state) {
  if (!party.alignedCurrentId) return '<p class="sx-note">Non hai un’area di riferimento: schierati per pesare al congresso.</p>';
  const mine = view.currents.find(item => item.id === party.alignedCurrentId);
  const others = view.currents.filter(item => item.id !== party.alignedCurrentId);
  const marks = congress.marks ?? {};
  const placed = [marks.mobilization ? `mobilitazione ${marks.mobilization}/40` : null, marks.tours ? `${marks.tours} giro delle federazioni` : null, marks.pushes?.length ? `campagna in ${marks.pushes.join(', ')}` : null, marks.motion ? (marks.motion.weak ? 'mozione debole' : `mozione solida (${Math.round(marks.motion.quality * 100)}%)`) : null].filter(Boolean);
  const rows = (congress.actions ?? []).map(action => {
    const gap = action.available ? costProblem(state.game, action.cost) : null;
    const reason = action.reason ?? gap;
    const pick = action.needs === 'regione' ? `<label class="pl-ca-pick">Regione<select data-life-field="congress-${action.id}">${(congress.regions ?? []).map(region => `<option value="${esc(region)}">${esc(region)}</option>`).join('')}</select></label>`
      : action.needs === 'area' ? `<label class="pl-ca-pick">Area<select data-life-field="congress-${action.id}">${others.map(item => `<option value="${esc(item.id)}">${esc(item.label)}</option>`).join('')}</select></label>` : '';
    return `<li class="pl-ca${reason ? ' is-off' : ''}"><div class="pl-ca-head"><strong>${esc(action.label)}</strong><span>${costChips(action.cost)}</span>${action.done ? badge('Fatto', 'good') : ''}</div><p>${esc(action.detail)}</p>${action.risk ? `<small class="pl-ca-risk">${esc(action.risk)}</small>` : ''}${pick}<div class="pl-ca-foot"><button type="button" class="secondary-button" data-life-congress="${esc(action.id)}" ${reason ? `disabled title="${esc(reason)}"` : ''}>${esc(action.label)}</button>${reason ? `<small class="pl-ca-reason">${esc(reason)}</small>` : ''}</div></li>`;
  }).join('');
  return `<div class="pl-congress-work"><h4>Che cosa puoi fare ora per ${esc(mine?.label ?? 'la tua area')}</h4>${placed.length ? `<p class="sx-note">Già messo in campo: ${esc(placed.join(' · '))}.</p>` : ''}<ul class="pl-congress-actions">${rows}</ul></div>`;
}

function congressCard(view, party, state) {
  const congress = view.congress;
  const lastRows = view.lastCongress ? `<h4>Ultimo congresso (settimana ${view.lastCongress.week})</h4><ul class="pl-rank">${view.lastCongress.ranked.map(row => `<li data-area="${esc(row.id)}" style="--area:${areaIdentity(row.id).color}" class="${row.id === view.lastCongress.winnerId ? 'is-lead' : ''}"><span>${areaMark(row.id)}${esc(row.label)}</span>${bar(row.pct, row.id === view.lastCongress.winnerId ? 'good' : '')}<b>${num(row.pct, 1)}%</b></li>`).join('')}</ul>` : '';
  if (!congress) return card({ className: 'pl-cat-congresso', kicker: 'CONGRESSO', title: party.affiliation === 'founder' ? 'Guidi il partito da fondatore: nessun congresso' : `Prossimo congresso: settimana ${view.nextCongressWeek ?? '—'}`, body: `<p class="sx-note">${party.affiliation === 'founder' ? 'Un partito appena fondato non ha congressi: li avrà quando sarà cresciuto.' : 'La stagione congressuale si apre circa otto mesi prima del voto: forza delle aree → preparazione → delegati → alleanze → trattative → mozioni → voto.'}</p>${lastRows}` });
  const phaseIndex = congress.schedule.findIndex(entry => entry.id === congress.phase);
  const week = state?.game?.week?.index ?? 0;
  const nextStart = congress.schedule[phaseIndex + 1]?.startWeek ?? null;
  // 1. timeline: the seven phases with their start week; the current one says how long it still lasts (same component as the primaries: .pr-timeline)
  const phases = congress.schedule.map((item, index) => { const current = item.id === congress.phase; const done = index < phaseIndex; return `<li class="${current ? 'current is-current' : done ? 'done is-done' : ''}" data-step="${esc(item.id)}"${current ? ' aria-current="step"' : ''}><span class="pr-dot" aria-hidden="true"></span><strong>${esc(item.label)}</strong><small>${current && nextStart != null ? `fino a sett. ${nextStart - 1}` : `sett. ${item.startWeek}`}</small></li>`; }).join('');
  const delegates = congress.delegates ? view.currents.map(item => { const n = congress.delegates.byCurrent[item.id] ?? 0; return `<li data-area="${esc(item.id)}" style="--area:${areaIdentity(item.id).color}" class="${item.aligned ? 'is-mine' : ''}"><span>${areaMark(item.id)}${esc(item.label)}</span>${bar(n, item.aligned ? 'good' : '', congress.delegates.total)}<b>${n}</b></li>`; }).join('') : '';
  const projection = congress.projection?.ranked?.map(row => `<li data-area="${esc(row.id ?? '')}" style="--area:${areaIdentity(row.id).color}" class="${row === congress.projection.winner ? 'is-lead' : ''}"><span>${areaMark(row.id)}${esc(row.label)}</span>${bar(row.pct, row === congress.projection.winner ? 'good' : '')}<b>${num(row.pct, 1)}%</b></li>`).join('') ?? '';
  const mine = view.currents.find(item => item.aligned);
  const myProjection = congress.projection?.ranked?.find(row => row.id === mine?.id);
  const leader = congress.projection?.winner;
  const available = party.alignedCurrentId ? (congress.actions ?? []).filter(action => action.available && !action.reason && !costProblem(state.game, action.cost)).length : 0;
  const kpis = `<div class="al-kpis pl-kpis" data-congress-kpis>
    <div class="al-kpi is-warn"><span>Fase</span><strong>${esc(congress.phaseLabel)}</strong><small>${phaseIndex + 1} di ${congress.schedule.length}</small></div>
    <div class="al-kpi"><span>Voto</span><strong>${weeksLabel(congress.weeksLeft)}</strong><small>${congress.schedule.at(-1)?.startWeek != null ? `settimana ${congress.schedule.at(-1).startWeek}` : ''}</small></div>
    <div class="al-kpi"><span>Delegati</span><strong>${congress.delegates?.total ?? '—'}</strong><small>${congress.delegates ? `${congress.delegates.player ?? 0} legati a te` : 'eletti nella fase «Delegati»'}</small></div>
    <div class="al-kpi ${leader && mine && leader.id === mine.id ? 'is-good' : ''}"><span>Se si votasse oggi</span><strong>${leader ? esc(leader.label) : '—'}</strong><small>${myProjection ? `la tua area ${num(myProjection.pct, 1)}%` : mine ? 'la tua area non è stimata' : 'non sei schierato'}</small></div>
    <div class="al-kpi"><span>Azioni possibili ora</span><strong>${available}</strong><small>${(congress.actions ?? []).length} previste in questa stagione</small></div>
  </div>`;
  const history = (state?.game?.party?.org?.congress?.history ?? []).slice(0, 6);
  const past = history.length > 1 ? `<details class="pl-congress-history" data-congress-history><summary>Storico dei congressi (${history.length})</summary><ul class="pl-notes">${history.map(item => `<li><small>sett. ${item.week}</small> vince <b>${esc(item.winner)}</b>${item.backed ? ' · con la tua area' : ''}</li>`).join('')}</ul></details>` : '';
  return card({ className: 'pl-cat-congresso pl-congress', kicker: 'Congresso · sette fasi fino al voto', title: `${congress.phaseLabel} · voto tra ${weeksLabel(congress.weeksLeft)}`, body: `<ol class="pr-timeline pl-phases" data-congress-timeline aria-label="Fasi del congresso">${phases}</ol>
    <p class="pl-phase-detail">${esc(congress.phaseDetail ?? '')}</p>
    ${kpis}
    <h4 class="pl-congress-h">1 · Delegati e aree</h4>
    <ul class="pl-area-legend" aria-label="Le aree del partito">${view.currents.map(item => `<li style="--area:${areaIdentity(item.id).color}">${areaMark(item.id)}<span>${esc(item.label)}</span></li>`).join('')}</ul>
    <div class="sx-grid two"><div><h4>Delegati (${congress.delegates?.total ?? '—'}${congress.delegates?.player ? ` · ${congress.delegates.player} legati a te` : ''})</h4><ul class="pl-rank">${delegates || '<li class="quiet-copy">I delegati si eleggono nella fase «Elezione dei delegati».</li>'}</ul></div><div><h4>Se si votasse oggi</h4><ul class="pl-rank">${projection || '<li>Stima non disponibile.</li>'}</ul></div></div>
    <h4 class="pl-congress-h">2 · Alleanze, trattative e mozioni</h4>
    ${congress.alliances.length ? `<ul class="pl-notes">${congress.alliances.map(al => `<li>${esc(al.labels.join(' + '))} <small>(${esc(al.origin)})</small></li>`).join('')}</ul>` : '<p class="sx-note">Nessuna alleanza di mozioni finora: si formano nelle fasi «Alleanze» e «Trattative».</p>'}
    ${congress.notes.length ? `<ul class="pl-notes">${congress.notes.map(item => `<li><small>sett. ${item.week}</small> ${esc(item.text)}</li>`).join('')}</ul>` : ''}
    <h4 class="pl-congress-h">3 · Che cosa puoi fare</h4>
    ${congressWork(view, congress, party, state)}
    <p class="sx-note">I delegati nascono dalle federazioni: contano gli iscritti, la vitalità, chi guida il comitato e quanto l’area si è mobilitata. Le tue scelte passate (comitati, fondi, accordi, schieramenti) cambiano i numeri.</p>${lastRows ? `<h4 class="pl-congress-h">4 · Storico</h4>${lastRows}` : ''}${past}` });
}
// The local leaders: people (first and last name, a «simulated person» badge) apart from the committees they lead. Filters by level and territory; every committee without a leader of its own
// has its own row with the button to recruit one. The committee keeps its name; the leader keeps his.
const LEVELS = ['regione', 'provincia', 'comune'];
const LEVEL_ONE = { regione: 'Comitato regionale', provincia: 'Comitato provinciale', comune: 'Comitato comunale' };
const LEVEL_NOUN = { regione: 'regionali', provincia: 'provinciali', comune: 'comunali', comitato: 'di altri comitati' };
const norm = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function cadresCard(view, party, filters = {}) {
  const level = ['regione', 'provincia', 'comune'].includes(filters.cadreLevel) ? filters.cadreLevel : '';
  const query = norm(filters.cadreQuery).trim();
  const committeeOf = id => (party.org?.committees ?? []).find(item => item.id === id) ?? null;
  const levelOf = item => (LEVELS.includes(item.level) ? item.level : 'comitato');
  const matches = (item, text) => (!level || item.level === level) && (!query || norm(text).includes(query));
  const actionButton = (item, action) => `<button type="button" class="secondary-button" data-life-cadre="${action}" data-cadre-id="${esc(item.id)}" title="${esc(CADRE_ACTIONS[action].detail)}">${esc(CADRE_ACTIONS[action].label.replace(' il dirigente', ''))} <small>${costChips(CADRE_ACTIONS[action].cost).replace(/<[^>]+>/g, '')}</small></button>${planAddButton({ kind: 'cadre', action, cadreId: item.id, label: `${CADRE_ACTIONS[action].label.replace(' il dirigente', '')}: ${item.personName ?? item.name}` })}`;
  const SIM_BADGE = '';
  // One card per person: his name first, then role and place, the committee he leads on its own line, the state and the first actions; the rest folds under «Dettagli».
  const row = item => {
    const committee = committeeOf(item.committeeId);
    const place = committee ? `${committee.level === 'regione' ? committee.region : `${committee.name}${committee.level === 'provincia' ? ' (provincia)' : ''} · ${committee.region}`}` : item.name;
    const stateBadge = badge(item.player ? 'Guidato da te' : item.status === 'in-uscita' ? 'Sta per andarsene' : item.status === 'critico' ? 'Critico' : 'In carica', item.player ? 'good' : item.status === 'in-uscita' ? 'bad' : item.status === 'critico' ? 'warn' : 'neutral');
    const stance = item.stance && !item.player ? badge(item.stance.label, item.stance.tone) : '';
    const details = item.player ? '' : `<details class="pl-details" data-remember="vita-dettagli-${esc(item.id)}"><summary>Dettagli</summary><p class="pl-trait">${item.area ? `Area: ${esc(item.area)} · ` : ''}${esc(item.mode)} · in carica dalla settimana ${esc(item.since ?? '—')} · vuole: ${esc(item.interest ?? '—')}</p>${meterRow('Lealtà', item.loyalty, tone(item.loyalty, 35, 65))}${meterRow('Malcontento', item.grievance, tone(item.grievance, 35, 65, true))}<p class="sx-note" title="${esc((item.stance?.reasons ?? []).join(' · '))}">${item.stance ? `Peso politico ${Math.round(item.stance.weight * 100)}/100 · ` : ''}autonomia ${item.autonomy ?? '—'}/100 · organizzazione ${item.organization ?? '—'}/100${item.promise ? ` · candidatura promessa (${weeksLabel(item.promise.weeksLeft)})` : ''}</p><div class="pl-actions">${actionButton(item, 'sostituisci')}</div></details>`;
    return `<article class="pl-cadre pl-compact ${item.status !== 'attivo' ? `is-${item.status}` : ''}" data-cadre="${esc(item.id)}" data-person="${esc(item.personId ?? '')}"><header><div><strong class="pl-person-name">${esc(item.player ? 'Tu' : item.personName)}</strong><small>${esc(item.roleLabel)} · ${esc(place)}</small><small class="pl-committee-line">Comitato: ${esc(committee?.name ?? item.name)}</small></div><span class="cm-badges">${stateBadge}${stance}${item.player ? '' : SIM_BADGE}</span></header>${item.player ? '' : `<div class="pl-actions">${['incontra', 'promuovi'].map(action => actionButton(item, action)).join('')}</div>`}${details}</article>`;
  };
  const people = view.cadres.filter(item => matches(item, `${item.personName} ${item.name} ${item.region} ${item.roleLabel}`));
  const groups = [...LEVELS, 'comitato'].map(key => ({ key, items: people.filter(item => levelOf(committeeOf(item.committeeId) ?? item) === key).sort((a, b) => String(a.region ?? '').localeCompare(String(b.region ?? ''), 'it') || String(a.personName).localeCompare(String(b.personName), 'it')) })).filter(group => group.items.length);
  const rows = groups.map(({ key, items }) => { const visual = territoryVisual(key); return `<details class="pl-level" open style="--lv:${esc(visual.color)}" data-level="${esc(key)}" data-remember="vita-livello-${esc(key)}"><summary>${territoryTile(key, 'sm')}<span>Dirigenti ${LEVEL_NOUN[key]}</span><small>${items.length}</small></summary><div class="pl-level-list">${items.map(row).join('')}</div></details>`; }).join('');
  // The committees that have nobody of their own: who to appoint, and where. Level and territory are on every row.
  const vacant = (view.committees ?? []).filter(item => item.vacant && matches(item, `${item.name} ${item.region}`)).sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || String(a.region).localeCompare(String(b.region), 'it') || String(a.name).localeCompare(String(b.name), 'it'));
  const vacantRows = vacant.map(item => { const visual = territoryVisual(item.level); return `<li class="pl-vacant" style="--lv:${esc(visual.color)}" data-committee="${esc(item.id)}">${territoryTile(item.level, 'sm')}<div><strong>${esc(item.name)}</strong><small>${esc(LEVEL_ONE[item.level])} · ${esc(item.region)} · ${esc(item.status)}</small><small class="pl-reason">Nessun responsabile</small></div><div class="pl-actions"><button type="button" class="secondary-button" data-life-cadre="recluta" data-committee-id="${esc(item.id)}" title="${esc(CADRE_ACTIONS.recluta.detail)}">Recluta un responsabile <small>${costChips(CADRE_ACTIONS.recluta.cost).replace(/<[^>]+>/g, '')}</small></button>${planAddButton({ kind: 'cadre', action: 'recluta', committeeId: item.id, label: `Recluta un responsabile: ${item.name}` })}</div></li>`; }).join('');
  const filterBar = `<div class="pl-filters" role="group" aria-label="Filtra dirigenti e comitati"><label>Livello<select data-view-filter-select="cadreLevel"><option value="">Tutti</option>${LEVELS.map(key => `<option value="${key}" ${level === key ? 'selected' : ''}>${esc(LEVEL_NOUN[key].replace(/^./, c => c.toUpperCase()))}</option>`).join('')}</select></label><label>Territorio o nome<input type="search" data-view-filter-text="cadreQuery" value="${esc(filters.cadreQuery ?? '')}" placeholder="Es. Siena, Toscana, Rossi" autocomplete="off" /></label></div>`;
  const control = view.control;
  const controlBlock = control ? `<div class="pl-control"><div class="pl-meter"><span>Controllo del territorio · ${esc(control.region ?? 'il tuo territorio')}</span>${bar(control.index, tone(control.index, 40, 65))}<b>${control.index}/100</b></div><p class="sx-note">${control.byStance.tuo + control.byStance['con-te']} con te · ${control.byStance.distante} distanti · ${control.byStance.contro} contro${control.critical ? ` · ${control.critical} in crisi` : ''}.</p></div>` : '';
  const vacantTotal = (view.committees ?? []).filter(item => item.vacant).length;
  return card({ className: 'pl-cat-quadri', kicker: 'DIRIGENTI LOCALI · PERSONE SIMULATE', title: `${view.cadres.length} ${view.cadres.length === 1 ? 'dirigente' : 'dirigenti'} · ${vacantTotal} ${vacantTotal === 1 ? 'comitato senza responsabile' : 'comitati senza responsabile'}`, body: `${controlBlock}${filterBar}<div class="pl-cadres">${rows || '<p class="sx-empty">Nessun dirigente corrisponde ai filtri: i dirigenti compaiono quando il partito ha i suoi comitati sul territorio (scheda Territorio).</p>'}</div>${vacant.length ? `<h4 class="pl-subhead">Comitati senza responsabile</h4><ul class="pl-vacancies">${vacantRows}</ul><p class="sx-note">Reclutare dà un volto e un nome a un comitato senza guida: il responsabile è una persona simulata con un nome tuo e una fedeltà alta; il comitato non cambia nome.</p>` : `<p class="sx-note">${vacantTotal ? 'Nessun comitato senza responsabile corrisponde ai filtri.' : 'Ogni comitato ha il suo responsabile.'}</p>`}` });
}

function rebuildCard(view, secretary) {
  if (view.rebuild) return card({ className: 'pl-cat-struttura', kicker: 'RICOSTRUZIONE', title: view.rebuild.label, body: `<div class="pl-meter"><span>Avanzamento</span>${bar(view.rebuild.progress, 'good')}<b>${view.rebuild.progress}%</b></div><p class="sx-note">Mancano ${weeksLabel(view.rebuild.weeksLeft)}: il piano lavora ogni settimana finché il partito non torna al governo o il percorso si conclude.</p>` });
  if (!secretary) return '';
  return card({ kicker: 'RICOSTRUZIONE · OPPOSIZIONE', title: 'Un piano per rimettere in piedi il partito', body: `<p class="sx-note">Quando il partito è all’opposizione e perde terreno, sei mesi di lavoro mirato possono ricostruire sezioni, quadri, identità o conti.</p><div class="pl-actions">${Object.entries(REBUILD_FOCUS).map(([id, spec]) => `<button type="button" class="secondary-button" data-life-rebuild="${id}" title="${esc(spec.detail)}">${esc(spec.label)} <small>2 cap.</small></button>`).join('')}</div>` });
}

// The fields of the foundation start from what the party being left already has (identity, colour, logo, programme, positions): everything stays editable.
function foundDraft(state, party) {
  const parent = (state.dataset?.parties ?? []).find(item => item.id === (state.career?.partyId ?? party?.partyId)) ?? {};
  return {
    partyName: '', partyAbbreviation: '', partyDescription: '', partyOrientation: parent.orientation ?? 'Centrismo civico', partyPosition: parent.politicalPosition ?? 'centro',
    partyColor: /^#[\da-f]{6}$/i.test(parent.color ?? '') ? parent.color : '#264d82', partyLogoMode: 'builder', partyLogoShape: parent.logo?.shape ?? 'cerchio', partyLogoSymbol: parent.logo?.symbol ?? 'freccia',
    partyLogoSecondaryColor: parent.logo?.secondary ?? '#f2c14e', partyProgram: [...(party?.program?.areas ?? parent.program ?? [])].slice(0, 4), policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3, ...(parent.policyPositions ?? {}) }
  };
}
function opsCard(state, view, party, neighbours, ops, { foundOnly = false } = {}) {
  party = party ?? { label: null, program: null };
  const found = `<details class="pl-op pl-found-fold" data-remember="fonda-partito" data-pl-found><summary><span class="pl-found-title">${glyph('flag', 18)} Fonda un nuovo partito</span><span class="pl-found-toggle" aria-hidden="true"></span></summary><div class="pl-found-body"><p>Lasci ${esc(party.label ?? 'il partito')} (o parti da indipendente) e ne fondi uno tuo: porti con te le aree che scegli, i comitati che guidi, una parte di iscritti, volontari e cassa. Nel Parlamento una parte del gruppo ti segue. ${costChips(OP_COSTS.found)}</p>
    <div class="pl-found-form" data-life-found-form>${renderNewPartyFields(foundDraft(state, party), { upload: false })}<section class="wizard-section pl-found-logo" aria-label="Logo caricato"><div class="policy-heading"><strong>Oppure carica il tuo logo</strong><small>PNG, JPEG o WebP fino a 5 MB: resta nel catalogo dei loghi di questo dispositivo e prende il posto del disegno appena il partito nasce.</small></div><label class="wizard-full-field logo-admin-upload">File del logo<input type="file" accept="image/png,image/jpeg,image/webp" data-life-logo-upload /></label><div class="pl-found-logo-preview" data-life-logo-preview hidden><img alt="Anteprima del logo caricato" /><button type="button" class="text-link" data-life-logo-clear>Togli il file</button></div><small class="menu-error" data-life-logo-error role="alert"></small></section><small class="pl-note">I campi partono dai valori del partito che lasci e si possono modificare.</small></div>
    ${view.currents.length ? `<fieldset class="pl-followers"><legend>Aree che ti seguono</legend>${view.currents.map(item => `<label><input type="checkbox" data-life-follower value="${esc(item.id)}" ${item.aligned ? 'checked' : ''}/> ${esc(item.label)} <small>${item.share}%</small></label>`).join('')}</fieldset>` : ''}
    <button type="button" class="primary-button cta-hero" data-life-found ${ops.found.ok ? '' : `disabled title="${esc(ops.found.reason ?? '')}"`}>Fonda il partito</button>${ops.found.ok ? '' : `<small class="pl-reason">${esc(ops.found.reason ?? '')}</small>`}</div></details>`;
  const founder = party.affiliation === 'founder';
  const ownRecord = state.dataset?.parties?.find(item => item.id === state.career?.partyId) ?? null;
  const modeCard = (id, title, text) => `<label class="mg-mode"><input type="radio" name="merge-nameMode" value="${id}" data-life-field="merge-nameMode"${id === 'own' ? ' checked' : ''}><span><b>${esc(title)}</b><small>${esc(text)}</small></span></label>`;
  const logoCard = (id, title, text) => `<label class="mg-mode"><input type="radio" name="merge-logoMode" value="${id}" data-life-field="merge-logoMode"${id === 'own' ? ' checked' : ''}><span><b>${esc(title)}</b><small>${esc(text)}</small></span></label>`;
  const identityForm = founder && neighbours.length ? `<form class="pl-merge-form" data-merge-form data-own-label="${esc(party.label ?? '')}" data-own-abbr="${esc(ownRecord?.abbreviation ?? '')}" data-own-color="${esc(ownRecord?.color ?? '#264d82')}" data-own-color2="${esc(ownRecord?.color2 ?? '#f2c14e')}">
    <h5>${glyph('flag', 16)} Identità del nuovo soggetto</h5><p class="quiet-copy">Scegli come si chiamerà e come si presenterà il partito dopo la fusione: lo vedrai in menu, sondaggi, elezioni e risultati. Prima di confermare ti mostriamo un’anteprima.</p>
    <fieldset class="mg-group"><legend>Nome</legend><div class="mg-modes">${modeCard('own', 'Il mio nome', 'Resta il nome attuale del partito.')}${modeCard('partner', 'Il nome del partner', 'Adotti il nome dell’altro partito.')}${modeCard('both', 'I due nomi uniti', 'Es.: «Il tuo – Il partner».')}${modeCard('custom', 'Un nome nuovo', 'Scrivi tu il nome.')}</div>
      <label class="mg-field" data-merge-custom hidden>Nome personalizzato<input type="text" data-life-field="merge-label" maxlength="60" placeholder="Nome del nuovo partito" /></label></fieldset>
    <div class="mg-row"><label class="mg-field">Sigla (2–6 lettere)<input type="text" data-life-field="merge-abbr" maxlength="6" placeholder="Automatica" /></label><label class="mg-field">Colore principale<input type="color" data-life-field="merge-color" value="${esc(ownRecord?.color ?? '#264d82')}" /></label><label class="mg-field">Colore secondario<input type="color" data-life-field="merge-color2" value="${esc(ownRecord?.color2 ?? '#f2c14e')}" /></label></div>
    <fieldset class="mg-group"><legend>Logo</legend><div class="mg-modes">${logoCard('own', 'Il mio logo', 'Resta il logo attuale.')}${logoCard('partner', 'Il logo del partner', 'Adotti quello dell’altro partito (se ne ha uno).')}${logoCard('new', 'Un logo nuovo', 'Disegnalo con forme e simboli.')}${logoCard('upload', 'Carico un file', 'Solo un logo che puoi usare legittimamente.')}</div>
      <div class="mg-row" data-merge-new hidden><label class="mg-field">Forma<select data-life-field="merge-shape">${Object.entries(LOGO_SHAPES).map(([id, item]) => `<option value="${id}">${esc(item.label)}</option>`).join('')}</select></label><label class="mg-field">Simbolo<select data-life-field="merge-symbol">${Object.entries(LOGO_SYMBOLS).map(([id, item]) => `<option value="${id}">${esc(item.label)}</option>`).join('')}</select></label></div>
      <div data-merge-upload hidden><label class="mg-field">File del logo (PNG, JPEG o WebP: resta su questo dispositivo)<input type="file" accept="image/png,image/jpeg,image/webp" data-life-logo-upload /></label><label class="mg-check"><input type="checkbox" data-life-field="merge-rights" /> Dichiaro di avere i diritti per usare questo logo (non usare loghi di terzi senza permesso).</label></div></fieldset>
    <label class="mg-field">Anteprima con<select data-merge-partner>${neighbours.map(item => `<option value="${esc(item.id)}" data-label="${esc(item.label)}">${esc(item.label)}</option>`).join('')}</select></label><div class="mg-preview" data-merge-preview aria-live="polite"></div>
    <p class="mg-consequences" data-merge-consequences><b>Cosa succede:</b> iscritti, sezioni, cassa, correnti, incarichi e storia restano; nasce una nuova area interna e la coesione cala per qualche mese; il partner confluisce nel tuo partito. La fusione si conserva nello storico del partito.</p></form>` : (!founder ? '<p class="quiet-copy">Il nome e il logo di un partito esistente non si cambiano: dopo la fusione il partito resta con la sua identità.</p>' : '');
  // Dissolving a merger: the forces that confluirono in the party, each with what blocks it now; the confirmation shows what comes back and what cannot be rebuilt (core/merger-dissolution.js).
  const cases = state.game ? mergerCases(state) : [];
  const dissolved = (state.game?.party?.mergers ?? []).filter(item => item.status === 'sciolta');
  const dissolve = cases.length || dissolved.length ? `<div class="pl-dissolve" data-pl-dissolve><h5>${glyph('split', 16)} Sciogliere una fusione</h5><p class="quiet-copy">Il partito confluito torna autonomo da oggi con gli iscritti, le sezioni, la cassa, la corrente e il consenso che aveva portato, per quanto il salvataggio permette di ricostruirli. Elezioni e risultati successivi restano come sono. Prima di confermare vedi che cosa torna e che cosa no. ${costChips(DISSOLVE_COST)}</p>${cases.map(item => { const plan = dissolutionPlan(state, item.id); return `<div class="pl-neighbour"><span><strong>${esc(item.label)}</strong><small>${item.date ? `fusione del ${esc(item.date)}` : 'fusione di un salvataggio precedente'}${item.legacy ? ' · ricostruzione parziale' : ''}</small></span><button type="button" class="secondary-button" data-life-dissolve="${esc(item.id)}" ${plan.ok ? '' : `disabled title="${esc(plan.reason ?? '')}"`}>Sciogli fusione</button></div>${plan.ok ? '' : `<small class="pl-reason">${esc(plan.reason ?? '')}</small>`}`; }).join('')}${dissolved.length ? `<details class="pl-merge-history" data-dissolved-history><summary>Fusioni sciolte (${dissolved.length})</summary><ul>${dissolved.map(item => `<li><b>${esc(item.label)}</b> · sciolta il ${esc(item.dissolvedAt)}: −${num(item.returned?.members ?? 0, 0)} iscritti, −${euro(item.returned?.cash ?? 0)}${item.legacy ? ' · ricostruzione parziale' : ''}</li>`).join('')}</ul></details>` : ''}</div>` : '';
  const merge = `<article class="pl-op" data-pl-merge><h4>Fusione con un’altra forza</h4><p>Iscritti, sezioni e cassa si sommano, nasce una nuova area interna e la coesione ne soffre per qualche mese. ${costChips(OP_COSTS.merge)}</p>${neighbours.length ? `${identityForm}${neighbours.map(item => `<div class="pl-neighbour"><span><strong>${esc(item.label)}</strong><small>${num(item.share, 1)}% · rapporti ${item.tie} · distanza ${num(item.axisGap, 1)}</small></span><button type="button" class="secondary-button" data-life-merge="${esc(item.id)}" data-life-merge-label="${esc(item.label)}" ${ops.merge.ok ? '' : `disabled title="${esc(ops.merge.reason ?? '')}"`}>Proponi la fusione</button></div>`).join('')}` : '<p class="sx-empty">Nessuna forza è abbastanza vicina per ideologia, dimensioni e rapporti.</p>'}${!ops.merge.ok && neighbours.length ? `<small class="pl-reason">${esc(ops.merge.reason ?? '')}</small>` : ''}${(ownRecord?.mergers ?? []).length ? `<details class="pl-merge-history" data-merge-history><summary>Storico delle fusioni (${ownRecord.mergers.length})</summary><ul>${ownRecord.mergers.map(item => `<li><b>${esc(item.partnerLabel)}</b> · ${esc(item.date)}: da «${esc(item.previous.label)}» a «${esc(item.identity.label)}» (${esc(item.identity.abbreviation)}), +${num(item.members, 0)} iscritti</li>`).join('')}</ul></details>` : ''}${dissolve}</article>`;
  const rename = `<article class="pl-op"><h4>Cambia nome e identità</h4><p>Un nuovo nome costa soldi e riconoscibilità: nei sondaggi c’è uno scossone, poi un rilancio. ${costChips(OP_COSTS.rename)}</p>${party.affiliation === 'founder' ? `<div class="pl-form"><label>Nuovo nome<input type="text" data-life-field="rename-label" maxlength="60" value="" placeholder="${esc(party.label ?? '')}" /></label><label>Sigla<input type="text" data-life-field="rename-abbr" maxlength="6" /></label><label class="pl-rename-style">Tipo<select data-life-field="rename-style" data-rename-style>${Object.entries(RENAME_STYLES).map(([id, spec]) => `<option value="${id}" ${id === 'rilancio' ? 'selected' : ''}>${esc(spec.label)}</option>`).join('')}</select></label></div><div class="pl-rename-details" aria-live="polite">${Object.entries(RENAME_STYLES).map(([id, spec]) => `<p class="pl-rename-detail" data-rename-detail="${id}" ${id === 'rilancio' ? '' : 'hidden'}><strong>${esc(spec.label)}</strong>: ${esc(spec.detail)}</p>`).join('')}</div><button type="button" class="secondary-button" data-life-rename ${ops.rename.ok ? '' : `disabled title="${esc(ops.rename.reason ?? '')}"`}>Cambia nome</button>${ops.rename.ok ? '' : `<small class="pl-reason">${esc(ops.rename.reason ?? '')}</small>`}` : `<p class="sx-note">${esc(ops.rename.reason ?? 'Solo chi ha fondato il proprio partito può cambiarne il nome.')}</p>`}</article>`;
  return card({ className: 'pl-cat-struttura', kicker: 'IL PARTITO COME STRUTTURA · FONDAZIONE, FUSIONE, IDENTITÀ', title: 'Scissioni, nuovi partiti, fusioni e cambi di nome', body: `<div class="pl-ops">${found}${foundOnly ? '' : merge}${foundOnly ? '' : rename}</div><p class="sx-note">Seggi, territori, consenso, organizzazione e finanze cambiano davvero: il partito reale resta un riferimento, ciò che nasce nella tua partita è simulato.</p>` });
}

function chronicleCard(view) {
  const items = [...view.history.map(item => `<li><small>sett. ${item.week}</small> ${esc(item.text)}</li>`), ...view.closed.map(item => `<li><small>sett. ${item.week}</small> ${esc(item.title)} — <em>${esc(item.outcome)}</em></li>`)];
  if (!items.length) return '';
  return card({ className: 'pl-cat-memoria', kicker: 'MEMORIA INTERNA', title: 'Cosa è successo di recente', body: `<ul class="pl-notes">${items.slice(0, 14).join('')}</ul>` });
}

// What cannot wait, on one line under the state of the party: the requests to answer, an area that is thinking of leaving, the congress under way, a rebuilding plan.
function urgentStrip(view) {
  const items = [
    view.requests.length ? ['bad', `${view.requests.length} ${view.requests.length === 1 ? 'richiesta aperta' : 'richieste aperte'} da gestire`] : null,
    ...view.currents.filter(item => item.leaving).map(item => ['bad', `${item.label} valuta la rottura`]),
    view.congress ? ['warn', `Congresso: voto tra ${weeksLabel(view.congress.weeksLeft)}`] : null,
    view.rebuild ? ['good', `Ricostruzione al ${view.rebuild.progress}%`] : null
  ].filter(Boolean);
  return items.length ? `<ul class="pl-alerts" role="status" aria-label="Avvisi del partito">${items.map(([tone, text]) => `<li class="tone-${tone}">${esc(text)}</li>`).join('')}</ul>` : '';
}

// The functions of the party and who holds them: read from the appointments of the career (the same ones named in People and lists), with the compatibility of each holder and a way to the page where they are changed.
function positionsCard(state) {
  const held = state.game?.appointments ?? {};
  if (!state.people) return '<p class="quiet-copy">Le persone del partito compaiono con la prima settimana di gioco.</p>';
  const who = new Map((state.people.people ?? []).map(person => [person.id, person])), effects = (state.game?.appointmentLog ?? []);
  const rows = PEOPLE_POSITIONS.map(position => {
    const holder = held[position.id], person = holder ? who.get(holder.personId) : null, fit = holder?.fit ?? 0, last = holder ? effects.find(item => item.positionId === position.id && item.personId === holder.personId) : null;
    const needs = Object.entries(position.weights).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([skill]) => `<span>${esc(SKILLS[skill]?.label ?? SKILLS[skill] ?? skill)}</span>`).join(' · ');
    return `<li class="${holder ? 'is-held' : 'is-vacant'}">${holder ? `<span class="pp-face" aria-hidden="true">${avatarSvg(avatarOf({ id: holder.personId, gender: person?.gender ?? null }), { size: 48, label: '' })}</span>` : `<span class="ro-ghost" aria-hidden="true">${glyph('user', 20)}</span>`}<div><strong>${esc(position.label)}</strong><small>${esc(position.note)}</small>${holder ? `<b>${esc(holder.name)}</b><span class="pl-post-fit"><span>compatibilità</span>${bar(fit, fit >= 60 ? 'good' : fit < 45 ? 'bad' : '')}<b>${num(fit, 0)}</b></span>${last?.effects?.length ? `<small>${last.effects.map(esc).join(' · ')}</small>` : ''}` : `<em>Vacante</em><small><span>Serve</span> ${needs}</small>`}</div></li>`;
  }).join('');
  return `<p class="sx-note">Chi ha un incarico lavora per te ogni settimana. Nomine, sostituzioni e confronto tra i candidati si fanno in Persone e liste, con costo ed effetti prima di confermare.</p><ul class="pl-positions">${rows}</ul><button type="button" class="primary-button" data-section-tab="persone" data-section-tab-value="incarichi">Nomina o cambia i titolari</button>`;
}

export function renderPartyLife(state, filters = {}) {
  const game = state.game;
  const party = game?.party;
  const view = party ? lifeOverview(game) : null;
  // A career as an independent has no party to run, but can found one: only that operation is offered.
  if (!view && game && !party) { const ops = partyOpsAvailability(game, { neighbours: [] }); return `<div class="pl-page">${card({ className: 'pl-cat-struttura', kicker: 'INDIPENDENTE · FONDAZIONE', title: 'Fonda il tuo partito', body: `<div class="pl-ops">${opsCard(state, { currents: [] }, null, [], ops, { foundOnly: true })}</div>` })}</div>`; }
  if (!view) return empty('La vita interna del partito compare quando fai parte di un partito.');
  const neighbours = state.world ? mergeCandidates(state.world) : [];
  const ops = partyOpsAvailability(game, { neighbours });
  const rebuild = rebuildCard(view, view.secretary), chronicle = chronicleCard(view);
  const activePacts = view.pacts.filter(pact => pact.status === 'attivo').length;
  const vacant = (view.committees ?? []).filter(item => item.vacant).length;
  const lead = [...view.currents].sort((a, b) => b.strength - a.strength)[0];
  const folds = [
    foldPanel({ id: 'vita-richieste', tone: 'corallo', icon: 'megaphone', title: 'Richieste', summary: view.requests.length ? `${view.requests.length} ${view.requests.length === 1 ? 'aperta' : 'aperte'}` : 'nessuna aperta', open: view.requests.length ? 'always' : 'closed', body: requestsCard(view) }),
    foldPanel({ id: 'vita-aree', tone: 'azzurro', icon: 'users', title: 'Aree e correnti', summary: `${view.currents.length} ${view.currents.length === 1 ? 'area' : 'aree'}${lead ? ` · più forte: ${esc(lead.label)}` : ''}`, body: areasCard(view, party) }),
    foldPanel({ id: 'vita-accordi', tone: 'oro', icon: 'link', title: 'Accordi', summary: `${activePacts} in vigore`, body: pactsCard(view) }),
    foldPanel({ id: 'vita-congresso', tone: 'viola', icon: 'ballot', title: 'Congresso', summary: view.congress ? `${esc(view.congress.phaseLabel)} · voto tra ${esc(weeksLabel(view.congress.weeksLeft))}` : party.affiliation === 'founder' ? 'nessun congresso' : `prossimo: settimana ${esc(view.nextCongressWeek ?? '—')}`, body: congressCard(view, party, state) }),
    foldPanel({ id: 'vita-incarichi', tone: 'azzurro', icon: 'users', title: 'Incarichi del partito', summary: `${Object.keys(state.game?.appointments ?? {}).length} su ${PEOPLE_POSITIONS.length} assegnati`, body: positionsCard(state) }),
    foldPanel({ id: 'vita-quadri', tone: 'verde', icon: 'comitato', title: 'Quadri e comitati', summary: `${view.cadres.length} ${view.cadres.length === 1 ? 'dirigente' : 'dirigenti'} · ${vacant} ${vacant === 1 ? 'comitato vacante' : 'comitati vacanti'}`, body: cadresCard(view, party, filters) }),
    rebuild ? foldPanel({ id: 'vita-ricostruzione', tone: 'arancio', icon: 'route', title: 'Ricostruzione organizzativa', summary: view.rebuild ? `${esc(view.rebuild.label)} · ${view.rebuild.progress}%` : 'piano disponibile', body: rebuild }) : '',
    foldPanel({ id: 'vita-operazioni', tone: 'rosa', icon: 'split', title: 'Operazioni sul partito', summary: 'fondazione, fusione, nome', open: 'closed', body: opsCard(state, view, party, neighbours, ops) }),
    chronicle ? foldPanel({ id: 'vita-cronologia', tone: 'turchese', icon: 'clock', title: 'Cronologia interna', summary: `${view.history.length + view.closed.length} ${view.history.length + view.closed.length === 1 ? 'evento' : 'eventi'}`, open: 'closed', body: chronicle }) : ''
  ].join('');
  return `<div class="pl-page">${vitalsCard(view)}${urgentStrip(view)}${folds}</div>`;
}
