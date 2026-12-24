// What «Promesse» and «Programma» show at the top (Elezioni › Programma): the figures of the promises, their story, the filters; the figures of the programme, what does not hold in it, the path of a proposal. Everything is read from the
// save (program-engine.js, program-proposals.js): a promise is a commitment the game checks, a proposal is a page of the programme, and the two are never counted together.
import { PROMISE_SCOPES, PROMISE_SETTLED, PROMISE_RULES, PRIORITIES, areaIndicator, clashesOf } from '../core/program-engine.js?v=20261224-13';
import { AREA_BY_ID } from '../data/simulation/policy-rules.js?v=20261224-13';
import { CURRENT_AREAS } from '../data/simulation/career-rules.js?v=20261224-13';
import { badge, card, esc, kpi, num } from './sections-kit.js?v=20261224-13';
import { lineChart } from './charts.js?v=20261224-13';
import { glyph } from './visuals.js?v=20261224-13';

const open = item => !PROMISE_SETTLED.includes(item.status);
const weightOf = item => PRIORITIES[item.priority]?.weight ?? 1;
const lateBy = item => Math.max(0, item.currentWeek - item.dueWeek);
const mld = value => `${num(value, 1)} mld`;
export const PROGRAM_PARTS = Object.freeze([['promesse', 'Promesse', 'target'], ['programma', 'Programma', 'book']]);

export function partSwitch(active, counts) {
  return `<div class="pb-switch" role="tablist" aria-label="Promesse e programma">${PROGRAM_PARTS.map(([id, label, icon]) => `<button type="button" role="tab" aria-selected="${active === id}" class="${active === id ? 'is-on' : ''}" data-view-filter="programPart" data-view-filter-value="${id}">${glyph(icon, 18)}<span>${label}</span><i>${counts[id]}</i></button>`).join('')}</div>`;
}

// Which promises the room of the budget reaches, in the order the player gave them: the same room and the same costs the credibility uses, no other money.
export function coverageOf(promises, room) {
  let left = room; const map = {};
  for (const item of promises.filter(open).sort((a, b) => weightOf(b) - weightOf(a) || a.madeWeek - b.madeWeek)) { const cost = item.cost ?? 0; map[item.id] = left >= cost ? 'coperta' : left > 0 ? 'parziale' : 'scoperta'; left = Math.max(0, left - cost); }
  return map;
}
export const COVER = Object.freeze({ coperta: ['Dentro il margine di bilancio', 'good'], parziale: ['Coperta solo in parte', 'warning'], scoperta: ['Senza copertura', 'bad'] });

export function promiseBoard(view, promises) {
  const quality = view.credibility, of = status => promises.filter(item => item.status === status).length, live = promises.filter(open), late = live.filter(item => lateBy(item) > 0 || item.status === 'ritardata');
  const left = live.reduce((sum, item) => sum + (item.cost ?? 0) * (1 - (item.progress ?? 0) / 100), 0), tone = quality.score >= 65 ? 'good' : quality.score >= 45 ? 'warn' : 'bad';
  const kpis = [
    { label: 'Credibilità', value: `${quality.score}/100`, ring: true, bar: quality.score, tone, note: 'quanto vale oggi la tua parola' },
    { label: 'Aperte', value: String(live.length), note: `un mandato ne regge ${PROMISE_RULES.capacity}`, tone: live.length > PROMISE_RULES.capacity ? 'bad' : '' },
    { label: 'In ritardo', value: String(late.length), note: late.length ? 'oltre la scadenza' : 'nessuna oltre la scadenza', tone: late.length ? 'bad' : '' },
    { label: 'Mantenute', value: String(of('mantenuta')), tone: of('mantenuta') ? 'good' : '', note: 'dall’inizio della carriera' },
    { label: 'In parte', value: String(of('parzialmente-mantenuta')), note: 'misura sì, obiettivo no' },
    { label: 'Non mantenute', value: String(of('non-mantenuta')), tone: of('non-mantenuta') ? 'bad' : '', note: 'comprese le ritirate' },
    { label: 'Costo residuo', value: mld(left), note: 'stima: aperte, parte non realizzata' },
    { label: 'Margine di bilancio', value: mld(quality.room), note: quality.cost > quality.room ? 'non basta per tutte' : 'stima di questa settimana', tone: quality.cost > quality.room ? 'bad' : 'good' }
  ];
  const notes = quality.notes.length ? `<ul class="program-notes">${quality.notes.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : live.length ? '<p class="sx-note">Poche promesse, coperte dal bilancio e coerenti fra loro.</p>' : '';
  return `<section class="pb-board" data-promise-board aria-label="Le tue promesse in numeri"><div class="sx-kpis pb-kpis">${kpis.map(kpi).join('')}</div>${notes}${story(promises)}</section>`;
}
// The verdicts, one after the other, from the week each promise was really settled: no reconstruction, and no chart before the second one.
function story(promises) {
  const settled = promises.filter(item => ['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta'].includes(item.status) && Number.isFinite(item.settledWeek)).sort((a, b) => a.settledWeek - b.settledWeek);
  const weeks = [...new Set(settled.map(item => item.settledWeek))]; if (weeks.length < 2) return '';
  const upTo = (list, week) => settled.filter(item => list.includes(item.status) && item.settledWeek <= week).length;
  return `<div class="pb-story"><span class="section-kicker">I VERDETTI NEL TEMPO</span>${lineChart({ series: [{ label: 'Mantenute, anche in parte', color: '#6FAE8A', values: weeks.map(week => upTo(['mantenuta', 'parzialmente-mantenuta'], week)), emphasis: true }, { label: 'Non mantenute', color: '#B86F52', values: weeks.map(week => upTo(['non-mantenuta'], week)) }], labels: weeks.map(week => `S${week}`), min: 0, digits: 0, height: 150, ariaLabel: 'Promesse mantenute e non mantenute, settimana dopo settimana' })}</div>`;
}

const STATES = [['aperte', 'Aperte', open], ['ritardo', 'In ritardo', item => open(item) && (lateBy(item) > 0 || item.status === 'ritardata')], ['chiuse', 'Concluse', item => !open(item) && item.status !== 'modificata'], ['tutte', 'Tutte', () => true]];
export function promiseFilters(promises, filters) {
  const state = STATES.some(([id]) => id === filters.promiseState) ? filters.promiseState : 'aperte', area = filters.promiseArea ?? '', scope = filters.promiseScope ?? '';
  const areas = [...new Set(promises.map(item => item.area))], scopes = [...new Set(promises.map(item => item.scope))];
  const shown = promises.filter(STATES.find(([id]) => id === state)[2]).filter(item => (!area || item.area === area) && (!scope || item.scope === scope)).sort((a, b) => lateBy(b) - lateBy(a) || weightOf(b) - weightOf(a) || a.dueWeek - b.dueWeek);
  const pick = (key, label, all, list, value) => list.length > 1 ? `<label class="pb-pick"><span class="visually-hidden">${label}</span><select data-view-filter-select="${key}" aria-label="${label}"><option value="">${all}</option>${list.map(([id, text]) => `<option value="${esc(id)}"${id === value ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>` : '';
  const bar = promises.length ? `<div class="pb-filters"><div class="pb-states" role="group" aria-label="Stato delle promesse">${STATES.map(([id, label, test]) => `<button type="button" class="${state === id ? 'is-on' : ''}" aria-pressed="${state === id}" data-view-filter="promiseState" data-view-filter-value="${id}">${label} <i>${promises.filter(test).length}</i></button>`).join('')}</div>${pick('promiseArea', 'Ambito', 'Tutti gli ambiti', areas.map(id => [id, AREA_BY_ID[id]?.label ?? id]), area)}${pick('promiseScope', 'In nome di chi', 'Chiunque le abbia prese', scopes.map(id => [id, PROMISE_SCOPES[id]?.label ?? id]), scope)}</div>` : '';
  return { bar, shown, state };
}

// ---------- the programme ----------
const DONE = ['mantenuta', 'parzialmente-mantenuta'];
// The path of a proposal, read from its own fields: written, complete, covered, published, tied to a promise, carried out.
export function proposalPath(item) {
  const complete = Boolean(item.problem && item.objective && item.measures.length), result = item.linked && DONE.includes(item.linked.status);
  const steps = [['Bozza', true], ['Completa', complete], ['Sostenibile', item.assessment.level === 'solida'], ['Pubblicata', item.status === 'pubblicata'], ['Legata a una promessa', Boolean(item.linked)], ['Attuata', Boolean(result)]];
  const next = !complete ? 'Scrivi il problema che vuoi risolvere e almeno una misura.' : item.assessment.level === 'scoperta' ? 'Trova una copertura o riduci il costo prima di pubblicarla.' : item.status !== 'pubblicata' ? 'Pubblicala: solo allora gli elettori la leggono.' : result ? 'Attuata: il risultato resta nella storia della promessa.'
    : item.linked ? 'La promessa la verifica il gioco: porta avanti la misura.' : item.linkable.length ? 'Collegala a una tua promessa nella stessa area, se vuoi che ne segua l’attuazione.' : 'Se vuoi impegnarti a realizzarla, prendi una promessa nella stessa area.';
  return { steps, next };
}
export function pathLine(item) {
  const { steps, next } = proposalPath(item), at = steps.findIndex(([, done]) => !done);
  return `<div class="pb-path"><ol aria-label="Il percorso della proposta">${steps.map(([label, done], index) => `<li class="${done ? 'is-done' : index === at ? 'is-next' : ''}"><i aria-hidden="true">${done ? '✓' : ''}</i><span>${label}</span></li>`).join('')}</ol><p><b>Prossimo passo</b> ${esc(next)}</p></div>`;
}
export function programWarnings(view, state) {
  const list = (view.proposals?.list ?? []).filter(item => item.status === 'pubblicata'), out = [], seat = Boolean(state.parliament?.player?.groupId), roles = view.feasibility ?? {};
  for (const item of list) if (item.assessment.level === 'scoperta') out.push(['bad', item, item.assessment.notes[0]]);
  for (const [a, b] of clashesOf(list.flatMap(item => item.measures.map(measure => ({ area: item.area, instrument: measure.instrument }))))) { const one = list.find(item => item.area === a), two = list.find(item => item.area === b); if (one && two && !out.some(([, , text, id]) => id === `${a}|${b}`)) out.push(['warning', one, `Tira in direzione opposta a «${two.title}»: le risorse per una mancano all’altra.`, `${a}|${b}`]); }
  if (!seat && !(roles.difficulty === 0)) for (const item of list) if (item.territory === 'nazionale') out.push(['warning', item, 'È una misura nazionale: con la carica di oggi puoi sostenerla, non approvarla. La decide il Parlamento.']);
  return out;
}
// How the published programme is read from inside the party and outside: each internal area looks for its own subjects, the voters look at what works worst today.
function readings(view, state, live) {
  const currents = state.game?.party?.currents ?? [], areas = [...new Set(live.map(item => item.area))];
  if (!areas.length) return '';
  const inside = currents.map(item => { const wanted = CURRENT_AREAS[item.id] ?? [], hits = wanted.filter(id => areas.includes(id)); return { label: item.label, strength: item.strength, hits, wanted, share: wanted.length ? Math.min(1, hits.length / Math.min(2, wanted.length)) : 0.5 }; });
  const weight = inside.reduce((sum, item) => sum + item.strength, 0) || 1, support = inside.length ? Math.round(inside.reduce((sum, item) => sum + item.share * item.strength, 0) / weight * 100) : null;
  const felt = areas.map(id => ({ id, label: AREA_BY_ID[id]?.label ?? id, value: areaIndicator(state.society, id) })).filter(item => Number.isFinite(item.value)).sort((x, y) => x.value - y.value);
  const missing = [...inside].filter(item => !item.hits.length && item.wanted.length).sort((x, y) => y.strength - x.strength)[0] ?? null;
  return `<div class="pb-read"><section><h4>Sostegno interno${support === null ? '' : ` <b class="tone-${support >= 60 ? 'good' : support >= 35 ? 'warn' : 'bad'}">${support}%</b>`}</h4>${inside.length ? `<ul>${inside.map(item => `<li><span>${esc(item.label)}</span><small>${item.hits.length ? esc(item.hits.map(id => AREA_BY_ID[id]?.label ?? id).join(', ')) : 'nessuno dei suoi temi'}</small></li>`).join('')}</ul>${missing ? `<p>Per convincere ${esc(missing.label)} serve una proposta su ${esc(missing.wanted.slice(0, 3).map(id => (AREA_BY_ID[id]?.label ?? id).toLowerCase()).join(', '))}.</p>` : ''}` : '<p>Il partito non ha ancora aree interne.</p>'}</section>
    <section><h4>Quanto il Paese lo sente urgente</h4><ul>${felt.slice(0, 5).map(item => `<li><span>${esc(item.label)}</span><small>${item.value < 42 ? 'va male: tema molto sentito' : item.value < 55 ? 'così così: tema sentito' : 'va bene: sposta pochi voti'} (${num(item.value, 0)}/100)</small></li>`).join('')}</ul></section></div>`;
}
export function programBoard(view, state) {
  const info = view.proposals, list = info.list, live = list.filter(item => item.status === 'pubblicata'), warnings = programWarnings(view, state);
  const cost = live.reduce((sum, item) => sum + item.cost, 0), budget = live.filter(item => item.financing === 'bilancio').reduce((sum, item) => sum + item.cost, 0), promised = view.promises.filter(item => open(item) && !list.some(row => row.linkedPromiseId === item.id)).reduce((sum, item) => sum + (item.cost ?? 0), 0);
  const left = info.room - budget - promised, solid = live.filter(item => item.assessment.level === 'solida').length, areas = [...new Set(live.map(item => item.area))];
  const kpis = [
    { label: 'Pubblicate', value: String(live.length), note: list.length - live.length ? `${list.length - live.length} ancora in bozza` : `su ${info.limit} al massimo`, tone: live.length ? 'good' : '' },
    { label: 'Costo del programma', value: mld(cost), note: 'solo le proposte pubblicate' },
    { label: 'Con copertura solida', value: live.length ? `${solid} su ${live.length}` : '—', note: 'costo, fonte e scadenza', tone: live.length ? solid === live.length ? 'good' : 'warn' : '' },
    { label: 'Margine residuo', value: mld(left), note: 'dopo programma e promesse aperte', tone: left < 0 ? 'bad' : 'good' },
    { label: 'Legate a una promessa', value: String(list.filter(item => item.linked).length), note: 'le altre restano pagine del programma' },
    { label: 'Ambiti', value: String(areas.length), note: areas.length ? esc(areas.slice(0, 3).map(id => AREA_BY_ID[id]?.label ?? id).join(', ')) : 'ancora nessuno' }
  ];
  return `<section class="pb-board" data-program-board aria-label="Il programma in numeri"><div class="sx-kpis pb-kpis">${kpis.map(kpi).join('')}</div>${readings(view, state, live)}${warnings.length ? `<ul class="pb-warnings">${warnings.slice(0, 5).map(([tone, item, text]) => `<li class="is-${tone}">${glyph('alert', 16)}<span><b>${esc(item.title)}</b> <span>${esc(text)}</span></span></li>`).join('')}</ul>` : live.length ? '<p class="sx-note">Nessuna contraddizione tra le proposte pubblicate.</p>' : ''}</section>`;
}
