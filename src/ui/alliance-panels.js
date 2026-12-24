// The alliance page of the player's party, section by section (polls-mode.js: myCoalitionPanel): A the overview, B composition and relations, C the common programme theme by theme,
// D the negotiating table of each election (requests, partners' answers, counter-proposals, the register), E the coalition of each election. Everything is read from the engine
// (world-engine.js, negotiation-engine.js, alliance-rules.js): this module decides nothing and invents no figure; a missing reading is said, never counted as zero.
import { THEME_BY_ID } from '../core/alliance-rules.js?v=20261224-12';
import { ACCORD_STATES, COUNTER_STATUS, NEGOTIATION_STATUS, TALK_KINDS, TERM_STATUS } from '../core/negotiation-engine.js?v=20261224-12';
import { formatDate } from '../core/time.js?v=20261224-12';
import { donut, stackedBar } from './chart-kit.js?v=20261224-12';
import { sparkline } from './charts.js?v=20261224-12';
import { emblem, glyph } from './visuals.js?v=20261224-12';
import { documentedProgramOf, programTexts } from '../data/party-program-values.js?v=20261224-12';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf1 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pct = value => value === null || value === undefined || !Number.isFinite(Number(value)) ? '—' : `${nf1.format(Number(value))}%`;
const signedNum = value => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${nf1.format(Math.abs(Number(value) || 0))}`;
const relationLabel = value => value >= 30 ? 'Alleato naturale' : value >= 10 ? 'Disponibile' : value > -10 ? 'Neutrale' : value > -30 ? 'Freddo' : 'Ostile';
const relationTone = value => value >= 10 ? 'good' : value <= -10 ? 'bad' : 'neutral';
const mark = (party, logo, size = 'sm') => party ? emblem({ label: party.label, abbreviation: party.abbreviation, color: party.color, logo: logo?.(party.id) }, size) : '';
const chip = (text, tone = 'neutral', attrs = '') => `<span class="al-chip al-tone-${tone}"${attrs}>${esc(text)}</span>`;
const kpi = (label, value, note = '', tone = '') => `<div class="al-kpi ${tone ? `is-${tone}` : ''}"><span>${esc(label)}</span><strong>${value}</strong>${note ? `<small>${note}</small>` : ''}</div>`;
const bar = (value, color = 'var(--party-accent)', max = 100) => `<b class="al-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, Number(value) / max * 100)).toFixed(1)}%;background:${esc(color)}"></i></b>`;
const COST = '1 giorno · 2 punti di capitale politico';
export const LEVEL_TEXT = Object.freeze({ accordo: ['In accordo', 'good'], compromesso: ['Compromesso', 'good'], differenza: ['Differenza', 'warn'], conflitto: ['Conflitto', 'bad'], incompatibile: ['Incompatibile', 'bad'], 'non-rilevato': ['Dato non disponibile', 'off'] });
const LEVEL_RANK = { 'non-rilevato': 0, accordo: 1, compromesso: 1, differenza: 2, conflitto: 3, incompatibile: 4 };
const STANCE = { accetta: ['Accetta', 'good'], controproposta: ['Controproposta', 'warn'], rifiuta: ['Rifiuta', 'bad'] };
const OUTCOME = { accettata: ['Sarebbe accettata', 'good'], controproposta: ['Arriverebbe una controproposta', 'warn'], respinta: ['Sarebbe respinta', 'bad'] };
const STATUS_TONE = { controproposta: 'warn', accettata: 'good', conclusa: 'good', respinta: 'bad', scaduta: 'off' };
const TERM_TONE = { aperto: 'good', 'nomina-attesa': 'warn', mantenuto: 'good', tradito: 'bad', decaduto: 'off', rinviato: 'off' };
const provenanceUi = () => programTexts()?.ui ?? null;

// ---------- A. overview ----------
export function overviewSection({ alliance, members, leader, weight, cohesion, kindInfo, coalition, analyses, logo, negotiations, terms }) {
  const partners = members.filter(member => !member.isPlayer);
  const scores = partners.map(member => analyses[member.id]?.score).filter(Number.isFinite);
  const compat = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length * 100) : null;
  const openTerms = terms.filter(term => term.status === 'aperto').length, kept = terms.filter(term => term.status === 'mantenuto').length, betrayed = terms.filter(term => term.status === 'tradito').length;
  const pending = negotiations.filter(item => item.status === 'controproposta').length;
  const trend = (alliance.cohesionTrend ?? []).map(item => item.value);
  const tone = cohesion < 25 ? 'bad' : cohesion < 40 ? 'warn' : 'good';
  const weightChart = weight.measured.length ? donut(weight.measured.map(member => ({ label: member.abbreviation || member.label, value: Math.round(weight.shareOf(member.id) * 10) / 10, color: member.color })), { size: 150, thickness: 20, label: 'Peso dei partiti dell’alleanza nell’ultimo sondaggio', center: { value: pct(weight.total), label: weight.complete ? 'insieme' : 'parziale' } }) : '<p class="quiet-copy">Nessun componente rilevato nell’ultimo sondaggio: il peso non si calcola.</p>';
  const compatRows = partners.map(member => { const score = analyses[member.id]?.score; return `<li>${mark(member, logo)}<span>${esc(member.abbreviation || member.label)}</span>${Number.isFinite(score) ? `${bar(score * 100, member.color)}<b>${Math.round(score * 100)}%</b>` : '<em>non calcolata</em>'}</li>`; }).join('');
  return `<section class="al-overview" data-al-section="panoramica" data-alliance-summary>
    <header class="al-overview-head"><div class="al-crest">${members.slice(0, 5).map(member => mark(member, logo, 'md')).join('')}</div><div><span class="section-kicker">${coalition ? 'La mia coalizione' : 'La mia alleanza'} · A · Panoramica</span><h3>${esc(alliance.label)}</h3><p class="quiet-copy" data-kind-note><span class="badge badge-kind" data-coalition-kind="${esc(kindInfo.kind)}">${coalition ? 'Coalizione elettorale' : 'Alleanza politica'}</span> ${esc(kindInfo.label)}${coalition ? '' : '. Diventa una coalizione solo se tutti la approvano per una elezione precisa, prima del deposito delle liste.'}</p></div></header>
    <div class="al-kpis">${kpi('Componenti', String(members.length), 'partiti')}${kpi('Peso nei sondaggi', weight.total === null ? '—' : esc(pct(weight.total)), weight.total === null ? 'nessuna rilevazione' : weight.complete ? 'somma delle rilevazioni' : 'parziale: mancano rilevazioni')}${kpi('Coesione', `${cohesion}<small>/100</small>`, cohesion < 25 ? 'in crisi' : cohesion < 40 ? 'fragile' : 'solida', tone)}${kpi('Capofila', leader ? `${mark(leader, logo)} ${esc(leader.abbreviation || leader.label)}` : '—', 'capofila dell’alleanza')}${kpi('Compatibilità media', compat === null ? '—' : `${compat}%`, 'programmi a confronto con te', compat === null ? '' : compat >= 70 ? 'good' : compat >= 50 ? 'warn' : 'bad')}${kpi('Impegni', `${openTerms} <small>aperti</small>`, `${kept} mantenuti · ${betrayed} non rispettati${pending ? ` · ${pending} controproposte` : ''}`)}</div>
    <div class="al-overview-charts">
      <figure class="al-chart"><figcaption>Peso dei partecipanti <small>ultimo sondaggio simulato · % sui voti validi</small></figcaption>${weightChart}</figure>
      <figure class="al-chart"><figcaption>Compatibilità programmatica con te <small>dieci temi pesati · 0–100%</small></figcaption>${compatRows ? `<ul class="al-compat">${compatRows}</ul>` : '<p class="quiet-copy">Nessun partner.</p>'}</figure>
      <figure class="al-chart"><figcaption>Andamento della coesione <small>${trend.length >= 2 ? `ultime ${trend.length} settimane · 0–100` : 'simulazione'}</small></figcaption>${trend.length >= 2 ? `<div class="al-trend">${sparkline(trend, 'var(--party-accent)')}<b>${cohesion}/100</b></div>` : `<p class="quiet-copy">Si registra a ogni chiusura di settimana: oggi ${cohesion}/100.</p>`}</figure>
    </div>
  </section>`;
}

// ---------- B. composition and relations ----------
export function compositionSection({ members, leader, weight, analyses, logo, realLeader, negotiations }) {
  const strongest = [...weight.measured].sort((a, b) => weight.shareOf(b.id) - weight.shareOf(a.id))[0] ?? null;
  const cards = members.map(member => {
    const share = weight.shareOf(member.id);
    const inner = weight.total ? share / weight.total * 100 : null;
    const relation = Number(member.playerRelation ?? 0);
    const tension = !member.isPlayer && relation <= -10;
    const pendingHere = negotiations.filter(item => item.status === 'controproposta' && item.counter?.by === member.id).length;
    const rep = member.isPlayer ? 'Il tuo gruppo dirigente' : member.refSource === 'real' ? (realLeader?.(member.id) ? `${realLeader(member.id)} (vertice reale; decisioni simulate)` : 'Vertice non documentato nel dataset') : 'Rappresentante simulato';
    const badges = [member.id === leader?.id ? chip('Capofila', 'gold') : '', member.id === strongest?.id ? chip('Più peso', 'neutral') : '', member.isPlayer ? chip('Tu', 'neutral') : '', tension ? chip('In tensione', 'bad') : '', pendingHere ? chip(`${pendingHere} in sospeso`, 'warn') : ''].join('');
    const score = analyses[member.id]?.score;
    return `<li class="al-member" data-coalition-member="${esc(member.id)}" style="--force:${esc(member.color ?? '#7f8c86')}">
      <div class="al-member-head">${mark(member, logo, 'md')}<div><strong>${esc(member.label)}</strong><small>${esc(member.abbreviation ?? '')}${member.position ? ` · ${esc(member.position)}` : ''}</small></div></div>
      <div class="al-member-badges">${badges}</div>
      <dl class="al-facts"><div><dt>Peso</dt><dd>${share === null ? 'non nell’ultima rilevazione' : `${pct(share)}${inner === null ? '' : ` · ${Math.round(inner)}% dell’alleanza`}`}</dd></div>
        <div><dt>Rappresentante</dt><dd>${esc(rep)}</dd></div>
        ${member.isPlayer ? '' : `<div><dt>Rapporto con te</dt><dd><span class="relation-chip ${relationTone(relation) === 'good' ? 'good' : relationTone(relation) === 'bad' ? 'bad' : ''}" data-coalition-relation>${esc(relationLabel(relation))} · ${relation > 0 ? '+' : ''}${Math.round(relation)}</span></dd></div><div><dt>Compatibilità</dt><dd>${Number.isFinite(score) ? `${Math.round(score * 100)}%` : 'non calcolata'}</dd></div>`}</dl>
      ${share === null ? '' : bar(inner ?? 0, member.color)}
    </li>`;
  }).join('');
  return `<ul class="al-members coalition-members">${cards}</ul><p class="poll-footnote">Peso: rilevazione dell’ultimo sondaggio simulato; la quota interna è calcolata solo sui partiti rilevati. Rapporti e compatibilità sono valori della simulazione.</p>`;
}

// ---------- C. the common programme ----------
// analyses: { [partnerId]: programAnalysis(partner) } (rows: a = the player, b = the partner, level, gap, sources). One card per theme: the positions of every member on the same scale.
export function programSection({ members, analyses, logo, secretary, windowClosed }) {
  const partners = members.filter(member => !member.isPlayer && analyses[member.id]);
  if (!partners.length) return '';
  const player = members.find(member => member.isPlayer);
  const themes = analyses[partners[0].id].rows.map(row => row.id);
  const count = level => partners.reduce((sum, member) => sum + analyses[member.id].rows.filter(row => (Array.isArray(level) ? level : [level]).includes(row.level)).length, 0);
  const pairs = partners.length * themes.length;
  const agree = count(['accordo', 'compromesso']), diff = count('differenza'), clash = count(['conflitto', 'incompatibile']), missing = count('non-rilevato');
  const hard = partners.reduce((sum, member) => sum + analyses[member.id].hard.length, 0);
  const documented = partners.reduce((sum, member) => sum + (analyses[member.id].documented ?? 0), 0);
  const summary = `<div class="al-kpis al-kpis-sm">${kpi('Accordi', String(agree), `su ${pairs} confronti`, 'good')}${kpi('Differenze', String(diff), 'distanza fino a 2 punti', diff ? 'warn' : '')}${kpi('Conflitti', String(clash), hard ? `${hard} incompatibilità da negoziare` : 'nessuna incompatibilità', clash ? 'bad' : '')}${kpi('Non rilevati', String(missing), 'posizione mancante: né accordo né conflitto')}</div>
    <figure class="al-chart al-chart-wide"><figcaption>Esito dei confronti <small>${pairs} coppie tema × partner · documentati ${documented}</small></figcaption>${stackedBar([{ label: 'Accordo o compromesso', value: agree, color: '#4C8F6B' }, { label: 'Differenza', value: diff, color: '#C4A66A' }, { label: 'Conflitto', value: clash, color: '#B86F52' }, { label: 'Non rilevato', value: missing, color: '#59625c' }], { label: 'Esito dei confronti tema per tema', unit: '' })}</figure>`;
  const position = value => Number.isFinite(value) ? ((Number(value) + 3) / 6 * 100).toFixed(1) : null;
  const cards = themes.map(themeId => {
    const theme = THEME_BY_ID[themeId];
    const rows = partners.map(member => ({ member, row: analyses[member.id].rows.find(item => item.id === themeId) }));
    const worst = rows.reduce((top, item) => (LEVEL_RANK[item.row.level] ?? 0) > (LEVEL_RANK[top] ?? 0) ? item.row.level : top, 'non-rilevato');
    const allMissing = rows.every(item => item.row.level === 'non-rilevato');
    const state = allMissing ? 'non-rilevato' : worst === 'non-rilevato' ? 'accordo' : worst;
    const [stateText, tone] = LEVEL_TEXT[state] ?? [state, 'neutral'];
    const mine = rows[0].row.a;
    const dots = [{ party: player, value: mine, own: true }, ...rows.map(item => ({ party: item.member, value: item.row.b }))].filter(item => position(item.value) !== null);
    const gaps = rows.map(item => item.row.gap).filter(Number.isFinite);
    const maxGap = gaps.length ? Math.max(...gaps) : null;
    const scale = `<div class="al-scale" role="img" aria-label="${esc(`${theme.label}: posizioni da −3 (${theme.low}) a +3 (${theme.high})`)}"><i class="al-scale-mid"></i>${dots.map(item => `<span class="al-dot${item.own ? ' is-own' : ''}" style="left:${position(item.value)}%;--force:${esc(item.party.color ?? '#7f8c86')}" title="${esc(`${item.party.label}: ${signedNum(item.value)}`)}"></span>`).join('')}</div><div class="al-scale-poles"><small>${esc(theme.low)}</small><small>${esc(theme.high)}</small></div>`;
    const detailRows = [`<li>${mark(player, logo)}<span><b>${esc(player.label)}</b> <small>${esc(rows[0].row.aText)}${Number.isFinite(mine) ? ` · ${signedNum(mine)}` : ''}</small></span><em>tu</em></li>`, ...rows.map(({ member, row }) => {
      const [levelText, levelTone] = LEVEL_TEXT[row.level] ?? [row.level, 'neutral'];
      const basis = row.basis === 'documentato' ? 'documentato' : row.basis === 'compromesso' ? 'compromesso negoziato' : row.basis === 'misto' ? 'in parte documentato' : row.level === 'non-rilevato' ? 'non rilevato' : 'stima simulata';
      const action = secretary && !windowClosed && (row.level === 'incompatibile' || row.level === 'conflitto') ? `<button type="button" class="secondary-button compact" data-world-compromise="${esc(member.id)}|${esc(row.id)}">Cerca un compromesso · 1 giorno · 3 cap.</button>` : '';
      return `<li>${mark(member, logo)}<span><b>${esc(member.label)}</b> <small>${esc(row.bText)}${Number.isFinite(row.b) ? ` · ${signedNum(row.b)}` : ''} · ${esc(basis)}</small></span>${chip(`${levelText}${Number.isFinite(row.gap) ? ` · divario ${nf1.format(row.gap)}` : ''}`, levelTone)}${action}</li>`;
    })].join('');
    const sources = rows.map(({ member, row }) => provenanceUi()?.provenance(row.bSource, row.b) ? `<li><b>${esc(member.label)}</b> ${provenanceUi().provenance(row.bSource, row.b)}</li>` : '').join('');
    return `<article class="al-theme al-tone-${tone}" data-program-theme="${esc(themeId)}">
      <header><strong>${esc(theme.label)}</strong>${chip(stateText, tone)}${theme.veto ? chip('Tema che divide', 'neutral') : ''}<small>peso ×${nf1.format(theme.weight)}${maxGap === null ? '' : ` · divario massimo ${nf1.format(maxGap)}`}</small></header>
      ${scale}
      <details class="al-theme-detail"><summary>Posizioni e dettaglio</summary><ul class="al-theme-rows">${detailRows}</ul>${sources ? `<details class="al-sources"><summary>Fonti, documenti e confidenza</summary><ul>${sources}</ul></details>` : '<p class="poll-footnote">Nessuna posizione documentata su questo tema: i valori sono stime della simulazione dalla collocazione dichiarata.</p>'}</details>
    </article>`;
  }).join('');
  const docs = partners.map(member => { const note = provenanceUi()?.docNote(member, documentedProgramOf(member)) ?? ''; return note ? `<div class="al-doc-note"><b>${esc(member.label)}</b>${note}</div>` : ''; }).join('');
  const coverage = partners.map(member => provenanceUi()?.coverage(analyses[member.id].documented ?? 0) ?? '').find(Boolean) ?? '';
  return `<div class="al-program" data-coalition-program="${esc(partners.map(member => member.id).join(' '))}"><h4>Programma comune</h4>${summary}<div class="al-legend-dots">${[player, ...partners].map(member => `<span><i style="background:${esc(member.color ?? '#7f8c86')}"></i>${esc(member.abbreviation || member.label)}</span>`).join('')}<small>Scala da −3 a +3 per ogni tema. Posizioni documentate e stime simulate sono distinte nel dettaglio.</small></div><div class="al-themes">${cards}</div>${docs || coverage ? `<details class="al-sources al-docs"><summary>Documenti dei partiti e copertura</summary>${coverage}${docs}</details>` : ''}</div>`;
}

// ---------- D. the negotiating table ----------
// The answer the partners would give, from the engine's own judgement (previewTerm): deterministic, with the factors. Exported for the live update of the request cards (app.js).
export function termPreviewHtml(preview) {
  if (!preview) return '<p class="quiet-copy">Anteprima non disponibile.</p>';
  if (preview.error) return `<p class="al-preview-note al-tone-bad">${esc(preview.error)}</p>`;
  if (preview.blocked) return `<p class="al-preview-note al-tone-off">${esc(preview.blocked)}</p>`;
  const [text, tone] = OUTCOME[preview.outcome] ?? [preview.outcome, 'neutral'];
  if (!preview.answers.length) return `<div class="al-preview al-tone-good"><p><strong>Nessuna approvazione necessaria</strong> <small>il tema è già condiviso da tutti i membri</small></p></div>`;
  const rows = preview.answers.map(answer => { const [label, stanceTone] = STANCE[answer.stance] ?? [answer.stance, 'neutral']; return `<li><span class="al-preview-who"><b>${esc(answer.label)}</b>${chip(label, stanceTone)}</span>${bar(answer.score * 100, stanceTone === 'good' ? '#4C8F6B' : stanceTone === 'warn' ? '#C4A66A' : '#B86F52')}<small>${esc(answer.why)}</small><span class="al-factors">${answer.factors.slice(0, 4).map(factor => `<i class="${factor.delta >= 0 ? 'up' : 'down'}" title="${esc(factor.label)}"><span>${esc(factor.label.split(' (')[0])}</span> <b>${factor.delta >= 0 ? '+' : '−'}${Math.round(Math.abs(factor.delta) * 100)}</b></i>`).join('')}</span></li>`; }).join('');
  return `<div class="al-preview al-tone-${tone}" data-term-outcome="${esc(preview.outcome)}"><p><strong>${esc(text)}</strong> <small>disposizione da 0 a 100: accetta da 60, controproposta da 38</small></p><ul>${rows}</ul>${preview.counter ? `<p class="al-preview-counter">${glyph('law', 14)} ${esc(preview.counter.text)} <small>${esc(preview.counter.concession)}</small></p>` : ''}${preview.cooldown ? `<p class="al-preview-note al-tone-off">${esc(preview.cooldown)}</p>` : ''}</div>`;
}
function requestCard(kind, election, talk, preview, secretary, fields) {
  const info = TALK_KINDS[kind];
  return `<article class="al-request" data-term-form data-term-kind="${esc(kind)}" data-term-election="${esc(election.id)}">
    <header><strong>${esc(info.label)}</strong><small>${esc(info.effect)}</small></header>
    ${fields ? `<div class="al-fields">${fields}</div>` : ''}
    <p class="al-meta"><span>Approvano: ${esc(info.approvers)}</span><span>Costo: ${COST}</span></p>
    <div class="al-preview-host" data-term-preview>${termPreviewHtml(preview)}</div>
    ${secretary ? `<button type="button" class="primary-button compact al-send" data-world-term="${esc(kind)}" data-term-election="${esc(election.id)}">Invia la proposta</button>` : ''}
  </article>`;
}
function counterCard(entry, secretary) {
  const answers = entry.answers.map(answer => `${answer.label}: ${(STANCE[answer.stance] ?? [answer.stance])[0].toLowerCase()}`).join(' · ');
  // one counter-proposal per partner, each with its own answer (P2-ALL-2); a negotiation saved before shows its single one
  const counters = entry.counters?.length ? entry.counters : entry.counter ? [{ ...entry.counter, status: 'in-attesa' }] : [];
  const many = counters.length > 1;
  const rows = counters.map(counter => {
    const open = counter.status === 'in-attesa';
    const tone = counter.status === 'accettata' ? 'good' : open ? 'warn' : counter.status === 'respinta' ? 'bad' : 'off';
    const buttons = secretary && open ? `<div class="al-actions"><button type="button" class="primary-button compact" data-counter-answer="${esc(entry.id)}|si|${esc(counter.by)}">${many ? `Accetta (${esc(counter.byLabel)})` : 'Accetta la controproposta'}</button><button type="button" class="ghost-button compact" data-counter-answer="${esc(entry.id)}|no|${esc(counter.by)}">Respingi</button></div>` : '';
    return `<li class="al-counter-row" data-counter-by="${esc(counter.by)}" data-counter-status="${esc(counter.status)}"><header>${chip(COUNTER_STATUS[counter.status] ?? counter.status, tone)}<strong>${esc(counter.byLabel)}</strong>${counter.recheck && open ? '<small>condizioni cambiate: serve di nuovo il suo consenso</small>' : ''}</header>
      <p><span>Propone:</span> <strong>${esc(counter.text)}</strong></p><p class="quiet-copy">Concessione: ${esc(counter.concession ?? '—')}${counter.why ? ` · Motivo: ${esc(counter.why)}` : ''}</p>${buttons}</li>`;
  }).join('');
  return `<article class="al-counter" data-counter="${esc(entry.id)}"><header>${chip(many ? `${counters.length} controproposte` : 'Controproposta', 'warn')}<strong>${esc(counters.map(item => item.byLabel).join(', '))}</strong><small>sul tavolo fino al ${esc(formatDate(entry.expires))}</small></header>
    <p><span>Avevi chiesto:</span> <em>${esc(entry.request.text)}</em></p><p class="quiet-copy">Risposte: ${esc(answers)}</p>
    <ul class="al-counter-list">${rows}</ul>
    ${secretary ? `<small class="force-strategy">${many ? 'L’accordo si chiude solo quando hai accettato le condizioni di ogni partner; respingerne una chiude la trattativa. ' : ''}Rispondere non costa altro capitale: la richiesta lo ha già pagato. Se non rispondi entro il termine, scade.</small>` : ''}</article>`;
}
export function talksSection({ alliance, members, options, secretary, logo, analyses, negotiations }) {
  const elections = (options.coalitionElections?.() ?? []).filter(item => !item.block);
  if (!elections.length || !options.allianceTalkOptions || alliance.partyIds.length < 2) return '';
  const player = members.find(member => member.isPlayer);
  const tables = elections.map(election => {
    const talk = options.allianceTalkOptions(election.id);
    if (!talk) return '';
    const preview = proposal => options.previewTerm?.(proposal, election.id) ?? null;
    const seat = talk.members.map(row => { const party = members.find(member => member.id === row.id); const score = analyses[row.id]?.score; return `<li style="--force:${esc(party?.color ?? '#7f8c86')}">${mark(party, logo)}<span><b>${esc(party?.abbreviation || row.label)}</b><small>${nf1.format(row.share)}% · ${row.fair}% del peso${party?.isPlayer ? ' · tu' : ` · ${esc(relationLabel(Number(party?.playerRelation ?? 0)).toLowerCase())}${Number.isFinite(score) ? ` · ${Math.round(score * 100)}% compatibile` : ''}`}</small></span>${row.id === (alliance.leaderId ?? talk.leaderId) ? chip('Guida', 'gold') : ''}</li>`; }).join('');
    const options_ = list => list.map(row => `<option value="${esc(row.id)}">${esc(row.label)}${row.fair !== undefined ? ` · ${row.fair}% del peso` : ''}</option>`).join('');
    const offices = talk.offices.filter(item => !item.taken);
    const firstOffice = offices[0]?.id;
    const pending = negotiations.filter(item => item.status === 'controproposta' && item.electionId === election.id);
    const agreed = talk.open;
    const requests = [
      requestCard('guida', election, talk, preview({ kind: 'guida', partyId: talk.members[0]?.id }), secretary, `<label><span>Chi guida la coalizione e la lista comune</span><select data-term-party>${options_(talk.members)}</select></label>`),
      requestCard('collegi', election, talk, preview({ kind: 'collegi', partyId: talk.members[0]?.id, extra: 3 }), secretary, `<label><span>Per quale partito</span><select data-term-party>${options_(talk.members)}</select></label><label><span>Candidature oltre il suo peso</span><select data-term-extra><option value="3">+3 punti</option><option value="6">+6 punti</option><option value="10">+10 punti</option></select></label>`),
      offices.length ? requestCard('incarico', election, talk, preview({ kind: 'incarico', partyId: talk.members[0]?.id, office: firstOffice }), secretary, `<label><span>Per quale partito</span><select data-term-party>${options_(talk.members)}</select></label><label><span>${talk.scope === 'nazionale' ? 'Incarico nazionale' : 'Incarico locale'}</span><select data-term-office>${offices.map(item => `<option value="${esc(item.id)}">${esc(item.label)} · peso ${item.value}</option>`).join('')}</select></label>`) : '',
      agreed.some(term => term.kind === 'coordinamento') ? '' : requestCard('coordinamento', election, talk, preview({ kind: 'coordinamento' }), secretary, '')
    ].join('');
    const programRows = talk.themes.map(row => { const state = row.state; const tone = state === 'concordato' || state === 'condiviso' ? 'good' : state === 'in conflitto' ? 'bad' : 'warn'; const p = state === 'concordato' ? null : preview({ kind: 'punto-comune', theme: row.id }); const forecast = p && !p.error ? (OUTCOME[p.outcome] ?? [p.outcome, 'neutral']) : null; return `<li data-talk-theme="${esc(row.id)}"><span><b>${esc(row.label)}</b><small>divario ${nf1.format(row.gap)}</small></span>${chip(state, tone)}${forecast ? chip(forecast[0], forecast[1]) : ''}${state !== 'concordato' && secretary ? `<button type="button" class="ghost-button compact" data-world-term="punto-comune" data-term-election="${esc(election.id)}" data-term-theme="${esc(row.id)}">Proponi punto comune</button>` : ''}</li>`; }).join('');
    const agreedHtml = agreed.length ? `<ul class="al-terms">${agreed.map(term => `<li>${chip(TERM_STATUS[term.status] ?? term.status, TERM_TONE[term.status] ?? 'neutral')}<span>${esc(term.text)}</span><small>${esc(formatDate(term.date))}${term.counterOf ? ' · dopo una controproposta' : ''}</small></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun accordo ancora concordato per questa elezione.</p>';
    return `<details class="al-table alliance-talk" data-alliance-talk="${esc(election.id)}"${pending.length ? ' open' : ''}><summary><span class="al-table-title"><strong>${esc(election.label)}</strong><small>voto del ${esc(formatDate(election.electionDate))} · trattative fino al ${esc(formatDate(election.deadline))}</small></span>${chip(`${agreed.length} ${agreed.length === 1 ? 'accordo' : 'accordi'}`, agreed.length ? 'good' : 'neutral')}${pending.length ? chip(`${pending.length} controproposte`, 'warn') : ''}</summary>
      <div class="al-table-body">
        <section><h5>Al tavolo</h5><ul class="al-seats">${seat}</ul></section>
        ${pending.length ? `<section><h5>Controproposte da decidere</h5>${pending.map(entry => counterCard(entry, secretary)).join('')}</section>` : ''}
        <section><h5>Concordato per questa elezione</h5>${agreedHtml}</section>
        <section><h5>Nuova proposta</h5><div class="al-requests">${requests}</div></section>
        <section><h5>Punti del programma comune</h5><ul class="al-program-points">${programRows}</ul></section>
      </div></details>`;
  }).join('');
  return `<p class="quiet-copy">Ogni elezione ha il suo tavolo. Ogni partner valuta la proposta da solo, secondo peso, rapporti, coesione, programma, distanza, precedenti, guida e importanza del voto: accetta, rifiuta con il suo motivo o mette sul tavolo una controproposta. A parità di situazione la risposta è sempre la stessa, e la vedi prima di inviare. Gli accordi diventano impegni verificati al voto di quella elezione.</p><div class="al-tables">${tables}</div>`;
}
// The register: every negotiation, open first, with its answers, its chronology and the commitments it produced (and their state now). Permanent conditions of the alliance apart from those of an election.
export function registerSection({ alliance, negotiations }) {
  const groups = [['controproposta', 'Aperte (controproposte in attesa)'], ['accettata', 'Accettate'], ['conclusa', 'Concluse con una controproposta'], ['respinta', 'Respinte'], ['scaduta', 'Scadute']];
  const item = entry => `<li class="al-log al-tone-${STATUS_TONE[entry.status] ?? 'neutral'}" data-negotiation="${esc(entry.id)}" data-negotiation-status="${esc(entry.status)}" data-accord-state="${esc(accordStateOf(entry, entry.terms ?? []) ?? '')}"><header>${(() => { const state = ACCORD_STATES[accordStateOf(entry, entry.terms ?? [])] ?? [NEGOTIATION_STATUS[entry.status] ?? entry.status, STATUS_TONE[entry.status] ?? 'neutral']; return chip(state[0], state[1]); })()}<strong>${esc(TALK_KINDS[entry.kind]?.label ?? entry.kind)}</strong><small>${esc(entry.electionLabel ?? 'condizione dell’alleanza')} · ${esc(formatDate(entry.date))}</small></header><p>${esc(entry.request.text)}</p>${entry.terms?.length ? `<ul class="al-terms">${entry.terms.map(term => `<li>${chip(TERM_STATUS[term.status] ?? term.status, TERM_TONE[term.status] ?? 'neutral')}<span>${esc(term.text)}</span>${term.status === 'nomina-attesa' ? `<small>verifica: nomina ${term.evidence?.portfolio ? `al ministero ${esc(term.evidence.portfolio)}` : 'nella giunta'}</small>` : term.evidence?.reason ? `<small>${esc(term.evidence.reason)}</small>` : term.due ? `<small>verifica al voto del ${esc(formatDate(term.due))}</small>` : ''}</li>`).join('')}</ul>` : ''}<details><summary>Risposte e cronologia</summary><ul class="al-answers">${entry.answers.map(answer => `<li><b>${esc(answer.label)}</b> ${chip((STANCE[answer.stance] ?? [answer.stance])[0], (STANCE[answer.stance] ?? [0, 'neutral'])[1])} <small>${Math.round(answer.score * 100)}/100 · ${esc(answer.why)}</small></li>`).join('')}</ul><ol class="al-chrono">${entry.log.map(line => `<li><small>${esc(formatDate(line.date))}</small> ${esc(line.text)}</li>`).join('')}</ol></details></li>`;
  const blocks = groups.map(([status, title]) => { const list = negotiations.filter(entry => entry.status === status); return list.length ? `<h5>${esc(title)} · ${list.length}</h5><ul class="al-logs">${list.slice(0, 8).map(item).join('')}</ul>` : ''; }).join('');
  const permanent = (alliance.terms ?? []).filter(term => !term.electionId);
  const permanentHtml = permanent.length ? `<h5>Condizioni permanenti dell’alleanza</h5><ul class="al-terms coalition-terms">${permanent.slice(-6).map(term => `<li>${term.status ? chip(TERM_STATUS[term.status] ?? term.status, TERM_TONE[term.status] ?? 'neutral') : ''}<span>${esc(term.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna condizione permanente: gli accordi del registro valgono per una singola elezione.</p>';
  return `<div class="al-register" data-negotiation-register>${blocks || '<p class="quiet-copy">Nessuna trattativa ancora: le proposte inviate compaiono qui con il loro esito.</p>'}${permanentHtml}</div>`;
}

// ---------- E. the coalition of each election: state, composition, weight, leadership, candidacies, approvals ----------
export const COALITION_STATES = Object.freeze({ 'da-preparare': ['Da preparare', 'neutral'], 'controproposta-da-valutare': ['Controproposta da valutare', 'warn'], 'accordo-attivo': ['Accordi attivi · da approvare', 'warn'], 'trattativa-aperta': ['Trattativa aperta', 'warn'], approvata: ['Approvata', 'good'], respinta: ['Respinta', 'bad'], scaduta: ['Scaduta', 'off'], depositata: ['Depositata', 'good'], bloccata: ['Bloccata', 'off'] });
export function coalitionStateOf(item, { secretary, negotiations = [], terms = [] }) {
  const reg = item.registered;
  if (item.block) return reg?.status === 'approvata' ? 'depositata' : 'scaduta';
  if (reg?.status === 'approvata') return 'approvata';
  if (reg?.status === 'respinta') return 'respinta';
  if (!secretary) return 'bloccata';
  // a counter-proposal waiting for the player is a negotiation still open; an accepted accord (term «aperto») is an active commitment, not an open negotiation (P2-ALL-4)
  if (negotiations.some(entry => entry.electionId === item.id && entry.status === 'controproposta')) return 'controproposta-da-valutare';
  if (terms.some(term => term.electionId === item.id && term.status === 'aperto')) return 'accordo-attivo';
  return 'da-preparare';
}
export function electionFacts(item, { members, index, poll, analyses, talk, negotiations, logo, alliance }) {
  const reg = item.registered;
  const ids = reg?.status === 'approvata' ? (reg.members?.length ? reg.members : alliance.partyIds) : alliance.partyIds;
  const parties = ids.map(id => index[id]).filter(Boolean);
  const shareOf = id => poll?.results?.find(row => row.partyId === id)?.share ?? null;
  const measured = parties.filter(party => shareOf(party.id) !== null);
  const total = measured.reduce((sum, party) => sum + shareOf(party.id), 0);
  const partners = parties.filter(party => !party.isPlayer);
  const scores = partners.map(party => analyses[party.id]?.score).filter(Number.isFinite);
  const compat = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length * 100) : null;
  const guide = talk?.open?.find(term => term.kind === 'guida') ?? null;
  const leader = index[guide?.partyId ?? alliance.leaderId] ?? null;
  const here = negotiations.filter(entry => entry.electionId === item.id);
  const extras = Object.fromEntries((talk?.open ?? []).filter(term => term.kind === 'collegi').map(term => [term.partyId, term.extra]));
  const quota = (talk?.members ?? []).filter(row => ids.includes(row.id)).map(row => ({ label: index[row.id]?.abbreviation || row.label, value: row.fair + (extras[row.id] ?? 0), color: index[row.id]?.color, agreed: Boolean(extras[row.id]) }));
  const issues = [measured.length < parties.length ? `peso parziale: ${parties.length - measured.length} ${parties.length - measured.length === 1 ? 'partito non rilevato' : 'partiti non rilevati'}` : '', ...partners.filter(party => analyses[party.id]?.hard?.length).map(party => `${party.abbreviation || party.label}: ${analyses[party.id].hard.length} incompatibilità sul programma`), ...partners.filter(party => Number(party.playerRelation ?? 0) <= -10).map(party => `${party.abbreviation || party.label}: rapporti freddi`)].filter(Boolean);
  return { parties, measured, total: measured.length ? total : null, compat, leader, concluded: here.filter(entry => ['accettata', 'conclusa'].includes(entry.status)).length, open: here.filter(entry => entry.status === 'controproposta').length, quota, issues, shareOf, logo };
}
export function electionKpis(facts, cohesion) {
  const weightBar = facts.measured.length ? stackedBar(facts.measured.map(party => ({ label: party.abbreviation || party.label, value: Math.round(facts.shareOf(party.id) * 10) / 10, color: party.color })), { label: 'Peso dei partiti della coalizione', height: 12 }) : '<p class="quiet-copy">Nessun partito rilevato: il peso non si calcola.</p>';
  const quota = facts.quota.length ? `<ul class="coal-shares" aria-label="Ripartizione delle candidature">${facts.quota.map(row => `<li><span>${esc(row.label)}${row.agreed ? ' <small>(concordata)</small>' : ''}</span>${bar(Math.min(100, row.value), row.color ?? 'var(--party-accent)')}<small>${row.value}%</small></li>`).join('')}</ul>` : '';
  return `<div class="al-kpis al-kpis-sm">${kpi('Peso complessivo', facts.total === null ? '—' : esc(pct(facts.total)), facts.measured.length < facts.parties.length ? 'parziale' : 'somma delle rilevazioni')}${kpi('Compatibilità', facts.compat === null ? '—' : `${facts.compat}%`, 'media con i partner')}${kpi('Coesione', `${cohesion}<small>/100</small>`, 'dell’alleanza')}${kpi('Accordi', `${facts.concluded}<small> conclusi</small>`, `${facts.open} aperti`)}</div>
    <h5>Peso dei partecipanti <small>ultimo sondaggio simulato, % sui voti validi (non è una proiezione di voto)</small></h5>${weightBar}
    ${quota ? `<h5>Ripartizione delle candidature <small>quota in base al peso più i punti concordati</small></h5>${quota}` : ''}
    ${facts.issues.length ? `<h5>Criticità</h5><ul class="al-issues">${facts.issues.map(text => `<li>${glyph('alert', 13)} ${esc(text)}</li>`).join('')}</ul>` : ''}`;
}

// The state of one accord (a negotiation and the terms it produced), with the labels of ACCORD_STATES: never «open» for an accord already accepted.
export function accordStateOf(entry, terms = []) {
  if (!entry) return null;
  if (entry.status === 'controproposta') return 'controproposta-da-valutare';
  if (entry.status === 'respinta') return 'respinto';
  if (entry.status === 'scaduta') return 'scaduto';
  const own = terms.filter(term => (entry.termIds ?? []).includes(term.id));
  if (!own.length) return entry.status === 'accettata' || entry.status === 'conclusa' ? 'accordo-attivo' : 'proposta-in-attesa';
  if (own.some(term => term.status === 'tradito')) return 'tradito';
  if (own.some(term => term.status === 'aperto' || term.status === 'nomina-attesa')) return 'accordo-attivo';
  if (own.every(term => term.status === 'mantenuto')) return 'mantenuto';
  return 'decaduto';
}
export { ACCORD_STATES };
