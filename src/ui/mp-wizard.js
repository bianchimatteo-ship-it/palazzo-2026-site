// MULTIPLAYER — the guided path that prepares a match. It is the wizard of the new career (ui/career-wizard.js) with the data of a match: the frame, the catalogue of the parties with its filters, the form of a
// new party with logo, programme and positions, and the editor of the avatar are the SAME functions; what is written here is only the adapter (which steps, which texts, how the draft becomes the player the server
// wants) and the two steps the career does not have (the opponent, the rules of the match). Nothing here creates or saves a career: the draft lives in the page and ends in the request to the Worker.
// Scenario and Comune are not choices: the server gives both players the same ones (duel-engine newMatchConfig), so they are neither asked nor sent.
import { makeCareerDraft, wizardShell, wizardBlock, renderPartyModes, renderPartyPicker, renderNewPartyFields, renderProgramFields, avatarEditor, wizardLogoPreview, removePartyCriterion, togglePartyOrientation } from './career-wizard.js?v=20261225-6';
import { POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261225-6';
import { POSITION_LEAN, foldName } from '../data/mp-party-identity.js?v=20261225-6';
import { archive, choiceOf, loadParties, realLogoOf } from './mp-parties.js?v=20261225-6';
import { avatarForGender, normalizeAvatar, randomAvatar } from '../core/avatar.js?v=20261225-6';
import { avatarFullSvg } from './stage-art.js?v=20261225-6';
import { esc } from './sections-kit.js?v=20261225-6';
import { logoOf, playerFace } from './mp-shell.js?v=20261225-6';
import { criteriaBlock, facts, goalOf, hoursLabel, isEndless, longestOf, secondsLabel, termsOf } from './multiplayer-v2.js?v=20261225-6';

// the limits of the server (duel-engine PARTY_LIMITS), the ones of the career: the form never lets one write what would be cut
const LIMITS = { name: 60, abbreviation: 8, description: 240 };
const POSITIONS = [['economia', 'Economia'], ['welfare', 'Welfare'], ['ambiente', 'Ambiente'], ['europa', 'Europa']];
const areasOf = rules => POLICY_AREAS.filter(item => rules.themes[item.id]);

// the list of the parties, asked while the hub is on screen so that the step of the party opens already filled in
export const prefetch = () => loadParties();

// ---------- the draft ----------
// `opponent`: ai, queue, human (private with a code), open, friend, join, tournament, tjoin. `ask`: what the player has not already said by the way he came in.
export function makeDraft({ opponent = null, game = null, friend = null } = {}) {
  const { firstName, lastName, partyMode, partyId, partyName, partyAbbreviation, partyDescription, partyColor, partyOrientation, partyProgram, partyLogoMode, partyLogoShape, partyLogoSymbol, partyLogoSecondaryColor, partyPosition, policyPositions } = makeCareerDraft('');
  return {
    firstName, lastName, gender: 'donna', avatar: randomAvatar(Math.random, { gender: 'donna' }), partyMode: 'existing', partyId: '', partyName, partyAbbreviation, partyDescription, partyColor, partyOrientation, partyProgram: [...partyProgram], partyLogoMode, partyLogoShape, partyLogoSymbol, partyLogoSecondaryColor, partyPosition, policyPositions: { ...policyPositions }, partyListLimit: 12, errors: [], step: 0,
    profile: 'organizzatore', staff: ['portavoce', 'tesoriere'], game: game ?? 'partito', format: 'async', weeks: 12, asyncHours: 72, liveSeconds: 90, turnHours: 24, timeout: 'forfeit', aiLevel: 'medio', waitSeconds: 45, searchDays: 7,
    opponent: opponent ?? 'queue', friend, ask: { opponent: !opponent, game: !game && !['tournament', 'tjoin', 'join'].includes(opponent) }
  };
}
const joining = d => d.opponent === 'join' || d.opponent === 'tjoin';
const ownPace = d => d.opponent === 'ai' || d.opponent === 'tournament';   // the training and the tournaments are always at the players' own pace
// the guest of the race to Palazzo Chigi plays with the party of the host: only his politician is his own
const inheritsParty = (d, preview) => Boolean(d.opponent === 'join' && preview?.inherits);
export function stepsOf(d, preview = null) {
  const out = [];
  if (d.ask.opponent) out.push(['Avversario', 'Con chi giochi', 'route', 'opponent']);
  if (d.opponent !== 'tjoin') out.push(['Regole', d.opponent === 'join' ? 'Le regole della partita' : 'Imposta la partita', 'gauge', 'rules']);
  out.push(['Politico', 'Crea il tuo politico', 'person', 'leader']);
  if (!inheritsParty(d, preview)) out.push(['Partito', 'Scegli il tuo partito', 'party', 'party']);
  out.push(['Riepilogo', 'Controlla e conferma', 'summary', 'summary']);
  return out;
}
const stepIndex = (d, preview) => Math.max(0, Math.min(d.step ?? 0, stepsOf(d, preview).length - 1));
// keeps the choices possible together (the race needs 12 or 20 weeks or no last week, the training and the tournaments are asynchronous, the tournaments are Partito contro partito)
function settle(d) {
  if (d.opponent === 'tournament') d.game = 'partito';
  if (ownPace(d)) d.format = 'async';
  if (d.game === 'corsa' && ![12, 20, 0].includes(d.weeks)) d.weeks = 12;
  if (d.weeks === 0 && d.opponent === 'tournament') d.weeks = 12;   // a tournament needs matches that end; a live session has its own length and ignores this one
}

// ---------- the pieces ----------
const option = (name, items, current, label) => `<div class="difficulty-grid mpw-grid" role="radiogroup" aria-label="${esc(label)}">${items.map(item => `<label class="difficulty-card${String(item.id) === String(current) ? ' selected' : ''}"><input type="radio" name="mp_${name}" value="${esc(item.id)}"${String(item.id) === String(current) ? ' checked' : ''} /><strong>${esc(item.label)}</strong>${item.tag ? `<em>${esc(item.tag)}</em>` : ''}${item.detail ? `<small>${esc(item.detail)}</small>` : ''}</label>`).join('')}</div>`;
const section = (kicker, title, body, step = null) => `<section class="summary-section"><div class="summary-section-heading"><div><span>${esc(kicker)}</span><strong>${esc(title)}</strong></div>${step === null ? '' : `<button type="button" data-mp-step="${step}">Modifica</button>`}</div>${body}</section>`;

function opponentStep(d, ctx) {
  const { rules, friends } = ctx;
  const people = [{ id: 'queue', label: 'Ricerca rapida', tag: 'Conta per la classifica', detail: 'Ti abbiniamo a chi cerca una partita con le tue stesse regole, anche mentre il gioco è chiuso.' }, { id: 'friend', label: 'Un amico', tag: 'Amichevole', detail: 'Scegli dalla tua lista: riceve l’invito e risponde quando vuole.' }, { id: 'human', label: 'Partita privata', tag: 'Con un codice', detail: 'Ricevi un codice da dare a chi vuoi: vale 48 ore e si usa una volta.' }, { id: 'open', label: 'Partita aperta', tag: 'Conta per la classifica', detail: 'Compare fra le partite aperte: entra il primo che accetta le regole.' }];
  const list = friends?.friends ?? [];
  const pick = d.opponent === 'friend' ? wizardBlock('AMICI', 'Chi vuoi sfidare', list.length ? `<div class="mpw-friends" role="radiogroup" aria-label="Amici">${list.map(item => `<label class="mpw-friend${d.friend === item.username ? ' selected' : ''}"><input type="radio" name="mp_friend" value="${esc(item.username)}"${d.friend === item.username ? ' checked' : ''}${item.challengePending ? ' disabled' : ''} />${playerFace(item.username, 40, { still: true })}<span><strong>${esc(item.username)}</strong>${item.challengePending ? '<small>sfida già in attesa</small>' : ''}</span></label>`).join('')}</div>` : '<p class="wizard-hint">Non hai ancora amici in lista: aggiungine uno dalla sezione Amici, oppure crea una partita privata con un codice.</p>') : '';
  const wait = d.opponent === 'queue' ? `<label class="mpw-field">Per quanto tempo cercare<select name="mp_searchDays">${(rules.social?.searchDays ?? [1, 3, 7, 14]).map(v => `<option value="${v}"${d.searchDays === v ? ' selected' : ''}>${v === 1 ? '1 giorno' : `${v} giorni`}</option>`).join('')}</select><small>Puoi chiudere il gioco: la ricerca resta sul server fino ad allora, e la annulli quando vuoi. Le partite in diretta si cercano solo a pagina aperta.</small></label><label class="mpw-field">Dopo quanto proporti l’allenamento con l’AI<select name="mp_waitSeconds">${(rules.social?.queueWaits ?? [15, 45, 90, 180]).map(v => `<option value="${v}"${d.waitSeconds === v ? ' selected' : ''}>${v} secondi</option>`).join('')}</select><small>Decidi sempre tu: l’AI non prende mai il posto di un giocatore da sola.</small></label>` : '';
  const level = d.opponent === 'ai' ? wizardBlock('LIVELLO', 'Quanto è forte l’AI', option('aiLevel', rules.aiLevels, d.aiLevel, 'Livello dell’AI') + '<p class="wizard-hint">I livelli cambiano la qualità delle decisioni, mai le risorse: l’AI ha gli stessi mezzi tuoi.</p>') : '';
  return wizardBlock('CONTRO UN GIOCATORE', 'Come trovi l’avversario', option('opponent', people, d.opponent, 'Come trovi l’avversario') + wait) + pick
    + wizardBlock('DA SOLO', 'Per prendere la mano', option('opponent', [{ id: 'ai', label: 'Allenamento con l’AI', tag: 'Non conta per la classifica', detail: 'Si comincia subito e si gioca ai tuoi tempi.' }], d.opponent, 'Allenamento')) + level;
}
const goalBox = (game, rules, objective = null) => { const goal = goalOf({ game, objective }, rules); return goal ? `<div class="mpw-goal" data-mp-objective="${esc(goal.id)}"><span>IL TRAGUARDO</span><strong>${esc(goal.label)}</strong><p>${esc(goal.detail)}</p></div>` : ''; };
const howWon = (config, rules) => `<details class="wizard-more" data-mp-fold="wz-how"><summary><span>Come si decide chi vince</span><small>i criteri, nell’ordine</small></summary><div class="wizard-more-body">${criteriaBlock(config, rules)}</div></details>`;
// what a match without a last week is, in the words of the rules of the server
const endlessBox = rules => { const e = rules.v2.endless ?? {}; return `<div class="mpw-goal" data-mp-endless><span>SENZA SETTIMANA FINALE</span><strong>Finisce solo quando lo decidete insieme</strong><p>Elezioni politiche ogni ${e.term} settimane, comunali e regionali in mezzo, un congresso ogni ${e.congressEvery}, governi che possono cadere. Le settimane sono illimitate, il tempo reale no: ogni settimana ha la sua scadenza e la partita si chiude comunque dopo 60 giorni, con il bilancio delle due carriere. Non conta per la classifica.</p></div>`; };
function rulesStep(d, ctx) {
  const { rules, preview } = ctx, v2 = rules.v2;
  if (d.opponent === 'join') {
    if (!preview) return '<p class="wizard-hint">Le regole le ha scelte chi ti ha invitato.</p>';
    const c = preview.config, host = preview.host ?? {};
    return hostCard(host, preview) + section('REGOLE', preview.lobby ? 'Le ha scelte chi cerca' : 'Le ha scelte chi ti ha invitato', facts(termsOf(c, rules)) + '<small>Prima di cominciare le confermate entrambi. Dopo la conferma non cambiano più.</small>') + (isEndless(c) ? endlessBox(rules) : goalBox(c.game, rules, c.objective)) + howWon(c, rules);
  }
  const live = d.format === 'live' && !ownPace(d), corsa = d.game === 'corsa', endless = !live && d.weeks === 0;
  const lengths = [...(corsa ? v2.corsaDurations : rules.durations).map(id => ({ id, label: `${id} settimane`, detail: { 6: 'Rapida', 12: 'Equilibrata', 20: 'Lunga' }[id] ?? '' })), ...(v2.endless && d.opponent !== 'tournament' ? [{ id: v2.endless.weeks, label: 'Illimitata', detail: 'Nessuna settimana finale' }] : [])];
  const mode = d.ask.game ? wizardBlock('MODALITÀ', 'Che partita vuoi giocare', option('game', v2.games.map(item => ({ id: item.id, label: item.label, detail: item.detail })), d.game, 'Modalità') + goalBox(d.game, rules)) : wizardBlock('MODALITÀ', v2.games.find(item => item.id === d.game)?.label ?? '', goalBox(d.game, rules));
  const format = ownPace(d) ? `<p class="wizard-hint">${d.opponent === 'ai' ? 'L’allenamento si gioca ai tuoi tempi: l’AI avanza di una settimana ogni volta che ne chiudi una.' : 'Ogni partita del tabellone si gioca ai tempi dei giocatori, con il tempo massimo scelto per ogni settimana.'}</p>` : option('format', v2.formats.map(item => ({ id: item.id, label: item.label, detail: item.detail })), d.format, 'Formato');
  const length = live ? `<p class="wizard-hint">Una sessione in diretta dura ${v2.liveWeeks[d.game]} settimane di gioco. Se uno dei due non dà segni di presenza per ${v2.livePresenceSeconds} secondi, il turno si chiude da solo; nel turno dopo ha tutto il tempo dell’orologio per rientrare.</p>` : option('weeks', lengths, d.weeks, 'Durata') + (endless ? endlessBox(rules) : '');
  const clock = live ? option('liveSeconds', v2.liveSeconds.map(id => ({ id, label: secondsLabel(id) })), d.liveSeconds, 'Tempo massimo per turno') + `<p class="wizard-hint">Durata reale massima: ${longestOf({ format: 'live', game: d.game, liveSeconds: d.liveSeconds }, rules)}.</p>` : option('asyncHours', v2.asyncHours.map(id => ({ id, label: hoursLabel(id) })), d.asyncHours, 'Tempo massimo per turno') + `<p class="wizard-hint">È tempo reale e riparte a ogni settimana che chiudi: non aspetti mai l’altro. Se scade, la settimana si chiude da sola; due volte di fila e la partita è persa per forfait.</p>${endless ? '<p class="wizard-hint"><b>La scadenza vale anche qui:</b> una proroga di 24 ore a testa per ogni legislatura, da concordare.</p>' : `<p class="wizard-hint"><b>Durata reale massima: ${longestOf({ format: 'async', weeks: d.weeks, asyncHours: d.asyncHours }, rules)}.</b> Di solito finisce molto prima. Una proroga di 24 ore a testa, da concordare.</p>`}`;
  return mode + (d.opponent === 'tournament' && ctx.tournamentFields ? wizardBlock('TORNEO', 'Nome e partecipanti', ctx.tournamentFields) : '') + wizardBlock('FORMATO', 'Quando si gioca', format) + wizardBlock('DURATA', 'Quante settimane di gioco', length) + wizardBlock('TEMPO REALE', 'Quanto tempo al massimo per ogni settimana', clock) + howWon({ game: d.game, format: d.format, weeks: d.weeks }, rules);
}
// who invites: his leader and his party, as the server shows them
function hostCard(host, preview) {
  const logo = logoOf(host);
  return `<section class="mpw-host" style="--party:${esc(host.color ?? '#c4a66a')}">${host.avatar ? `<div class="mpw-host-figure">${avatarFullSvg(avatarForGender(host.avatar, host.gender), { size: 150, label: 'Il leader avversario' })}</div>` : ''}<div class="mpw-host-copy"><span class="section-kicker">${preview.lobby ? 'CERCA UN AVVERSARIO' : 'TI HA INVITATO'}</span><strong>${esc(host.name ?? 'Giocatore riservato')}</strong>${preview.lobby ? '' : `<p>${logo ? `<img src="${esc(logo)}" alt="" width="34" height="34" />` : `<b class="mpw-mark">${esc(host.abbr ?? '?')}</b>`}<span>${esc(host.party ?? '—')}</span></p>`}${host.leader ? `<small>Il leader dell’host: ${esc(host.leader)}</small>` : ''}<small>${preview.inherits ? 'Nella Corsa a Palazzo Chigi giocate con lo stesso partito: tu scegli il tuo politico.' : 'Tu scegli il tuo partito e il tuo politico: partite alla pari.'}</small></div></section>`;
}
function leaderStep(d, ctx) {
  const corsaGuest = inheritsParty(d, ctx.preview);
  return `<section class="summary-section wizard-profile"><div class="summary-section-heading"><div><span>CHI SEI</span><strong>Il tuo politico</strong></div></div><div class="wizard-form-grid">
    <label>Nome<input name="firstName" value="${esc(d.firstName)}" autocomplete="off" maxlength="40" placeholder="Il tuo nome" /></label>
    <label>Cognome<input name="lastName" value="${esc(d.lastName)}" autocomplete="off" maxlength="50" placeholder="Il tuo cognome" /></label>
    <label>Genere<select name="gender"><option value="uomo"${d.gender === 'uomo' ? ' selected' : ''}>Uomo</option><option value="donna"${d.gender === 'donna' ? ' selected' : ''}>Donna</option></select></label>
  </div><small class="wizard-hint">È il leader che l’avversario vedrà in questa partita. Le tue carriere non cambiano.</small></section>${avatarEditor(d, ctx.photo ?? null)}${corsaGuest ? '' : wizardBlock('STILE', 'Il profilo del leader', option('profile', ctx.rules.profiles, d.profile, 'Profilo del leader'))}`;
}
function partyStep(d, ctx) {
  const { rules } = ctx;
  const modes = renderPartyModes(d, [['existing', 'Un partito reale', 'Cerca fra i partiti e i movimenti registrati.'], ['new', 'Crea un partito', 'Nome, colori, logo e programma li decidi tu.']]);
  const hint = 'Da tre a quattro temi: guidano la campagna e le trattative della partita.';
  const chosen = d.partyMode === 'existing' && d.partyId ? choiceOf(d.partyId, rules) : null;
  const picker = archive.state === 'ready' ? renderPartyPicker(archive.parties, d, { logoFor: archive.logoFor, partyLeaderships: archive.leaderships, politicalFigures: archive.figures, note: 'Scegliere un partito reale non dà vantaggi: nella partita tutti partono con gli stessi mezzi. Il leader è quello che hai creato tu.' })
    : archive.state === 'error' ? '<div class="wizard-data-alert" role="alert"><span>Non riesco a caricare l’elenco dei partiti. Puoi riprovare oppure crearne uno tuo.</span><button type="button" class="secondary-button" data-mpw-retry>Riprova</button></div>'
      : '<div class="mpw-loading" aria-busy="true"><div class="mp-sk-row"></div><div class="mp-sk-row"></div><div class="mp-sk-row"></div><span class="visually-hidden">Carico i partiti…</span></div>';
  const body = d.partyMode === 'new'
    ? renderNewPartyFields(d, { upload: 'lo vede chi gioca con te in privato; con gli sconosciuti compare quello con forme e simboli', areas: areasOf(rules), limits: LIMITS, hint, note: 'Il partito esiste solo in questa partita: non entra nelle tue carriere e non è presentato come un’organizzazione reale.' })
    : `${chosen ? `<div class="mpw-chosen" style="--party:${esc(chosen.color)}" role="status">${chosen.logo ? `<img src="${esc(chosen.logo)}" alt="" />` : `<b class="mpw-mark">${esc(chosen.abbr)}</b>`}<span><small>HAI SCELTO</small><strong>${esc(chosen.name)}</strong></span><a class="text-link" href="#mpw-programma" data-mpw-jump>Vai al programma ↓</a></div>` : ''}${picker}<div id="mpw-programma" tabindex="-1">${renderProgramFields(d, { areas: areasOf(rules), hint })}</div>`;
  const staff = `<div class="difficulty-grid mpw-grid" role="group" aria-label="Collaboratori">${rules.staff.map(item => `<label class="difficulty-card${d.staff.includes(item.id) ? ' selected' : ''}"><input type="checkbox" name="mp_staff" value="${esc(item.id)}"${d.staff.includes(item.id) ? ' checked' : ''} /><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></label>`).join('')}</div>`;
  return modes + body + wizardBlock('SQUADRA', `I tuoi primi collaboratori: ${d.staff.length} di ${rules.staffFree}`, staff);
}
function partySummary(d, ctx) {
  const { rules, preview } = ctx;
  if (inheritsParty(d, preview)) { const h = preview.host ?? {}; return { name: h.party ?? '—', abbr: h.abbr, color: h.color, logo: logoOf(h), note: 'Il partito di chi ti ha invitato: nella Corsa a Palazzo Chigi è lo stesso per entrambi.' }; }
  if (d.partyMode === 'existing') { const c = choiceOf(d.partyId, rules); return c ? { ...c, note: c.position ? `Partito reale · ${c.position}` : 'Partito reale' } : { name: 'Partito da scegliere', abbr: '?', color: '#c4a66a', logo: null, note: '' }; }
  return { name: d.partyName.trim() || 'Nome da inserire', abbr: (d.partyAbbreviation || '—').toUpperCase(), color: d.partyColor, logo: wizardLogoPreview(d), note: `${d.partyOrientation} · ${d.partyPosition}`, description: d.partyDescription.trim() };
}
function summaryStep(d, ctx) {
  const { rules, preview } = ctx, steps = stepsOf(d, preview), at = id => { const i = steps.findIndex(item => item[3] === id); return i < 0 ? null : i; };
  const party = partySummary(d, ctx), guest = inheritsParty(d, preview);
  const config = d.opponent === 'join' ? preview?.config : { ...configOf(d), ranked: (d.opponent === 'queue' || d.opponent === 'open') && !isEndless(configOf(d)) };
  const rival = { ai: `Computer, livello ${rules.aiLevels.find(item => item.id === d.aiLevel)?.label.toLowerCase() ?? ''}`, queue: 'Lo troviamo noi fra chi cerca le stesse regole', human: 'Chi riceve il tuo codice', open: 'Il primo che accetta', friend: d.friend ?? 'Un amico', join: preview?.host?.name ?? 'Chi ti ha invitato', tournament: 'Gli iscritti al torneo', tjoin: 'Gli iscritti al torneo' }[d.opponent];
  const hero = `<section class="mpw-card" style="--party:${esc(party.color ?? '#c4a66a')}"><div class="mpw-card-figure" data-mpw-figure>${avatarFullSvg(avatarForGender(d.avatar, d.gender), { size: 240, label: 'Il tuo politico' })}</div><div class="mpw-card-copy"><span class="section-kicker">IL TUO POLITICO</span><strong>${esc([d.firstName, d.lastName].map(x => x.trim()).filter(Boolean).join(' ') || 'Nome da inserire')}</strong><p class="mpw-card-party">${party.logo ? `<img src="${esc(party.logo)}" alt="" />` : `<b class="mpw-mark">${esc(party.abbr ?? '?')}</b>`}<span><b>${esc(party.name)}</b><small>${esc(party.note)}</small></span></p>${party.description ? `<p class="mpw-card-line">${esc(party.description)}</p>` : ''}<div class="mpw-card-edit"><button type="button" class="secondary-button" data-mp-step="${at('leader')}">Modifica il politico</button>${at('party') === null ? '' : `<button type="button" class="secondary-button" data-mp-step="${at('party')}">Modifica il partito</button>`}</div></div></section>`;
  const program = guest ? '' : section('PROGRAMMA', d.partyProgram.map(id => rules.themes[id]).filter(Boolean).join(', ') || 'Priorità da scegliere', facts([...POSITIONS.map(([key, label]) => [label, `${d.policyPositions[key]} su 5`]), ['Profilo del leader', rules.profiles.find(item => item.id === d.profile)?.label], ['Collaboratori', d.staff.map(id => rules.staff.find(item => item.id === id)?.label).filter(Boolean).join(', ') || 'nessuno']]), at('party'));
  const terms = config ? section('LA PARTITA', isEndless(config) ? 'Senza settimana finale' : goalOf(config, rules)?.label ?? '', facts([['Avversario', rival], ...termsOf(config, rules)]), d.opponent === 'join' ? null : at('rules')) : section('LA PARTITA', 'Le regole del torneo', '<small>Le ha scelte chi ha creato il torneo: le trovi nella sua scheda.</small>');
  return `<div class="summary-sheet mpw-summary">${hero}${terms}${program}<div class="summary-disclaimer">${d.opponent === 'ai' ? 'La partita comincia subito e si salva sul server, separata dalle tue carriere.' : 'La partita comincia quando entrambi confermate le regole. Si salva sul server, separata dalle tue carriere.'}</div></div>`;
}

// ---------- the whole screen ----------
const INTRO = {
  opponent: 'Una persona vera oppure l’allenamento: puoi cambiare idea finché non confermi.',
  leader: 'Lo stesso editor della carriera: nome, volto, abiti e accessori.',
  party: 'Un partito reale o uno tuo, con programma e posizioni.',
  summary: 'Ecco la partita come la vedrà anche il tuo avversario.'
};
const ACTION = { ai: 'Comincia l’allenamento', queue: 'Cerca un avversario', human: 'Crea la partita', open: 'Pubblica la partita', friend: 'Invia la sfida', join: 'Entra nella partita', tournament: 'Crea il torneo', tjoin: 'Iscriviti al torneo' };
const arrow = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const back = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h10"/></svg>';
export function wizardView(ctx) {
  const { d, rules, preview, busy, error } = ctx; settle(d);
  const steps = stepsOf(d, preview), at = stepIndex(d, preview), view = steps[at][3], last = at === steps.length - 1;
  const corsa = (d.opponent === 'join' ? preview?.config?.game : d.game) === 'corsa';
  const errors = [...d.errors, ...(error ? [error] : [])];
  const body = (errors.length ? `<div class="wizard-errors" role="alert">${errors.map(text => `<span>${esc(text)}</span>`).join('')}</div>` : '') + (view === 'opponent' ? opponentStep : view === 'rules' ? rulesStep : view === 'leader' ? leaderStep : view === 'party' ? partyStep : summaryStep)(d, ctx);
  return wizardShell({
    step: at + 1, steps, label: joining(d) ? 'PARTITA SU INVITO' : d.opponent === 'tournament' ? 'NUOVO TORNEO' : 'NUOVA PARTITA', headline: corsa ? 'La corsa<br/>al Governo.' : 'Due partiti,<br/>un traguardo.', kind: `is-multiplayer ${corsa ? 'is-corsa' : 'is-partito'}`,
    about: corsa ? 'Stesso partito, due carriere: vince chi forma il Governo e ottiene la fiducia.' : 'Le stesse elezioni per tutti e due: vince chi porta più seggi in Parlamento.',
    chipsLabel: 'Passaggi della nuova partita', closeLabel: 'Annulla la nuova partita', cancel: 'data-mpw-cancel', foot: 'La partita è separata dalle tue carriere.',
    title: steps[at][1], intro: view === 'rules' ? (d.opponent === 'join' ? 'Leggile prima di entrare: sono le stesse per entrambi.' : 'Formato, durata e scadenza valgono per entrambi.') : view === 'party' && d.opponent === 'join' ? 'Un partito reale o uno tuo, diverso da quello di chi ti ha invitato.' : INTRO[view], body,
    footer: `${at > 0 ? `<button type="button" class="secondary-button wizard-back" data-mp-step="${at - 1}">${back} Indietro</button>` : ''}<button type="button" class="wizard-cancel" data-mpw-cancel>Annulla</button><span class="wizard-footer-note">${last ? '' : 'Puoi tornare indietro e modificare ogni scelta.'}</span>${last ? `<button type="button" class="primary-button" data-mp-create${busy ? ' disabled aria-busy="true"' : ''}>${busy ? 'Un momento…' : ACTION[d.opponent]} ${arrow}</button>` : `<button type="button" class="primary-button" data-mpw-next>Continua ${arrow}</button>`}`
  });
}

// ---------- what goes to the server ----------
export function configOf(d) {
  settle(d);
  return { game: d.game, format: d.format, weeks: d.weeks, asyncHours: d.asyncHours, liveSeconds: d.liveSeconds, timeout: d.timeout, turnHours: d.turnHours, ...(d.opponent === 'ai' ? { aiLevel: d.aiLevel } : {}) };
}
// The player as the server wants him. Joining the race to Palazzo Chigi the party is the host's (his public identity is replayed, the server overwrites the setup with the host's anyway): only the leader is the
// joiner's own. A first-version match one is invited to keeps exactly three priorities and no positions.
export function playerOf(d, { preview = null, rules }) {
  const leader = { firstName: d.firstName.trim(), lastName: d.lastName.trim(), gender: d.gender, avatar: avatarForGender(d.avatar, d.gender) };
  const second = d.opponent !== 'join' || !preview || preview.config?.v === 2;
  if (inheritsParty(d, preview) && preview.host) {
    const h = preview.host;
    const party = h.ref?.catalogId ? { name: h.party, abbr: h.abbr, color: h.color, catalogId: h.ref.catalogId } : h.ref?.baselineId ? { baselineId: h.ref.baselineId } : { name: h.party, abbr: h.abbr, color: h.color, ...(h.logo ? { logo: h.logo } : {}) };
    return { party, leader, profile: d.profile, priorities: ['economia', 'lavoro', 'sanita'], staff: d.staff, lean: 0, positions: d.policyPositions };
  }
  const chosen = d.partyMode === 'existing' ? choiceOf(d.partyId, rules) : null;
  const party = chosen ? (chosen.baselineId ? { baselineId: chosen.baselineId } : { name: chosen.name, abbr: chosen.abbr, color: chosen.color, catalogId: chosen.record.id })
    : { name: d.partyName.trim(), abbr: d.partyAbbreviation.trim().toUpperCase(), color: d.partyColor, logo: { shape: d.partyLogoShape, symbol: d.partyLogoSymbol, secondary: d.partyLogoSecondaryColor, ...(d.partyLogoMode === 'upload' && d.partyLogoImage ? { image: d.partyLogoImage } : {}) }, ...(second ? { description: d.partyDescription.trim(), orientation: d.partyOrientation } : {}) };
  return { party, leader, profile: d.profile, priorities: d.partyProgram.slice(0, second ? 4 : 3), staff: d.staff, lean: chosen ? POSITION_LEAN[chosen.position] ?? 0 : POSITION_LEAN[d.partyPosition] ?? 0, ...(second ? { positions: { ...d.policyPositions } } : {}) };
}
// the checks of one step, with the words of the career; the server checks everything again
function problemsOf(d, view, ctx) {
  const { rules, preview } = ctx, out = [];
  if (view === 'opponent' && d.opponent === 'friend' && !d.friend) out.push('Scegli l’amico da sfidare.');
  if (view === 'leader' && !d.firstName.trim()) out.push('Inserisci il nome del tuo politico.');
  if (view === 'leader' && !d.lastName.trim()) out.push('Inserisci il cognome del tuo politico.');
  if (view === 'party') {
    if (d.partyMode === 'new' && !inheritsParty(d, preview) && d.partyLogoMode === 'upload' && !d.partyLogoPreview) out.push('Carica il file del logo oppure crealo con forme e simboli.');
    const chosen = d.partyMode === 'existing' ? choiceOf(d.partyId, rules) : null;
    if (d.partyMode === 'existing' && !chosen) out.push('Scegli un partito dall’elenco, oppure creane uno tuo.');
    if (d.partyMode === 'new') {
      const name = d.partyName.trim(), abbr = d.partyAbbreviation.trim();
      if (name.length < 3) out.push('Inserisci il nome del partito: almeno tre caratteri.');
      if (!/^[A-Za-z0-9+]{2,8}$/.test(abbr)) out.push('Inserisci l’abbreviazione del partito: da due a otto lettere o numeri.');
      const clash = rules.v2.baseline.find(item => foldName(item.name) === foldName(name) || foldName(item.abbr) === foldName(abbr));
      if (clash && name && abbr) out.push('Nome o abbreviazione del partito sono già di una forza del quadro politico: cambiali, così nessuno li confonde.');
    }
    const host = d.opponent === 'join' ? preview?.host : null, mine = chosen?.name ?? d.partyName;
    if (host && foldName(mine) && foldName(mine) === foldName(host.party)) out.push('Questo partito lo usa già chi ti ha invitato: scegline un altro.');
    if (d.partyProgram.length < 3 || d.partyProgram.length > 4) out.push('Scegli da tre a quattro priorità del programma.');
  }
  return out;
}

// ---------- the controls ----------
// Reads the fields on the screen into the draft (the same names of the career wizard, app.js syncWizardDraft)
function sync(d, root) {
  const fields = [...root.querySelectorAll('.career-wizard [name]')];
  if (fields.some(field => field.name === 'partyProgram')) d.partyProgram = fields.filter(field => field.name === 'partyProgram' && field.checked).map(field => field.value);
  if (fields.some(field => field.name === 'mp_staff')) d.staff = fields.filter(field => field.name === 'mp_staff' && field.checked).map(field => field.value);
  for (const field of fields) {
    if (field.name === 'partyProgram' || field.name === 'mp_staff' || field.type === 'file' || (field.type === 'radio' && !field.checked)) continue;
    if (field.name.startsWith('policy_')) d.policyPositions[field.name.slice(7)] = Number(field.value);
    else if (field.name.startsWith('mp_')) { const key = field.name.slice(3); d[key] = ['weeks', 'asyncHours', 'liveSeconds', 'waitSeconds', 'searchDays'].includes(key) ? Number(field.value) : field.value; }
    else if (field.name in d || /^party(Query|Filter|Kind|Status)$/.test(field.name)) d[field.name] = field.value;
  }
  d.avatar = avatarForGender(d.avatar, d.gender);
}
// `ctx.draw({ top })` draws the page again; without `top` the wizard stays where it was scrolled.
export async function handleClick(event, ctx) {
  const { d, root, draw } = ctx, hit = selector => event.target.closest(selector);
  if (!hit('.career-wizard')) return false;
  if (logo) { const done = logo.logoClick(event, root, d); if (done) { if (done === 'draw') draw(); return true; } }
  if (hit('[data-mpw-cancel]')) { ctx.cancel(); return true; }
  const steps = stepsOf(d, ctx.preview), at = stepIndex(d, ctx.preview);
  if (hit('[data-mpw-next]')) { sync(d, root); d.errors = problemsOf(d, steps[at][3], ctx); if (!d.errors.length) { d.step = at + 1; if (steps[d.step]?.[3] === 'party') loadParties().then(() => draw()); } draw({ top: true }); if (d.errors.length) reveal(d, root); return true; }
  const go = hit('[data-mp-step]'); if (go) { sync(d, root); d.errors = []; ctx.clearError?.(); d.step = Number(go.dataset.mpStep); if (stepsOf(d, ctx.preview)[d.step]?.[3] === 'party') loadParties().then(() => draw()); draw({ top: true }); return true; }
  if (hit('[data-mp-create]')) {
    // every step is checked again: a rematch opens on the summary, and a field may have been emptied on the way back
    for (const [i, item] of steps.entries()) { const problems = problemsOf(d, item[3], ctx); if (problems.length) { d.step = i; d.errors = problems; draw({ top: true }); reveal(d, root); return true; } }
    d.errors = []; await ctx.create(); return true;
  }
  if (hit('[data-mpw-retry]')) { archive.state = 'idle'; draw(); await loadParties(); draw(); return true; }
  if (hit('[data-mpw-jump]')) { event.preventDefault(); const box = root.querySelector('#mpw-programma'); box?.scrollIntoView({ block: 'start', behavior: 'smooth' }); box?.focus({ preventScroll: true }); return true; }
  const mode = hit('[data-party-mode]'); if (mode) { sync(d, root); d.partyMode = mode.dataset.partyMode; d.errors = []; draw(); return true; }
  const party = hit('[data-party-id]'); if (party) { sync(d, root); d.partyId = party.dataset.partyId; d.errors = []; draw(); return true; }
  const orient = hit('[data-party-orient]'); if (orient) { sync(d, root); togglePartyOrientation(d, orient.dataset.partyOrient); draw(); return true; }
  const criterion = hit('[data-party-criterion]'); if (criterion) { sync(d, root); removePartyCriterion(d, criterion.dataset.partyCriterion, criterion.dataset.value); draw(); return true; }
  if (hit('[data-wizard-show-parties]')) { sync(d, root); d.partyListLimit = (Number(d.partyListLimit) || 12) + 12; draw(); return true; }
  const swatch = hit('[data-logo-secondary]'); if (swatch) { sync(d, root); d.partyLogoSecondaryColor = swatch.dataset.logoSecondary; draw(); return true; }
  const photo = hit('[data-avatar-photo], [data-avatar-photo-remove]'); if (photo) { sync(d, root); await ctx.editPhoto(photo.matches('[data-avatar-photo-remove]')); draw(); return true; }
  if (hit('[data-avatar-random]')) { sync(d, root); d.avatar = randomAvatar(Math.random, { gender: d.gender }); draw(); return true; }
  if (hit('[data-avatar-shape-reset]')) { sync(d, root); const { shape, ...rest } = d.avatar; d.avatar = normalizeAvatar(rest); draw(); return true; }
  const shop = hit('[data-shop-open]'); if (shop) { sync(d, root); globalThis.__politicandoShop?.(shop.dataset.shopOpen, { product: shop.dataset.shopProduct ?? null }); return true; }
  const choice = hit('[data-avatar-field]'); if (choice) { sync(d, root); d.avatar = avatarForGender({ ...d.avatar, [choice.dataset.avatarField]: choice.dataset.avatarValue }, d.gender); draw(); return true; }
  return false;
}
// brings the message into view and marks the field it speaks of, as the career does
function reveal(d, root) {
  const names = [[/nome del tuo politico/i, 'firstName'], [/cognome/i, 'lastName'], [/nome del partito/i, 'partyName'], [/abbreviazione/i, 'partyAbbreviation']];
  let first = null;
  for (const text of d.errors) { const name = names.find(([pattern]) => pattern.test(text))?.[1]; const field = name && root.querySelector(`.career-wizard [name="${name}"]`); if (field) { field.setAttribute('aria-invalid', 'true'); first ??= field; } }
  first?.focus({ preventScroll: true });
}
// the logo from a file: its editor arrives when it is asked for (ui/mp-logo.js)
let logo = null;
const logoTools = async () => (logo ??= await import('./mp-logo.js?v=20261225-6'));
export const paintLogo = (root, d) => { if (logo && d?.partyMode === 'new' && d.partyLogoMode === 'upload') logo.paintLogo(root, d); };
export const logoPointer = (event, root, d) => logo?.logoPointer(event, root, d);
export const closeLogo = () => logo?.closeLogo();
export const sendLogo = async d => { if (d.partyMode === 'new' && d.partyLogoMode === 'upload' && logo) await logo.sendLogo(d); };
let searchTimer = null;
export function handleInput(event, ctx) {
  const { d, root, draw } = ctx, field = event.target;
  if (!field.closest?.('.career-wizard')) return false;
  if (field.matches('[data-avatar-shape]')) {
    const key = field.dataset.avatarShape, value = Number(field.value);
    d.avatar = normalizeAvatar({ ...d.avatar, shape: { ...(d.avatar.shape ?? {}), [key]: value } });
    const out = root.querySelector(`[data-avatar-shape-out="${key}"]`); if (out) out.textContent = `${value > 0 ? '+' : ''}${value}`;
    const preview = root.querySelector('[data-avatar-preview]'); if (preview) preview.innerHTML = avatarFullSvg(d.avatar, { size: 300, label: 'Anteprima dell’avatar' });
    const reset = root.querySelector('[data-avatar-shape-reset]'); if (reset) reset.disabled = !d.avatar.shape;
    if (event.type === 'change') draw();
    return true;
  }
  if (field.matches('[data-wizard-logo-upload]')) { const file = field.files?.[0]; if (file) { d.errors = []; logoTools().then(tools => tools.openLogo(file, d)).then(() => draw()); } return true; }
  if (logo?.logoInput(event, root, d)) return true;
  if (!field.name || field.type === 'file') return false;
  if (field.name === 'mp_tname') { ctx.setTournamentName?.(field.value); return true; }
  // a fifth priority and a third collaborator are refused where they are ticked
  const limit = field.name === 'partyProgram' ? 4 : field.name === 'mp_staff' ? ctx.rules.staffFree : 0;
  if (limit && field.checked && root.querySelectorAll(`.career-wizard [name="${field.name}"]:checked`).length > limit) { field.checked = false; field.closest('label')?.classList.add('is-refused'); setTimeout(() => field.closest('label')?.classList.remove('is-refused'), 400); return true; }
  sync(d, root);
  if (field.closest('.policy-slider')) { const out = field.closest('.policy-slider').querySelector('output'); if (out) out.textContent = field.value; return true; }
  if (field.type === 'color') { const hex = field.closest('.color-input-wrap')?.querySelector('span'); if (hex) hex.textContent = field.value; }
  if (/^partyLogo|^partyColor|^partyAbbreviation/.test(field.name)) { const box = root.querySelector('[data-wizard-logo-preview]'), src = wizardLogoPreview(d); if (box) box.innerHTML = src ? `<img src="${esc(src)}" alt="Anteprima del logo" />` : ''; }
  if (field.matches('[data-wizard-party-search]')) { d.partyListLimit = 12; clearTimeout(searchTimer); searchTimer = setTimeout(() => draw(), 140); return true; }
  if (event.type === 'change' && (field.type === 'radio' || field.tagName === 'SELECT' || field.name === 'mp_staff')) { if (field.matches('[data-wizard-party-facet], [data-wizard-party-filter]')) d.partyListLimit = 12; d.errors = []; draw(); }
  return true;
}
// A rematch against the computer starts from the match just played: same rules, same politician, same party; it opens on the summary.
export async function draftFromMatch(m, rules) {
  const me = m.game.me, c = m.config, d = makeDraft({ opponent: 'ai', game: c.game ?? 'partito' });
  Object.assign(d, { weeks: c.weeks, asyncHours: c.asyncHours ?? d.asyncHours, aiLevel: c.aiLevel ?? 'medio', firstName: me.leader?.firstName ?? '', lastName: me.leader?.lastName ?? '', gender: me.leader?.gender ?? 'donna', avatar: me.leader?.avatar ? normalizeAvatar(me.leader.avatar) : d.avatar, profile: me.profile, partyProgram: [...(me.priorities ?? [])].slice(0, 4), policyPositions: { ...d.policyPositions, ...(me.positions ?? {}) } });
  await loadParties();
  const record = archive.parties.find(item => { const x = choiceOf(item.id, rules); return x && foldName(x.name) === foldName(me.name); });
  if (record) Object.assign(d, { partyMode: 'existing', partyId: record.id });
  else Object.assign(d, { partyMode: 'new', partyName: me.name ?? '', partyAbbreviation: me.abbr ?? '', partyColor: me.color ?? d.partyColor, partyDescription: me.description ?? '', partyOrientation: me.orientation ?? d.partyOrientation, partyPosition: Object.entries(POSITION_LEAN).sort((a, b) => Math.abs(a[1] - (me.lean ?? 0)) - Math.abs(b[1] - (me.lean ?? 0)))[0][0], ...(me.logo?.image ? { partyLogoMode: 'upload', partyLogoImage: me.logo.image, partyLogoPreview: logoOf(me) } : {}), ...(me.logo ? { partyLogoShape: me.logo.shape, partyLogoSymbol: me.logo.symbol, partyLogoSecondaryColor: me.logo.secondary } : {}) });
  d.step = stepsOf(d).length - 1;
  return d;
}
