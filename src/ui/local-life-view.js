// The screens of the life of a mandate (core/local-life-engine.js): the strip of numbers at the top of the institution, the decisions of the role, the protests and the initiatives of the opposition (with the
// answers), the objectives of the mandate and the dashboard of the consequences (what changed since the start, why, what decided it, what can still be done). Pure rendering from the state.
import { DECISION_GROUPS, DOMAINS, INITIATIVES, PROTEST_SETTINGS, REVENUE_SOURCES } from '../data/simulation/local-life.js?v=20261225-8';
import { ROLE_LABEL, dashboardOf, decisionsFor, euroOfPoints, initiativeResponses, initiativesOf, lifeOf, objectivesView, protestResponses, protestsOf, roleOf } from '../core/local-life-engine.js?v=20261225-8';
import { renderProtestCard } from './protest-scene.js?v=20261225-8';
import { esc, meter, num, signed } from './charts.js?v=20261225-8';
import { glyph, resText } from './visuals.js?v=20261225-8';

const dateText = value => value ? new Date(`${value}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const euroText = value => value >= 1e6 ? `${(value / 1e6).toFixed(1).replace('.', ',')} milioni €` : `${Math.round(value / 1000).toLocaleString('it-IT')} mila €`;
const capitalOf = state => state.game?.resources?.politicalCapital ?? 0;
const todayOf = state => state.clock?.currentDate ?? null;
const arrow = trend => trend === 'up' ? '▲' : trend === 'down' ? '▼' : '■';

// ---------- the strip of numbers (panoramica) ----------
export function kpiStrip(inst, state) {
  if (!inst || inst.kind === 'europa') return '';
  const board = dashboardOf(inst, { date: todayOf(state), capital: capitalOf(state) });
  const k = board.kpis;
  const alerts = protestsOf(inst).length + initiativesOf(inst).length;
  const tile = (icon, label, value, note, tone = '') => `<div class="life-kpi ${tone}"><span class="life-kpi-ico">${glyph(icon, 16)}</span><div><small>${esc(label)}</small><strong>${esc(value)}</strong>${note ? `<em>${esc(note)}</em>` : ''}</div></div>`;
  const delta = value => `${value > 0 ? '▲' : value < 0 ? '▼' : '■'} ${signed(value)} dall’inizio`;
  return `<section class="life-strip" aria-label="Il mandato in numeri">
    <div class="life-kpis">${tile('heart', 'Soddisfazione dei cittadini', `${Math.round(k.sat.now)}/100`, delta(k.sat.delta), k.sat.delta < -1 ? 'is-bad' : k.sat.delta > 1 ? 'is-good' : '')}
      ${tile('ministry', 'Qualità dei servizi', k.services.now === null ? '—' : `${Math.round(k.services.now)}/100`, delta(k.services.delta), k.services.delta < -1 ? 'is-bad' : k.services.delta > 1 ? 'is-good' : '')}
      ${tile('money', 'Disponibilità di bilancio', `${num(k.margin.points, 0)} punti`, `circa ${euroText(k.margin.euro)}`, k.margin.points < 25 ? 'is-bad' : '')}
      ${tile('trendUp', 'Entrate del mandato', `${num(k.income.total, 1)} punti`, `uscite ${num(k.outlays.total, 1)} · circa ${euroText(k.income.euro)}`)}
      ${tile('scales', 'Debito', `${Math.round(k.debt.now)} punti`, k.debt.now ? `${k.debt.interestPerWeek} di interessi a settimana` : 'nessun debito', k.debt.now >= 20 ? 'is-bad' : '')}
      ${tile('factory', 'Opere', `${k.works.open} aperte · ${k.works.completed} finite`, `${k.works.late} in ritardo · ${k.works.suspended} sospese`, k.works.late ? 'is-bad' : '')}</div>
    ${alerts ? `<p class="life-alert" role="status">${glyph('alert', 16)} ${protestsOf(inst).length ? `${protestsOf(inst).length} ${protestsOf(inst).length === 1 ? 'protesta aspetta' : 'proteste aspettano'} una risposta` : ''}${protestsOf(inst).length && initiativesOf(inst).length ? ' · ' : ''}${initiativesOf(inst).length ? `${initiativesOf(inst).length} ${initiativesOf(inst).length === 1 ? 'iniziativa' : 'iniziative'} dell’opposizione` : ''} <button type="button" class="ghost-button" data-local-section="proteste">Vai a Proteste e opposizione</button></p>` : ''}</section>`;
}

// ---------- the decisions of the role ----------
export function actionsSection(inst, state) {
  const role = roleOf(inst);
  const list = decisionsFor(inst, { date: todayOf(state), capital: capitalOf(state) });
  const groups = Object.entries(DECISION_GROUPS).map(([id, label]) => [id, label, list.filter(item => item.group === id)]).filter(([, , items]) => items.length);
  const chips = item => [
    item.cost.capital ? `${item.cost.capital} cap. politico` : '', item.cost.margin ? `costo ${item.cost.margin} punti` : '',
    item.gain?.margin ? `+${item.gain.margin} punti di bilancio` : '', item.gain?.debt ? `${item.gain.debt > 0 ? '+' : ''}${item.gain.debt} di debito` : '',
    item.gain?.service ? `${DOMAINS[item.gain.service[0]]} +${item.gain.service[1]}` : item.gain?.serviceWeakest ? `punto debole della delega +${item.gain.serviceWeakest}` : '',
    item.gain?.sat ? `soddisfazione ${item.gain.sat > 0 ? '+' : ''}${item.gain.sat}` : '', item.gain?.stability ? `stabilità ${item.gain.stability > 0 ? '+' : ''}${item.gain.stability}` : '', item.gain?.pressure ? `pressione ${item.gain.pressure > 0 ? '+' : ''}${item.gain.pressure}` : ''
  ].filter(Boolean);
  const card = item => `<article class="life-decision${item.available ? '' : ' is-off'}" data-decision="${esc(item.id)}"><div><h4>${esc(item.label)}</h4><p>${esc(item.text)}</p><ul class="life-chips">${chips(item).map(text => `<li>${resText(text)}</li>`).join('')}${item.revenue ? `<li class="is-rev">entrata: ${esc(item.revenue)}</li>` : ''}${item.risk ? `<li class="is-risk">rischio ${Math.round(item.risk.chance * 100)}%: ${esc(item.risk.text)}</li>` : ''}${item.unpop ? '<li class="is-risk">scelta impopolare: può alimentare una protesta</li>' : ''}</ul></div>
    <button type="button" class="${item.available ? 'primary-button' : 'secondary-button'}" data-life-decision="${esc(item.id)}" data-inst-id="${esc(inst.id)}"${item.available ? '' : ' disabled aria-disabled="true"'}>${item.available ? 'Decidi · 1 giorno' : esc(item.why ?? 'Non disponibile')}</button></article>`;
  return `<p class="life-role">${glyph('user', 15)} <b>${esc(ROLE_LABEL[role] ?? '')}.</b> ${role === 'leader' ? 'Le decisioni di governo sono tue: bilancio, servizi e territorio.' : role === 'assessore' ? 'Agisci sui servizi della tua delega: la responsabilità dei risultati è tua.' : role === 'consigliere' ? 'Non governi: controlli l’esecutivo, ascolti il territorio e proponi.' : 'Dall’opposizione incidi con dossier, accessi agli atti, iniziative e proposte: senza aspettare le elezioni.'} Capitale politico: ${num(capitalOf(state), 0)}.</p>
    ${groups.map(([id, label, items]) => `<section class="life-group" aria-labelledby="life-g-${esc(id)}"><h3 id="life-g-${esc(id)}" class="local-h">${esc(label)}</h3><div class="life-decisions">${items.map(card).join('')}</div></section>`).join('') || '<p class="quiet-copy">Nessuna decisione disponibile per il tuo ruolo.</p>'}
    <p class="poll-footnote">Ogni decisione costa un giorno di lavoro e può avere un costo in capitale politico e margine di bilancio. Le competenze sono quelle dell’ente: un comune, una provincia e una regione hanno poteri diversi.</p>`;
}

// ---------- the protests and the opposition ----------
const OUTCOME_WORD = Object.freeze({ placata: 'placata', attenuata: 'attenuata', inasprita: 'inasprita', invariata: 'invariata', ignorata: 'ignorata', risolta: 'risolta', sostenuta: 'sostenuta' });
export function protestCardOf(inst, protest, state, { overlay = false } = {}) {
  const responses = protestResponses(inst, protest, { capital: capitalOf(state) });
  return renderProtestCard({ ...protest, instId: inst.id }, { responses, roleLabel: ROLE_LABEL[roleOf(inst)] ?? '', instName: inst.name, dateText: dateText(protest.date), overlay });
}
export function protestsSection(inst, state) {
  const life = lifeOf(inst);
  const active = protestsOf(inst);
  const feed = initiativesOf(inst);
  const role = roleOf(inst);
  const initiative = item => {
    const answers = initiativeResponses(inst, item, { capital: capitalOf(state) });
    return `<article class="life-initiative" data-initiative="${esc(item.id)}"><header><span class="life-pill">${esc(INITIATIVES[item.type]?.label ?? 'Iniziativa')}</span><strong>${esc(item.group.label)}</strong><small>intensità ${Math.round(item.intensity * 100)}/100 · risposta entro il ${esc(dateText(item.expiresAt))}</small></header><p>${esc(item.text)}</p>
      <div class="life-answers" role="group" aria-label="Come rispondi">${answers.map(answer => `<button type="button" class="protest-act${answer.id === 'ignora' ? ' is-quiet' : ''}" data-life-initiative="${esc(answer.id)}" data-initiative-id="${esc(item.id)}" data-inst-id="${esc(inst.id)}"${answer.available ? '' : ' disabled aria-disabled="true"'}><strong>${esc(answer.label)}</strong><small>${esc(answer.text)}</small><em>${[answer.cost.capital ? `${answer.cost.capital} cap.` : '', answer.cost.margin ? `${answer.cost.margin} punti` : ''].filter(Boolean).join(' · ') || 'senza costo'}${answer.why ? ` · ${esc(answer.why)}` : ''}</em></button>`).join('')}</div></article>`;
  };
  const history = life.protests.history.slice(-6).reverse().map(item => `<li><b>${esc(item.title)}</b> <small>${esc(dateText(item.date))} · risposta: ${esc(item.response ?? '—')} · esito ${esc(OUTCOME_WORD[item.outcome] ?? item.outcome ?? '—')}</small>${item.reactions?.length ? `<ul class="life-reactions">${item.reactions.map(entry => `<li><b>${esc(entry.who)}:</b> ${esc(entry.text)}</li>`).join('')}</ul>` : ''}</li>`).join('');
  const oppoHistory = (life.oppo.history ?? []).slice(-6).reverse().map(item => `<li><b>${esc(item.title)}</b> <small>${esc(dateText(item.date))} · ${item.response === 'nessuna' ? 'senza risposta' : `risposta: ${esc(item.response)} · ${esc(OUTCOME_WORD[item.outcome] ?? item.outcome ?? '')}`}</small></li>`).join('');
  return `<h3 class="local-h">Proteste del territorio</h3>
    ${active.length ? `<div class="life-protests">${active.map(item => protestCardOf(inst, item, state)).join('')}</div>` : `<p class="quiet-copy">Nessuna protesta aperta. Le manifestazioni nascono solo da un problema che si può verificare (un servizio sotto la soglia di tolleranza, un cantiere in ritardo, un impegno non mantenuto, aliquote al massimo, una scelta impopolare): oggi ${life.dom && Object.keys(life.dom).length ? `il servizio più debole è «${esc(DOMAINS[Object.entries(life.dom).sort((a, b) => a[1] - b[1])[0][0]])}» a ${Math.round(Object.values(life.dom).sort((a, b) => a - b)[0])}/100` : 'i servizi non sono ancora misurati'}.</p>`}
    ${history ? `<h4 class="news-subhead">Le ultime proteste</h4><ul class="local-commitments">${history}</ul>` : ''}
    <h3 class="local-h">${role === 'opposizione' ? 'Iniziative dell’opposizione' : 'Iniziative dell’opposizione contro la giunta'}</h3>
    ${feed.length ? `<div class="life-initiatives">${feed.map(initiative).join('')}</div>` : `<p class="quiet-copy">Nessuna iniziativa in attesa. L’opposizione si muove quando i problemi sono reali, quando pesa in consiglio o quando una scelta è impopolare: la frequenza cambia da una settimana all’altra.</p>`}
    ${oppoHistory ? `<h4 class="news-subhead">Le ultime iniziative</h4><ul class="local-commitments">${oppoHistory}</ul>` : ''}
    <p class="poll-footnote">Una protesta o un’iniziativa senza risposta scade dopo tre settimane e pesa su soddisfazione, pressione e stabilità. Le tue risposte contano: ${role === 'opposizione' ? 'puoi sostenere le iniziative degli altri gruppi, prenderne la guida o lasciarle correre' : 'puoi incontrare, ascoltare, convocare un tavolo, proporre un intervento, difendere la scelta, promettere o ignorare'}.</p>`;
}

// ---------- the objectives ----------
export function objectivesSection(inst, state) {
  const view = objectivesView(inst, { date: todayOf(state) });
  const open = view.filter(goal => goal.status === 'in-corso');
  const done = view.filter(goal => goal.status !== 'in-corso').slice(-6).reverse();
  const card = goal => `<article class="life-goal"><header><strong>${esc(goal.label)}</strong><span class="life-pill">${goal.weeksLeft === null ? '' : `${goal.weeksLeft} settimane`}</span></header><p>${esc(goal.text)}</p>${meter(Math.round(goal.progress * 100), goal.progress < 0.25 && goal.weeksLeft !== null && goal.weeksLeft < 12 ? 'danger' : '')}<small>Oggi ${goal.value === null ? '—' : num(goal.value, 1)} · da ${num(goal.baseline, 1)} a ${num(goal.target, 1)} · scadenza ${esc(dateText(goal.due))}</small></article>`;
  const past = goal => `<li class="${goal.status === 'raggiunto' ? 'is-good' : 'is-bad'}"><b>${esc(goal.label)}</b> <small>${goal.status === 'raggiunto' ? 'raggiunto' : 'mancato'} · ${esc(dateText(goal.closedAt))}</small></li>`;
  return `<p class="life-role">${glyph('target', 15)} Gli obiettivi del mandato di <b>${esc(ROLE_LABEL[roleOf(inst)] ?? '')}</b> sono misurati sui dati veri della simulazione: si aggiornano da soli e si raggiungono con le decisioni di gioco. Pesano sulla reputazione e sul giudizio del mandato.</p>
    ${open.length ? `<div class="life-goals">${open.map(card).join('')}</div>` : '<p class="quiet-copy">Nessun obiettivo aperto: i prossimi arrivano con la settimana.</p>'}
    ${done.length ? `<h4 class="news-subhead">Esiti</h4><ul class="local-commitments life-past">${done.map(past).join('')}</ul>` : ''}`;
}

// ---------- the dashboard of the consequences ----------
function lineChart(series, { label, stroke = '#8fb0bb', fmt = value => Math.round(value) } = {}) {
  if (series.length < 2) return `<p class="quiet-copy life-chart-empty">${esc(label)}: servono almeno due rilevazioni (una ogni quattro settimane).</p>`;
  const w = 320, h = 96, pad = 8;
  const values = series.map(item => item.v), min = Math.min(...values), max = Math.max(...values), span = Math.max(1, max - min);
  const x = i => pad + (w - pad * 2) * i / (series.length - 1), y = v => h - pad - (h - pad * 2) * (v - min) / span;
  const points = series.map((item, i) => `${x(i).toFixed(1)},${y(item.v).toFixed(1)}`).join(' ');
  const first = series[0], last = series.at(-1);
  return `<figure class="life-chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${label}: da ${fmt(first.v)} a ${fmt(last.v)} tra ${dateText(first.d)} e ${dateText(last.d)}`)}"><path d="M${pad} ${y(min)}H${w - pad}" stroke="rgba(255,255,255,.12)"/><polyline fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${points}"/>${series.map((item, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(item.v).toFixed(1)}" r="${i === series.length - 1 ? 3.6 : 2}" fill="${stroke}"/>`).join('')}</svg><figcaption><b>${esc(label)}</b> <span>${fmt(first.v)} → ${fmt(last.v)}</span></figcaption></figure>`;
}
export function dashboardSection(inst, state) {
  const board = dashboardOf(inst, { date: todayOf(state), capital: capitalOf(state) });
  const k = board.kpis;
  const row = domain => `<tr><th scope="row">${esc(domain.label)}</th><td>${Math.round(domain.then)}</td><td><b>${Math.round(domain.now)}</b></td><td class="life-trend is-${domain.trend}">${arrow(domain.trend)} ${signed(domain.delta)}</td><td>${esc(domain.why)}</td></tr>`;
  const promises = k.promises;
  const income = k.income.bySource.map(item => `<li>${esc(item.label)}: <b>${num(item.value, 1)}</b> punti <small>(circa ${esc(euroText(item.euro))})</small></li>`).join('');
  const decisions = board.decisions.map(item => `<li><time>${esc(dateText(item.date))}</time> <b>${esc(item.label)}</b>${item.effects.length ? `<small> — ${item.effects.map(esc).join(' · ')}</small>` : ''}</li>`).join('');
  const suggestions = board.suggestions.map(item => `<li class="life-tip is-${esc(item.kind)}">${esc(item.text)}${item.decisions?.length ? ` <button type="button" class="ghost-button" data-local-section="azioni">Vai alle decisioni</button>` : ''}</li>`).join('');
  const protests = board.protests;
  return `<div class="life-dash">
    <div class="life-verdict"><div><small>Soddisfazione dei cittadini</small><strong>${Math.round(k.sat.then)} → ${Math.round(k.sat.now)}</strong><em>${arrow(k.sat.delta > 1 ? 'up' : k.sat.delta < -1 ? 'down' : 'flat')} ${signed(k.sat.delta)}</em></div><div><small>Qualità dei servizi</small><strong>${k.services.then === null ? '—' : Math.round(k.services.then)} → ${k.services.now === null ? '—' : Math.round(k.services.now)}</strong><em>${signed(k.services.delta)}</em></div><div><small>Disponibilità</small><strong>${num(k.margin.points, 0)} punti</strong><em>circa ${esc(euroText(k.margin.euro))}</em></div><div><small>Debito</small><strong>${Math.round(k.debt.now)} punti</strong><em>circa ${esc(euroText(k.debt.euro))}</em></div><div><small>Obiettivi</small><strong>${board.objectives.filter(goal => goal.status === 'raggiunto').length} / ${board.objectives.filter(goal => goal.status === 'fallito').length}</strong><em>raggiunti / mancati</em></div></div>
    <h3 class="local-h">Situazione all’inizio e oggi</h3>
    <div class="life-table-wrap"><table class="life-table"><thead><tr><th scope="col">Servizio</th><th scope="col">Inizio</th><th scope="col">Oggi</th><th scope="col">Variazione</th><th scope="col">Perché</th></tr></thead><tbody>${board.domains.map(row).join('')}</tbody></table></div>
    <h3 class="local-h">Andamento del mandato</h3>
    <div class="life-charts">${lineChart(board.series.sat, { label: 'Soddisfazione dei cittadini', stroke: '#6fd0a0' })}${lineChart(board.series.svc, { label: 'Qualità dei servizi', stroke: '#8fb0bb' })}${lineChart(board.series.margin, { label: 'Disponibilità di bilancio (punti)', stroke: '#f0cf85' })}${lineChart(board.series.debt, { label: 'Debito (punti)', stroke: '#e0675a' })}</div>
    <h3 class="local-h">Entrate, uscite e debito</h3>
    <dl class="hq-facts"><div><dt>Entrate del mandato</dt><dd>${num(k.income.total, 1)} punti · circa ${esc(euroText(k.income.euro))}</dd></div><div><dt>Uscite per decisioni</dt><dd>${num(k.outlays.total, 1)} punti · circa ${esc(euroText(k.outlays.euro))}</dd></div><div><dt>Debito</dt><dd>${Math.round(k.debt.now)} punti ${k.debt.now ? `(${k.debt.interestPerWeek} punti di interessi a settimana)` : '(nessuno)'}</dd></div><div><dt>Opere</dt><dd>${k.works.open} aperte · ${k.works.completed} concluse · ${k.works.late} in ritardo · ${k.works.suspended} sospese · ${k.works.delayWeeks} settimane di ritardo accumulate</dd></div></dl>
    ${income ? `<ul class="life-sources">${income}</ul>` : '<p class="quiet-copy">Nessuna entrata da decisioni: bandi, concessioni, tariffe e patrimonio si attivano dalla pagina «Decisioni».</p>'}
    <h3 class="local-h">Promesse e proteste</h3>
    <dl class="hq-facts"><div><dt>Impegni</dt><dd>${promises.kept} rispettati · ${promises.broken} disattesi · ${promises.open} aperti</dd></div><div><dt>Proteste</dt><dd>${protests.open} aperte · ${protests.answered} con una risposta</dd></div><div><dt>Stabilità e pressione</dt><dd>${k.stability}/100 · pressione dell’opposizione ${k.pressure}/100</dd></div></dl>
    <h3 class="local-h">Le decisioni e i loro effetti</h3>
    ${decisions ? `<ul class="bill-journal life-decisions-log">${decisions}</ul>` : '<p class="quiet-copy">Nessuna decisione ancora: ogni scelta presa dalla pagina «Decisioni» compare qui con ciò che ha cambiato.</p>'}
    <h3 class="local-h">Cosa conviene fare adesso</h3>
    ${suggestions ? `<ul class="life-tips">${suggestions}</ul>` : '<p class="quiet-copy">Nessun problema urgente nei dati: i servizi, il bilancio e gli impegni sono in ordine.</p>'}
    <p class="poll-footnote">I suggerimenti nascono dai dati di questa partita: i servizi più deboli, il bilancio, il debito, le scadenze. Tutto è simulazione.</p></div>`;
}

// ---------- the pop-up of the scene of a protest (after the week is closed) ----------
export function pendingProtest(state) {
  for (const inst of state?.local?.institutions ?? []) {
    if (inst.status !== 'active' || inst.kind === 'europa') continue;
    const protest = protestsOf(inst).find(item => !item.seen);
    if (protest) return { inst, protest };
  }
  return null;
}
export function renderProtestOverlay(state, found = pendingProtest(state)) {
  if (!found) return '';
  return `<div class="protest-overlay" role="dialog" aria-modal="true" aria-label="Protesta: ${esc(found.protest.title)}" data-protest-overlay>${protestCardOf(found.inst, found.protest, state, { overlay: true })}</div>`;
}
