// Public policy in the interface: designing a measure, its projected bill, the Government's desk,
// the budget law and the state of the country's policy areas, security and accounts.
import { AREA_BY_ID, AREA_GROUPS, BILLION_PER_POINT, EU_DEFICIT_LIMIT, FINANCING, GOVERNMENT_LINES, INSTRUMENT_KINDS, INTENSITY, MINISTRIES, POLICY_AREAS, SOCIAL_TABLE, SPENDING_REVIEW, TERRITORIAL_TARGETS } from '../data/simulation/policy-rules.js?v=20261225-9';
import { GROUPS as SOCIAL_GROUPS } from '../core/civic-engine.js?v=20261225-9';
import { fxChips, sceneStage } from './country-scene-view.js?v=20261225-9';
import { createRadical, movementView, OUTCOMES, radicalView } from '../core/radical-change.js?v=20261225-9';
import { SEGMENTS } from '../data/simulation/society-rules.js?v=20261225-9';
import { ITALIAN_REGIONS } from '../data/regions.js?v=20261225-9';
import { areaTable, budgetImpact, evasionReport, MARGIN_DOCS, measureDesign, normalizeBudgetPlan, projectMeasure } from '../core/society-engine.js?v=20261225-9';
import { BUDGET_SECTORS, EU_CALLS, FISCAL_LEVERS, PROJECT_RULES, PROJECT_TYPES } from '../data/simulation/project-rules.js?v=20261225-9';
import { callRequirement, euView, isActive, projectQuote, projectView } from '../core/project-engine.js?v=20261225-9';
import { accordCriterion, accordKindLabel, activeMinisters, budgetReactions, groupProfile, partnerSatisfaction, stageWait } from '../core/parliament-engine.js?v=20261225-9';
import { GOVERNMENT_CAPITAL_COSTS, PARLIAMENT_TIME_COSTS } from '../data/simulation/career-rules.js?v=20261225-9';
import { glyph, resText } from './visuals.js?v=20261225-9';
import { ring, ringRow, ringTone } from './rings.js?v=20261225-9';
import { renderCabinetLife } from './cabinet-life-view.js?v=20261225-9';
import { esc, stateBadge } from './charts.js?v=20261225-9';

const numFormats = new Map();
const num = (value, digits = 1) => { let nf = numFormats.get(digits); if (!nf) { nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: digits }); numFormats.set(digits, nf); } return nf.format(Number(value ?? 0)); };
const signed = (value, digits = 1) => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${num(Math.abs(value ?? 0), digits)}`;
const option = (value, label, selected) => `<option value="${esc(value)}" ${selected ? 'selected' : ''}>${esc(label)}</option>`;
const groupsOf = parliament => ['camera', 'senato'].flatMap(chamber => parliament?.chambers?.[chamber]?.groups ?? []);
const groupName = (parliament, id) => groupsOf(parliament).find(group => group.groupId === id)?.officialName ?? id;
// The same party sits in both Chambers with a group each: the Chamber tells them apart.
const CHAMBER_TAG = { camera: 'Camera', senato: 'Senato' };
const groupTitle = (parliament, id) => { const group = groupsOf(parliament).find(item => item.groupId === id); return `${group?.officialName ?? id}${group && CHAMBER_TAG[group.chamber] ? ` · ${CHAMBER_TAG[group.chamber]}` : ''}`; };
// Majority, opposition, risk and the state of a ministry have a colour, a glyph and a word each (never the colour alone): the classes are styled in sections.css.
const satisfactionKind = value => value < 35 ? 'crisi' : value < 50 ? 'rischio' : 'stabile';
const satisfactionWord = value => value < 35 ? 'in rottura' : value < 50 ? 'inquieto' : 'saldo';
const ministerKind = item => item.playerAppointed ? 'solida' : (item.loyalty ?? 60) < 40 ? 'crisi' : (item.loyalty ?? 60) < 55 ? 'rischio' : 'stabile';
const ministerWord = item => item.playerAppointed ? 'tuo incarico' : (item.loyalty ?? 60) < 40 ? 'lealtà bassa' : (item.loyalty ?? 60) < 55 ? 'da seguire' : 'solido';
// A block that opens and closes, remembered by the interface (details[data-remember]); the summary carries the state and the cost, so what is folded is still readable.
const pmFold = (key, glyphName, title, meta, body, open = false) => `<details class="pm-block pm-fold" data-remember="${key}" ${open ? 'open' : ''}><summary><span class="pm-fold-title">${glyph(glyphName, 16)} <strong>${title}</strong></span>${meta ? `<small>${meta}</small>` : ''}</summary><div class="pm-fold-body">${body}</div></details>`;
const meterBar = (value, tone = '') => `<b class="hq-bar ${tone}"><i style="width:${Math.max(0, Math.min(100, value))}%"></i></b>`;

// ---------- the measure designer ----------
export function policyFields(design = {}, { prefix = '' } = {}) {
  const current = measureDesign({ area: design.area ?? 'sanita', ...design }) ?? measureDesign({ area: 'sanita' });
  const spec = AREA_BY_ID[current.area];
  const areas = Object.entries(AREA_GROUPS).map(([group, label]) => `<optgroup label="${esc(label)}">${POLICY_AREAS.filter(item => item.group === group).map(item => option(item.id, item.label, item.id === current.area)).join('')}</optgroup>`).join('');
  const instruments = Object.entries(INSTRUMENT_KINDS).map(([id, kind]) => `<label class="policy-choice ${current.instrument === id ? 'active' : ''}"><input type="radio" name="instrument" value="${id}" ${current.instrument === id ? 'checked' : ''} /><span class="pc-text"><span class="pc-head"><strong class="pc-title">${esc(spec.instruments[id])}</strong><em class="pc-kind">${esc(kind.label)}</em></span><small class="pc-desc">${esc(kind.detail)}</small></span></label>`).join('');
  const financing = Object.entries(FINANCING).filter(([id]) => id !== 'ue' || spec.euFunds).map(([id, item]) => option(id, item.label, current.financing === id)).join('');
  const cuts = POLICY_AREAS.filter(item => item.id !== current.area).map(item => option(item.id, item.label, current.cutArea === item.id)).join('');
  const targets = spec.forcedTarget ? option(spec.forcedTarget, TERRITORIAL_TARGETS.find(item => item.id === spec.forcedTarget).label, true) : [...TERRITORIAL_TARGETS.map(item => option(item.id, item.label, current.target === item.id)), `<optgroup label="Una sola regione">${ITALIAN_REGIONS.map(name => option(name, name, current.target === name)).join('')}</optgroup>`].join('');
  const segments = [option('tutti', 'Tutti i cittadini', current.segment === 'tutti'), ...SEGMENTS.map(item => option(item.id, item.label, current.segment === item.id))].join('');
  const step = (id, glyphName, title, hint, body) => `<section class="pf-step" data-pf-step="${id}"><h4 class="pf-title">${glyph(glyphName, 15)}<span>${title}</span><small>${hint}</small></h4>${body}</section>`;
  return `<div class="policy-fields" data-policy-fields${prefix ? ` data-prefix="${esc(prefix)}"` : ''}>
    ${step('tema', 'ballot', 'Tema e strumento', 'di che cosa si occupa e con quale leva', `<label>Tema<select name="area" data-policy-area>${areas}</select></label>
    <fieldset class="policy-instruments"><legend>Strumento</legend>${instruments}</fieldset>`)}
    ${step('portata', 'map', 'Portata e territorio', 'quanto è ampia e dove vale', `<div class="policy-row">
      <label>Portata<select name="intensity">${INTENSITY.map(item => option(item.level, item.label, current.intensity === item.level)).join('')}</select></label>
      <label>Territorio<select name="target">${targets}</select></label>
    </div>`)}
    ${step('copertura', 'money', 'Copertura e destinatari', 'chi paga e chi ne beneficia', `<div class="policy-row">
      <label>Copertura<select name="financing" data-policy-financing>${financing}</select></label>
      <label ${current.financing === 'tagli' ? '' : 'hidden'} data-policy-cut>Settore da tagliare<select name="cutArea">${cuts}</select></label>
      <label>Chi favorire<select name="segment">${segments}</select></label>
    </div>`)}
  </div>`;
}
export function designFromForm(form) {
  const data = new FormData(form);
  return measureDesign({ area: data.get('area'), instrument: data.get('instrument'), intensity: data.get('intensity'), financing: data.get('financing'), cutArea: data.get('cutArea'), target: data.get('target'), segment: data.get('segment') });
}
// One line of the projected bill: what it is, the value before and after the measure, and in words whether it gets better or worse (never the colour alone).
const beforeAfter = (label, before, after, delta, higherIsBetter, note = '', alert = false) => {
  const better = Math.abs(delta) < 0.005 ? 0 : (delta > 0) === higherIsBetter ? 1 : -1;
  return `<li class="${alert || better < 0 ? 'bad' : better > 0 ? 'good' : ''}"><span class="ba-label">${esc(label)}</span><span class="ba-values">${esc(before)} <i aria-hidden="true">→</i> <b>${esc(after)}</b></span><span class="ba-verdict">${better > 0 ? '▲ migliora' : better < 0 ? '▼ peggiora' : '● invariato'}</span>${note ? `<small class="ba-note">${esc(note)}</small>` : ''}</li>`;
};
// The projected bill of a design, readable before any vote.
export function policyPreview(society, design) {
  if (!society || !design) return '';
  const p = projectMeasure(society, design);
  if (!p) return '';
  const finance = society.publicFinance;
  const over = p.deficitAfter > EU_DEFICIT_LIMIT;
  const regions = Object.entries(p.regionDeltas ?? {}).sort((a, b) => b[1] - a[1]);
  const best = regions.slice(0, 3), worst = regions.slice(-3).reverse();
  const people = (list, tone) => list.length ? list.map(item => `<li class="${tone}"><strong>${esc(item.label)}</strong><span>${esc(item.reason ?? '')}</span><b>${signed(item.delta)}</b></li>`).join('') : `<li class="quiet">${tone === 'good' ? 'Nessun gruppo ne beneficia in modo evidente' : 'Nessun gruppo penalizzato in modo evidente'}</li>`;
  const security = p.security ? `<div class="preview-security">${glyph('shield', 14)} Sicurezza a regime: criminalità ${num(society.security.crime, 0)} → <b>${num(p.crimeAfter, 0)}</b> · sicurezza percepita ${num(society.security.perceived, 0)} → <b>${num(p.perceivedAfter, 0)}</b></div>` : '';
  return `<div class="policy-preview">
    <div class="preview-headline">
      <div class="preview-cost"><small>COSTO</small><strong>${num(p.billions)} mld</strong><span>${num(p.cost)} punti di margine</span></div>
      <div class="preview-cover ${p.covered ? 'good' : 'bad'}"><small>COPERTURA</small><strong>${p.covered ? 'Trovata' : 'Mancante'}</strong><span>${p.covered ? esc(FINANCING[p.design.financing].detail) : 'senza coperture gli effetti si riducono'}</span></div>
    </div>
    <div class="preview-rings" aria-label="Costi, tempi e rischi in sintesi">${ring({ value: p.covered ? 100 : 20, display: p.covered ? 'Sì' : 'No', label: 'Copertura', size: 'sm', tone: p.covered ? 'good' : 'bad' })}${ring({ value: Math.min(100, Math.round(p.controversy * 100)), label: 'Polemica', sub: p.controversy >= 0.9 ? 'alta' : p.controversy >= 0.5 ? 'media' : 'bassa', size: 'sm', tone: p.controversy >= 0.9 ? 'bad' : p.controversy >= 0.5 ? 'warn' : 'good' })}${ring({ value: Math.min(100, Math.round(p.deficitAfter / EU_DEFICIT_LIMIT * 100)), display: `${num(p.deficitAfter, 1)}%`, label: 'Deficit', sub: `soglia ${num(EU_DEFICIT_LIMIT, 0)}%`, size: 'sm', tone: over ? 'bad' : p.deficitAfter / EU_DEFICIT_LIMIT > 0.85 ? 'warn' : 'good' })}${ring({ value: Math.min(100, Math.round(p.phaseIn / 20 * 100)), display: `${p.phaseIn}`, label: 'Tempi', sub: 'settimane a regime', size: 'sm', tone: 'neutral' })}</div>
    <ul class="preview-ba" aria-label="Prima e dopo la misura">
      ${beforeAfter('Margine di bilancio', num(finance.headroom, 0), num(p.headroomAfter, 0), p.headroomAfter - finance.headroom, true, 'punti di margine')}
      ${beforeAfter('Deficit', `${num(society.economy.deficit, 2)}%`, `${num(p.deficitAfter, 2)}%`, p.deficitAfter - society.economy.deficit, false, over ? 'oltre il 3%: rischio richiamo europeo' : 'entro la soglia europea', over)}
      ${beforeAfter('Spread', num(finance.spread, 0), num(p.spreadAfter, 0), p.spreadAfter - finance.spread, false, 'punti base (simulati)')}
      ${beforeAfter(p.areaLabel, num(p.areaBefore, 0), num(p.areaAfter, 0), p.areaAfter - p.areaBefore, true, `a regime in ${p.phaseIn} settimane${p.lasting ? '' : ', poi svanisce in parte'}`)}
      <li class="${p.satisfactionDelta < 0 ? 'bad' : 'good'}"><span class="ba-label">Cittadini a regime</span><span class="ba-values"><b>${signed(p.satisfactionDelta)}</b> <small>soddisfazione media</small></span><span class="ba-verdict">${p.satisfactionDelta < 0 ? '▼ peggiora' : p.satisfactionDelta > 0 ? '▲ migliora' : '● invariata'}</span></li>
    </ul>
    ${security}
    <div class="preview-people"><div><span class="section-kicker">CHI CI GUADAGNA</span><ul>${people(p.winners, 'good')}</ul></div><div><span class="section-kicker">CHI CI PERDE</span><ul>${people(p.losers, 'bad')}</ul></div></div>
    <div class="preview-regions"><span>${glyph('map', 14)} Più beneficiate: ${best.map(([name, delta]) => `<b>${esc(name)}</b> ${signed(delta)}`).join(' · ')}</span><span>${glyph('map', 14)} Meno toccate: ${worst.map(([name, delta]) => `<b>${esc(name)}</b> ${signed(delta)}`).join(' · ')}</span></div>
    <div class="preview-risks" data-policy-risks><span class="section-kicker">RISCHI E CONTROINDICAZIONI</span><ul>${[!p.covered ? 'Senza copertura gli effetti si riducono e il bilancio ne risente.' : '', over ? 'Il deficit supera il 3%: rischio di richiamo europeo e di tensione sullo spread.' : '', p.controversy >= 0.9 ? 'Misura molto divisiva: attesa forte opposizione e polemica nei sondaggi.' : p.controversy >= 0.5 ? 'Misura contestata da una parte dell’elettorato e dei gruppi.' : '', !p.lasting ? 'Gli effetti svaniscono in parte con il tempo: serve rinnovarla.' : '', p.satisfactionDelta < 0 ? 'La soddisfazione media dei cittadini scende a regime.' : '', worst.length && regions.at(-1)?.[1] < 0 ? `Alcune regioni ne risentono (${esc(worst[0][0])}).` : ''].filter(Boolean).map(text => `<li>${text}</li>`).join('') || '<li class="quiet">Nessun rischio rilevante per questa configurazione.</li>'}</ul></div>
    <p class="parliament-note">Copertura: ${esc(FINANCING[p.design.financing].detail)} · Polemica attesa ${p.controversy >= 0.9 ? 'alta' : p.controversy >= 0.5 ? 'media' : 'bassa'}. Stime della simulazione, non previsioni reali.</p>
  </div>`;
}

// ---------- the budget law ----------
// A slider with its value always in sight: the output shows the level (and, for a sector, what it costs), the scale names the two ends.
const SECTOR_UNIT = sector => AREA_BY_ID[sector.area].base / 24 * 3 * BILLION_PER_POINT;
export function rangeText(input) {
  const value = Number(input.value);
  const sector = BUDGET_SECTORS.find(item => input.name === `sector-${item.id}`);
  if (sector) return value === 0 ? 'Invariato' : `${signed(value, 0)} · ${signed(value * SECTOR_UNIT(sector), 1)} mld`;
  if (input.name === 'funding') return `${value}% del budget previsto`;
  const lever = FISCAL_LEVERS.find(item => input.name === (item.id === 'taxes' ? 'taxes' : `lever-${item.id}`));
  if (lever) return value === 0 ? (lever.min < 0 ? 'Invariate' : 'Invariati') : `${signed(value, 0)} · ${value > 0 ? lever.high : lever.low}`;
  return String(value);
}
const slider = ({ name, label, min, max, value, low, high, detail = '', step = 1 }) => {
  const id = `range-${name}`;
  const text = rangeText({ name, value });
  return `<div class="budget-field slider-field"><div class="slider-head"><label for="${id}">${esc(label)}</label><output for="${id}" data-range-out>${esc(text)}</output></div>
    <input id="${id}" type="range" name="${esc(name)}" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${esc(text)}" data-range />
    <div class="slider-scale" aria-hidden="true"><small>${esc(low)}</small><small>${esc(high)}</small></div>${detail ? `<small class="field-detail">${esc(detail)}</small>` : ''}</div>`;
};
export function budgetFields(input = {}) {
  const plan = normalizeBudgetPlan(input);
  const groups = Object.entries(AREA_GROUPS).map(([id, label]) => `<div class="budget-field"><span>${esc(label)}</span><div class="segmented" role="group" aria-label="${esc(label)}">${[[-1, 'Taglio'], [0, 'Invariato'], [1, 'Aumento']].map(([value, text]) => `<label class="${plan.allocations[id] === value ? 'active' : ''}"><input type="radio" name="alloc-${id}" value="${value}" ${plan.allocations[id] === value ? 'checked' : ''} />${text}</label>`).join('')}</div></div>`).join('');
  const sectors = BUDGET_SECTORS.map(sector => slider({ name: `sector-${sector.id}`, label: sector.label, min: -3, max: 3, value: plan.sectors[sector.id], low: 'Taglio', high: 'Aumento' })).join('');
  const levers = FISCAL_LEVERS.map(lever => slider({ name: lever.id === 'taxes' ? 'taxes' : `lever-${lever.id}`, label: lever.label, min: lever.min, max: lever.max, value: lever.id === 'taxes' ? plan.taxes : plan.levers[lever.id], low: lever.low, high: lever.high, detail: lever.detail })).join('');
  return `<div class="budget-fields"><fieldset class="budget-group"><legend>Spesa per grandi aree</legend>${groups}</fieldset><fieldset class="budget-group"><legend>Stanziamenti e tagli per settore</legend><div class="slider-grid">${sectors}</div></fieldset><fieldset class="budget-group"><legend>Politica economica: tasse, accise, agevolazioni, controlli, regole</legend><div class="slider-grid">${levers}</div></fieldset></div>`;
}
export function planFromForm(form) {
  const data = new FormData(form);
  return {
    allocations: Object.fromEntries(Object.keys(AREA_GROUPS).map(id => [id, Number(data.get(`alloc-${id}`) ?? 0)])),
    sectors: Object.fromEntries(BUDGET_SECTORS.map(sector => [sector.id, Number(data.get(`sector-${sector.id}`) ?? 0)])),
    levers: Object.fromEntries(FISCAL_LEVERS.filter(lever => lever.id !== 'taxes').map(lever => [lever.id, Number(data.get(`lever-${lever.id}`) ?? 0)])),
    taxes: Number(data.get('taxes') ?? 0)
  };
}
// «Controlli e sanzioni» (the fight against evasion) in the budget law: what the chosen level yields, costs and risks, with the engine's own numbers (society-engine evasionReport).
function evasionCard(society, level) {
  if (!level) return '<p class="parliament-note" data-evasion-hint>Controlli e sanzioni invariati: alzando la leva compare qui cosa rendono, quanto costano e con quale rischio.</p>';
  const r = evasionReport(society, level);
  const row = (label, value, tone = '') => `<li><span>${esc(label)}</span><b class="${tone}">${value}</b></li>`;
  return `<details class="margin-why evasion-card" data-evasion-card open><summary>Lotta all’evasione · ${esc(r.label)} <small>(livello ${r.level})</small></summary><ul class="margin-list">${row('Gettito atteso', `${signed(r.revenue, 2)} <small>di deficit in meno</small>`, 'good')}${row('Margine di bilancio', `${signed(r.marginGain, 1)}`, 'good')}${row('Probabilità che il recupero arrivi in ritardo o a metà', `${num(r.shortfallChance * 100, 0)}%`, 'bad')}${row('Se non arriva, il buco finisce in deficit', `${signed(r.shortfallCost, 2)}`, 'bad')}${row('Effetto netto atteso sul deficit', `${signed(r.expectedDeficit, 2)}`, r.expectedDeficit <= 0 ? 'good' : 'bad')}${row('Tempi di riscossione', `<small>circa</small> ${r.phaseInWeeks} <small>settimane</small>`)}${row('Costo dei controlli', `${num(r.adminCostFactor * 100, 0)}% <small>di una spesa ordinaria</small>`)}${row('Crescita', signed(r.growth, 3), 'bad')}${row('Imprese (umore)', signed(r.moods.imprese, 1), 'bad')}${row('Cittadini più fragili (umore)', signed(r.moods.fragili, 1), 'good')}${row('Giustizia e legalità (otto settimane)', signed(r.justice, 1), 'good')}</ul><small>Gettito incerto e lento: le imprese lo vivono come un peso. Una legge finanziata con il recupero dell’evasione impegna il ${num(r.lawFinancingShare * 100, 0)}% del margine che servirebbe in deficit. I tributi locali dipendono dai comuni e non sono in questa leva.</small></details>`;
}
export function budgetPreview(society, plan, parliament = null) {
  if (!society) return '';
  const b = budgetImpact(society, plan);
  const label = id => SEGMENTS.find(item => item.id === id)?.label ?? id;
  const reactions = parliament ? budgetReactions(parliament, b.plan) : [];
  const against = reactions.filter(item => item.score <= -0.15).slice(0, 3), favour = reactions.filter(item => item.score >= 0.15).slice(0, 3);
  const eco = (name, value, digits = 2) => `<span>${esc(name)} <b class="${value > 0.005 ? 'good' : value < -0.005 ? 'bad' : ''}">${signed(value, digits)}</b></span>`;
  const ecoRow = (name, value) => `<li class="${value > 0.005 ? (name === 'crescita' ? 'good' : 'bad') : value < -0.005 ? (name === 'crescita' ? 'bad' : 'good') : ''}"><span class="ba-label">${esc(name[0].toUpperCase() + name.slice(1))}</span><span class="ba-values"><b>${signed(value, 2)}</b> <small>punti</small></span><span class="ba-verdict">${Math.abs(value) < 0.005 ? '● invariata' : (value > 0) === (name === 'crescita') ? '▲ migliora' : '▼ peggiora'}</span></li>`;
  return `<div class="policy-preview"><div class="preview-headline">
    <div class="preview-cost"><small>SPESA NETTA</small><strong>${signed(b.spending, 2)}</strong><span>unità di spesa · gettito ${signed(b.revenue, 2)}</span></div>
    <div class="preview-cover ${b.overLimit ? 'bad' : 'good'}"><small>DEFICIT</small><strong>${b.overLimit ? 'Oltre il 3%' : 'Entro la soglia'}</strong><span>${b.overLimit ? 'Bruxelles chiederà correzioni' : 'entro la soglia europea'}</span></div></div>
    <ul class="preview-ba" aria-label="Prima e dopo la manovra">
      ${beforeAfter('Deficit', `${num(society.economy.deficit, 2)}%`, `${num(b.deficitAfter, 2)}%`, b.deficitAfter - society.economy.deficit, false, b.overLimit ? 'oltre il 3%' : '', b.overLimit)}
      ${beforeAfter('Margine per l’anno', num(society.publicFinance.headroom, 0), num(b.headroomAfter, 0), b.headroomAfter - society.publicFinance.headroom, true, 'spazio per nuove misure e opere')}
      ${ecoRow('crescita', b.economy.growth)}${ecoRow('prezzi', b.economy.inflation)}${ecoRow('disoccupazione', b.economy.unemployment)}
    </ul>
    <details class="margin-why" data-margin-why><summary>Come si calcola il margine di questa manovra</summary><ul class="margin-list"><li><span>Spesa netta <small>(${signed(b.spending, 2)} × ${MARGIN_DOCS.perSpending})</small></span><b class="${b.spending > 0 ? 'bad' : 'good'}">${signed(-b.spending * MARGIN_DOCS.perSpending, 1)}</b></li><li><span>Gettito <small>(${signed(b.revenue, 2)} × ${MARGIN_DOCS.perRevenue})</small></span><b class="${b.revenue >= 0 ? 'good' : 'bad'}">${signed(b.revenue * MARGIN_DOCS.perRevenue, 1)}</b></li><li><span>Nuovo anno di bilancio</span><b class="good">${signed(MARGIN_DOCS.newYear, 1)}</b></li><li><span><strong>Margine dopo la manovra</strong> <small>(${num(society.publicFinance.headroom, 0)} oggi)</small></span><b>${num(b.headroomAfter, 0)}</b></li></ul><small>Il margine è lo spazio del bilancio pubblico, non la tesoreria del partito né i tuoi fondi personali.</small></details>
    ${evasionCard(society, b.levers.sanzioni)}
    <div class="preview-people"><div><span class="section-kicker">PIÙ SODDISFATTI</span><ul>${b.winners.map(id => `<li class="good"><strong>${esc(label(id))}</strong><span>più risorse o meno oneri</span></li>`).join('') || '<li class="quiet">Nessuno in particolare</li>'}</ul></div><div><span class="section-kicker">PROTESTERANNO</span><ul>${b.losers.map(id => `<li class="bad"><strong>${esc(label(id))}</strong><span>tagli o più oneri</span></li>`).join('') || '<li class="quiet">Nessuno in particolare</li>'}</ul></div></div>
    ${parliament ? `<div class="preview-people"><div><span class="section-kicker">IN PARLAMENTO, A FAVORE</span><ul>${favour.map(item => `<li class="good"><strong>${esc(item.name)}</strong><span>${esc(item.reason)}</span></li>`).join('') || '<li class="quiet">Nessun gruppo particolarmente favorevole</li>'}</ul></div><div><span class="section-kicker">IN PARLAMENTO, CONTRARI</span><ul>${against.map(item => `<li class="bad"><strong>${esc(item.name)}</strong><span>${esc(item.reason)}</span></li>`).join('') || '<li class="quiet">Nessun gruppo particolarmente contrario</li>'}</ul></div></div>` : ''}
    <p class="parliament-note">Stime della simulazione, non previsioni reali: gli effetti arrivano settimana dopo settimana su aree, territori e cittadini.</p></div>`;
}

// ---------- the works of the Government and the European funds ----------
const weekDate = (state, weeks) => shortDay(new Date(Date.parse(`${state.clock.currentDate}T12:00:00Z`) + weeks * 7 * 86400000).toISOString().slice(0, 10));
export function requestFromForm(form) {
  const data = new FormData(form);
  const financing = String(data.get('financing') ?? 'bilancio');
  return { type: String(data.get('type') ?? 'ospedale'), region: String(data.get('region') ?? ''), funding: Number(data.get('funding') ?? PROJECT_RULES.fundingDefault), financing: financing.startsWith('ue:') ? 'ue' : 'bilancio', callId: financing.startsWith('ue:') ? financing.slice(3) : null };
}
export function projectPreview(state, request) {
  const society = state.society;
  if (!society) return '';
  const q = projectQuote(society, request, state.parliament?.government);
  if (!q.type) return `<p class="parliament-note">${esc(q.problems[0])}</p>`;
  const type = PROJECT_TYPES[q.type];
  const gains = Object.entries(q.regional).map(([indicator, value]) => `${esc(indicator)} +${num(value, 0)}`).join(' · ');
  return `<div class="preview-kpis">
    <div><small>COSTO</small><strong>${num(q.cost, 1)} punti · ${num(q.billions, 1)} mld</strong><span>${q.financing === 'ue' ? `Stato ${num(q.statePart, 1)} + fondi UE ${num(q.euShare, 1)}` : 'tutto a carico del bilancio'}</span></div>
    <div class="${q.problems.some(item => /margine/.test(item)) ? 'bad' : ''}"><small>IMPEGNO INIZIALE</small><strong>−${num(q.marginUse, 1)} di margine</strong><span>margine ${num(society.publicFinance.headroom, 0)} → ${num(q.headroomAfter, 0)}</span></div>
    <div><small>TEMPI</small><strong>~${q.weeks} settimane</strong><span>rischio di ritardo settimanale ${num(q.delayRisk * 100, 1)}%</span></div>
    <div><small>QUALITÀ ATTESA</small><strong>${num(q.quality * 100, 0)}/100</strong><span>${esc(gains)} in ${esc(q.region || 'regione')} a opera finita</span></div></div>
    <p class="parliament-note">Ministero ${esc(q.ministry)} · competenza ${num(q.competence, 0)}. ${esc(type.stages)}. Un budget sotto il 100% allunga i tempi e fa sforare; sopra il 100% accelera.</p>
    ${q.problems.map(text => `<p class="parliament-note danger">${glyph('alert', 14)} ${esc(text)}</p>`).join('')}`;
}
const segmentLabel = id => SEGMENTS.find(item => item.id === id)?.label ?? id;
// What an active or finished public work stands for: how it is covered, who runs it, where it lands and what it means politically.
function projectFacts(project) {
  const type = PROJECT_TYPES[project.type];
  if (!type) return '';
  const cover = project.financing === 'ue' ? `Stato ${num(project.cost - (project.euShare ?? 0), 1)} + fondi UE ${num(project.euShare ?? 0, 1)} punti` : 'Bilancio dello Stato';
  const gains = Object.entries(type.regional).map(([indicator, weight]) => `${indicator} +${num(type.gain * weight, 0)}`).join(' · ');
  const pleased = (type.pleased ?? []).map(segmentLabel).join(', ');
  const late = project.delayWeeks ? ` · ${project.delayWeeks} sett. di ritardo già pesano` : '';
  return `<dl class="project-facts"><div><dt>Copertura</dt><dd>${esc(cover)}</dd></div><div><dt>Ministero</dt><dd>${esc(project.minister ?? '—')}</dd></div><div><dt>Territorio</dt><dd>${esc(project.region)} · ${esc(gains)} a opera finita</dd></div><div><dt>Conseguenze politiche</dt><dd>${pleased ? `Piace a ${esc(pleased)}` : 'Nessun gruppo in particolare'}${esc(late)}; ritardi e sforamenti abbassano la qualità finale e con essa il consenso che l’opera porta</dd></div></dl>`;
}
const PROJECT_TONE = { progettazione: 'stabile', gara: 'stabile', cantiere: 'stabile', collaudo: 'crescita', completato: 'solida', sospeso: 'calo' };
function projectRow(state, project, { canAct }) {
  const week = state.game?.week?.index ?? 0;
  const active = isActive(project);
  const call = project.callId ? state.society.publicFinance.eu?.calls?.find(item => item.id === project.callId) : null;
  const flags = [project.delayWeeks ? `${project.delayWeeks} sett. di ritardo` : '', project.overruns ? `${project.overruns} sforament${project.overruns === 1 ? 'o' : 'i'}` : '', project.pending ? 'decisione in attesa: sforamento dei costi' : '', project.scope < 1 ? 'ridimensionata' : '', call ? `fondi UE · ${call.title}` : ''].filter(Boolean);
  const funding = active && ['progettazione', 'gara'].includes(project.stage) && canAct
    ? `<form data-project-funding-form data-project-id="${esc(project.id)}" class="project-funding">${slider({ name: 'funding', label: 'Budget', min: PROJECT_RULES.fundingMin, max: PROJECT_RULES.fundingMax, step: PROJECT_RULES.fundingStep, value: project.funding, low: `${PROJECT_RULES.fundingMin}%`, high: `${PROJECT_RULES.fundingMax}%` })}<button class="secondary-button" type="submit">Cambia budget · 1 giorno · 1 cap.</button></form>` : '';
  const result = project.result ? `<small>Qualità finale ${num(project.result.quality * 100, 0)}/100${project.result.late ? ` · ${project.result.late} settimane di ritardo` : ''} · ${Object.entries(project.result.gains).map(([indicator, value]) => `${esc(indicator)} +${num(value, 1)}`).join(', ')}</small>` : '';
  return `<li class="project-row ${project.stage}"><div class="project-head">${glyph(project.icon, 18)}<div><strong>${esc(project.title)}</strong><small>${esc(project.stageLabel)} · ${num(project.cost, 1)} punti (${num(project.billions, 1)} mld) · budget ${project.funding}% · ${project.financing === 'ue' ? 'cofinanziata UE' : 'bilancio'}</small></div>${stateBadge(PROJECT_TONE[project.stage] ?? 'stabile', active ? `${num(project.progress, 0)}%` : project.stageLabel)}</div>
    ${projectFacts(project)}
    ${active ? `<div class="project-progress">${meterBar(project.progress)}<small>${project.weeksLeft} settimane alla fine, a ritmo attuale (circa ${weekDate(state, project.weeksLeft)})</small></div>` : ''}${flags.length ? `<small class="project-flags">${esc(flags.join(' · '))}</small>` : ''}${result}${funding}
    ${active && canAct ? `<div class="project-actions"><button class="text-link" data-project-stop="${esc(project.id)}">Sospendi l’opera · 1 giorno · 2 cap.</button></div>` : ''}</li>`;
}
export function projectsPanel(state) {
  const society = state.society;
  const government = state.parliament?.government;
  if (!society || !government) return '';
  const canAct = government.primeMinister === 'player' && ['active', 'crisis'].includes(government.status);
  const projects = projectView(society);
  const week = state.game?.week?.index ?? 0;
  const eu = euView(society, week);
  const awarded = eu.calls.filter(call => call.status === 'assegnato');
  const active = projects.filter(item => isActive(item));
  const done = projects.filter(item => !isActive(item)).slice(-4).reverse();
  const financingOptions = `<option value="bilancio">Bilancio dello Stato</option>${awarded.map(call => `<option value="ue:${esc(call.id)}">Fondi UE · ${esc(call.title)} (restano ${num(call.remaining, 1)} punti)</option>`).join('')}`;
  const form = canAct ? `<form data-project-form class="project-form"><div class="project-form-grid"><label>Opera<select name="type" data-project-type>${Object.values(PROJECT_TYPES).map(type => option(type.id, `${type.label} · ${type.base} punti`, type.id === 'ospedale')).join('')}</select></label>
      <label>Regione<select name="region">${ITALIAN_REGIONS.map(name => option(name, name, name === (state.society.homeRegion ?? 'Lombardia'))).join('')}</select></label>
      <label>Finanziamento<select name="financing">${financingOptions}</select></label></div>
      ${slider({ name: 'funding', label: 'Budget dell’opera', min: PROJECT_RULES.fundingMin, max: PROJECT_RULES.fundingMax, step: PROJECT_RULES.fundingStep, value: PROJECT_RULES.fundingDefault, low: `${PROJECT_RULES.fundingMin}% (tagliata)`, high: `${PROJECT_RULES.fundingMax}% (abbondante)`, detail: 'Un budget sotto il 100% risparmia ora ma allunga i tempi e fa sforare i costi; sopra il 100% accelera e migliora il risultato.' })}
      <div data-project-preview>${projectPreview(state, { type: 'ospedale', region: state.society.homeRegion ?? 'Lombardia', funding: PROJECT_RULES.fundingDefault })}</div>
      <button class="primary-button" type="submit">Avvia l’opera · 2 giorni · 3 cap.</button></form>` : '';
  return `<div class="pm-block projects-block"><h3>${glyph('bridge', 16)} Opere pubbliche · ${active.length} in corso</h3>
    <p class="parliament-note">Ospedali, ferrovie, scuole e poli industriali: li proponi, li finanzi dal margine di bilancio o da un bando europeo, li vedi crescere settimana dopo settimana (ritardi, sforamenti) e danno risultati solo a opera finita. Margine di bilancio ora: ${num(society.publicFinance.headroom, 0)}/100.</p>
    ${active.length ? `<ul class="project-list">${active.map(project => projectRow(state, project, { canAct })).join('')}</ul>` : '<p class="quiet-copy">Nessuna opera in corso.</p>'}
    ${done.length ? `<details class="pm-block"><summary>${glyph('clock', 16)} Opere concluse o sospese (${done.length})</summary><ul class="project-list">${done.map(project => projectRow(state, project, { canAct: false })).join('')}</ul></details>` : ''}${form ? `<details class="pm-block pm-fold" data-remember="gov-project-new"><summary><span class="pm-fold-title">${glyph('bridge', 16)} <strong>Proponi una nuova opera</strong></span><small>${PARLIAMENT_TIME_COSTS.project} giorni · costo, tempi e rischi nell’anteprima</small></summary><div class="pm-fold-body">${form}</div></details>` : ''}</div>`;
}
export function euPanel(state) {
  const society = state.society;
  if (!society?.publicFinance?.eu?.calls?.length) return society && state.parliament?.government?.primeMinister === 'player' ? '<div class="pm-block eu-block"><h3>' + glyph('flag', 16) + ' Fondi europei</h3><p class="quiet-copy">Nessun bando aperto: Bruxelles ne pubblica uno ogni pochi mesi. Per candidarsi serve una riforma recente nel settore del bando.</p></div>' : '';
  const week = state.game?.week?.index ?? 0;
  const eu = euView(society, week);
  const canAct = state.parliament?.government?.primeMinister === 'player' && ['active', 'crisis'].includes(state.parliament.government.status);
  const status = { aperto: ['stabile', 'Aperto'], candidato: ['rischio', 'In valutazione'], assegnato: ['solida', 'Assegnato'], respinto: ['calo', 'Respinto'], scaduto: ['calo', 'Scaduto'], chiuso: ['stabile', 'Chiuso'] };
  const rows = eu.calls.slice(0, 5).map(call => {
    const [tone, text] = status[call.status] ?? ['stabile', call.status];
    const req = call.requirement;
    const lines = [
      call.status === 'aperto' ? `Scade tra ${Math.max(0, call.deadlineWeek - week)} settimane · richiede una riforma su ${call.template.areas.slice(0, 3).map(id => AREA_BY_ID[id]?.label.toLowerCase()).filter(Boolean).join(', ')}: ${req?.reform ? `presente («${req.reform.title}»)` : 'manca'}${req && !req.accounts ? ' · procedura per deficit eccessivo aperta' : ''}` : '',
      call.status === 'candidato' ? `Decisione tra ${Math.max(0, call.decideWeek - week)} settimane (riforma presentata: ${call.reform})` : '',
      call.status === 'assegnato' ? `Impegnati ${num(call.committed, 1)} su ${num(call.amount, 1)} punti · cofinanziamento ${Math.round(call.cofinance * 100)}% a carico dello Stato · da spendere entro ${Math.max(0, call.spendByWeek - week)} settimane · rendiconti presentati ${call.reports}${call.reportDueWeek && call.committed > 0 ? ` (prossimo entro ${Math.max(0, call.reportDueWeek + 5 - week)} settimane)` : ''}${call.missed ? ` · ${call.missed} mancati` : ''}` : '',
      call.lost ? `Perduti ${num(call.lost, 1)} punti non impegnati` : ''
    ].filter(Boolean).join(' · ');
    const actions = canAct ? `${call.status === 'aperto' ? `<button class="secondary-button" data-eu-apply="${esc(call.id)}" ${req?.ok ? '' : 'disabled'}>Candida l’Italia · 1 giorno · 2 cap.</button>` : ''}${call.status === 'assegnato' && call.committed > 0 ? `<button class="secondary-button" data-eu-report="${esc(call.id)}">Presenta il rendiconto · 1 giorno · 1 cap.</button>` : ''}` : '';
    return `<li class="eu-row"><div><strong>${esc(call.title)}</strong><small>${num(call.amount, 1)} punti (${num(call.billions, 1)} mld) · opere finanziabili: ${call.template.projects.map(id => esc(PROJECT_TYPES[id].label.toLowerCase())).join(', ')}</small><small>${esc(lines)}</small></div>${stateBadge(tone, text)}${actions}</li>`;
  }).join('');
  return `<div class="pm-block eu-block"><h3>${glyph('flag', 16)} Fondi europei · ricevuti ${num(eu.received, 1)} · perduti ${num(eu.lost, 1)}</h3>
    <p class="parliament-note">Bruxelles apre bandi per settore. Si partecipa con una riforma recente, si cofinanzia con il bilancio, si spende in opere e si rendiconta ogni sei mesi: i fondi non impegnati o non rendicontati tornano indietro e pesano su rapporti con la Commissione e spread.</p><ul class="eu-list">${rows}</ul></div>`;
}

// ---------- the accord of the coalition ----------
// The commitments the allies obtained for their support: what, by when, how it is verified, where it stands; the requests to answer while the programme is negotiated.
const ACCORD_STATUS = Object.freeze({ aperto: ['stabile', 'In corso'], rinviato: ['rischio', 'Rinviato'], mantenuto: ['solida', 'Mantenuto'], tradito: ['crisi', 'Tradito'], respinta: ['calo', 'Respinto'], decaduto: ['calo', 'Decaduto'] });
const shortDay = date => date ? new Date(`${date}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
function commitmentRow(c, { negotiating = false, canAnswer = false } = {}) {
  const [kind, label] = ACCORD_STATUS[c.status] ?? ACCORD_STATUS.aperto;
  const when = c.status === 'rinviato' ? `rinviato al ${shortDay(c.due)} (prima del ${shortDay(c.originalDue)})` : ['aperto'].includes(c.status) && c.due ? `entro il ${shortDay(c.due)}` : c.status === 'mantenuto' || c.status === 'tradito' ? `${shortDay(c.closedAt)}` : '';
  const evidence = c.evidence?.title ? ` · «${esc(c.evidence.title)}»` : c.evidence?.portfolio ? ` · ${esc(c.evidence.portfolio)}` : '';
  const answers = negotiating && canAnswer && !c.answer ? `<div class="accord-answers">${[['accolta', 'Accetta'], ...(c.kind === 'linea-rossa' ? [] : [['ridotta', 'Ridimensiona']]), ['respinta', 'Respingi']].map(([id, text]) => `<button class="secondary-button" data-accord-answer="${id}" data-accord-id="${esc(c.id)}">${text}</button>`).join('')}</div>` : '';
  return `<li class="accord-commitment ${c.status}"><div><strong>${esc(c.label)}</strong><small>${esc(accordKindLabel(c.kind))} · peso ${c.weight}/3${when ? ` · ${esc(when)}` : ''}${c.answer === 'ridotta' ? ' · accolto in forma ridotta' : ''}${evidence}</small><small>Criterio: ${esc(accordCriterion(c))}</small>${answers}</div>${stateBadge(kind, label)}</li>`;
}
// What a measure being designed would do to the accord: the red lines it crosses and the requests it answers.
export function accordWarning(conflicts) {
  if (!conflicts?.breaks?.length && !conflicts?.serves?.length) return '';
  return `<div class="accord-warning">${conflicts.breaks.map(c => `<p class="parliament-note danger">${glyph('alert', 14)} Supera una linea rossa dell’accordo: «${esc(c.label)}». L’alleato la considererebbe un tradimento.</p>`).join('')}${conflicts.serves.map(c => `<p class="parliament-note">${glyph('link', 14)} Risponde a un impegno dell’accordo: «${esc(c.label)}».</p>`).join('')}</div>`;
}
// The Government at a glance, before the forms: who leads, how stable it is, what the polls say, how the majority feels, how the accord stands, the agenda and the next deadline.
export function governmentGlance(state) {
  const parliament = state.parliament, government = parliament?.government;
  if (!government || !['active', 'crisis', 'awaiting-confidence'].includes(government.status)) return '';
  const premier = government.primeMinister === 'player';
  const mood = partnerSatisfaction(parliament);
  const stability = Number(government.stability ?? 0);
  const stabilityKind = government.status === 'crisis' || stability < 35 ? 'crisi' : stability < 50 ? 'rischio' : 'stabile';
  const commitments = government.accord?.commitments ?? [];
  const count = status => commitments.filter(c => c.status === status).length;
  const late = count('rinviato') + count('tradito');
  const year = Number(String(state.clock?.currentDate ?? '').slice(0, 4)) + (Number(String(state.clock?.currentDate ?? '').slice(5, 7)) >= 9 ? 1 : 0);
  const budgetLaw = (parliament.laws ?? []).find(law => law.kind === 'manovra' && !['approved', 'rejected', 'lapsed'].includes(law.stage));
  const budget = (government.budgetYear ?? 0) >= year ? ['stabile', `Bilancio ${year} approvato`] : budgetLaw ? ['rischio', `Bilancio ${year} all’esame delle Camere`] : ['rischio', `Bilancio ${year}: da presentare entro il 31 dicembre`];
  const decrees = (parliament.laws ?? []).filter(law => law.kind === 'decreto' && !['approved', 'rejected', 'lapsed'].includes(law.stage)).length;
  const side = !parliament.player?.groupId ? null : (government.coalitionGroupIds ?? []).includes(parliament.player.groupId) || (government.supportingGroupIds ?? []).includes(parliament.player.groupId) ? ['maggioranza', 'Il tuo gruppo è in maggioranza'] : ['opposizione', 'Il tuo gruppo è all’opposizione'];
  // a cell of the control room: label, value, an optional bar (0–100, tone from the thresholds) and the badge; the bar only repeats a figure the engine already keeps
  const bar = (value, kind = '') => Number.isFinite(Number(value)) ? `<span class="gov-bar ${kind}" role="img" aria-label="${Math.round(Number(value))}/100"><i style="width:${Math.max(0, Math.min(100, Number(value)))}%"></i></span>` : '';
  const cell = (label, value, extra = '', meter = '') => `<div class="gov-glance-cell"><small>${label}</small><strong>${value}</strong>${meter}${extra}</div>`;
  const cells = [
    cell('Presidenza del Consiglio', premier ? 'Sei tu' : 'Governo guidato da altri', side ? stateBadge(side[0], side[1]) : stateBadge('solida', premier ? 'guida il governo' : 'osservi dall’esterno')),
    cell('Stabilità', `${num(stability, 0)}<i>/100</i>`, stateBadge(stabilityKind, stabilityKind === 'crisi' ? 'in crisi' : stabilityKind === 'rischio' ? 'a rischio' : 'stabile'), bar(stability, stabilityKind === 'crisi' ? 'bad' : stabilityKind === 'rischio' ? 'warn' : 'good')),
    mood === null || mood === undefined ? '' : cell('Maggioranza', `${num(mood, 0)}<i>/100</i>`, stateBadge(satisfactionKind(mood), `alleati ${satisfactionWord(mood)}`), bar(mood, mood < 35 ? 'bad' : mood < 50 ? 'warn' : 'good')),
    commitments.length ? cell('Accordo di coalizione', `${count('mantenuto')} mantenuti · ${count('aperto')} aperti`, late ? stateBadge('rischio', `${late} in ritardo o traditi`) : stateBadge('stabile', 'nessun ritardo'), bar(count('mantenuto') / commitments.length * 100, late ? 'warn' : 'good')) : '',
    cell('Agenda', government.program?.line ? esc(GOVERNMENT_LINES[government.program.line]?.label ?? '—') : premier ? 'da definire' : '—', premier && !government.program ? stateBadge('rischio', 'fissa il programma') : ''),
    cell('Scadenze', esc(budget[1]), `${stateBadge(budget[0], budget[0] === 'stabile' ? 'a posto' : 'in agenda')}${decrees ? ` ${stateBadge('rischio', `${decrees} ${decrees === 1 ? 'decreto' : 'decreti'} da convertire`)}` : ''}`)
  ].filter(Boolean).join('');
  return `<section class="gov-glance" aria-label="Il governo in breve"><div class="gov-glance-grid">${cells}</div></section>`;
}
// The page «Rivoluzione» (Istituzioni): the situation of the country, the conditions the engine asks for, what is missing, the chance and the risks, the command (the real radicalPromote of the store) and the history.
// Everything is the simulation's, institutional and non-violent; an unknown value is «—», never a zero made up.

// The movement («Il movimento»): found it, stage by stage, with requirements, costs, risks, progress, actions and decisions. Every figure comes from the engine's view; nothing is written here.
const METER_RING = { support: 'Sostegno', organisation: 'Organizzazione', territory: 'Radicamento', alliances: 'Alleanze', institutions: 'Istituzioni', cohesion: 'Coesione' };
// The movement has faces: the player and whoever stands beside or in front of them in this stage, in its place, with a square as full as the support; a decision that waits is asked there, by them.
function movementScene(mv, cast, { ended = null } = {}) {
  const m = mv.movement, people = cast?.(`mv-${ended ? 'esito' : m.stage}`, { week: m.startedWeek }); if (!people) return '';
  const support = mv.meters.find(item => item.key === 'support')?.value ?? 30, open = ['mobilitazione', 'diffusione'].includes(m.stage) && !ended, good = ended ? ['transizione-costituzionale', 'riforma-concordata'].includes(ended) : null;
  const view = { kind: `mv-${ended ? 'esito' : m.stage}`, title: m.name, setting: 'sala', crowd: open ? Math.max(12, Math.round(support / 100 * 46)) : 4, beat: mv.pending ? 2 : 0, still: true, cast: people, mood: { moved: mv.pending ? -3 : support >= 45 ? 4 : 0 }, gestures: mv.pending ? ['ascolta', 'sottolinea'] : null, done: Boolean(ended), result: ended ? { level: good ? 'win' : 'lose' } : null };
  const words = ended ? OUTCOMES[ended]?.label : mv.pending ? mv.pending.detail : mv.blocked?.length ? `Così non si va avanti: manca ${mv.blocked.map(item => item.label.toLowerCase()).join(' e ')}.` : { fondazione: 'Serve un testo che tutti possano firmare.', organizzazione: 'Senza ruoli chiari ci perdiamo per strada.', diffusione: 'Qui la capitale sembra lontanissima.', alleanze: 'Veniamo con te, ma con le nostre richieste.', mobilitazione: 'La piazza è pronta. Nessuno deve farsi male.', istituzioni: 'La commissione ha dieci minuti: vi ascoltiamo.', trattativa: 'Il Governo può cedere su un punto, non su tutti.', esito: 'Tocca a voi: come volete chiudere?' }[m.stage] ?? '';
  return `<div class="scene-stage mv-scene">${sceneStage(view)}<p class="cs-bubble" data-mood="${ended ? good ? 'si' : 'no' : mv.pending ? 'no' : 'calmo'}"><b data-no-translate>${esc(people.other.name)}</b> <span>${esc(words)}</span></p></div>`;
}
const AFTER = Object.freeze({ 'elezioni-anticipate': [['elezioni', 'Prepara la campagna']], 'transizione-costituzionale': [['parlamento', 'Segui la fase costituente'], ['societa', 'Incontra i gruppi sociali']], 'riforma-concordata': [['leggi', 'Porta la riforma in Parlamento']], 'cambio-di-regime': [['regime', 'Vedi il nuovo ordinamento']] });
function movementSection(state, mv, cast = null) {
  const known = value => Number.isFinite(value);
  const cost = c => [c.capital ? `${c.capital} cap.` : '', c.funds ? `${num(c.funds, 0)} €` : ''].filter(Boolean).join(' · ') || 'gratis';
  const fx = effects => Object.entries(effects).filter(([key]) => key !== 'progress').map(([key, value]) => `<span class="mv-fx ${((key === 'heat') ? value < 0 : value > 0) ? 'is-up' : 'is-down'}"><span>${esc(METER_RING[key] ?? 'Tensione')}</span> ${value > 0 ? '▲' : '▼'}${Math.abs(value)}</span>`).join('');
  const legacy = mv.legacy?.length ? `<ul class="mv-legacy">${mv.legacy.map(item => `<li><b>${esc(item.label)}</b> <small>${esc(item.detail)}</small></li>`).join('')}</ul>` : '';
  if (!mv.movement || mv.movement.result) {
    const end = mv.movement?.result?.outcome, done = end ? `<div class="mv-ended" data-movement-ended="${esc(end)}">${movementScene(mv, cast, { ended: end })}<p class="parliament-note mv-last"><strong>${esc(OUTCOMES[end]?.label ?? '')}.</strong> ${esc(OUTCOMES[end]?.detail ?? '')}</p><div class="mv-next"><b>E adesso?</b> ${(AFTER[end] ?? [['societa', 'Ricuci i rapporti con i gruppi']]).map(([page, label]) => `<button type="button" class="secondary-button" data-nav="${page}">${label}</button>`).join('')}</div></div>` : '';
    const missing = mv.checks.filter(item => !item.ok);
    const cards = mv.manifestos.map((item, index) => `<label class="mv-manifesto"><input type="radio" name="mv-manifesto" value="${esc(item.id)}" ${index === 1 ? 'checked' : ''} ${mv.canFound ? '' : 'disabled'} /><span><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></span></label>`).join('');
    const why = mv.canFound ? '' : `<p class="mv-why" role="status">Non puoi ancora fondare il movimento: ${missing.map(item => `<b>${esc(item.label)}</b> <small>(${esc(item.detail)})</small>`).join(' · ')}</p>`;
    return `<section class="hq-panel rev-section mv-found" data-movement-section><div class="home-section-heading"><div><span class="section-kicker">IL MOVIMENTO · UNA PARTITA DI MOLTE SETTIMANE</span><h3>Avvia la Rivoluzione: fonda il movimento</h3></div></div>
      <p class="parliament-note">Otto tappe, dalla fondazione alla resa dei conti: organizzazione, territori, alleanze, mobilitazione non violenta, petizioni e iniziative, trattativa. Ogni azione costa capitale e fondi, cambia davvero lo stato del Paese e nessun esito è garantito. Costo di avvio: ${mv.startCost} punti di capitale.</p>
      ${done}${legacy}<div class="mv-manifestos" role="radiogroup" aria-label="Manifesto del movimento">${cards}</div>
      <label class="mv-name">Nome del movimento <input type="text" maxlength="48" data-movement-name placeholder="Movimento…" ${mv.canFound ? '' : 'disabled'} /></label>${why}
      <button class="primary-button" data-movement-found ${mv.canFound ? '' : 'disabled aria-disabled="true"'}>Avvia la Rivoluzione <small>${glyph('res:capital', 13)}costa ${mv.startCost} capitale politico</small></button></section>`;
  }
  const m = mv.movement, ring2 = key => { const meter = mv.meters.find(item => item.key === key); return meter ? { value: meter.value, label: METER_RING[key], tone: ringTone(meter.value) } : null; };
  const ladder = `<ol class="mv-ladder">${mv.stages.map((item, index) => `<li class="${item.done ? 'is-done' : item.current ? 'is-current' : ''}"><i>${item.done ? '✓' : index + 1}</i><span>${esc(item.label)}</span></li>`).join('')}</ol>`;
  const heat = mv.meters.find(item => item.key === 'heat');
  const prospect = mv.prospect;
  const needs = mv.nextNeeds?.length ? `<p class="mv-needs">Per la tappa successiva servono: ${mv.nextNeeds.map(item => `<b>${esc(item.label)}</b> ${item.now}/${item.min}`).join(' · ')}</p>` : '';
  const blocked = mv.blocked?.length ? `<p class="mv-why" role="status">La tappa è piena ma non si può proseguire: ${mv.blocked.map(item => `<b>${esc(item.label)}</b> ${item.now}/${item.min}`).join(' · ')}</p>` : '';
  const pending = mv.pending ? `<div class="mv-pending" role="alert"><span class="section-kicker">DECISIONE · ${mv.pending.left ? `ancora ${mv.pending.left} sett.` : 'ultima settimana'}</span><h4>${esc(mv.pending.label)}</h4><p>${esc(mv.pending.detail)}</p><div class="mv-options">${mv.pending.options.map(option => `<button class="secondary-button" data-movement-decide="${esc(option.id)}"><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small><span class="mv-fxs">${fx(option.effects) || '<span class="fx-chip is-none">Nessun effetto diretto</span>'}${option.funds ? `<span class="fx-chip is-cost"><i>Costa</i> <b>${num(-option.funds, 0)} €</b></span>` : ''}</span></button>`).join('')}</div></div>` : '';
  const actions = m.stage === 'esito' ? `<p class="parliament-note">${mv.pending ? 'Scegli come chiudere: la risposta pesa sull’esito, che arriva con la chiusura delle prossime settimane.' : 'Hai deciso: l’esito arriva con la chiusura della settimana.'}</p>` : `<div class="mv-actions">${mv.actions.map(item => `<article class="mv-action ${item.available ? '' : 'is-locked'}"><header><strong>${esc(item.label)}</strong><em>${esc(cost(item.cost))}</em></header><p>${esc(item.detail)}</p><div class="mv-fxs">${fx(item.effects)}${fxChips(Object.entries(item.groups ?? {}).map(([id, value]) => ({ label: SOCIAL_GROUPS[id]?.label ?? id, text: `${value > 0 ? '+' : '−'}${Math.abs(value)}`, good: value > 0 })))}</div><footer><small>Rischio di intoppo ${Math.round(item.risk * 100)}%</small><button class="${item.available ? 'primary-button' : 'secondary-button'}" data-movement-act="${esc(item.id)}" ${item.available ? '' : 'disabled aria-disabled="true"'}>Agisci</button></footer>${item.available ? '' : `<small class="mv-why">${esc(item.reason)}</small>`}</article>`).join('')}</div>`;
  const log = (m.log ?? []).slice(0, 8).map(item => `<li><time>S${item.week}</time><span>${esc(item.text)}</span></li>`).join('');
  return `<section class="hq-panel rev-section mv-run" data-movement-section data-movement-stage="${esc(m.stage)}"><div class="home-section-heading"><div><span class="section-kicker">IL MOVIMENTO · TAPPA ${mv.stage.index} DI 8</span><h3>${esc(m.name)}</h3></div>${stateBadge(prospect.band === 'favorevole' ? 'solida' : prospect.band === 'incerto' ? 'stabile' : 'rischio', `Prospettiva ${prospect.band}`)}</div>
    ${movementScene(mv, cast)}${pending}${ladder}
    ${ringRow(['support', 'organisation', 'territory', 'alliances', 'institutions', 'cohesion'].map(ring2).filter(Boolean), { label: 'Stato del movimento' })}
    <div class="mv-heat"><small>Tensione e rischio di degenerazione</small>${meterBar(heat?.value ?? 0, (heat?.value ?? 0) >= 60 ? 'danger' : '')}<b>${heat?.value ?? 0}/100</b></div>
    <div class="mv-stage"><h4>${esc(mv.stage.label)}</h4><p>${esc(mv.stage.detail)}</p><div class="mv-progress"><small>Avanzamento della tappa</small>${meterBar(m.progress, m.progress >= 99 ? 'good' : '')}<b>${Math.round(m.progress)}%</b></div>${needs}${blocked}</div>
    ${actions}
    <details class="rev-fold mv-reactions" open><summary>Come reagiscono istituzioni e gruppi</summary><ul>${mv.reactions.map(item => `<li data-level="${item.value >= 55 ? 'si' : item.value >= 30 ? 'calmo' : 'no'}"><b>${esc(item.who)}</b><span>${esc(item.text)}</span></li>`).join('')}</ul></details>
    <p class="parliament-note">Azioni questa settimana: ${mv.actedThisWeek} su 2. Il movimento avanza anche da solo, più lentamente; ogni settimana il Paese, i sondaggi e il partito ne risentono.</p>
    ${log ? `<details class="rev-fold" open><summary>Diario del movimento</summary><ul class="rev-history">${log}</ul></details>` : ''}${legacy}</section>`;
}
export function renderRevolutionPage(state, { cast = null } = {}) {
  if (!state.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere la situazione del Paese.</p></section>';
  const stats = Object.fromEntries((state.dataset?.statistics ?? []).filter(item => item.subjectId === state.career?.playerId).map(item => [item.metric, item.value]));
  const popularity = Number.isFinite(stats.popularity) ? stats.popularity : 0;
  const radical = state.radical ?? createRadical({ date: state.clock?.currentDate, week: state.game.week.index });
  const view = radicalView(radical, { week: state.game.week.index, popularity, partySupport: state.game.party?.support ?? null, capital: state.game.resources?.politicalCapital ?? 0, stability: state.parliament?.government?.stability ?? 50 });
  const mvView = movementView(radical, { week: state.game.week.index, popularity, partySupport: state.game.party?.support ?? null, capital: state.game.resources?.politicalCapital ?? 0, funds: state.game.resources?.funds ?? 0 });
  const society = state.society ?? null;
  const known = value => Number.isFinite(value);
  const stability = state.parliament?.government?.stability;
  const support = state.game.party?.support;
  const rings = ringRow([
    { value: view.pressure, label: 'Tensione', sub: view.level, tone: ringTone(view.pressure, { invert: true, good: 45, bad: 65 }) },
    { value: view.legitimacy, label: 'Legittimità', tone: ringTone(view.legitimacy) },
    known(society?.satisfaction) ? { value: society.satisfaction, label: 'Umore', tone: ringTone(society.satisfaction) } : { value: NaN, label: 'Umore' },
    known(society?.trust) ? { value: society.trust, label: 'Fiducia', tone: ringTone(society.trust) } : { value: NaN, label: 'Fiducia' },
    known(stability) ? { value: stability, label: 'Governo', sub: 'stabilità', tone: ringTone(stability) } : { value: NaN, label: 'Governo', sub: 'stabilità' },
    { value: popularity, label: 'Popolarità', sub: 'tua', tone: ringTone(popularity) },
    known(support) ? { value: support, label: 'Partito', sub: 'sostegno', tone: ringTone(support) } : { value: NaN, label: 'Partito', sub: 'sostegno' }
  ], { label: 'Situazione del Paese' });
  const economy = society?.economy ?? {};
  const kpi = (label, value, unit = '') => `<div class="rev-kpi"><small>${resText(label)}</small><strong>${known(value) ? `${num(value, 1)}${unit}` : '—'}</strong></div>`;
  const checks = view.promote?.checks ?? [];
  const missing = checks.filter(item => !item.ok);
  const rows = checks.map(item => `<li class="${item.ok ? 'is-ok' : 'is-no'}"><span class="rev-mark" aria-hidden="true">${item.ok ? '✓' : '✗'}</span><div><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></div><em>${item.ok ? 'soddisfatta' : 'manca'}</em></li>`).join('');
  const done = checks.length - missing.length;
  const crisis = view.episode?.phase === 'crisi';
  const available = Boolean(view.promote?.available) && !crisis;
  const reason = crisis ? 'È aperta una crisi costituzionale: rispondi prima a quella (nel pannello qui sotto).' : missing.length ? 'Il comando resta bloccato finché mancano queste condizioni:' : 'Tutte le condizioni sono soddisfatte.';
  const missingList = !crisis && missing.length ? `<ul class="rev-missing">${missing.map(item => `<li><b>${esc(item.label)}</b> <small>${esc(item.detail)}</small></li>`).join('')}</ul>` : '';
  const effect = id => { const e = view.promote?.effects?.[id] ?? {}; const names = { reputation: 'reputazione', influence: 'influenza', popularity: 'popolarità', notoriety: 'notorietà' }; return Object.entries(e).map(([key, value]) => `${names[key] ?? key} ${value > 0 ? '+' : ''}${value}`).join(', '); };
  const outcomeList = ['transizione-costituzionale', 'elezioni-anticipate', 'cambio-di-regime', 'mobilitazione-fallita'].map(id => { const item = OUTCOMES[id]; return item ? `<li class="${item.tone === 'good' ? 'is-good' : item.tone === 'bad' ? 'is-bad' : ''}"><strong>${esc(item.label)}</strong><small>${esc(item.detail)}${effect(id) ? ` <i>Effetti sul tuo percorso: ${esc(effect(id))}.</i>` : ''}</small></li>` : ''; }).join('');
  const history = (view.history ?? []).slice().reverse().slice(0, 10).map(item => `<li><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('');
  const chance = view.promote?.chance;
  const command = `<div class="rev-command ${available ? 'is-ready' : 'is-locked'}"><div class="rev-chance"><small>Probabilità stimata di riuscita</small><strong>${known(chance) ? `${num(chance, 0)}%` : '—'}</strong><span class="gov-bar ${available ? 'good' : 'warn'}" role="img" aria-label="${known(chance) ? Math.round(chance) : 0}%"><i style="width:${known(chance) ? Math.max(0, Math.min(100, chance)) : 0}%"></i></span><small>${available ? 'Mai certa: nessuna strada supera il settanta per cento.' : 'Valore se le condizioni fossero soddisfatte oggi.'}</small></div><div class="rev-go"><fieldset class="rev-paths"><legend>Scegli la strada</legend>${(view.promote?.paths ?? []).map((path, i) => `<label class="mv-manifesto"><input type="radio" name="rev-path" value="${esc(path.id)}"${i ? '' : ' checked'}${available && path.affordable ? '' : ' disabled'} /><span><strong>${esc(path.label)}</strong><small>${esc(path.detail)}</small><span class="mv-fxs"><span class="fx-chip"><i>Riuscita</i> <b>${path.percent}%</b></span><span class="fx-chip is-cost">${glyph('res:capital', 13)}<i>Costa</i> <b>${path.capital}</b> <i>capitale politico</i></span></span></span></label>`).join('')}</fieldset><button type="button" class="primary-button" data-radical-promote ${available ? '' : 'disabled aria-disabled="true"'}>Tentativo diretto di cambio radicale</button><p class="rev-why ${available ? 'is-ok' : ''}">${esc(reason)}</p>${missingList}<small class="rev-bar-label">Condizioni soddisfatte: ${done}/${checks.length}</small><span class="gov-bar ${missing.length ? 'warn' : 'good'}" role="img" aria-label="${done}/${checks.length}"><i style="width:${checks.length ? Math.round(done / checks.length * 100) : 0}%"></i></span></div></div>`;
  return `<div class="rev-page" data-revolution-page>
    <section class="hq-panel rev-hero"><div class="home-section-heading"><div><span class="section-kicker">ISTITUZIONI · SIMULAZIONE NON VIOLENTA</span><h2>Rivoluzione</h2></div>${stateBadge(view.pressure >= 80 ? 'crisi' : view.hot ? 'rischio' : 'stabile', `tensione ${esc(view.level)}`)}</div>
      <p class="parliament-note">Una strada solo politica e istituzionale: mobilitazione civile, un fronte che ti segue e una fase costituente. Non è mai un vantaggio garantito: se fallisce perdi capitale politico, reputazione e popolarità; se riesce il Paese entra in una transizione lunga e incerta.</p>
      ${rings}
      <div class="rev-kpis">${kpi('Disoccupazione', economy.unemployment, '%')}${kpi('Inflazione', economy.inflation, '%')}${kpi('Crescita', economy.growth, '%')}${kpi('Capitale politico', state.game.resources?.politicalCapital)}${kpi('Settimane di tensione alta', view.hotWeeks)}</div></section>
    ${movementSection(state, mvView, cast)}
    <details class="hq-panel rev-section rev-panel" data-remember="rivoluzione-diretto"${available ? ' open' : ''}><summary><span class="section-kicker">UN’ALTRA STRADA, PIÙ RISCHIOSA</span><h3>Tentativo diretto di cambio radicale</h3><small>Una sola mossa, senza le otto tappe · condizioni soddisfatte ${done} su ${checks.length}</small></summary>${command}<h4>Le condizioni</h4><ul class="rev-checks">${rows}</ul></details>
    <details class="hq-panel rev-section rev-panel" data-remember="rivoluzione-esiti"><summary><span class="section-kicker">RISCHI E CONSEGUENZE</span><h3>Come può finire</h3></summary><ul class="rev-outcomes">${outcomeList}</ul></details>
    ${radicalPanel(state, { promote: false })}
    <section class="hq-panel rev-section"><div class="home-section-heading"><div><span class="section-kicker">CRONOLOGIA</span><h3>Gli episodi passati</h3></div></div>${history ? `<ul class="rev-history">${history}</ul>` : '<p class="quiet-copy">Nessun episodio finora: la tensione non ha mai aperto una crisi di sistema.</p>'}</section>
  </div>`;
}
// The edge of the system: how hard the country is pushed and, when a rare crisis opens, what the Prime Minister or the President can answer (every answer has a price). All of it is simulated.
export function radicalPanel(state, { promote = true } = {}) {
  if (!state.game) return '';
  const popularity = (state.dataset?.statistics ?? []).find(item => item.subjectId === state.career?.playerId && item.metric === 'popularity')?.value ?? 0;
  const view = radicalView(state.radical, { week: state.game.week.index, popularity, partySupport: state.game.party?.support ?? null, capital: state.game.resources?.politicalCapital ?? 0, stability: state.parliament?.government?.stability ?? 50 });
  if (!view) return '';
  const government = state.parliament?.government;
  const decides = government?.primeMinister === 'player' || state.presidency?.incumbent?.kind === 'giocatore';
  const episode = view.episode;
  const tone = view.pressure >= 80 ? 'bad' : view.hot ? 'warn' : view.pressure >= 45 ? 'warn' : 'good';
  const last = view.history.at(-1);
  const phase = episode ? (episode.phase === 'scioperi' ? 'Scioperi generali in corso' : 'Crisi costituzionale: serve una risposta') : null;
  const answers = view.answers.map(item => `<li><button type="button" class="${decides ? 'secondary-button' : 'ghost-button'}" data-radical-answer="${esc(item.id)}" ${decides ? '' : 'disabled'}>${esc(item.label)}</button><small>${esc(item.detail)} ${item.cost ? glyph('res:capital', 13) : ''}<i>Costo: ${item.cost ? `${item.cost} capitale politico` : 'nessuno'}.</i></small></li>`).join('');
  return `<section class="radical-panel" data-radical aria-label="Tenuta del sistema"><div class="radical-head"><div><span class="section-kicker">TENUTA DEL SISTEMA · SIMULAZIONE</span><h3>${phase ? esc(phase) : 'Il Paese regge'}</h3></div>${stateBadge(tone === 'bad' ? 'crisi' : tone === 'warn' ? 'rischio' : 'stabile', `pressione ${esc(view.level)}`)}</div>
    <div class="radical-meters"><div class="gov-glance-cell"><small>Pressione sul sistema</small><strong>${num(view.pressure, 0)}<i>/100</i></strong><span class="gov-bar ${tone}" role="img" aria-label="${Math.round(view.pressure)}/100"><i style="width:${Math.max(0, Math.min(100, view.pressure))}%"></i></span></div><div class="gov-glance-cell"><small>Legittimità delle istituzioni</small><strong>${num(view.legitimacy, 0)}<i>/100</i></strong><span class="gov-bar ${view.legitimacy < 35 ? 'bad' : view.legitimacy < 50 ? 'warn' : 'good'}" role="img" aria-label="${Math.round(view.legitimacy)}/100"><i style="width:${Math.max(0, Math.min(100, view.legitimacy))}%"></i></span></div><div class="gov-glance-cell"><small>Settimane di tensione alta</small><strong>${num(view.hotWeeks, 0)}<i>/${view.rules.hotWeeks}</i></strong></div></div>
    ${episode?.phase === 'crisi' ? `<p class="parliament-note">${decides ? 'Tocca a te rispondere: ogni strada ha un prezzo e nessuna garantisce il risultato. Se aspetti troppo, la crisi si chiude da sola e quasi mai bene.' : 'La risposta spetta al Presidente del Consiglio o al Presidente della Repubblica: se nessuno risponde, la crisi si chiude da sola.'}</p><ul class="radical-answers">${answers}</ul>` : `<p class="parliament-note">${episode ? 'Gli scioperi stanno mettendo alla prova il governo: se la tensione non cala, si apre la crisi costituzionale.' : 'La pressione sale con il malumore dei cittadini, la sfiducia, la disoccupazione, i prezzi e un governo debole. Un episodio di rottura è raro e dura mesi: non conviene mai cercarlo.'}</p>`}
    ${promote && view.promote && !episode?.phase?.startsWith('crisi') ? `<details class="radical-promote" data-radical-promote-box><summary>Promuovere un cambio radicale (scelta tua)</summary><p class="parliament-note">Una strada non violenta e istituzionale: mobilitazione civile, un fronte politico e una fase costituente. Non è mai un vantaggio garantito: se fallisce perdi capitale politico, reputazione e popolarità; se riesce il Paese entra in una transizione lunga e incerta, e un cambio di regime lascia anni di instabilità.</p><ul class="radical-checks">${view.promote.checks.map(item => `<li class="${item.ok ? 'is-ok' : 'is-no'}"><span aria-hidden="true">${item.ok ? '✓' : '✗'}</span> <strong>${esc(item.label)}</strong> <small>${esc(item.detail)}</small></li>`).join('')}</ul><button type="button" class="secondary-button" data-radical-promote ${view.promote.available ? '' : 'disabled'}>Promuovi il cambio radicale <small>${glyph('res:capital', 13)}costa ${view.promote.rules.capital} capitale politico</small></button></details>` : ''}
    ${promote ? '<button type="button" class="text-link" data-nav="rivoluzione">Apri la pagina Rivoluzione</button>' : ''}${last ? `<small class="radical-last">Ultimo episodio: ${esc(last.text)}</small>` : ''}</section>`;
}
export function accordPanel(state) {
  const parliament = state.parliament;
  const government = parliament?.government;
  const accord = government?.accord;
  const past = (parliament?.pastGovernments ?? []).filter(item => item.accord?.commitments?.length).slice(-3).reverse();
  if (!accord && !past.length) return '';
  const canAnswer = government?.formedBy === 'player' && accord?.stage === 'trattativa';
  const leads = government?.formedBy === 'player' && accord?.stage === 'in-vigore';
  const groups = [...new Set((accord?.commitments ?? []).map(c => c.groupId))];
  const body = groups.map(id => {
    const partner = government.partners?.[id];
    const mine = id === parliament.player?.groupId;
    const list = accord.commitments.filter(c => c.groupId === id);
    const concession = leads && partner && !mine && accord.stage === 'in-vigore' ? `<button class="secondary-button" data-accord-concession="${esc(id)}">Concessione · 1 giorno · 3 cap.</button>` : '';
    return `<article class="pm-block accord-group"><h3>${glyph('users', 16)} ${esc(groupTitle(parliament, id))}${mine ? ' · il tuo gruppo' : ''} ${partner ? stateBadge(satisfactionKind(partner.satisfaction), `soddisfazione ${num(partner.satisfaction, 0)} · ${satisfactionWord(partner.satisfaction)}`) : ''}</h3><ul class="accord-list">${list.map(c => commitmentRow(c, { negotiating: canAnswer, canAnswer })).join('')}</ul>${concession}</article>`;
  }).join('');
  const stage = accord ? { trattativa: 'In trattativa: rispondi alle richieste degli alleati prima della fiducia (le richieste senza risposta valgono accettate)', 'in-vigore': `In vigore dal ${shortDay(accord.signedAt)}`, chiuso: `Chiuso${accord.closedReason ? `: ${accord.closedReason}` : ''}` }[accord.stage] : '';
  const archive = past.length ? `<details class="pm-block"><summary>${glyph('clock', 16)} Accordi dei governi precedenti</summary>${past.map(item => `<p class="parliament-note"><b>${esc(item.name)}</b>: ${['mantenuto', 'rinviato', 'tradito', 'respinta', 'decaduto'].map(st => [st, item.accord.commitments.filter(c => c.status === st).length]).filter(([, n]) => n).map(([st, n]) => `${n} ${esc(ACCORD_STATUS[st][1].toLowerCase())}`).join(' · ') || 'nessun impegno concluso'}.</p>`).join('')}</details>` : '';
  const total = accord?.commitments?.length ?? 0, kept = (accord?.commitments ?? []).filter(c => c.status === 'mantenuto').length, delayed = (accord?.commitments ?? []).filter(c => ['rinviato', 'tradito'].includes(c.status)).length;
  const summary = accord ? `${total} impegni · ${kept} mantenuti${delayed ? ` · ${delayed} in ritardo o traditi` : ''}` : '';
  return `<details class="government-current accord-panel pm-fold" data-remember="gov-accord" ${accord?.stage === 'trattativa' ? 'open' : ''}><summary><span class="pm-fold-title">${glyph('link', 16)} <span class="section-kicker">ACCORDO DI COALIZIONE · SIMULAZIONE</span><strong>${esc(accord?.name ?? 'Accordi precedenti')}</strong></span>${summary ? `<small>${summary}</small>` : ''}</summary><div class="pm-fold-body">${accord ? `<p class="parliament-note">${esc(stage)}. Gli impegni si verificano su ciò che il gioco fa davvero: leggi e decreti della maggioranza, ministri in carica. Un impegno mancato si rinvia una volta, poi è un tradimento: l’alleato reagisce secondo peso, interessi e ritardo, e se ne ricorderà.</p>${body}` : ''}${archive}</div></details>`;
}

// ---------- the Prime Minister's desk ----------
// The counter of the national priorities (from two to five): the page keeps it up to date while the player ticks (syncProgramForm in app.js); with six or more it says so and asks which to drop.
export const PRIORITY_LIMITS = Object.freeze({ min: 2, max: 5 });
export function priorityCounter(ids = []) {
  const n = ids.length, ok = n >= PRIORITY_LIMITS.min && n <= PRIORITY_LIMITS.max;
  return `<div class="priority-counter ${n > PRIORITY_LIMITS.max ? 'is-over' : ok ? 'is-ok' : 'is-low'}" data-priority-counter role="status" aria-live="polite"><strong><span data-priority-count>${n}</span> di ${PRIORITY_LIMITS.max} priorità</strong><small>da ${PRIORITY_LIMITS.min} a ${PRIORITY_LIMITS.max}${n < PRIORITY_LIMITS.min ? ` · ne servono ancora ${PRIORITY_LIMITS.min - n}` : ''}</small></div><div class="priority-error" data-priority-error role="alert" hidden></div>`;
}
// Two moves on the money and on the citizens: the spending review (what it saves, what it costs) and the round table with a group of citizens.
function reviewPanel(state, government) {
  const week = state.game.week.index, last = government.lastReviewWeek;
  const wait = Number.isFinite(last) ? Math.max(0, SPENDING_REVIEW.cooldownWeeks - (week - last)) : 0;
  const finance = state.society?.publicFinance, deficit = state.society?.economy?.deficit;
  const levels = Object.entries(SPENDING_REVIEW.levels).map(([id, spec], index) => `<label class="review-level tone-${id}"><input type="radio" name="level" value="${id}" ${index === 1 ? 'checked' : ''} ${wait ? 'disabled' : ''} /><span><strong>${esc(spec.label)}</strong><small>${esc(spec.detail)}</small>
    <span class="review-chips"><span class="chip up">Deficit ${signed(spec.deficit, 2)} punti</span><span class="chip up">Margine ${signed(spec.headroom, 0)}</span><span class="chip up">Spread ${signed(spec.spread, 0)}</span><span class="chip down">Servizi −${num(spec.indicators, 1)} in ogni regione</span><span class="chip down">Alleati −${spec.partners}</span></span></span></label>`).join('');
  const protect = POLICY_AREAS.filter(item => item.group === 'welfare' || ['sanita', 'scuola', 'istruzione', 'trasporti', 'infrastrutture'].includes(item.id)).map(item => option(item.id, item.label, false)).join('');
  const body = `<form data-government-review-form class="program-form review-form"><p class="parliament-note">Il Governo taglia la spesa dei ministeri. Il risparmio entra subito nei conti (deficit ${deficit !== undefined ? `oggi ${num(deficit, 1)}%` : ''}${finance ? `, margine di bilancio ${num(finance.headroom, 0)}` : ''}); il costo si vede nei servizi di ogni regione, nell’umore dei cittadini che li usano e nei gruppi alleati che li difendono. Si può proteggere un’area. Una al trimestre.</p>
    <div class="review-levels" role="radiogroup" aria-label="Quanto tagliare">${levels}</div>
    <label>Area da proteggere dai tagli<select name="protect" ${wait ? 'disabled' : ''}><option value="">Nessuna: tagli per tutti</option>${protect}</select></label>
    ${wait ? `<p class="fee-note" role="status">Hai appena fatto una revisione: la prossima tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.</p>` : ''}
    <button class="primary-button" type="submit" ${wait ? 'disabled' : ''}>Avvia la revisione · ${PARLIAMENT_TIME_COSTS.spendingReview} giorni · ${GOVERNMENT_CAPITAL_COSTS.spendingReview} cap.</button></form>`;
  return pmFold('gov-review', 'scales', 'Revisione della spesa', wait ? `tra ${wait} sett.` : `tre livelli · ${PARLIAMENT_TIME_COSTS.spendingReview} giorni · ${GOVERNMENT_CAPITAL_COSTS.spendingReview} cap.`, body);
}
function tablePanel(state, government) {
  const week = state.game.week.index, tables = government.socialTables ?? {};
  const open = SEGMENTS.map(item => ({ item, wait: Number.isFinite(tables[item.id]) ? Math.max(0, SOCIAL_TABLE.cooldownWeeks - (week - tables[item.id])) : 0 })).filter(row => row.wait > 0);
  const moods = Object.fromEntries((state.society?.segments ?? []).map(item => [item.id, item.mood ?? 0]));
  const segments = SEGMENTS.map(item => { const row = open.find(entry => entry.item.id === item.id); return option(item.id, `${item.label} · umore ${signed(moods[item.id] ?? 0, 1)}${row ? ` · tavolo aperto (${row.wait} sett.)` : ''}`, false); }).join('');
  const areas = POLICY_AREAS.map(item => option(item.id, item.label, false)).join('');
  const room = state.society?.publicFinance?.headroom ?? 0;
  const body = `<form data-government-table-form class="program-form table-form"><p class="parliament-note">Il Governo convoca un gruppo di cittadini (lavoratori, imprese, giovani, pensionati, chi fa fatica). Il loro umore sale e l’attenzione del Governo sull’area scelta si sente nelle settimane dopo. Se metti sul tavolo un impegno di spesa l’effetto è più forte, ma consuma margine di bilancio (oggi ${num(room, 0)}). Lo stesso gruppo si riconvoca ogni ${SOCIAL_TABLE.cooldownWeeks} settimane.</p>
    <div class="wizard-form-grid"><label>Con chi<select name="segment">${segments}</select></label><label>Di che cosa<select name="area"><option value="">Nessuna area in particolare</option>${areas}</select></label></div>
    <label class="agenda-option"><input type="checkbox" name="incentive" /><span>Metti sul tavolo un impegno di spesa · −${SOCIAL_TABLE.headroomCost} di margine, deficit +${num(SOCIAL_TABLE.deficitIncentive, 2)} · umore +${num(SOCIAL_TABLE.moodIncentive, 1)} invece di +${num(SOCIAL_TABLE.mood, 1)}</span></label>
    <button class="primary-button" type="submit">Convoca il tavolo · ${PARLIAMENT_TIME_COSTS.socialTable} giorno · ${GOVERNMENT_CAPITAL_COSTS.socialTable} cap.</button></form>`;
  return pmFold('gov-table', 'users', 'Tavolo con le parti sociali', open.length ? `${open.length} aperti` : `${PARLIAMENT_TIME_COSTS.socialTable} giorno · ${GOVERNMENT_CAPITAL_COSTS.socialTable} cap.`, body);
}
// The room of the Government (a Prime Minister's page): seven sections, each with an icon, its own tone and a short line that says what is decided there; the panels inside are the same as ever (their buttons,
// forms and folds are untouched: this only gives them an order and a place). `extras.accord` and `extras.dossier` are the coalition accord and the decisions of the palace, placed where they belong.
const GOV_SECTIONS = [
  ['panorama', 'Panoramica e situazione politica', 'chart'], ['maggioranza', 'Maggioranza e rapporti tra partiti', 'users'], ['ministri', 'Consiglio dei ministri', 'ministry'], ['indirizzo', 'Indirizzo politico e priorità', 'route'],
  ['provvedimenti', 'Provvedimenti e attività legislative', 'law'], ['bilancio', 'Bilancio ed economia', 'money'], ['avanzamento', 'Avanzamento delle iniziative e criticità', 'clock']
];
export const GOV_NAV = GOV_SECTIONS;
export const govNav = (available = GOV_SECTIONS.map(item => item[0])) => `<nav class="gov-nav" aria-label="Sezioni del Governo">${GOV_SECTIONS.filter(([id]) => available.includes(id)).map(([id, label, icon]) => `<a class="gov-nav-link tone-${id}" href="#gov-${id}" data-gov-jump="${id}">${glyph(icon, 15)}<span>${esc(label)}</span></a>`).join('')}</nav>`;
export const govSectionOpen = (id, lead = '') => { const [, label, icon] = GOV_SECTIONS.find(item => item[0] === id); return `<section class="gov-sec tone-${id}" id="gov-${id}" data-gov-section="${id}"><header class="gov-sec-head"><span class="gov-sec-icon" aria-hidden="true">${glyph(icon, 20)}</span><div><h3>${label}</h3>${lead ? `<small>${esc(lead)}</small>` : ''}</div></header><div class="gov-sec-body">`; };
export const govSectionClose = '</div></section>';
export function governmentDesk(state, extras = {}) {
  const parliament = state.parliament;
  const government = parliament?.government;
  if (!government || government.primeMinister !== 'player' || !['active', 'crisis'].includes(government.status)) return '';
  const society = state.society;
  const program = government.program;
  const lines = Object.entries(GOVERNMENT_LINES).map(([id, item]) => `<label class="policy-choice ${program?.line === id ? 'active' : ''}"><input type="radio" name="line" value="${id}" ${program?.line === id ? 'checked' : ''} required /><span><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></span></label>`).join('');
  const priorities = Object.entries(AREA_GROUPS).map(([group, label]) => `<fieldset class="priority-group"><legend>${esc(label)}</legend>${POLICY_AREAS.filter(item => item.group === group).map(item => `<label class="agenda-option"><input type="checkbox" name="priorities" value="${item.id}" ${program?.priorities?.includes(item.id) ? 'checked' : ''} /><span>${esc(item.label)}</span></label>`).join('')}</fieldset>`).join('');
  const partners = Object.entries(government.partners ?? {}).map(([id, partner]) => {
    const profile = groupProfile(['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []).find(group => group.groupId === id) ?? id);
    const ministries = activeMinisters(government).filter(item => item.groupId === id).map(item => item.portfolio);
    return `<article class="partner-row partner-${satisfactionKind(partner.satisfaction)} ${partner.satisfaction < 35 ? 'danger' : ''}"><div><strong>${esc(groupTitle(parliament, id))}</strong> ${stateBadge(satisfactionKind(partner.satisfaction), satisfactionWord(partner.satisfaction))}<small>Priorità attribuite dallo scenario: ${profile.likes.map(area => esc(AREA_BY_ID[area].label.toLowerCase())).join(', ')} · non gradisce ${esc(FINANCING[profile.dislikesFinancing].label.toLowerCase())}</small><small>${ministries.length ? `Ministeri: ${ministries.map(esc).join(', ')}` : 'Nessun ministero'}</small>${partner.demand ? `<em class="decision-block">Chiede ${esc(partner.demand.label)} entro il ${esc(partner.demand.deadline)}</em>` : ''}</div><span class="partner-mood"><b>${num(partner.satisfaction, 0)}</b>${meterBar(partner.satisfaction, partner.satisfaction < 35 ? 'danger' : partner.satisfaction > 65 ? 'good' : '')}</span></article>`;
  }).join('') || '<p class="quiet-copy">Il governo non ha alleati da gestire.</p>';
  const ministers = activeMinisters(government).map(item => `<div class="minister-line minister-${ministerKind(item)}${item.playerAppointed ? ' player-minister' : ''}"><span>${esc(item.portfolio)}</span><strong>${esc(item.playerAppointed ? item.appointeeLabel : item.groupName)}</strong><small>${item.playerAppointed ? 'Il tuo incarico' : `Lealtà ${num(item.loyalty ?? 60, 0)} · competenza ${num(item.competence ?? 60, 0)} · figura simulata`}</small>${stateBadge(ministerKind(item), ministerWord(item))}</div>`).join('') || '<p class="quiet-copy">Nessun ministro nominato: assegna i ministeri qui sotto.</p>';
  const occupied = activeMinisters(government).filter(item => !item.playerAppointed).map(item => option(item.portfolio, `${item.portfolio} · ${item.groupName}`, false)).join('');
  const majority = [...government.coalitionGroupIds, ...government.supportingGroupIds].filter(id => id !== parliament.player?.groupId).map(id => option(id, groupName(parliament, id), false)).join('');
  const budgetLaw = parliament.laws.find(law => law.kind === 'manovra' && !['approved', 'rejected', 'lapsed'].includes(law.stage));
  const year = Number(state.clock.currentDate.slice(0, 4)) + (Number(state.clock.currentDate.slice(5, 7)) >= 9 ? 1 : 0);
  const budgetStatus = (government.budgetYear ?? 0) >= year ? `<p class="parliament-note">${glyph('shield', 14)} Legge di bilancio ${year} approvata.</p>` : budgetLaw ? `<p class="parliament-note">${glyph('clock', 14)} La legge di bilancio è all’esame delle Camere (fase: ${esc(budgetLaw.stage)}). Seguila nella sezione Leggi: va approvata entro il 31 dicembre.</p>` : '';
  const decrees = parliament.laws.filter(law => law.kind === 'decreto' && !['approved', 'rejected', 'lapsed'].includes(law.stage));
  const emergencies = Object.entries(state.game?.flags?.emergencies ?? {}).filter(([, week]) => (state.game.week.index - week) <= 6).map(([area]) => AREA_BY_ID[area]?.label).filter(Boolean);
  const issues = (society?.issues ?? []).slice(0, 4).map(issue => issue.topic);
  const mood = partnerSatisfaction(parliament);
  return `<section class="government-current pm-desk"><div class="home-section-heading"><div><span class="section-kicker">PRESIDENTE DEL CONSIGLIO · SIMULAZIONE</span><h2>La guida del governo</h2></div>${stateBadge(government.stability < 35 ? 'crisi' : government.stability < 50 ? 'rischio' : 'stabile', `Stabilità ${num(government.stability, 0)}`)}</div>
    <p class="parliament-note">Il governo propone, il Parlamento decide: nessun atto diventa legge senza il voto di entrambe le Camere. Ogni mossa costa giorni e capitale politico; alleati, opposizione, mercati e cittadini reagiscono.</p>
    ${govSectionOpen('indirizzo', 'La linea del governo e le priorità nazionali: da qui parte tutto il resto.')}<details class="pm-block pm-fold" data-remember="gov-program"><summary><span class="pm-fold-title">${glyph('route', 16)} <strong>Indirizzo politico e priorità nazionali</strong></span><small>${program ? esc(GOVERNMENT_LINES[program.line].label) : 'da definire'} · ${PARLIAMENT_TIME_COSTS.program} giorno · ${GOVERNMENT_CAPITAL_COSTS.program} cap.</small></summary>
      <form data-government-program-form class="program-form"><div class="policy-lines">${lines}</div><div class="priority-groups">${priorities}</div>${priorityCounter(program?.priorities ?? [])}<button class="primary-button" type="submit" data-program-submit>Fissa il programma · 1 giorno · 2 cap.</button><small class="parliament-note">Da due a cinque priorità. Gli alleati le confrontano con le proprie; l’indirizzo sposta spread e gruppi di cittadini. Si può rivedere ogni 8 settimane.</small></form></details>
    ${govSectionClose}
    ${govSectionOpen('maggioranza', 'Gli alleati, il loro umore e gli impegni dell’accordo di coalizione.')}    <div class="pm-grid">
      ${pmFold('gov-majority', 'users', 'Maggioranza', stateBadge(satisfactionKind(mood ?? 60), `soddisfazione media ${mood ?? '—'}`), `${partners}<button class="secondary-button" data-government-action="summit">Vertice di maggioranza · ${PARLIAMENT_TIME_COSTS.summit} giorni · ${GOVERNMENT_CAPITAL_COSTS.summit} cap.</button><small class="parliament-note">Un vertice può ricompattare gli alleati o trasformarsi in una lite pubblica. Un alleato ignorato a lungo lascia la maggioranza.</small>`)}
    </div>
    ${extras.accord ?? ''}${govSectionClose}
    ${govSectionOpen('ministri', 'I ministri in carica, il rimpasto e la vita del gabinetto.')}<div class="pm-grid">
      ${pmFold('gov-cabinet', 'ministry', 'Consiglio dei ministri', `${activeMinisters(government).length} ministri · rimpasto ${PARLIAMENT_TIME_COSTS.reshuffle} giorno · ${GOVERNMENT_CAPITAL_COSTS.reshuffle} cap.`, `<div class="minister-list">${ministers}</div>${occupied ? `<form data-reshuffle-form class="reshuffle-form"><label>Rimpasto: ministero<select name="portfolio">${occupied}</select></label><label>Passa a<select name="groupId">${majority}</select></label><button class="secondary-button" type="submit">Rimpasto · ${PARLIAMENT_TIME_COSTS.reshuffle} giorno · ${GOVERNMENT_CAPITAL_COSTS.reshuffle} cap.</button></form><small class="parliament-note">Il gruppo che perde il ministero si risente; chi lo ottiene diventa più leale.</small>` : ''}`)}
    </div>
    ${renderCabinetLife(state)}
    ${govSectionClose}
    ${govSectionOpen('provvedimenti', 'Disegni di legge, decreti, revisione della spesa e tavoli con le parti sociali.')}    <div class="pm-grid">${government.status === 'active' ? reviewPanel(state, government) : `<p class="parliament-note" data-review-locked role="status">${glyph('alert', 14)} La revisione della spesa si decide con un governo pienamente in carica: oggi il governo è in crisi (il motore la rifiuterebbe).</p>`}${tablePanel(state, government)}</div>
    ${pmFold('gov-measure', 'law', 'Nuovo provvedimento del governo', `disegno di legge ${PARLIAMENT_TIME_COSTS.governmentBill} giorni · ${GOVERNMENT_CAPITAL_COSTS.governmentBill} cap. · decreto ${PARLIAMENT_TIME_COSTS.decree} giorni · ${GOVERNMENT_CAPITAL_COSTS.decree} cap. · decreti in attesa ${decrees.length}/2`, `<p class="parliament-note">Disegno di legge: segue l’iter completo alle Camere (almeno 5 settimane). Decreto-legge: in vigore subito, solo con un’emergenza aperta${emergencies.length || issues.length ? ` (oggi: ${[...new Set([...emergencies, ...issues])].slice(0, 5).map(esc).join(', ')})` : ' (oggi nessuna)'}, da convertire entro 60 giorni o decade. Decreti in attesa: ${decrees.length}/2.</p><form data-policy-form data-policy-mode="government" class="policy-form"><label>Titolo<input name="title" maxlength="90" placeholder="Lascia vuoto per usare il nome dello strumento" /></label>${policyFields({ area: program?.priorities?.[0] ?? 'sanita' })}<div data-policy-preview>${policyPreview(society, measureDesign({ area: program?.priorities?.[0] ?? 'sanita' }))}</div><div class="policy-submit"><button class="primary-button" type="submit" name="submitKind" value="bill">Disegno di legge del governo · 2 giorni · 3 cap.</button><button class="secondary-button" type="submit" name="submitKind" value="decree">Decreto-legge · 2 giorni · 5 cap.</button></div></form>`)}
    ${extras.dossier ?? ''}${govSectionClose}
    ${govSectionOpen('bilancio', 'La legge di bilancio, i margini di spesa e i fondi europei.')}    ${pmFold('gov-budget', 'money', `Legge di bilancio ${year}`, (government.budgetYear ?? 0) >= year ? 'approvata' : budgetLaw ? 'all’esame delle Camere' : `da presentare entro il 31 dicembre · ${PARLIAMENT_TIME_COSTS.budget} giorni · ${GOVERNMENT_CAPITAL_COSTS.budget} cap.`, `${budgetStatus}${!budgetLaw && (government.budgetYear ?? 0) < year ? `<form data-budget-form class="budget-form">${budgetFields({})}<div data-budget-preview>${budgetPreview(society, {}, parliament)}</div><button class="primary-button cta-hero" type="submit">Presenta la manovra · 2 giorni · 4 cap.</button><small class="parliament-note">Senza approvazione entro il 31 dicembre scatta l’esercizio provvisorio: spesa congelata, spread in aumento, stabilità in calo.</small></form>` : ''}`)}
    ${euPanel(state)}${govSectionClose}
    ${govSectionOpen('avanzamento', 'Le opere in corso e ciò che rischia di fermarsi.')}${projectsPanel(state)}${govSectionClose}
  </section>`;
}

// ---------- the content of a bill on its card ----------
export function lawContent(law, parliament, state) {
  const policy = law.policy;
  const currentDate = state.clock.currentDate;
  const open = !['approved', 'rejected', 'lapsed'].includes(law.stage);
  const wait = open ? stageWait(law, currentDate) : 0;
  const kind = law.kind === 'decreto' ? 'Decreto-legge' : law.kind === 'manovra' ? 'Legge di bilancio' : law.origin === 'governo' ? 'Disegno di legge del governo' : 'Proposta parlamentare';
  const spec = AREA_BY_ID[policy?.area];
  const content = law.kind === 'manovra'
    ? `<span>${[...Object.entries(policy?.plan?.allocations ?? {}).filter(([, level]) => level).map(([group, level]) => `${esc(AREA_GROUPS[group])} ${level > 0 ? '↑' : '↓'}`), ...BUDGET_SECTORS.filter(sector => policy?.plan?.sectors?.[sector.id]).map(sector => `${esc(sector.label)} ${signed(policy.plan.sectors[sector.id], 0)}`)].join(' · ') || 'Spesa invariata'} · tasse ${signed(policy?.plan?.taxes ?? 0, 0)}${FISCAL_LEVERS.filter(lever => lever.id !== 'taxes' && policy?.plan?.levers?.[lever.id]).map(lever => ` · ${esc(lever.label.toLowerCase())} ${signed(policy.plan.levers[lever.id], 0)}`).join('')}</span>`
    : spec ? `<span><b>${esc(spec.instruments[policy.instrument ?? 'investimento'])}</b> · portata ${esc(INTENSITY[(policy.intensity ?? 2) - 1].label.toLowerCase())} · ${esc(FINANCING[policy.financing ?? 'deficit'].label.toLowerCase())}${policy.financing === 'tagli' && policy.cutArea ? ` (${esc(AREA_BY_ID[policy.cutArea]?.label.toLowerCase())})` : ''} · ${esc(TERRITORIAL_TARGETS.find(item => item.id === policy.target)?.label ?? policy.target ?? 'Tutto il Paese')}${policy.segment && policy.segment !== 'tutti' ? ` · per ${esc(SEGMENTS.find(item => item.id === policy.segment)?.label.toLowerCase())}` : ''}</span>` : '';
  const status = [
    `<span class="law-kind">${esc(kind)}</span>`,
    law.deadline && open ? `<span class="law-deadline">${glyph('clock', 13)} Da convertire entro il ${esc(law.deadline)}</span>` : '',
    law.confidence ? `<span class="law-deadline">${glyph('alert', 13)} Fiducia posta: se il voto fallisce il governo cade</span>` : '',
    law.obstruction && open ? `<span class="law-deadline">${glyph('alert', 13)} Ostruzionismo: +${law.obstruction} settimane in commissione</span>` : '',
    law.snipers && open ? `<span class="law-deadline">${glyph('alert', 13)} Rischio franchi tiratori nel voto segreto</span>` : '',
    wait ? `<span>${glyph('clock', 13)} Prossimo passaggio tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}</span>` : ''
  ].filter(Boolean).join('');
  const demands = Object.entries(law.demands ?? {}).map(([groupId, demand]) => `<div class="law-demand ${demand.accepted ? 'accepted' : ''}"><span><b>${esc(groupName(parliament, groupId))}</b> chiede di ${esc(demand.label)}</span>${demand.accepted ? '<em>Accolta</em>' : open ? `<button class="secondary-button" data-law-demand="${esc(law.id)}" data-group-id-demand="${esc(groupId)}">Accogli</button>` : ''}</div>`).join('');
  const canEdit = open && ['commission', 'amendments'].includes(law.stage) && !law.confidence && law.kind !== 'manovra' && policy?.area;
  const edits = canEdit ? `<div class="law-edits"><span>Emenda il contenuto (1 giorno):</span>${(policy.intensity ?? 2) > 1 ? `<button class="text-link" data-law-patch="${esc(law.id)}" data-patch-key="intensity" data-patch-value="${(policy.intensity ?? 2) - 1}">Riduci la portata</button>` : ''}${(policy.intensity ?? 2) < 3 ? `<button class="text-link" data-law-patch="${esc(law.id)}" data-patch-key="intensity" data-patch-value="${(policy.intensity ?? 2) + 1}">Aumenta la portata</button>` : ''}${Object.keys(FINANCING).filter(id => id !== policy.financing && id !== 'tagli' && (id !== 'ue' || spec.euFunds)).slice(0, 4).map(id => `<button class="text-link" data-law-patch="${esc(law.id)}" data-patch-key="financing" data-patch-value="${id}">Copertura: ${esc(FINANCING[id].label.toLowerCase())}</button>`).join('')}${policy.target && policy.target !== 'nazionale' && !spec.forcedTarget ? `<button class="text-link" data-law-patch="${esc(law.id)}" data-patch-key="target" data-patch-value="nazionale">Estendi a tutto il Paese</button>` : ''}</div>` : '';
  const premier = parliament.government?.primeMinister === 'player' && parliament.government?.status === 'active';
  const extra = [
    premier && law.origin === 'governo' && ['amendments', 'final-vote'].includes(law.stage) && !law.confidence ? `<button class="secondary-button" data-law-confidence="${esc(law.id)}">Poni la questione di fiducia · 4 cap.</button>` : '',
    open && law.stage !== 'proposal' && law.kind !== 'decreto' ? `<button class="text-link" data-law-withdraw="${esc(law.id)}">Ritira la proposta</button>` : ''
  ].filter(Boolean).join('');
  // «Cosa cambierebbe»: before the vote, what the measure does in practice (the same projection the Government desk uses: cost, cover, deficit, who gains and who loses, regions), and what the two outcomes mean.
  let changes = '';
  if (open && spec && policy && state.society && law.kind !== 'manovra') {
    try {
      const preview = policyPreview(state.society, policy);
      const area = spec.label.toLowerCase();
      changes = preview ? `<details class="law-changes" data-law-changes open><summary><strong>Cosa cambierebbe</strong> <small>effetti concreti prima del voto</small></summary>${preview}<div class="law-outcomes"><p><b>Se viene approvata:</b> entra in vigore e produce gli effetti qui sopra, a regime nelle settimane indicate; il costo pesa sul bilancio e sul deficit.</p><p><b>Se viene bocciata o decade:</b> non cambia nulla per i cittadini; il problema in materia di ${esc(area)} resta com’è e la questione può tornare in Parlamento più avanti.</p></div></details>` : '';
    } catch { changes = ''; }
  }
  return `<div class="law-content">${content}${changes}<div class="law-status-line">${status}</div>${demands ? `<div class="law-demands">${demands}</div>` : ''}${edits}${extra ? `<div class="law-extra">${extra}</div>` : ''}</div>`;
}

// ---------- the country: areas, security, accounts ----------
export function areasPanel(society) {
  if (!society) return '';
  const rows = areaTable(society);
  const tone = value => value < 32 ? 'crisi' : value < 42 ? 'rischio' : value > 62 ? 'crescita' : 'stabile';
  return Object.entries(AREA_GROUPS).map(([group, label]) => `<div class="area-group"><h3>${esc(label)}</h3>${rows.filter(row => row.group === group).map(row => `<div class="area-row" data-tip="${esc(`${row.label}: ${row.indicator} ${num(row.value, 0)}/100 · ministero ${row.portfolio}${row.value < 42 ? ` · ${row.problem}` : ''}`)}" tabindex="0">${glyph(row.icon, 15)}<span><strong>${esc(row.label)}</strong><small>${esc(row.indicator)}</small></span>${meterBar(row.value, row.value < 35 ? 'danger' : row.value > 62 ? 'good' : '')}<b>${num(row.value, 0)}</b>${stateBadge(tone(row.value), row.value < 32 ? 'Crisi' : row.value < 42 ? 'Rischio' : row.value > 62 ? 'Buono' : 'Stabile')}</div>`).join('')}</div>`).join('');
}
export function securityPanel(society) {
  const s = society?.security;
  if (!s) return '';
  const item = (label, value, note, invert = false) => `<div class="security-kpi"><small>${esc(label)}</small><strong>${num(value, 0)}</strong>${meterBar(value, (invert ? value > 58 : value < 42) ? 'danger' : '')}<span>${esc(note)}</span></div>`;
  return `<div class="security-kpis">${item('Criminalità simulata', s.crime, 'più alto = peggio: segue disoccupazione, presidi e prevenzione', true)}${item('Sicurezza percepita', s.perceived, 'segue la criminalità con ritardo e i fatti di cronaca')}${item('Capacità operativa', s.capacity, 'forze sul territorio: cresce con le assunzioni, cala senza fondi')}${item('Prevenzione', s.prevention, 'riqualificazione e servizi: lenta ma duratura')}</div>${s.operations ? `<p class="parliament-note">${glyph('shield', 14)} Operazioni straordinarie in corso ancora per ${s.operations} settimane.</p>` : ''}<p class="parliament-note">Più agenti costano molto e agiscono in mesi; pene più severe rassicurano subito ma intasano la giustizia e dividono; la prevenzione è lenta ma riduce i reati nel tempo.</p>`;
}
export function publicFinancePanel(society) {
  const f = society?.publicFinance;
  if (!f) return '';
  const eu = { regolare: ['stabile', 'In regola'], richiamo: ['rischio', 'Richiamo europeo'], procedura: ['crisi', 'Procedura per deficit eccessivo'] }[f.euStatus] ?? ['stabile', f.euStatus];
  const allocations = Object.entries(f.allocations ?? {}).filter(([, level]) => level).map(([group, level]) => `${esc(AREA_GROUPS[group])} ${level > 0 ? '↑' : '↓'}`).join(' · ');
  return `<div class="finance-kpis"><div><small>DEFICIT</small><strong>${num(society.economy.deficit, 2)}%</strong><span>soglia europea ${EU_DEFICIT_LIMIT}%</span></div><div><small>DEBITO</small><strong>${num(society.economy.debt, 1)}%</strong><span>del PIL (simulato)</span></div><div><small>SPREAD</small><strong>${num(f.spread, 0)}</strong><span>punti base: sopra 200 gli interessi erodono il margine</span></div><div><small>MARGINE DI BILANCIO</small><strong>${num(f.headroom, 0)}/100</strong><span>≈ ${num(f.headroom * BILLION_PER_POINT, 0)} mld per nuove misure</span></div></div><p class="parliament-note">${stateBadge(eu[0], eu[1])} ${f.budget?.provisional ? ' · Esercizio provvisorio in corso' : f.budget ? ` · Bilancio in vigore${allocations ? `: ${allocations}` : ''}` : ' · Nessuna legge di bilancio approvata in partita'}</p>`;
}
