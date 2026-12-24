// The operations room of a campaign (core/campaign-plan.js): the calendar with the activities to come, the goals, the risks to answer and what the activities already done really gave.
import { campaignRoom, planPreview, PLAN_RULES } from '../core/campaign-plan.js?v=20261224-13';
import { CAMPAIGN_ACTIVITIES, DEBATE_TOPICS } from '../data/simulation/campaign-rules.js?v=20261224-13';
import { advanceDays, formatDate } from '../core/time.js?v=20261224-13';
import { glyph } from './visuals.js?v=20261224-13';
import { esc, euro, num, signed } from './sections-kit.js?v=20261224-13';

const SPAN = 21;
const GROUPS = [['territory', 'Territorio'], ['event', 'Eventi'], ['media', 'Comunicazione'], ['ads', 'Pubblicità'], ['internal', 'Partito e squadre'], ['resources', 'Fondi']];
const specOf = id => CAMPAIGN_ACTIVITIES.find(item => item.id === id);
const VERDICTS = { buono: ['Ha reso', 'good'], normale: ['Nella media', 'neutral'], negativo: ['Non ha reso', 'bad'] };
const unitName = unit => unit[0].toUpperCase() + unit.slice(1);
const daysText = count => `${count} ${count === 1 ? 'giorno' : 'giorni'}`;

export function renderCampaignRoom(campaign, { filters = {} } = {}) {
  const room = campaignRoom(campaign);
  if (!room) return '';
  const { plan, budget } = room, span = Math.min(SPAN, budget.days), dateOf = day => advanceDays(campaign.startedAt, day);
  const covered = new Map(); for (const item of plan.items) { const spec = specOf(item.activityId); for (let day = item.day; day < item.day + spec.days; day++) covered.set(day, item); }
  const wanted = Number(filters['campagna-giorno']), firstFree = Array.from({ length: span }, (_, index) => campaign.day + index).find(day => !covered.has(day)) ?? campaign.day;
  const day = Number.isFinite(wanted) && wanted >= campaign.day && wanted < campaign.day + span && !covered.has(wanted) ? wanted : firstFree;
  const cells = [];
  for (let index = 0; index < span; index++) {
    const at = campaign.day + index, item = covered.get(at), date = dateOf(at), label = formatDate(date, { weekday: 'short', day: 'numeric' }), month = index === 0 || date.endsWith('-01') ? formatDate(date, { month: 'short' }) : '';
    if (item && item.day < at && index > 0) continue;
    if (item) { const spec = specOf(item.activityId), length = Math.min(item.day + spec.days - at, span - index); cells.push(`<li class="cr-day is-taken is-${spec.category}" style="--n:${length}"><small>${label}${month ? ` ${month}` : ''}</small><strong>${esc(spec.label)}</strong><button type="button" data-office="campaign-unplan" data-office-from="campagna" data-office-value="${esc(item.id)}" aria-label="${esc(`Togli dal calendario: ${spec.label}`)}">Togli</button></li>`); continue; }
    cells.push(`<li class="cr-day${at === day ? ' is-on' : ''}"><button type="button" data-view-filter="campagna-giorno" data-view-filter-value="${at}" aria-pressed="${at === day}"><small>${label}${month ? ` ${month}` : ''}</small><span>${index === 0 ? 'oggi' : 'libero'}</span></button></li>`);
  }
  const usable = room.rows.map(row => ({ ...row, plan: planPreview(campaign, { activityId: row.activity.id, day }) }));
  const options = GROUPS.map(([id, label]) => { const rows = usable.filter(row => row.activity.category === id && row.plan.ok); return rows.length ? `<optgroup label="${label}">${rows.map(row => `<option value="${row.activity.id}">${esc(row.activity.label)}: ${daysText(row.activity.days)}, ${row.activity.moneyGain ? `+${euro(row.activity.moneyGain)}` : euro(row.activity.cost.money)}${row.expected ? `, +${num(row.expected, 1)} punti attesi` : ''}</option>`).join('')}</optgroup>` : ''; }).join('');
  const areas = campaign.territories.length > 1 ? `<label><span>Dove</span><select data-plan-area>${campaign.territories.map(item => `<option value="${esc(item.id)}"${item.id === campaign.candidacy?.territoryId ? ' selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>` : '';
  const topic = campaign.strategy?.topicId ?? campaign.nationalContext?.salientTopic;
  const form = options ? `<div class="cr-form"><p><b>${esc(formatDate(dateOf(day), { weekday: 'long', day: 'numeric', month: 'long' }))}</b><span>scegli che cosa fare quel giorno</span></p><label class="cr-what"><span>Attività</span><select data-plan-activity>${options}</select></label>${areas}<label><span>Tema</span><select data-plan-topic>${DEBATE_TOPICS.map(item => `<option value="${item.id}"${item.id === topic ? ' selected' : ''}>${esc(item.label)}</option>`).join('')}</select></label><button type="button" class="primary-button" data-office="campaign-plan" data-office-from="campagna" data-office-value="${day}">Metti in calendario</button></div>` : '<p class="sx-empty">In questo giorno non entra nessuna attività: togline una o scegli un altro giorno.</p>';
  const total = Math.max(1, budget.money), share = Math.min(100, Math.round(budget.committed / total * 100));
  const money = `<div class="cr-money"><div><small>Fondi</small><strong>${euro(budget.money)}</strong></div><div><small>Già impegnati</small><strong class="${budget.free < 0 ? 'tone-bad' : ''}">${euro(budget.committed)}</strong></div><div><small>Liberi</small><strong class="${budget.free < 0 ? 'tone-bad' : 'tone-good'}">${euro(budget.free)}</strong></div><div><small>Giorni liberi</small><strong>${budget.freeDays} su ${budget.days}</strong></div><i class="cr-bar" aria-hidden="true"><i style="width:${share}%"></i></i></div>`;
  const risks = room.risks.length ? `<ul class="cr-risks">${room.risks.map(item => { const spec = specOf(item.activityId), open = item.activityId ? room.rows.find(row => row.activity.id === item.activityId)?.ok ?? item.activityId === 'crisis_response' : false; return `<li class="is-${item.level}">${glyph(item.icon, 18)}<span><strong>${esc(item.title)}</strong><small>${esc(item.text)}</small></span>${spec && open ? `<button type="button" class="text-link" data-campaign-activity="${spec.id}">${esc(spec.label)}</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="sx-empty">Nessun rischio in vista.</p>';
  const goals = `${room.goals.length ? `<ul class="cr-goals">${room.goals.map(goal => `<li class="is-${goal.status}">${glyph(goal.spec.icon, 18)}<div><strong>${goal.spec.label}</strong><small>${goal.status === 'aperto' ? `${unitName(goal.spec.unit)}: ${num(goal.now, 1)} su ${num(goal.target, 1)} · entro ${daysText(Math.max(0, goal.dueDay - campaign.day))}` : goal.status === 'raggiunto' ? `Raggiunto · ${unitName(goal.spec.unit)}: ${num(goal.now, 1)}` : `Mancato · ${unitName(goal.spec.unit)}: ${num(goal.now, 1)} su ${num(goal.target, 1)}`}</small><i class="cr-bar"><i style="width:${Math.round(goal.share * 100)}%"></i></i></div></li>`).join('')}</ul>` : `<p class="so-lead">Fissa fino a ${PLAN_RULES.goals} obiettivi. Se li raggiungi la squadra lavora meglio, se li manchi si scoraggia.</p>`}
    ${room.goals.filter(goal => goal.status === 'aperto').length < PLAN_RULES.goals ? `<div class="cr-offers">${room.offers.filter(item => !item.blocked && item.dueDay > campaign.day).map(item => `<button type="button" class="cr-offer" data-office="campaign-goal" data-office-from="campagna" data-office-value="${item.id}" title="${esc(item.spec.detail)}">${glyph(item.spec.icon, 16)}<span><strong>${item.spec.label}</strong><small>${item.id === 'fondi' ? `almeno ${euro(item.target)} a una settimana dal voto` : `${unitName(item.spec.unit)}: da ${num(item.now, 1)} a ${num(item.target, 1)}`}</small></span></button>`).join('')}</div>` : ''}`;
  const done = plan.review.slice(0, 8), money2 = value => value > 0 ? `−${euro(value)}` : value < 0 ? `+${euro(-value)}` : '0 €';
  const good = plan.review.filter(item => item.verdict === 'buono').length;
  const review = done.length ? `<div class="cr-table" role="table" aria-label="Risultati delle attività"><div role="row" class="is-head"><span role="columnheader">Attività</span><span role="columnheader">Attesi</span><span role="columnheader">Ottenuti</span><span role="columnheader">Fondi</span><span role="columnheader">Giudizio</span></div>${done.map(item => { const [label, tone] = VERDICTS[item.verdict]; return `<div role="row"><span role="cell"><strong>${esc(specOf(item.activityId)?.label ?? item.activityId)}</strong><small>giorno ${item.day}${item.territoryId ? `, ${esc(campaign.territories.find(area => area.id === item.territoryId)?.name ?? '')}` : ''}${item.planned ? ', dal calendario' : ''}</small></span><span role="cell">${item.expected ? `+${num(item.expected, 2)}` : 'nessuno'}</span><span role="cell" class="${item.gained > 0 ? 'tone-good' : item.gained < 0 ? 'tone-bad' : ''}">${item.gained ? signed(item.gained, 2) : '0'}</span><span role="cell">${money2(item.money)}</span><span role="cell" class="tone-${tone}">${label}</span></div>`; }).join('')}</div>` : '<p class="sx-empty">Dopo ogni attività qui vedi che cosa ti aspettavi, che cosa hai ottenuto e quanto è costata.</p>';
  const log = plan.log.slice(0, 3);
  return `<section class="cr" id="camp-sala" data-campaign-room>
    <header class="cr-head"><h3>Sala operativa</h3><p>${plan.items.length ? `${plan.items.length} attività in calendario. Partono da sole nel loro giorno, se fondi e volontari bastano.` : 'Metti in calendario le attività: partono da sole nel loro giorno, se fondi e volontari bastano.'}</p></header>
    <ol class="cr-days" aria-label="Calendario della campagna">${cells.join('')}</ol>
    ${form}${money}
    ${log.length ? `<ul class="cr-log">${log.map(item => `<li class="tone-${item.tone}"><time>G${item.day}</time>${esc(item.text)}</li>`).join('')}</ul>` : ''}
    <div class="cr-split"><section><h4>Rischi da affrontare</h4>${risks}</section><section><h4>Obiettivi della squadra</h4>${goals}</section></div>
    <section class="cr-review"><h4>Che cosa ha reso${plan.review.length ? ` <small>${good} su ${plan.review.length} oltre le attese</small>` : ''}</h4>${review}</section></section>`;
}

export function officeAct(button, { store, root }) {
  const kind = button.dataset.office, value = button.dataset.officeValue, pick = name => root.querySelector(`[data-plan-${name}]`)?.value ?? null;
  if (kind === 'campaign-plan') return store.planCampaignActivity(pick('activity'), Number(value), { territoryId: pick('area'), topicId: pick('topic') });
  if (kind === 'campaign-unplan') return store.unplanCampaignActivity(value);
  if (kind === 'campaign-goal') return store.setCampaignGoal(value);
  return null;
}
