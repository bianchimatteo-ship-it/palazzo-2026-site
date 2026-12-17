// Money of the career and of the party: balance, flows, budget, reports and sustainability.
import { donut } from './chart-kit.js?v=20261217-10';
import { BUDGET_LINES, FINANCE_CATEGORIES, financeAdvice, financeForecast, financeOutlook, hasAsset, INVESTMENTS, operationProblem, operationRange, operationStanding, partyRequestRules, RESERVE, TREASURY_OPERATIONS } from '../core/finance-engine.js?v=20261217-10';
import { INVESTMENT_GROUPS, INVESTMENT_GROUP_OF, OPERATION_GROUPS, OPERATION_GROUP_OF, TRANSFERS } from '../data/simulation/finance-rules.js?v=20261217-10';
import { costProblem } from '../core/career-engine.js?v=20261217-10';
import { costText, planAddButton } from './plan-view.js?v=20261217-10';
import { isPartyLeader, PARTY_PRIORITIES, TREASURY_LABELS, treasuryOutlook } from '../core/organization-engine.js?v=20261217-10';
import { artTile, glyph } from './visuals.js?v=20261217-10';
import { illustration } from './illustrations.js?v=20261217-10';
import { foldPanel } from './sections-kit.js?v=20261217-10';
import { breakdown, esc, euro, EXPENSE_COLOR, flowChart, INCOME_COLOR, lineChart, num, SERIES, signed, sparkline, stateBadge } from './charts.js?v=20261217-10';
import { fundsOffer, rewardOffer } from './funds-ad.js?v=20261217-10';
import { rememberPairs } from '../core/i18n.js?v=20261217-10';
import { PARTY_OP_GROUPS, PARTY_OPS } from '../data/simulation/party-ops-rules.js?v=20261217-10';
import { partyOpProblem, partyOpRange } from '../core/party-treasury-ops.js?v=20261217-10';
import { ring } from './rings.js?v=20261217-10';

const STATUS_KIND = { solida: 'solida', calo: 'calo', rischio: 'rischio', crisi: 'crisi' };

function categoryRows(byCategory = {}, labels) {
  const entries = Object.entries(byCategory).filter(([, value]) => value);
  return {
    income: entries.filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).map(([key, value]) => ({ label: labels[key]?.label ?? labels[key] ?? key, value, color: INCOME_COLOR })),
    expense: entries.filter(([, value]) => value < 0).sort((a, b) => a[1] - b[1]).map(([key, value]) => ({ label: labels[key]?.label ?? labels[key] ?? key, value: -value, color: EXPENSE_COLOR }))
  };
}

function budgetControls(game) {
  const budget = game.finance.budget;
  const disabled = game.status === 'ended' ? 'disabled' : '';
  return `<div class="budget-list">${BUDGET_LINES.map(line => {
    const level = budget[line.id] ?? 0;
    return `<article class="budget-line"><header>${artTile(line.icon, level ? 'var(--party-accent)' : '#8c988b', 'sm')}<div><strong>${esc(line.label)}</strong><small>${esc(line.levels[level].effect)}</small></div><b>${line.levels[level].cost ? `${euro(line.levels[level].cost)}<i>/sett.</i>` : 'Nessuna spesa'}</b></header><div class="segmented" role="group" aria-label="${esc(line.label)}">${line.levels.map((option, index) => `<button class="${index === level ? 'active' : ''}" data-budget-line="${esc(line.id)}" data-budget-level="${index}" aria-pressed="${index === level}" ${disabled}>${esc(option.label)}<small>${option.cost ? euro(option.cost) : '0 €'}</small></button>`).join('')}</div></article>`;
  }).join('')}</div>`;
}

// Fundraising dinners, membership drives, party events and online appeals: each costs days and money now, takes weeks and brings a result that is not guaranteed. The register under them
// compares what was spent with what came back, operation by operation.
function operationsPanel(game, state) {
  const ended = game.status === 'ended';
  const notoriety = state.dataset.statistics.find(item => item.subjectId === state.career.playerId && item.metric === 'notoriety')?.value ?? 30;
  const running = new Set((game.finance.operations ?? []).filter(item => item.status === 'in-corso').map(item => item.opId));
  const STANDING = { notoriety: 'notorietà', popularity: 'popolarità', reputation: 'reputazione' };
  const card = spec => {
    const range = operationRange(spec, notoriety);
    const problem = ended ? 'Carriera conclusa.' : running.has(spec.id) ? 'È già in corso: aspetta l’esito.' : operationProblem(game, spec, { notoriety }) ?? costProblem(game, spec.cost);
    const money = range.key === 'income' && range.high <= 0 ? 'nessun incasso: serve a farti conoscere' : range.key === 'income' ? `${euro(range.low)}–${euro(range.high)} di incasso` : `${range.low}–${range.high} nuovi iscritti${spec.incomePerMember ? ` (${euro(spec.incomePerMember)} di quota ciascuno)` : ''}`;
    const standing = Object.entries(operationStanding(spec)).map(([key, value]) => `${STANDING[key] ?? key} fino a +${String(value).replace('.', ',')}`).join(', ');
    const risk = spec.risk ? `${Math.round(spec.risk.chance * 100)}%: ${spec.risk.label.toLowerCase()}${spec.risk.cost ? ` (−${euro(spec.risk.cost)})` : ''}` : 'nessun rischio particolare';
    const needs = [spec.requiresParty ? 'un partito' : '', Number.isFinite(spec.requires?.notoriety) ? `notorietà almeno ${spec.requires.notoriety}` : '', spec.requires?.asset ? (INVESTMENTS.find(item => item.id === spec.requires.asset)?.label ?? spec.requires.asset) : ''].filter(Boolean).join(' · ');
    return `<article class="invest-card op-card ${problem ? '' : 'is-ready'}">${artTile(spec.icon, 'var(--party-accent)', 'sm')}<div><strong>${esc(spec.label)}</strong><small>${esc(spec.detail)}</small>
      <ul class="op-chips"><li class="is-cost"><b>Costo</b> ${esc(costText(spec.cost))}</li><li class="is-time"><b>Tempi</b> esito tra ${spec.weeks} settimane</li><li class="is-gain"><b>Può rendere</b> ${esc(money)}</li>${standing ? `<li class="is-pol"><b>Effetti politici</b> ${esc(standing)}</li>` : ''}<li class="is-risk"><b>Rischio</b> ${esc(risk)}</li>${needs ? `<li class="is-req"><b>Requisiti</b> ${esc(needs)}</li>` : ''}</ul>
      <small class="invest-note">Non è garantito: l’esito più debole può restare sotto la spesa.</small>
      <div class="invest-actions"><button class="secondary-button" data-treasury-start="${esc(spec.id)}" ${problem ? `disabled title="${esc(problem)}"` : ''}>Avvia</button>${problem ? '' : planAddButton({ kind: 'treasury', id: spec.id })}${problem ? `<em>${esc(problem)}</em>` : ''}</div></div></article>`;
  };
  const groupOf = spec => spec.group ?? OPERATION_GROUP_OF[spec.id] ?? 'sostenitori';
  const cards = Object.entries(OPERATION_GROUPS).map(([id, label]) => [id, label, TREASURY_OPERATIONS.filter(spec => groupOf(spec) === id)]).filter(([, , list]) => list.length)
    .map(([id, label, list]) => `<section class="op-group" data-op-group="${esc(id)}"><h3 class="op-group-title"><i aria-hidden="true"></i>${esc(label)} <small>${list.length}</small></h3><div class="invest-grid">${list.map(card).join('')}</div></section>`).join('');
  const operations = game.finance.operations ?? [];
  const done = operations.filter(item => item.status === 'concluso' && item.result);
  const register = operations.length ? `<div class="ledger operations-register">${operations.slice(0, 10).map(item => `<div class="ledger-row"><time>S${item.startWeek}</time><span><strong>${esc(item.label)}</strong><small>${item.status === 'in-corso' ? `in corso: esito alla settimana ${item.dueWeek}, speso ${euro(item.cost)}` : esc(item.result.text)}</small></span><b class="${item.status === 'in-corso' ? '' : item.result.net >= 0 ? 'in' : 'out'}">${item.status === 'in-corso' ? '…' : `${item.result.net >= 0 ? '+' : '−'}${euro(Math.abs(item.result.net))}`}</b></div>`).join('')}</div>` : '<p class="quiet-copy">Nessuna operazione ancora: gli esiti compaiono qui, con quanto hai speso e quanto è tornato.</p>';
  const spent = done.reduce((sum, item) => sum + item.cost + (item.result.extraCost ?? 0), 0), back = done.reduce((sum, item) => sum + item.result.income, 0);
  const members = done.reduce((sum, item) => sum + (item.result.members ?? 0), 0);
  const summary = done.length ? `<p class="parliament-note">Finora ${done.length} ${done.length === 1 ? 'operazione conclusa' : 'operazioni concluse'}: spesi ${euro(spent)}, incassati ${euro(back)}${members ? `, ${members} nuovi iscritti` : ''}. Risultato netto ${back - spent >= 0 ? '+' : '−'}${euro(Math.abs(back - spent))}.</p>` : '';
  const supporters = game.supporters ? `<p class="parliament-note" data-supporters>Sostenitori ricorrenti: circa ${num(game.supporters.count, 0)} (${euro(game.supporters.perHead)} a testa a settimana), ${euro(game.supporters.income)} incassati questa settimana. Crescono con notorietà, consenso e popolarità e danno di più se la reputazione è alta; la cifra cambia di settimana in settimana.</p>` : '';
  return `${supporters}<div class="op-groups">${cards}</div>${summary}${register}<p class="parliament-note">Importi e adesioni sono esiti simulati, tirati a sorte alla scadenza dentro gli intervalli indicati: nessuna donazione, quota o transazione è reale.</p>`;
}
// Where the weekly budget goes, line by line (the same lines as the controls above).
function allocationPanel(game) {
  const rows = BUDGET_LINES.map(line => ({ label: line.label, value: line.levels[game.finance.budget[line.id] ?? 0].cost ?? 0, color: INCOME_COLOR })).filter(row => row.value > 0);
  return rows.length ? breakdown(rows, { format: euro }) : '<p class="quiet-copy">Nessuna spesa ricorrente: scegli un livello nelle voci qui sopra.</p>';
}

// Lasting investments, the election fund and the balance sheet.
function investmentsPanel(game, outlook) {
  const ended = game.status === 'ended';
  const cards = INVESTMENTS.map(item => {
    const owned = !item.repeatable && hasAsset(game.finance, item.id, game.week.index);
    const asset = (game.finance.assets ?? []).find(entry => entry.id === item.id);
    const short = game.resources.funds < item.cost;
    const base = item.requires ? INVESTMENTS.find(entry => entry.id === item.requires) : null;
    const missing = base && !hasAsset(game.finance, item.requires, game.week.index);
    const why = missing ? `Serve prima: ${base.label}` : short ? 'Cassa insufficiente' : '';
    const worth = owned && asset?.value ? ` · valore ${euro(asset.value)}` : '';
    return `<article class="invest-card ${owned ? 'is-owned' : ''}">${artTile(item.icon, owned ? '#4C8F6B' : 'var(--party-accent)', 'sm')}<div><strong>${esc(item.label)}</strong><small>${esc(item.effect)}</small>${item.requires ? `<small class="invest-note">Potenziamento di: ${esc(base?.label ?? item.requires)}</small>` : ''}${owned ? `<span class="state-badge state-solida">Tuo dalla settimana ${asset?.boughtWeek}${asset?.untilWeek ? ` · fino alla ${asset.untilWeek}` : ''}${item.upkeep ? ` · ${euro(item.upkeep)}/sett.` : ''}${worth}</span>` : `<button class="secondary-button" data-invest="${esc(item.id)}" ${ended || short || missing ? 'disabled' : ''} title="${esc(why)}">Investi ${euro(item.cost)}</button>${missing ? `<small class="invest-note">${esc(why)}</small>` : ''}`}</div></article>`;
  });
  const groupedCards = Object.entries(INVESTMENT_GROUPS).map(([id, label]) => { const inGroup = INVESTMENTS.map((item, index) => ({ item, index })).filter(entry => (entry.item.group ?? INVESTMENT_GROUP_OF[entry.item.id] ?? 'altro') === id).map(entry => entry.index); return inGroup.length ? `<section class="op-group" data-op-group="inv-${esc(id)}"><h3 class="op-group-title"><i aria-hidden="true"></i>${esc(label)} <small>${inGroup.length}</small></h3><div class="invest-grid">${inGroup.map(index => cards[index]).join('')}</div></section>` : ''; }).join('');
  const reserveButtons = RESERVE.deposits.map(amount => `<button class="chip-button" data-reserve="${amount}" ${ended || game.resources.funds < amount || (outlook.reserve + amount > RESERVE.cap) ? 'disabled' : ''}>+${euro(amount)}</button>`).join('') + `<button class="chip-button" data-reserve-release ${ended || !outlook.reserve ? 'disabled' : ''}>Riprendi tutto</button>`;
  const fundButtons = [500, 1000, 2500].map(amount => `<button class="chip-button" data-election-fund="${amount}" ${ended || game.resources.funds < amount ? 'disabled' : ''}>+${euro(amount)}</button>`).join('');
  return `<div class="balance-sheet"><div><small>Cassa</small><strong>${euro(game.resources.funds)}</strong></div><div><small>Fondo elettorale</small><strong>${euro(outlook.fund)}</strong></div><div><small>Riserva</small><strong>${euro(outlook.reserve)}</strong></div><div><small>Beni</small><strong>${euro(outlook.assets)}</strong></div><div><small>Debito</small><strong class="${outlook.debt ? 'out' : ''}">${outlook.debt ? '−' : ''}${euro(outlook.debt)}</strong></div><div class="is-total"><small>Patrimonio netto</small><strong>${euro(outlook.netWorth)}</strong></div></div>
    ${groupedCards}
    <div class="fund-box">${artTile('ballot', '#C4574A', 'sm')}<div><strong>Fondo elettorale vincolato</strong><small>Accantona ora: all’avvio della prossima campagna il fondo passa ai candidati e i donatori aggiungono il 15%. Non conta come spesa.</small></div><div class="fund-actions">${fundButtons}</div></div>
    <div class="fund-box">${artTile('wallet', '#4C8F6B', 'sm')}<div><strong>Riserva di emergenza</strong><small>Soldi tenuti da parte: pagano per primi gli imprevisti (cause, guasti, un donatore che si ritira) e coprono il debito prima degli interessi. Si possono riprendere in ogni momento; massimo ${euro(RESERVE.cap)}. Mantenimento dei beni: ${euro(outlook.upkeep)}/sett.</small></div><div class="fund-actions">${reserveButtons}</div></div>`;
}

// Funds between the politician and the party: two separate pots, every movement in both registers. Ask the treasury (by rank, approval when the rule says so) or pay into it.
const TRANSFER_STATUS = { 'in-attesa': ['in attesa', 'rischio'], approvata: ['approvata', 'solida'], rifiutata: ['respinta', 'crisi'], eseguito: ['eseguito', 'solida'] };
// Two arrows, one per direction: from the party to the politician (down-left, green) and from the politician to the party (up-right, gold).
const FLOW_ICON = {
  request: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 7 7 17"/><path d="M17 17H7V7"/></svg>',
  give: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>'
};
function transfersPanel(game) {
  const org = game.party?.org;
  if (!org) return '<p class="quiet-copy">Senza un partito non c’è una tesoreria con cui scambiare fondi: i tuoi fondi restano tuoi.</p>';
  const ended = game.status === 'ended';
  const rules = partyRequestRules(game);
  const funds = game.resources.funds, treasury = org.treasury.balance;
  const askOff = amount => ended || !rules.allowed || amount > rules.cap;
  const giveOff = amount => ended || amount > funds;
  const chip = (kind, amount, off) => `<button class="chip-button tr-chip" data-transfer-${kind}="${amount}" ${off ? `disabled title="${esc(ended ? 'Carriera conclusa.' : kind === 'request' ? (rules.allowed ? `Oltre il limite di ${euro(rules.cap)} per volta.` : rules.reason) : `Hai in cassa ${euro(funds)}.`)}"` : ''}>${euro(amount)}</button>`;
  const ask = TRANSFERS.presets.map(amount => chip('request', amount, askOff(amount))).join('');
  const give = TRANSFERS.presets.map(amount => chip('give', amount, giveOff(amount))).join('');
  const rule = !rules.allowed ? esc(rules.reason) : rules.approval ? `Con il tuo ruolo puoi chiedere fino a ${euro(rules.cap)} per volta; risponde la direzione alla chiusura della settimana e non è garantito.` : `Il segretario dispone direttamente, fino a ${euro(rules.cap)} per volta (un quarto della tesoreria).`;
  const askMode = !rules.allowed ? ['Non disponibile', 'off'] : rules.approval ? ['Serve l’approvazione della direzione', 'wait'] : ['Disposizione diretta', 'ok'];
  const giveBlock = !ended && funds < TRANSFERS.min ? `Non hai fondi sufficienti: servono almeno ${euro(TRANSFERS.min)}.` : '';
  const rows = (game.finance.transfers ?? []).slice(0, 8).map(item => {
    const [word, kind] = TRANSFER_STATUS[item.status] ?? [item.status, 'calo'];
    const fromParty = item.direction === 'dal-partito';
    return `<li class="tr-row ${fromParty ? 'is-request' : 'is-give'}"><span class="tr-row-ico">${FLOW_ICON[fromParty ? 'request' : 'give']}</span><span class="tr-row-main"><strong>${fromParty ? 'Dal partito a te' : 'Da te al partito'}</strong><small>${item.week ? `Settimana ${item.week} · ` : ''}${esc(item.note ?? '')}${Number.isFinite(item.treasuryAfter) ? ` · tesoreria ${euro(item.treasuryAfter)}, tuoi fondi ${euro(item.fundsAfter)}` : ''}</small></span><b class="${fromParty ? 'pos' : 'neg'}">${fromParty ? '+' : '−'}${euro(item.amount)}</b>${stateBadge(kind, word)}</li>`;
  }).join('');
  const op = (kind, { dir, title, tag, tagTone, note, facts, chips, field, button, off, reason }) => `<section class="tr-op is-${kind}" aria-label="${esc(title)}">
      <header><span class="tr-op-ico">${FLOW_ICON[kind]}</span><div><span class="tr-dir">${dir}</span><h3>${esc(title)}</h3></div><span class="tr-tag tone-${tagTone}">${esc(tag)}</span></header>
      <p class="tr-note">${note}</p>
      <dl class="tr-facts">${facts.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      ${reason ? `<p class="tr-reason" role="status">${reason}</p>` : ''}
      <div class="tr-presets" role="group" aria-label="${esc(field.group)}">${chips}</div>
      <div class="tr-custom"><label>Un’altra cifra (€)<input type="number" inputmode="numeric" min="${TRANSFERS.min}" step="10" placeholder="importo" data-transfer-custom="${kind}" ${off ? 'disabled' : ''} /></label><button class="${kind === 'request' ? 'primary-button' : 'secondary-button'} tr-go" data-transfer-${kind}="custom" ${off ? 'disabled' : ''}>${button}</button></div>
    </section>`;
  return `<div class="transfers">
    <div class="tr-balances" role="group" aria-label="Saldi">
      <article class="tr-balance is-personal"><span class="tr-balance-ico">${glyph('wallet', 22)}</span><div><small>I tuoi fondi</small><strong>${euro(funds)}</strong><em>per campagne, staff e spese tue</em></div></article>
      <div class="tr-link" aria-hidden="true"><span class="tr-link-to-you">${FLOW_ICON.request}</span><span class="tr-link-to-party">${FLOW_ICON.give}</span></div>
      <article class="tr-balance is-treasury"><span class="tr-balance-ico">${glyph('flag', 22)}</span><div><small>Tesoreria del partito</small><strong>${euro(treasury)}</strong><em>cassa comune del partito</em></div></article>
    </div>
    <div class="tr-ops">
      ${op('request', { dir: 'DAL PARTITO → A TE', title: 'Richiedi fondi al partito', tag: askMode[0], tagTone: askMode[1], note: rule, facts: rules.allowed ? [['Massimo per volta', euro(rules.cap)], ['Risposta', rules.approval ? 'alla chiusura della settimana' : 'subito'], ['Esito', rules.approval ? 'non garantito' : 'garantito']] : [['Massimo per volta', '—']], chips: ask, field: { group: 'Importo da richiedere' }, button: 'Richiedi', off: ended || !rules.allowed, reason: !rules.allowed ? esc(rules.reason) : '' })}
      ${op('give', { dir: 'DA TE → AL PARTITO', title: 'Versa fondi al partito', tag: 'Subito', tagTone: 'ok', note: 'Dai tuoi fondi alla tesoreria, subito, mai più di quanto hai in cassa. Le quote di tesseramento restano entrate del partito: non passano da qui.', facts: [['Massimo', euro(funds)], ['Risposta', 'subito'], ['Esito', 'garantito']], chips: give, field: { group: 'Importo da versare' }, button: 'Versa', off: ended, reason: giveBlock })}
    </div>
    <p class="tr-diff"><strong>Richiesta o versamento?</strong> La richiesta porta denaro dalla tesoreria ai tuoi fondi e dipende dal tuo ruolo; il versamento porta denaro dai tuoi fondi alla tesoreria ed è immediato.</p>
    <div class="tr-history"><h3>Storico dei trasferimenti</h3>${rows ? `<ul class="transfers-register">${rows}</ul>` : '<p class="quiet-copy">Nessun trasferimento finora.</p>'}</div>
    <p class="parliament-note">Importi di gioco: nessun pagamento reale. Ogni trasferimento compare nel registro dei tuoi fondi e in quello della tesoreria, per lo stesso importo, una volta sola.</p>
  </div>`;
}

// The colours say what the money is: income (green), expenses (red), investments (blue), debts (orange), reserves (violet). Under them the forecast of the cash for twelve weeks and the advice from the real numbers.
function overviewPanel(game, state, outlook) {
  const notoriety = state.dataset.statistics.find(item => item.subjectId === state.career.playerId && item.metric === 'notoriety')?.value ?? 30;
  const finance = game.finance;
  const tile = (tone, icon, label, value, note) => `<div class="fin-tile is-${tone}"><span class="fin-tile-ico">${glyph(icon, 18)}</span><div><small>${esc(label)}</small><strong>${esc(value)}</strong><em>${esc(note)}</em></div></div>`;
  const history = finance.history.slice(-12);
  const forecast = financeForecast(game, 12, { notoriety });
  const labels = [...history.map(item => `S${item.week}`), ...forecast.points.slice(1).map(item => `S${item.week}`)];
  const past = [...history.map(item => item.balance), ...forecast.points.slice(1).map(() => null)];
  const future = [...history.map((item, index) => index === history.length - 1 ? item.balance : null), ...forecast.points.slice(1).map(item => item.balance)];
  const advice = financeAdvice(game, { notoriety });
  const chart = history.length >= 1 ? lineChart({ series: [{ label: 'Cassa (storico)', short: 'Storico', color: SERIES[0], values: past, emphasis: true }, { label: 'Previsione a 12 settimane', short: 'Previsione', color: SERIES[3], values: future }], labels, tips: labels.map((label, index) => index < history.length ? `${label} · storico` : `${label} · previsione`), unit: ' €', digits: 0, height: 220, ariaLabel: 'Cassa: andamento storico e previsione' }) : '<p class="quiet-copy">Lo storico compare dopo la prima chiusura di settimana.</p>';
  return `<div class="fin-tiles">${tile('invest', 'briefcase', 'Investimenti', euro(outlook.assets), `${(finance.assets ?? []).length} beni in patrimonio`)}${tile('reserve', 'shield', 'Riserve', euro(outlook.reserve), `fondo elettorale ${euro(outlook.fund)}`)}</div>
    <div class="society-grid"><section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">STORICO E PREVISIONI</span><h3>Dove va la cassa nelle prossime 12 settimane</h3></div></div>${chart}<p class="parliament-note">La previsione continua le entrate e le uscite medie e aggiunge l’incasso atteso delle operazioni in corso: ${forecast.floor < 0 ? 'con questo ritmo la cassa va sotto zero.' : `il punto più basso è ${euro(forecast.floor)}.`}</p></section>
      <section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">CONSIGLI</span><h3>Come migliorare la situazione</h3></div></div><ul class="fin-advice">${advice.map(item => `<li class="is-${esc(item.tone)}">${esc(item.text)}</li>`).join('')}</ul></section></div>`;
}

// Three separate pots, never mixed: the politician's own funds, the treasury of the party (only for who belongs to one) and the budget of the bodies the player really leads.
const STATUS_RING = { solida: 88, calo: 62, rischio: 36, crisi: 12 };
const STATUS_TONE = { solida: 'good', calo: 'warn', rischio: 'warn', crisi: 'bad' };
const runwayRing = outlook => outlook.runway === null ? null : Math.min(100, Math.round(outlook.runway / 26 * 100));
const flowShare = (income, expense) => { const total = Math.max(1, (income || 0) + (expense || 0)); return Math.max(4, Math.min(96, Math.round((income || 0) / total * 100))); };
function fundsRoles(state, game, outlook) {
  const pot = ({ kind, icon, title, who, amount, rings, note }) => `<article class="fin-pot is-${kind}"><header><span class="fin-pot-ico">${glyph(icon, 20)}</span><div><small>${esc(who)}</small><h3>${esc(title)}</h3></div></header><strong class="fin-pot-amount">${amount}</strong><div class="fin-pot-rings">${rings}</div><p>${esc(note)}</p></article>`;
  const org = game.party?.org;
  let party = pot({ kind: 'party', icon: 'flag', title: 'Tesoreria del partito', who: 'NESSUN PARTITO', amount: '—', rings: '', note: 'Non appartieni a un partito: non c’è una tesoreria da cui chiedere fondi o a cui versarli.' });
  if (org) {
    const tre = treasuryOutlook(org);
    const leader = isPartyLeader(game.party);
    party = pot({ kind: 'party', icon: 'flag', title: 'Tesoreria del partito', who: leader ? 'LA GUIDI TU' : 'CASSA COMUNE', amount: esc(euro(org.treasury.balance)), rings: ring({ value: STATUS_RING[tre.status], label: 'Solidità', sub: tre.statusLabel, size: 'sm', tone: STATUS_TONE[tre.status] }), note: leader ? 'Decidi priorità e operazioni della tesoreria: i soldi sono del partito, non tuoi.' : 'La gestisce la direzione: puoi chiedere fondi secondo il tuo ruolo o versarne.' });
  }
  const led = (state.local?.institutions ?? []).filter(item => item.status === 'active' && item.executive?.leader === 'player' && item.budget);
  const bodies = led.length
    ? led.map(inst => pot({ kind: 'body', icon: 'dome', title: inst.name, who: 'BILANCIO DELL’ENTE · LO AMMINISTRI', amount: `${num(inst.budget.margin, 0)}<small>/100 di margine</small>`, rings: ring({ value: inst.budget.margin, label: 'Margine', size: 'sm' }) + (inst.executive?.stability != null ? ring({ value: inst.executive.stability, label: 'Stabilità', size: 'sm' }) : ''), note: inst.budget.provisional ? 'Esercizio provvisorio: niente nuove opere finché non passa il bilancio.' : 'Soldi pubblici dell’ente, in punti di margine simulati: si governano da Territori, non da questa cassa.' })).join('')
    : pot({ kind: 'body', icon: 'dome', title: 'Bilancio di un ente', who: 'NESSUN ENTE AMMINISTRATO', amount: '—', rings: '', note: 'Non guidi un governo locale o regionale: il bilancio degli enti non è tuo e non compare qui.' });
  return `<section class="fin-pots" data-fin-pots aria-label="Chi paga cosa"><p class="fin-pots-lead"><strong>Tre patrimoni, mai mescolati.</strong> <span>Il tuo è nel riquadro verde qui sopra; qui sotto la tesoreria del partito e il bilancio degli enti.</span></p>${party}${bodies}</section>`;
}

export function renderFinancePage(state) {
  const game = state.game;
  if (!game?.finance) return '<p class="quiet-copy">Le finanze si attivano con la carriera.</p>';
  const finance = game.finance;
  const outlook = financeOutlook(game);
  const history = finance.history.slice(-16);
  const panel = (kicker, title, body, extra = '') => `<section class="hq-panel"><div class="home-section-heading"><div><span class="section-kicker">${kicker}</span><h2>${title}</h2></div>${extra}</div>${body}</section>`;
  const year = categoryRows(finance.yearTotals.byCategory, FINANCE_CATEGORIES);
  const ledger = finance.ledger.slice(0, 18).map(entry => `<div class="ledger-row"><time>${entry.week ? `S${entry.week}` : ''}</time><span><strong>${esc(entry.label)}</strong><small>${esc(FINANCE_CATEGORIES[entry.category]?.label ?? entry.category)}</small></span><b class="${entry.amount >= 0 ? 'in' : 'out'}">${signed(entry.amount, 0)} €</b></div>`).join('');
  const annual = finance.annual.length ? `<table class="annual-table"><thead><tr><th>Anno</th><th>Entrate</th><th>Uscite</th><th>Risultato</th><th>Saldo finale</th></tr></thead><tbody>${[...finance.annual].reverse().map(item => `<tr><th>${esc(item.year)}</th><td>${euro(item.income)}</td><td>${euro(item.expense)}</td><td class="${item.net >= 0 ? 'in' : 'out'}">${signed(item.net, 0)} €</td><td>${euro(item.closingBalance)}${item.debt ? ` · debito ${euro(item.debt)}` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="quiet-copy">Il primo bilancio annuale si chiude a fine anno solare.</p>';
  const weeks = history.map(item => ({ label: `Settimana ${item.week}`, short: `S${item.week}`, income: item.income, expense: item.expense }));
  return `<div class="finance-page">
    <section class="finance-hero">
      ${illustration('tesoro', 'hero-art')}<div>${artTile('wallet', 'var(--party-accent)', 'lg')}<div><span class="section-kicker">PATRIMONIO PERSONALE · SIMULATO</span><h2>${euro(game.resources.funds)} in cassa</h2><p class="section-subtitle">Comitato, staff, comunicazione e campagne si pagano da qui. Le spese ricorrenti lavorano per te ogni settimana; il debito costa interessi.</p></div>${stateBadge(STATUS_KIND[outlook.status], outlook.statusLabel)}${['rischio', 'crisi'].includes(outlook.status) ? fundsOffer('alert') : ''}</div>
      <div class="finance-gauges" data-fin-gauges>
        <div class="finance-rings">${ring({ value: STATUS_RING[outlook.status], label: 'Solidità', sub: outlook.statusLabel, size: 'sm', tone: STATUS_TONE[outlook.status] })}${ring({ value: runwayRing(outlook), display: outlook.runway === null ? '—' : `${outlook.runway}`, label: 'Autonomia', sub: 'settimane', size: 'sm' })}</div>
        <div class="finance-trend"><small>Cassa nelle ultime settimane</small>${sparkline(finance.history.slice(-12).map(item => item.balance))}<div class="finance-flowbar" role="img" aria-label="Entrate e uscite medie a confronto"><i class="is-in" style="width:${flowShare(outlook.income, outlook.expense)}%"></i><i class="is-out" style="width:${100 - flowShare(outlook.income, outlook.expense)}%"></i></div></div>
      </div>
      <div class="finance-kpis"><div><small>Entrate medie</small><strong>${euro(outlook.income)}</strong><span>a settimana</span></div><div><small>Uscite medie</small><strong>${euro(outlook.expense)}</strong><span>a settimana</span></div><div><small>Risultato medio</small><strong class="${outlook.net >= 0 ? 'in' : 'out'}"><span class="fin-arrow" aria-hidden="true">${outlook.net >= 0 ? '▲' : '▼'}</span> ${signed(outlook.net, 0)} €</strong><span>ultime 6 settimane</span></div><div><small>Spese fisse</small><strong>${euro(outlook.recurring)}</strong><span>budget settimanale</span></div><div><small>Debito</small><strong class="${outlook.debt ? 'out' : ''}">${euro(outlook.debt)}</strong><span>${outlook.debt ? 'interessi 1% a settimana' : 'nessun debito'}</span></div></div>
    </section>
    ${rewardOffer('fondi', 'finanze', state.game)}
    ${fundsRoles(state, game, outlook)}
    ${foldPanel({ id: 'fin-panoramica', tone: 'oro', icon: 'scales', title: 'Panoramica, previsioni e consigli', summary: 'Previsione e consigli per le prossime settimane', open: 'always', body: overviewPanel(game, state, outlook) })}
    ${foldPanel({ id: 'fin-andamento', tone: 'azzurro', icon: 'chart', title: 'Bilancio e andamento', summary: 'Entrate, uscite e saldo nel tempo', body: `<div class="society-grid">
      ${panel('FLUSSI', 'Entrate e uscite, settimana per settimana', flowChart(weeks) + `<details class="poll-table"><summary>Tabella dei dati</summary><div class="poll-table-scroll"><table><thead><tr><th>Settimana</th><th>Entrate</th><th>Uscite</th><th>Saldo</th></tr></thead><tbody>${history.map(item => `<tr><th>S${item.week}</th><td>${euro(item.income)}</td><td>${euro(item.expense)}</td><td>${euro(item.balance)}</td></tr>`).join('')}</tbody></table></div></details>`)}
      ${panel('SALDO', 'Cassa nel tempo', lineChart({ series: [{ label: 'Saldo in cassa', short: 'Saldo', color: SERIES[0], values: history.map(item => item.balance), emphasis: true }, ...(history.some(item => item.debt) ? [{ label: 'Debito', color: SERIES[7], values: history.map(item => item.debt) }] : [])], labels: history.map(item => `S${item.week}`), tips: history.map(item => `Settimana ${item.week}`), unit: ' €', digits: 0, min: 0, ariaLabel: 'Saldo in cassa per settimana' }))}
    </div>` })}
    ${foldPanel({ id: 'fin-entrate-uscite', tone: 'oro', icon: 'scales', title: 'Entrate e uscite', summary: 'Budget settimanale e ripartizione della spesa', body: `${panel('BILANCIO SETTIMANALE', 'Le tue spese ricorrenti', budgetControls(game) + '<p class="parliament-note">Le scelte valgono dalla prossima chiusura di settimana. Se la cassa non basta, la differenza diventa debito; oltre 2.500 € scatta una crisi finanziaria.</p>', `<span class="hq-count">${euro(outlook.recurring)}/sett.</span>`)}
      <div class="society-grid">
        ${panel('RIPARTIZIONE DEL BUDGET', 'Come si divide la spesa settimanale', allocationPanel(game))}
        ${panel(`ANNO ${esc(finance.year ?? '')}`, 'Da dove arrivano e dove vanno', `<div class="split-breakdown"><div><small>ENTRATE</small>${year.income.length ? donut(year.income.map(({ label, value }) => ({ label, value })), { size: 150, thickness: 20, label: 'Entrate dell’anno per categoria', center: { value: euro(year.income.reduce((sum, row) => sum + row.value, 0)), label: 'entrate' }, unit: '' }) + breakdown(year.income, { format: euro }) : '<p class="quiet-copy">—</p>'}</div><div><small>USCITE</small>${year.expense.length ? donut(year.expense.map(({ label, value }) => ({ label, value })), { size: 150, thickness: 20, label: 'Uscite dell’anno per categoria', center: { value: euro(year.expense.reduce((sum, row) => sum + row.value, 0)), label: 'uscite' }, unit: '' }) + breakdown(year.expense, { format: euro }) : '<p class="quiet-copy">—</p>'}</div></div>`)}
      </div>` })}
    ${foldPanel({ id: 'fin-investimenti', tone: 'verde', icon: 'briefcase', title: 'Investimenti e patrimonio', summary: 'Cosa possiedi e dove investire', body: panel('INVESTIMENTI E PATRIMONIO', 'Cosa possiedi e dove investire', investmentsPanel(game, outlook)) })}
    ${foldPanel({ id: 'fin-raccolte', tone: 'azzurro', icon: 'ballot', title: 'Raccolte fondi ed eventi', summary: 'Operazioni con un costo oggi e un esito domani', body: panel('RACCOLTE FONDI ED EVENTI', 'Operazioni con un costo oggi e un esito domani', operationsPanel(game, state)) })}
    ${foldPanel({ id: 'fin-registri', tone: 'viola', icon: 'book', title: 'Registri e storico', summary: `${finance.ledger.length ? `${Math.min(18, finance.ledger.length)} movimenti recenti` : 'nessun movimento'}${finance.annual.length ? ` · ${finance.annual.length} chiusure` : ''}`, body: `${panel('MOVIMENTI', 'Registro contabile', `<div class="ledger">${ledger || '<p class="quiet-copy">Nessun movimento.</p>'}</div>`)}${panel('BILANCI ANNUALI', 'Chiusure d’esercizio', annual)}` })}
    ${game.party?.org ? foldPanel({ id: 'fin-fondi-partito', tone: 'oro', icon: 'wallet', title: 'Fondi e partito', summary: 'Trasferimenti tra te e la tesoreria', body: panel('FONDI E PARTITO', 'Trasferimenti tra te e la tesoreria del partito', transfersPanel(game)) }) : panel('FONDI E PARTITO', 'Trasferimenti tra te e la tesoreria del partito', transfersPanel(game))}
    ${game.party?.org ? foldPanel({ id: 'fin-tesoreria', tone: 'corallo', icon: 'flag', title: 'Tesoreria del partito', summary: 'Priorità di bilancio e operazioni della direzione', body: renderTreasuryPanel(state) }) : ''}
    <p class="poll-footnote">Importi di gioco: non corrispondono a indennità, rimborsi o bilanci reali di persone o partiti.</p>
  </div>`;
}

// The operations of the PARTY treasury (decided by whoever leads the party, paid from the treasury of the party): cost, days, time, what they may bring, the risks and the consequences are on each card; the register
// under them compares what was spent with what came back. They are not the personal operations of the player (above), whose money is his own.
function partyOpsPanel(game) {
  const org = game.party?.org;
  if (!org) return '';
  const leader = isPartyLeader(game.party);
  const ops = org.treasury.ops ?? [];
  const card = spec => {
    const problem = partyOpProblem(game, spec);
    const range = partyOpRange(spec, org);
    // every piece of a card is a phrase of its own (so each one translates whole, whichever combination the card has)
    const gains = [range.income ? `${euro(range.income[0])}–${euro(range.income[1])} di incasso` : '', range.members ? `${range.members[0]}–${range.members[1]} nuovi iscritti${range.fee ? ' (con le quote)' : ''}` : '', range.rise ? `sondaggi fino a +${String(range.rise).replace('.', ',')}` : ''].filter(Boolean);
    const effects = [...new Set(spec.outcomes.flatMap(item => [item.committees ? 'comitati più forti' : '', item.cadres ? 'più quadri' : '', item.section ? 'una sede in più' : '', item.training ? 'candidati più preparati' : '', item.cohesion ? 'più coesione' : '']).filter(Boolean))];
    const spans = list => list.map(text => `<span>${esc(text)}</span>`).join(' · ');
    return `<article class="invest-card op-card party-op-card ${problem ? '' : 'is-ready'}" data-party-op="${esc(spec.id)}">${artTile(spec.icon, 'var(--party-accent)', 'sm')}<div><strong>${esc(spec.label)}</strong><small>${esc(spec.detail)}</small>
      <ul class="op-chips"><li class="is-cost"><b>Costo</b> ${spans([`${euro(spec.cost.treasury)} dalla tesoreria`, `${spec.cost.ap} ${spec.cost.ap === 1 ? 'giorno' : 'giorni'}`])}</li><li class="is-time"><b>Tempi</b> ${spans([`esito tra ${spec.weeks} settimane`, ...(spec.upkeep ? [`poi ${euro(spec.upkeep)}/sett. per ${spec.runs} settimane`] : [])])}</li>${gains.length ? `<li class="is-gain"><b>Può dare</b> ${spans(gains)}</li>` : ''}${effects.length ? `<li class="is-pol"><b>Conseguenze</b> ${spans(effects)}</li>` : ''}<li class="is-risk"><b>Rischio</b> <span>${Math.round(spec.risk.chance * 100)}%</span> <span>${esc(spec.risk.label)}</span>${spec.risk.treasuryCost ? ` <span>(−${euro(spec.risk.treasuryCost)})</span>` : ''}</li></ul>
      <small class="invest-note">Non è garantito: l’esito è simulato e può restare sotto la spesa.</small>
      <div class="invest-actions"><button class="secondary-button" data-party-op-start="${esc(spec.id)}" ${problem ? `disabled title="${esc(problem)}"` : ''}>Avvia</button>${problem ? `<em>${esc(problem)}</em>` : ''}</div></div></article>`;
  };
  const groups = Object.entries(PARTY_OP_GROUPS).map(([id, label]) => `<section class="op-group" data-party-op-group="${esc(id)}"><h3 class="op-group-title"><i aria-hidden="true"></i>${esc(label)} <small>${PARTY_OPS.filter(spec => spec.group === id).length}</small></h3><div class="invest-grid">${PARTY_OPS.filter(spec => spec.group === id).map(card).join('')}</div></section>`).join('');
  const done = ops.filter(item => item.status === 'concluso' && item.result);
  rememberPairs(done.filter(item => item.result.textEn).map(item => [item.result.text, item.result.textEn]));
  const spent = done.reduce((sum, item) => sum + item.cost + (item.result.extraCost ?? 0), 0), back = done.reduce((sum, item) => sum + (item.result.income ?? 0), 0), joined = done.reduce((sum, item) => sum + (item.result.members ?? 0), 0);
  const register = ops.length ? `<div class="ledger operations-register" data-party-ops-register>${ops.slice(0, 10).map(item => `<div class="ledger-row"><time>S${item.startWeek}</time><span><strong>${esc(item.label)}</strong><small>${item.status === 'in-corso' ? `in corso: esito alla settimana ${item.dueWeek}, speso ${euro(item.cost)}` : esc(item.result.text)}</small></span><b>${item.status === 'in-corso' ? '' : `${(item.result.income ?? 0) - item.cost - (item.result.extraCost ?? 0) >= 0 ? '+' : '−'}${euro(Math.abs((item.result.income ?? 0) - item.cost - (item.result.extraCost ?? 0)))}`}</b></div>`).join('')}</div>` : '';
  const summary = done.length ? `<p class="parliament-note">Finora ${done.length} ${done.length === 1 ? 'operazione conclusa' : 'operazioni concluse'}: spesi ${euro(spent)}, incassati ${euro(back)}${joined ? `, ${joined} nuovi iscritti` : ''}. Risultato netto ${back - spent >= 0 ? '+' : '−'}${euro(Math.abs(back - spent))}.</p>` : '';
  const training = org.training && org.training.untilWeek >= (game.week?.index ?? 0) ? `<p class="parliament-note" data-party-training>Formazione dei candidati attiva fino alla settimana ${org.training.untilWeek}: i quadri e le figure nuove che il partito schiera nelle corse territoriali partono con +${org.training.bonus}.</p>` : '';
  return `<div class="home-section-heading"><div><span class="section-kicker">OPERAZIONI DELLA TESORERIA · DECISIONI DELLA DIREZIONE</span><h3>${leader ? 'Spese e iniziative del partito, con i soldi del partito' : 'Le decide la direzione nazionale'}</h3></div></div>
    <p class="parliament-note">Costano giorni e denaro della tesoreria del partito (non i tuoi fondi personali), hanno un esito tra qualche settimana e lasciano conseguenze su iscritti, comitati, coesione e sondaggi. Cifre ed esiti sono simulati: nessuna donazione o quota è reale.</p>${leader ? `<div class="op-groups">${groups}</div>` : '<p class="quiet-copy">Solo chi guida il partito può avviarle: tu puoi vederne i costi e gli esiti.</p>'}${training}${summary}${register}`;
}

export function renderTreasuryPanel(state) {
  const party = state.game?.party;
  const org = party?.org;
  if (!org) return '';
  const outlook = treasuryOutlook(org);
  const leader = isPartyLeader(party);
  const history = org.treasury.history.slice(-16);
  const last = org.treasury.annual.at(-1);
  const rows = categoryRows(last?.byCategory ?? org.treasury.yearTotals.byCategory, TREASURY_LABELS);
  const priorities = PARTY_PRIORITIES.map(priority => `<article class="budget-line"><header><div><strong>${esc(priority.label)}</strong><small>${esc(priority.detail)}</small></div></header><div class="segmented" role="group" aria-label="${esc(priority.label)}">${['Minima', 'Ordinaria', 'Prioritaria'].map((label, index) => `<button class="${org.priorities[priority.id] === index ? 'active' : ''}" data-party-priority="${esc(priority.id)}" data-party-priority-level="${index}" aria-pressed="${org.priorities[priority.id] === index}" ${leader ? '' : 'disabled'}>${label}</button>`).join('')}</div></article>`).join('');
  return `<section class="hq-panel treasury-panel"><div class="home-section-heading"><div><span class="section-kicker">TESORERIA DEL PARTITO · STIMA DI GIOCO</span><h2>Come si muove la tesoreria</h2></div>${stateBadge(STATUS_KIND[outlook.status], outlook.statusLabel)}</div>
    ${rewardOffer('tesoreria', 'tesoreria', state.game)}
    <div class="society-grid"><div>${lineChart({ series: [{ label: 'Tesoreria', color: SERIES[0], values: history.map(item => item.balance), emphasis: true }], labels: history.map(item => `S${item.week}`), tips: history.map(item => `Settimana ${item.week}`), unit: ' €', digits: 0, height: 190, ariaLabel: 'Tesoreria del partito per settimana' })}<p class="parliament-note">Risultato medio ${signed(outlook.net, 0)} € a settimana. Entrate: quote degli iscritti, 2×1000 stimato dai sondaggi, contributi degli eletti. Uscite: sezioni, personale, comunicazione, formazione e campagne.</p></div>
    <div><div class="split-breakdown"><div><small>ENTRATE ${last ? esc(last.year) : 'DELL’ANNO'}</small>${rows.income.length ? breakdown(rows.income, { format: euro }) : '<p class="quiet-copy">—</p>'}</div><div><small>USCITE</small>${rows.expense.length ? breakdown(rows.expense, { format: euro }) : '<p class="quiet-copy">—</p>'}</div></div></div></div>
    <div class="home-section-heading"><div><span class="section-kicker">PRIORITÀ DI BILANCIO</span><h3>${leader ? 'Le decide la direzione: tu ne fai parte' : 'Le decide la direzione nazionale'}</h3></div></div><div class="budget-list">${priorities}</div>${partyOpsPanel(state.game)}</section>`;
}

export function renderFinanceCard(state) {
  const game = state.game;
  if (!game?.finance) return '';
  const outlook = financeOutlook(game);
  const org = game.party?.org;
  return `<div class="dash-body"><div class="dash-number"><strong>${euro(game.resources.funds)}</strong><small>in cassa</small>${stateBadge(STATUS_KIND[outlook.status], outlook.statusLabel)}</div>${sparkline(game.finance.history.slice(-12).map(item => item.balance))}<dl class="dash-facts"><div><dt>Risultato</dt><dd>${signed(outlook.net, 0)} €/sett.</dd></div><div><dt>Spese fisse</dt><dd>${euro(outlook.recurring)}</dd></div><div><dt>Fondo elettorale</dt><dd>${euro(outlook.fund)}</dd></div><div><dt>Debito</dt><dd>${euro(outlook.debt)}</dd></div>${org ? `<div class="dash-wide"><dt>Tesoreria del partito</dt><dd>${euro(org.treasury.balance)} · ${esc(treasuryOutlook(org).statusLabel.toLowerCase())}</dd></div>` : ''}</dl></div>`;
}
