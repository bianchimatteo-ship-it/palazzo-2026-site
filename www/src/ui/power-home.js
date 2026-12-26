// The Home of an ALTERNATIVE career: not the classic Home with a band on top, but the desk of the role the player holds. On entering the player reads who they are,
// what waits for a decision, what they can do now (with the real price), what is going wrong and what is about to happen. The panel in the middle changes with the role:
// the Crown (succession, court, appointments) for a Sovereign, the position at court for a councillor or an heir, the apparatus for the head of a regime, the network
// for an opponent, and an operations room during a crisis. Actions first, then the data that explains them.
import { glyph, resText } from './visuals.js?v=20261226-1';
import { decisionAttrs, decisionPrice, decisionText, goalsPanel } from './regime-view.js?v=20261226-1';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = value => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const KIND_OF_ROLE = Object.freeze({ sovrano: 'corona', erede: 'corte', corte: 'corte', dirigente: 'parlamento', vertice: 'vertice', gerarca: 'apparato', 'dirigente-regime': 'apparato', 'capo-stato': 'crisi', parlamentare: 'crisi', ufficiale: 'crisi', oppositore: 'opposizione', privato: 'parlamento', legacy: null });
const TITLES = Object.freeze({ corona: 'Il tavolo della Corona', corte: 'La tua posizione a corte', parlamento: 'Parlamento e partiti', vertice: 'La sala del vertice', apparato: 'Dentro l’apparato', crisi: 'Centrale operativa', opposizione: 'La rete dell’opposizione' });

// what kind of desk: the role, and the crisis turns every desk into an operations room while a coup is being prepared
export function powerKind(view, regime) {
  if (!view) return null;
  if (view.coup) return 'crisi';
  const role = regime?.playerRole ?? 'legacy';
  const kind = KIND_OF_ROLE[role];
  if (kind) return kind;
  const form = view.formId;
  return ['monarchia-costituzionale', 'monarchia-assoluta'].includes(form) ? 'corona' : ['dittatura', 'regime-autoritario', 'giunta-militare'].includes(form) ? 'vertice' : 'crisi';
}

// the problems of the week, from the numbers (each says why it matters)
function problemsOf(view, regime) {
  const m = Object.fromEntries((view.meters ?? []).map(item => [item.id, item.value]));
  const out = [];
  if (view.coup) out.push({ tone: 'bad', text: `Si prepara un colpo di Stato: gli appoggi ai congiurati sono al ${view.coup.support}%.` });
  if (m.dissent >= 60) out.push({ tone: 'bad', text: `Dissenso a ${m.dissent}: sopra 68 le proteste di massa diventano probabili.` });
  else if (m.dissent >= 45) out.push({ tone: 'warn', text: `Dissenso a ${m.dissent}: cresce, e alimenta l’opposizione.` });
  if (m.loyalty <= 40) out.push({ tone: 'bad', text: `Fedeltà dell’apparato a ${m.loyalty}: sotto 55 il rischio di una congiura cresce ogni settimana.` });
  if (m.stability <= 30) out.push({ tone: 'bad', text: `Stabilità a ${m.stability}: sotto 25 il Governo rischia la crisi.` });
  if (m.legitimacy <= 40) out.push({ tone: 'warn', text: `Legittimità a ${m.legitimacy}: il Paese riconosce sempre meno il potere.` });
  if (m.resentment >= 40) out.push({ tone: 'warn', text: `Risentimento a ${m.resentment}: non si vede, ma prepara le svolte.` });
  if (view.republicanism != null && view.republicanism >= 55) out.push({ tone: 'warn', text: `Movimento repubblicano a ${Math.round(view.republicanism)}: sopra 62, con il Paese in fermento, chiederà un referendum.` });
  if (regime?.head && !regime.head.player && view.heir && regime.head.health < 30) out.push({ tone: 'warn', text: `La salute del Sovrano è al ${Math.round(regime.head.health)}%: la successione può aprirsi presto.` });
  return out;
}
// what is about to happen (from the dynamics of the engine)
function forecastOf(view, regime) {
  const out = [];
  const week = regime?.week ?? 0;
  if (view.coup && regime?.coup?.week != null) { const left = Math.max(0, 12 - (week - regime.coup.week)); out.push(left ? `Il tentativo dei congiurati è atteso entro ${left} ${left === 1 ? 'settimana' : 'settimane'} se nessuno lo ferma.` : 'Il tentativo dei congiurati può scattare in qualunque momento.'); }
  if (view.ballot) out.push(`Consultazione del regime tra ${view.ballot.weeksLeft} ${view.ballot.weeksLeft === 1 ? 'settimana' : 'settimane'}: ${view.ballot.stage === 'calendario' ? `le liste si aprono tra ${view.ballot.filingLeft}` : view.ballot.stage === 'liste' ? 'le liste sono aperte' : view.ballot.admitted ? 'l’opposizione è ammessa' : 'l’opposizione è esclusa'}.`);
  if (view.formId === 'giunta-militare' && regime?.juntaSince != null) { const left = Math.max(0, 12 - (week - regime.juntaSince)); out.push(left ? `La giunta deciderà il futuro del Paese tra ${left} settimane.` : 'La giunta deve decidere il futuro del Paese.'); }
  if (['monarchia-costituzionale', 'monarchia-assoluta'].includes(view.formId)) { const left = 52 - (week % 52); out.push(`Discorso del Sovrano alla Nazione tra ${left} ${left === 1 ? 'settimana' : 'settimane'}.`); }
  if (view.decision) out.push(view.decision.canDecide ? `Se non decidi entro ${view.decision.weeksLeft} ${view.decision.weeksLeft === 1 ? 'settimana' : 'settimane'}, sceglie lo staff.` : `Il vertice risponde entro ${view.decision.weeksLeft} ${view.decision.weeksLeft === 1 ? 'settimana' : 'settimane'}.`);
  return out;
}
// a radar of the seven meters of the regime (0–100), labelled: the profile of the power this week
function radar(view) {
  const meters = view.meters ?? [];
  if (meters.length < 3) return '';
  const cx = 110, cy = 104, r = 76, n = meters.length;
  const point = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + Math.cos(a) * r * v / 100, cy + Math.sin(a) * r * v / 100]; };
  const ring = v => meters.map((_, i) => point(i, v).map(x => x.toFixed(1)).join(',')).join(' ');
  const shape = meters.map((item, i) => point(i, item.value).map(x => x.toFixed(1)).join(',')).join(' ');
  const labels = meters.map((item, i) => { const [x, y] = point(i, 118); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${x < cx - 8 ? 'end' : x > cx + 8 ? 'start' : 'middle'}" class="ph-radar-l" font-size="10.5" fill="#b9beb8">${esc(item.label.replace('Fedeltà dell’apparato', 'Fedeltà').replace('Forza dell’opposizione', 'Opposizione'))} <tspan class="${item.good === 'low' ? (item.value >= 50 ? 'is-bad' : 'is-ok') : item.good === 'high' ? (item.value < 40 ? 'is-bad' : 'is-ok') : ''}">${item.value}</tspan></text>`; }).join('');
  return `<figure class="ph-radar"><svg viewBox="-62 -8 344 226" width="300" height="197" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Profilo del potere: ${esc(meters.map(item => `${item.label} ${item.value}`).join(', '))}"><polygon points="${ring(100)}" class="ph-radar-g" fill="none" stroke="#5b6360" stroke-width="1"/><polygon points="${ring(50)}" class="ph-radar-g" fill="none" stroke="#5b6360" stroke-width="1"/><polygon points="${shape}" class="ph-radar-s" fill="rgba(201,162,74,.3)" stroke="#c9a24a" stroke-width="2"/>${labels}</svg><figcaption>Indicatori del regime, scala 0–100. Dissenso, opposizione e risentimento sono migliori se bassi.</figcaption></figure>`;
}
// the distribution of power among the bodies of the State (their weight this week, 0–100 each)
function powerBars(view) {
  const list = (view.institutions ?? []).slice(0, 6);
  if (!list.length) return '';
  return `<ul class="ph-power">${list.map(item => `<li><span>${esc(item.label)}</span><b>${clamp(item.value)}</b><i style="--w:${clamp(item.value)}%"></i><small>${esc(item.note ?? '')}</small></li>`).join('')}</ul>`;
}
const gauge = (value, label, tone = '') => `<div class="ph-gauge ${tone}" style="--v:${clamp(value)}"><svg viewBox="0 0 120 70" width="120" height="70" aria-hidden="true"><path d="M10 64 A50 50 0 0 1 110 64" class="ph-gauge-bg" fill="none" stroke="#3a403d" stroke-width="9" stroke-linecap="round"/><path d="M10 64 A50 50 0 0 1 110 64" class="ph-gauge-fg" fill="none" stroke="${tone === 'is-bad' ? '#e0675a' : '#c9a24a'}" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${clamp(value)} 100"/></svg><b>${clamp(value)}%</b><span>${esc(label)}</span></div>`;

// the weeks to the expected attempt of the plotters, as a timeline (twelve weeks; the elapsed ones dimmed, the present marked): an SVG with its own size and colours,
// so it stays a timeline even where the stylesheet is missing
function clockTimeline(left) {
  const gone = 12 - left;
  const cells = Array.from({ length: 12 }, (_, i) => `<rect x="${i * 25 + 1}" y="8" width="21" height="12" rx="3" fill="${i < gone ? '#3a403d' : i < gone + 2 ? '#e0675a' : 'rgba(224,103,90,.45)'}"/>`).join('');
  const now = Math.min(299, gone * 25);
  return `<figure class="ph-clock"><svg viewBox="0 0 300 40" width="300" height="40" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${left} ${left === 1 ? 'settimana' : 'settimane'} al tentativo atteso, su dodici">${cells}<line x1="${now}" y1="2" x2="${now}" y2="26" stroke="#f3efe4" stroke-width="2"/><text x="1" y="37" font-size="9" fill="#8d938e">inizio della congiura</text><text x="299" y="37" font-size="9" fill="#e0675a" text-anchor="end">tentativo atteso</text></svg></figure>`;
}
// the middle panel: what only this role sees
function rolePanel(kind, view, regime) {
  const m = Object.fromEntries((view.meters ?? []).map(item => [item.id, item.value]));
  if (kind === 'corona' || kind === 'corte') {
    const heir = view.heir;
    const head = regime?.head ?? view.head;
    return `<div class="ph-crown"><div class="ph-crown-pair"><article class="${head?.player ? 'is-you' : ''}"><small>${esc(head?.title ?? 'Sovrano')}</small><strong>${esc(head?.name ?? '')}${head?.player ? ' (tu)' : ''}</strong><span>${Math.floor(head?.age ?? 0)} anni · salute ${clamp(head?.health)}% · consenso ${clamp(head?.approval)}</span></article>${heir ? `<article class="${heir.player ? 'is-you' : ''}"><small>Erede</small><strong>${esc(heir.name)}${heir.player ? ' (tu)' : ''}</strong><span>${Math.floor(heir.age ?? 0)} anni · consenso ${clamp(heir.approval)}</span></article>` : ''}</div>
      <div class="ph-crown-g">${gauge(view.courtFactions ?? 0, 'Fazioni di corte', (view.courtFactions ?? 0) > 55 ? 'is-bad' : '')}${view.republicanism != null ? gauge(view.republicanism, 'Movimento repubblicano', view.republicanism > 55 ? 'is-bad' : '') : ''}${gauge(m.loyalty, 'Fedeltà dell’apparato')}</div>
      <p class="ph-note">${kind === 'corona' ? 'Le nomine e i decreti passano da te; il Consiglio della Corona ricompone le fazioni; la successione dipende dal consenso dell’erede.' : 'Non firmi tu: proponi, medi, chiedi udienza. Il tuo peso a corte cresce con le nomine accolte e il seguito che costruisci.'}</p></div>`;
  }
  if (kind === 'vertice' || kind === 'apparato') {
    return `<div class="ph-app"><div class="ph-crown-g">${gauge(m.loyalty, 'Fedeltà dell’apparato', m.loyalty < 40 ? 'is-bad' : '')}${gauge(m.opposition, 'Forza dell’opposizione', m.opposition > 50 ? 'is-bad' : '')}${gauge(m.repression, 'Repressione')}</div>${powerBars(view)}<p class="ph-note">${kind === 'vertice' ? 'La repressione calma il dissenso oggi e accumula risentimento domani; la fedeltà dell’apparato è l’unica garanzia contro una congiura.' : 'Rispondi al vertice: i rapporti rafforzano la tua posizione, ma l’apparato ricorda chi ha denunciato chi.'}</p></div>`;
  }
  if (kind === 'opposizione') {
    const risk = clamp((m.repression ?? 0) / 2.6);
    return `<div class="ph-app"><div class="ph-crown-g">${gauge(m.opposition, 'Forza dell’opposizione')}${gauge(m.dissent, 'Dissenso nel Paese')}${gauge(risk, 'Rischio di arresti per riunione', risk > 25 ? 'is-bad' : '')}</div><p class="ph-note">Ogni riunione della rete può essere scoperta: il rischio cresce con la repressione. Una denuncia pubblica toglie legittimità al potere, ma ti espone.</p></div>`;
  }
  if (kind === 'crisi') {
    const support = view.coup?.support ?? 0;
    const left = view.coup && regime?.coup?.week != null ? Math.max(0, 12 - ((regime.week ?? 0) - regime.coup.week)) : null;
    return `<div class="ph-ops"><div class="ph-crown-g">${gauge(support, 'Appoggi ai congiurati', support > 45 ? 'is-bad' : '')}${gauge(m.stability, 'Stabilità delle istituzioni', m.stability < 30 ? 'is-bad' : '')}${gauge(m.loyalty, 'Fedeltà dei comandi', m.loyalty < 45 ? 'is-bad' : '')}</div>${left != null ? `${clockTimeline(left)}<p class="ph-note"><b>${left}</b> ${left === 1 ? 'settimana' : 'settimane'} al tentativo atteso. Sorvegliare e trattare riduce gli appoggi; sostenere la congiura li fa crescere.</p>` : '<p class="ph-note">Nessuna congiura in corso: la crisi resta nelle istituzioni.</p>'}${powerBars(view)}</div>`;
  }
  return powerBars(view);
}

export function renderPowerHome(state, view, { playerName = '' } = {}) {
  if (!view || view.ended) return '';
  const regime = state.regime;
  const kind = powerKind(view, regime);
  const role = view.roleLabel ?? view.head?.title ?? '';
  const actions = (view.actions ?? []).filter(item => item.available).slice(0, 6);
  const waiting = (view.actions ?? []).filter(item => !item.available).length;
  const problems = problemsOf(view, regime);
  const forecast = forecastOf(view, regime);
  const d = view.decision;
  const desk = d ? `<article class="ph-decision"><header><span class="ph-k">DECISIONE · ${d.weeksLeft} ${d.weeksLeft === 1 ? 'SETTIMANA' : 'SETTIMANE'}</span><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p><p class="ph-note">${esc(decisionText(d))}</p></header><div class="ph-options">${d.options.map(option => `<button type="button" class="ph-option" style="display:grid;gap:3px;text-align:left" ${decisionAttrs(d, option)}><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small><em>${resText(decisionPrice(d, option))}</em></button>`).join('')}</div></article>` : '<p class="ph-empty">Nessuna decisione aperta: il potere aspetta le tue mosse.</p>';
  const actList = actions.length ? `<div class="ph-actions">${actions.map(item => `<button type="button" class="ph-action" style="display:grid;gap:3px;text-align:left" data-regime-act="${esc(item.id)}"><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small><em class="${item.priceText === 'Gratuita' ? 'is-free' : ''}">${resText(item.priceText ?? `${item.cost} capitale politico`)}</em></button>`).join('')}</div>` : '<p class="ph-empty">Nessuna mossa disponibile ora: riprendono dopo la pausa.</p>';
  const roleText = { corona: 'Regni: decreti, nomine, Consiglio della Corona e successione sono nelle tue mani.', corte: 'Sei alla corte del Sovrano: consigli, proponi, costruisci il tuo peso.', parlamento: 'Fai politica nelle istituzioni libere: partiti, elezioni e Governo sono il tuo terreno.', vertice: 'Comandi tu: apparato, informazione e opposizione rispondono a te, finché la fedeltà regge.', apparato: 'Sei un ingranaggio dell’apparato: lealtà al vertice e ambizioni da tenere nascoste.', crisi: 'Le istituzioni sono sotto pressione: ogni settimana conta.', opposizione: 'Sei contro il potere: organizzi, denunci, rischi.' }[kind] ?? '';
  return `<section class="ph ph--${esc(kind)}" aria-labelledby="ph-title" data-power-home="${esc(kind)}">
    <header class="ph-id"><span class="ph-crest" aria-hidden="true">${glyph(kind === 'crisi' ? 'alert' : kind === 'opposizione' ? 'megaphone' : kind === 'vertice' || kind === 'apparato' ? 'shield' : 'crown', 26)}</span><div><span class="ph-k">${esc((view.scenario ?? view.form ?? '').toUpperCase())}${view.form && view.form !== view.scenario ? ` · ${esc(view.form)}` : ''}</span><h2 id="ph-title">${esc(role)}${playerName ? ` · ${esc(playerName)}` : ''}</h2><p>${esc(roleText)}</p></div><div class="ph-title-side"><b>${esc(TITLES[kind] ?? '')}</b><button type="button" class="ghost-button" data-nav="regime">Apri l’ordinamento</button></div></header>
    <div class="ph-grid">
      <section class="ph-col ph-col-act" aria-label="Cosa puoi fare ora"><span class="ph-k">COSA PUOI FARE ORA</span>${actList}${waiting ? `<p class="ph-more">${waiting} ${waiting === 1 ? 'altra mossa' : 'altre mosse'} in pausa o non pagabili ora · <button type="button" class="link-button" data-nav="regime">vedi tutte</button></p>` : ''}</section>
      <section class="ph-col ph-col-desk" aria-label="Decisioni aperte"><span class="ph-k">DECISIONI APERTE</span>${desk}<span class="ph-k">PROBLEMI DA SEGUIRE</span>${problems.length ? `<ul class="ph-problems">${problems.map(item => `<li class="is-${item.tone}">${esc(item.text)}</li>`).join('')}</ul>` : '<p class="ph-empty">Nessun segnale di allarme questa settimana.</p>'}</section>
      <section class="ph-col ph-col-role" aria-label="${esc(TITLES[kind] ?? '')}"><span class="ph-k">${esc((TITLES[kind] ?? '').toUpperCase())}</span>${rolePanel(kind, view, regime)}${radar(view)}</section>
    </div>
    ${goalsPanel({ goals: view.goals })}
    ${forecast.length ? `<footer class="ph-next"><span class="ph-k">STA PER SUCCEDERE</span><ul>${forecast.map(item => `<li>${glyph('clock', 14)}<span>${esc(item)}</span></li>`).join('')}</ul></footer>` : ''}
  </section>`;
}
