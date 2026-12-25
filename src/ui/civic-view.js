// Two pages on the civic layer, each composed for what it is for. «Società e istituzioni» is a council room: the dispatch that waits for an answer, the map of the pressure groups (who is for you, who is against,
// how strong), the wellbeing radar, and three dossiers that do not look alike (the counter of the administration, the front page of the media, the scales of justice). The «Cruscotto delle conseguenze» is a terminal:
// one chart of the indicators you already know, a column of tickers with how they moved, and the ledger of what moved them. Nothing here computes: it draws civicView / the logs.
import { resText } from './visuals.js?v=20261225-8';
import { ringTone } from './rings.js?v=20261225-8';
import { esc, lineChart } from './charts.js?v=20261225-8';
import { fxChips, renderCountrySceneLauncher, sceneStage } from './country-scene-view.js?v=20261225-8';

const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const bar = (value, extra = '') => `<span class="rg-bar" role="img" aria-label="${Math.round(value)} su 100"><i data-grow style="width:${clamp(value)}%"></i></span>${extra}`;
const sign = value => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(Math.round(value * 10) / 10)}`;
const chips = list => list?.length ? `<span class="cs-terms">${fxChips(list)}</span>` : '';

// The wellbeing radar: one spoke per domain, the polygon is where the territory stands.
function radar(domains, index) {
  const size = 220, c = size / 2, r = 86, n = domains.length;
  const at = (i, v) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return [c + Math.cos(a) * r * v / 100, c + Math.sin(a) * r * v / 100]; };
  const rings = [25, 50, 75, 100].map(level => `<polygon class="cv-radar-ring" points="${domains.map((_, i) => at(i, level).join(',')).join(' ')}"/>`).join('');
  const spokes = domains.map((_, i) => { const [x, y] = at(i, 100); return `<line class="cv-radar-spoke" x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
  const shape = domains.map((item, i) => at(i, clamp(item.value)).map(v => v.toFixed(1)).join(',')).join(' ');
  const dots = domains.map((item, i) => { const [x, y] = at(i, clamp(item.value)); return `<circle class="cv-radar-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`; }).join('');
  return `<svg class="cv-radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Benessere: ${index} su 100">${rings}${spokes}<polygon class="cv-radar-shape" points="${shape}"/>${dots}<text class="cv-radar-index" x="${c}" y="${c + 6}" text-anchor="middle">${Math.round(index)}</text></svg>`;
}


// the actions the player can start (a hearing, a meeting, an assembly): one button each, with its cost and, when blocked, the reason
const actionButtons = (view, area, group = null) => { const list = (view.actions ?? []).filter(item => item.area === area && (group ? item.group === group : true)); return list.length ? `<div class="rg-actions cv-actions" data-area="${esc(area)}">${list.map(item => `<button type="button" class="rg-action${item.available ? '' : ' is-wait'}" data-civic-act="${esc(item.id)}"${item.available ? '' : ' disabled'}><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small>${chips(item.effects)}<em class="${item.available && item.priceText === 'Gratuita' ? 'is-free' : ''}">${item.available ? resText(item.priceText ?? `${item.cost} capitale politico`) : esc(item.reason)}</em></button>`).join('')}</div>` : ''; };

// A group on the map: the track runs from hostile (left) to allied (right); the marker is the relationship, its size the strength of the group.
function groupRow(item, view) {
  const left = (item.stance + 100) / 2, from = Math.min(50, left), width = Math.abs(left - 50);
  return `<li class="cv-group" data-group="${esc(item.id)}" data-mood="${esc(item.mood)}"><div class="cv-group-head"><strong>${esc(item.label)}</strong><span class="cv-mood" data-mood="${esc(item.mood)}">${esc(item.mood)}</span></div>
    <div class="cv-track" role="img" aria-label="${esc(item.label)}: rapporto ${item.stance} su 100, forza ${item.strength}"><i class="cv-axis"></i><i class="cv-fill" style="left:${from}%;width:${width}%"></i><b class="cv-marker" style="left:${left}%;--s:${6 + Math.round(item.strength / 10)}px"></b></div>
    <small>${esc(item.demand)}</small>${actionButtons(view, 'gruppi', item.id)}</li>`;
}

export function renderCivicPage(state, view, { scenes = [], cast = null } = {}) {
  if (!state?.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere la società e le istituzioni.</p></section>';
  if (!view) return '<section class="hq-panel"><p class="quiet-copy">La società civile comincia a muoversi con la prima settimana di gioco: chiudi la settimana per vedere gruppi, amministrazione, media e giustizia.</p></section>';
  // the decision that waits is a scene with whoever asks for it: the people, the place, and the answers — the real ones of the engine, with what each one moves
  const d = view.decision, who = d ? cast?.(d.kind, d) : null;
  const dispatch = d ? `<section class="cv-dispatch${who ? ' has-stage' : ''}" aria-labelledby="cv-dec">${who ? `<div class="scene-stage cv-stage">${sceneStage({ kind: d.kind, title: d.title, setting: 'sala', crowd: d.kind === 'sciopero' || d.kind === 'assemblea' ? 30 : 4, beat: 1, still: true, cast: who })}</div>` : ''}<div class="cv-seal" aria-hidden="true"><b>${d.weeksLeft}</b><small>sett.</small></div><div class="cv-dispatch-body"><span class="section-kicker">TI CHIEDONO UNA RISPOSTA · ${d.weeksLeft} SETTIMANE</span><h3 id="cv-dec">${esc(d.title)}</h3><p>${esc(d.text)}</p><p class="rg-note">Se non rispondi, lo staff sceglie per te l’opzione prudente.</p></div><div class="rg-options">${d.options.map(option => `<button type="button" class="rg-option${option.default ? ' is-default' : ''}" data-civic-decide="${esc(option.id)}"${option.affordable ? '' : ' disabled'}><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small>${chips(option.effects)}<em>${option.cost ? resText(`${option.cost} capitale politico`) : 'Nessun costo'}${option.affordable ? '' : ' · non ti basta'}</em></button>`).join('')}</div></section>` : '';
  const groups = [...view.groups].sort((a, b) => a.stance - b.stance);
  const map = `<section class="cv-map"><span class="section-kicker">GRUPPI DI PRESSIONE E PARTI SOCIALI</span><div class="cv-scale" aria-hidden="true"><span>ostile</span><span>freddo</span><span>aperto</span><span>alleato</span></div><ul class="cv-groups">${groups.map(item => groupRow(item, view)).join('')}</ul></section>`;
  const bes = `<aside class="cv-bes"><span class="section-kicker">BENESSERE E QUALITÀ DELLA VITA</span>${radar(view.wellbeing, view.index)}<ul class="cv-domains">${view.wellbeing.map(item => `<li class="cv-domain"><span>${esc(item.label)}</span>${bar(item.value, `<span class="rg-num">${item.value}</span>`)}</li>`).join('')}</ul></aside>`;
  const a = view.administration, m = view.media, j = view.justice;
  const stack = Array.from({ length: 20 }, (_, i) => `<i class="${i < Math.round(a.backlog / 5) ? 'is-on' : ''}"></i>`).join('');
  const desk = `<article class="cv-dossier cv-desk"><span class="section-kicker">PUBBLICA AMMINISTRAZIONE</span><div class="cv-big" data-tone="${ringTone(a.efficiency)}"><b data-count="${a.efficiency}">${a.efficiency}</b><span>Efficienza</span></div><div class="cv-stack" role="img" aria-label="Pratiche arretrate: ${a.backlog} su 100">${stack}</div><small>Pratiche arretrate</small><div class="cv-line"><span>Digitalizzazione</span>${bar(a.digital, `<span class="rg-num">${a.digital}</span>`)}</div>${actionButtons(view, 'pa')}</article>`;
  const front = `<article class="cv-dossier cv-front"><span class="section-kicker">MEDIA</span><div class="cv-masthead"><b>La prima pagina</b><span>Libertà di stampa <strong data-count="${m.freedom}">${m.freedom}</strong></span></div><ul class="cv-outlets" aria-label="Testate">${m.outlets.map(item => `<li><b>${esc(item.name)}</b><span>${esc(item.line)}</span></li>`).join('')}</ul><div class="cv-line"><span>Attenzione sul tuo operato</span>${bar(m.scrutiny, `<span class="rg-num">${m.scrutiny}</span>`)}</div>${actionButtons(view, 'media')}</article>`;
  const scales = `<article class="cv-dossier cv-scales"><span class="section-kicker">GIUSTIZIA E CONTROLLI</span><div class="cv-pans" role="img" aria-label="Indipendenza ${j.independence}, Arretrato dei tribunali ${j.courtBacklog}"><div><i style="height:${clamp(j.independence)}%"></i><span>Indipendenza</span><b>${j.independence}</b></div><div><i class="is-load" style="height:${clamp(j.courtBacklog)}%"></i><span>Arretrato dei tribunali</span><b>${j.courtBacklog}</b></div></div><p class="cv-probes"><strong data-count="${j.openProbes}">${j.openProbes}</strong> Fascicoli aperti</p>${actionButtons(view, 'giustizia')}</article>`;
  const log = view.log.length ? `<ul class="rg-log">${view.log.map(item => `<li data-kind="${esc(item.kind)}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun episodio per ora.</p>';
  const part = view.participation ?? { civic: 0, assemblies: 0 };
  const people = `<article class="cv-dossier cv-people"><span class="section-kicker">PARTECIPAZIONE DEI CITTADINI</span><div class="cv-big" data-tone="${ringTone(part.civic)}"><b data-count="${part.civic}">${part.civic}</b><span>Partecipazione civica</span></div><div class="cv-line"><span>Assemblee pubbliche tenute</span><b>${part.assemblies}</b></div><small>Assemblee, petizioni e attività civica: alimentano la fiducia e l’affluenza al voto.</small>${actionButtons(view, 'partecipazione')}${actionButtons(view, 'benessere')}</article>`;
  // what is open now: the groups that feel ignored or against, the backlog, the press, the participation; each one says where to act
  const open = [
    ...view.groups.filter(item => item.stance < -10 && item.ignoredWeeks > 6).map(item => ({ where: 'gruppi', head: item.label, text: item.demand, tone: 'bad' })),
    ...(view.administration.backlog > 52 ? [{ where: 'pa', head: 'Pratiche arretrate alte', text: `${view.administration.backlog}/100`, tone: 'bad' }] : []),
    ...(view.media.scrutiny > 55 ? [{ where: 'media', head: 'Attenzione della stampa alta', text: `${view.media.scrutiny}/100`, tone: 'bad' }] : []),
    ...(view.justice.openProbes > 0 ? [{ where: 'giustizia', head: 'Inchieste aperte che pesano sulla fiducia', text: String(view.justice.openProbes), tone: 'bad' }] : []),
    ...(view.participation.civic < 50 ? [{ where: 'partecipazione', head: 'Partecipazione civica bassa', text: `${view.participation.civic}/100`, tone: 'bad' }] : [])
  ];
  const openList = `<section class="cv-open" data-cv-open><span class="section-kicker">RAPPORTI, RICHIESTE E SITUAZIONI APERTE</span>${open.length ? `<ul class="cv-open-list">${open.map(item => `<li data-tone="${item.tone}" data-where="${esc(item.where)}"><b>${esc(item.head)}</b> <span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna situazione aperta: i gruppi, l’amministrazione, la stampa e i tribunali sono in equilibrio. Incontri e assemblee restano disponibili.</p>'}</section>`;
  const play = renderCountrySceneLauncher(scenes, { kicker: 'SCENE CIVICHE', title: 'Incontra le persone, decidi sul posto', cast, groups: groups.map(item => ({ id: item.id, label: item.label })) });
  // the pages that only inform or repeat are folded: what waits for you and the scenes come first
  const fold = (id, kicker, title, body, open = false) => `<details class="cv-fold" data-remember="societa-${id}"${open ? ' open' : ''}><summary><span class="section-kicker">${kicker}</span><b>${title}</b></summary>${body}</details>`;
  return `<section class="cv-room">${dispatch}${openList}${play}${fold('gruppi', 'GRUPPI E BENESSERE', 'Chi ti è vicino, chi no, e come si vive', `<div class="cv-board">${map}${bes}</div>`, true)}${fold('istituzioni', 'ISTITUZIONI', 'Amministrazione, media, giustizia, partecipazione', `<div class="cv-dossiers">${desk}${front}${scales}${people}</div>`, true)}${fold('registro', 'REGISTRO', 'Che cosa è successo finora', `<section class="cv-ledger">${log}</section>`)}</section>`;
}

// The Cruscotto delle conseguenze: the indicators the game already has, with the trend and the recent causes. It reads state only.

// ---- the causes of the Cruscotto: all read from what the simulation already keeps (society.trustHistory, game.memory, the civic groups, the regions, the closed protests); nothing is computed here but sums and sorting ----
const whyTrust = society => {
  const sum = new Map();
  for (const week of (society?.trustHistory ?? []).slice(-13)) for (const part of week.parts ?? []) sum.set(part.label, (sum.get(part.label) ?? 0) + (Number(part.delta) || 0));
  return [...sum].map(([label, delta]) => ({ label, delta: Math.round(delta * 100) / 100 })).filter(item => Math.abs(item.delta) >= 0.01).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 7);
};
const decisionsOf = state => (state.game?.memory ?? []).filter(item => ['decisione', 'societa', 'cambio-radicale'].includes(item.kind) || item.weight >= 1.5).slice(0, 6).map(item => ({ date: item.date, text: item.text, tone: item.tone ?? 'neutral' }));
const involvedOf = (state, civic) => {
  const groups = Object.entries(civic?.groups ?? {}).filter(([, g]) => Math.abs(g.stance) >= 20).sort((a, b) => Math.abs(b[1].stance) - Math.abs(a[1].stance)).slice(0, 4).map(([id, g]) => ({ label: GROUP_LABELS[id] ?? id, note: g.stance < 0 ? `ostile (${Math.abs(Math.round(g.stance))})` : `vicino (+${Math.round(g.stance)})`, mood: g.stance < 0 ? 'cold' : 'warm' }));
  const regions = Object.entries(state.society?.regions ?? {}).map(([name, r]) => ({ name, sat: Number(r.satisfaction) })).filter(item => Number.isFinite(item.sat)).sort((a, b) => a.sat - b.sat).slice(0, 3).map(item => ({ label: item.name, note: `soddisfazione ${Math.round(item.sat)}`, mood: item.sat < 45 ? 'cold' : 'warm' }));
  return [...groups, ...regions];
};
const resultsOf = (state, civic) => {
  const protests = (state.local?.institutions ?? []).flatMap(inst => (inst.life?.protests?.history ?? []).map(item => ({ date: item.closedAt ?? item.date, text: `Protesta «${item.title}» a ${inst.name}: ${item.outcome ?? item.response ?? 'chiusa'}`, tone: item.outcome === 'ignorata' ? 'bad' : 'neutral' })));
  const decided = civic?.lastDecision ? [{ date: null, text: `Ultima decisione civica: ${DECISION_KIND[civic.lastDecision.kind] ?? 'Decisione'}${civic.lastDecision.auto ? ' (decisa dallo staff)' : ''}`, tone: 'neutral' }] : [];
  const regime = (state.regime?.transitions ?? []).slice(-3).map(item => ({ date: item.date ?? null, text: `Regime: ${item.label ?? item.to ?? 'transizione'}`, tone: 'neutral' }));
  return [...protests, ...regime, ...decided].sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? ''))).slice(0, 6);
};
const DECISION_KIND = Object.freeze({ sciopero: 'Sciopero', inchiesta: 'Inchiesta', fuga: 'Fuga di notizie', riformaPa: 'Riforma della PA', assemblea: 'Assemblea pubblica' });
const GROUP_LABELS = Object.freeze({ sindacati: 'Sindacati', imprese: 'Imprese', ambientalisti: 'Ambientalisti', agricoltori: 'Agricoltori', studenti: 'Studenti', pensionati: 'Pensionati' });

export function renderConsequencesPage(state, civic, regimeLog = []) {
  if (!state?.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere le conseguenze delle tue scelte.</p></section>';
  const society = state.society ?? {}, history = civic?.history ?? [];
  const at = n => history.length > n ? history[history.length - 1 - n] : history[0];
  const now = history.at(-1) ?? [0, society.trust ?? 50, society.satisfaction ?? 50, 50];
  const series = col => history.map(row => row[col]);
  const kpis = [
    { id: 'trust', label: 'Fiducia nelle istituzioni', value: society.trust ?? now[1], col: 1, color: '#8EC3D6' }, { id: 'satisfaction', label: 'Soddisfazione dei cittadini', value: society.satisfaction ?? now[2], col: 2, color: '#C4A66A' },
    { id: 'wellbeing', label: 'Benessere (BES)', value: now[3], col: 3, color: '#6FAE8A' }
  ].filter(item => Number.isFinite(item.value));
  const chart = lineChart({ series: kpis.map(item => ({ label: item.label, color: item.color, values: series(item.col), emphasis: item.id === 'trust' })), labels: history.map(row => String(row[0])), tips: history.map(row => `Settimana ${row[0]}`), min: 0, max: 100, height: 260, ariaLabel: 'Andamento degli indicatori della società', digits: 0, right: 40 });
  const gov = state.parliament?.government;
  const tick = (item, d4, d13) => `<li class="cv-ticker" data-kpi="${item.id}" data-tone="${ringTone(item.value)}"><span class="cv-tick-name"><i style="background:${item.color ?? 'var(--gold)'}"></i>${esc(item.label)}</span><b class="cv-tick-value" data-count="${Math.round(item.value)}">${Math.round(item.value)}</b>${d4 === null ? '' : `<span class="cv-delta" data-sign="${d4 > 0.05 ? 'up' : d4 < -0.05 ? 'down' : 'flat'}">${sign(d4)} in 4 settimane</span><span class="cv-delta">${sign(d13)} in 13 settimane</span>`}</li>`;
  const tickers = kpis.map(item => tick(item, item.value - (at(4)?.[item.col] ?? item.value), item.value - (at(13)?.[item.col] ?? item.value))).join('')
    + tick({ id: 'capital', label: 'Capitale politico', value: Math.min(100, state.game.resources?.politicalCapital ?? 0) }, null, null)
    + (Number.isFinite(gov?.stability) ? tick({ id: 'stability', label: 'Stabilità del Governo', value: gov.stability }, null, null) : '');
  const causes = [...(civic?.log ?? []).map(item => ({ ...item, source: 'Società' })), ...regimeLog.map(item => ({ ...item, source: 'Regime' }))]
    .sort((x, y) => String(y.date ?? '').localeCompare(String(x.date ?? ''))).slice(0, 12);
  const tag = moved => ['fiducia', 'soddisfazione'].map(key => ({ key, v: moved?.[key] })).filter(item => item.v).map(item => `<b class="cv-fx" data-sign="${item.v > 0 ? 'up' : 'down'}"><span>${{ fiducia: 'Fiducia', soddisfazione: 'Soddisfazione' }[item.key]}</span> ${sign(item.v)}</b>`).join(' ');
  const list = causes.length ? `<ol class="cv-feed">${causes.map(item => `<li data-kind="${esc(item.kind ?? '')}"><time>${esc(item.date ?? '')}</time><span class="cv-source">${esc(item.source)}</span><span>${esc(item.text)} ${tag(item.moves)}</span></li>`).join('')}</ol>` : '<p class="quiet-copy">Le conseguenze delle tue scelte compariranno qui, con ciò che hanno mosso.</p>';
  const why = whyTrust(society), decisions = decisionsOf(state), involved = involvedOf(state, civic), results = resultsOf(state, civic);
  const second = `<div class="cv-causes"><section class="cv-cause-card" data-cv-why><span class="section-kicker">PERCHÉ CAMBIA LA FIDUCIA (ultime 13 settimane)</span>${why.length ? `<ul class="cv-why">${why.map(item => `<li data-sign="${item.delta > 0 ? 'up' : 'down'}"><span>${esc(item.label)}</span><b>${sign(item.delta)}</b><i style="width:${Math.min(100, Math.abs(item.delta) * 12)}%"></i></li>`).join('')}</ul>` : '<p class="quiet-copy">Quando la fiducia si muove, qui vedrai da che cosa: l’economia, le tue scelte, gli eventi.</p>'}</section>
    <section class="cv-cause-card" data-cv-decisions><span class="section-kicker">LE DECISIONI CHE HANNO PESATO</span>${decisions.length ? `<ol class="cv-feed">${decisions.map(item => `<li data-tone="${esc(item.tone)}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ol>` : '<p class="quiet-copy">Nessuna decisione registrata finora.</p>'}</section>
    <section class="cv-cause-card" data-cv-involved><span class="section-kicker">GRUPPI E TERRITORI COINVOLTI</span><div class="cv-chips">${involved.map(item => `<span class="cv-chip" data-mood="${esc(item.mood)}"><b>${esc(item.label)}</b> ${esc(item.note)}</span>`).join('') || '<span class="quiet-copy">Nessun gruppo o territorio in tensione.</span>'}</div></section>
    <section class="cv-cause-card" data-cv-results><span class="section-kicker">ESITI AVVENUTI</span>${results.length ? `<ol class="cv-feed">${results.map(item => `<li data-tone="${esc(item.tone)}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ol>` : '<p class="quiet-copy">Gli esiti delle decisioni, delle proteste e delle crisi compariranno qui.</p>'}</section></div>`;
  return `<div class="cv-consequences">${`<section class="cv-terminal"><div class="cv-term-main"><section class="cv-chart"><span class="section-kicker">ANDAMENTO</span>${chart}</section><aside class="cv-tickers-box"><span class="section-kicker">INDICATORI</span><ul class="cv-tickers">${tickers}</ul></aside></div><section class="cv-ledger"><span class="section-kicker">CHE COSA HA MOSSO GLI INDICATORI</span>${list}</section></section>`}${second}</div>`;
}

// «Conseguenze delle tue decisioni»: the summary of the Home, drawn from the SAME helpers as the full page (whyTrust, decisionsOf, involvedOf, resultsOf): what changed in the last week, why trust and satisfaction moved, which
// decisions produced it, who is involved and what actually happened. The long ledger and the chart stay in «Società e istituzioni».
export function renderConsequencesSummary(state, civic) {
  if (!state?.game) return '';
  const history = civic?.history ?? [];
  const now = history.at(-1), before = history.length > 1 ? history.at(-2) : null;
  const society = state.society ?? {};
  const moved = [['Fiducia nelle istituzioni', 1], ['Soddisfazione dei cittadini', 2], ['Benessere', 3]].map(([label, col]) => ({ label, value: now?.[col], delta: now && before ? now[col] - before[col] : null })).filter(item => Number.isFinite(item.value));
  const why = whyTrust(society).slice(0, 3), decisions = decisionsOf(state).slice(0, 3), involved = involvedOf(state, civic).slice(0, 6), results = resultsOf(state, civic).slice(0, 3);
  // the chains between the engines (links-engine.js): a law judged → polls and Government, a rival with a grudge → majority, the regime → society
  const chains = (state.links ?? []).slice(0, 5);
  const SYS = { leggi: 'Leggi', persone: 'Persone', regime: 'Regime', governo: 'Governo', partito: 'Partito', societa: 'Società', paese: 'Paese' };
  const chainHtml = chains.length ? `<section data-cv-sum-chains class="cv-chains"><span class="section-kicker">CATENE DI CAUSA ED EFFETTO</span><ol>${chains.map(item => `<li data-tone="${esc(item.tone)}"><span class="cv-chain-path"><b>${esc(SYS[item.source] ?? item.source)}</b><i aria-hidden="true">→</i><b>${esc(SYS[item.target] ?? item.target)}</b></span><span>${esc(item.text)}</span><time>${esc(item.date ?? '')}</time></li>`).join('')}</ol></section>` : '';
  if (!moved.length && !decisions.length && !results.length && !chains.length) return '<p class="quiet-copy">Le conseguenze delle tue decisioni compariranno qui dopo la prima settimana di gioco.</p>';
  const kpi = item => `<li class="cv-sum-kpi" data-sign="${item.delta === null ? 'flat' : item.delta > 0.05 ? 'up' : item.delta < -0.05 ? 'down' : 'flat'}"><span>${esc(item.label)}</span><b>${Math.round(item.value)}</b>${item.delta === null ? '' : `<i>${sign(item.delta)} in una settimana</i>`}</li>`;
  const feed = list => `<ol class="cv-feed">${list.map(item => `<li data-tone="${esc(item.tone ?? 'neutral')}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ol>`;
  // ONE compact report: the three moves of the week always visible, with a one-line reading of why; everything behind them (causes, decisions, groups and territories, chains, verified results) in one expandable block.
  const headline = why.length ? `${why[0].delta > 0 ? 'Spinta principale in positivo' : 'Spinta principale in negativo'}: ${why[0].label}.` : 'Nessuna spinta rilevante nelle ultime settimane.';
  const detailCount = why.length + decisions.length + involved.length + results.length + chains.length;
  return `<div class="cv-summary cv-report" data-cv-summary>
    <section data-cv-sum-week><span class="section-kicker">RAPPORTO DELLA SETTIMANA</span><ul class="cv-sum-kpis">${moved.map(kpi).join('')}</ul><p class="cv-report-line">${esc(headline)}</p></section>
    <details class="cv-report-more" data-cv-report-more><summary>Perché, decisioni, gruppi e territori <small>${detailCount} voci</small></summary>
    <div class="cv-report-body">
    <section data-cv-sum-why><span class="section-kicker">PERCHÉ CAMBIANO FIDUCIA E SODDISFAZIONE</span>${why.length ? `<ul class="cv-why">${why.map(item => `<li data-sign="${item.delta > 0 ? 'up' : 'down'}"><span>${esc(item.label)}</span><b>${sign(item.delta)}</b><i style="width:${Math.min(100, Math.abs(item.delta) * 12)}%"></i></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna spinta rilevante nelle ultime settimane.</p>'}</section>
    ${chainHtml}
    <section data-cv-sum-decisions><span class="section-kicker">LE DECISIONI CHE HANNO PRODOTTO GLI EFFETTI</span>${decisions.length ? feed(decisions) : '<p class="quiet-copy">Nessuna decisione registrata finora.</p>'}</section>
    <section data-cv-sum-involved><span class="section-kicker">GRUPPI E TERRITORI COINVOLTI</span><div class="cv-chips">${involved.map(item => `<span class="cv-chip" data-mood="${esc(item.mood)}"><b>${esc(item.label)}</b> ${esc(item.note)}</span>`).join('') || '<span class="quiet-copy">Nessun gruppo o territorio in tensione.</span>'}</div></section>
    <section data-cv-sum-results><span class="section-kicker">RISULTATI VERIFICATI</span>${results.length ? feed(results) : '<p class="quiet-copy">Gli esiti compariranno qui quando una decisione, una protesta o una crisi si chiude.</p>'}</section>
    </div></details>
    <p class="cv-sum-more"><button type="button" class="secondary-button" data-nav="societa" data-scroll="conseguenze">Approfondisci in Società e istituzioni</button></p>
  </div>`;
}
