// The radical change as a multi-week play («Rivoluzione»): a non-violent, institutional MOVEMENT that the player founds and carries through eight stages, week after week.
// Every number here is a game rule (simulation): nothing describes a real party, person or event. Each stage has requirements, costs, risks, actions the player chooses and a progress bar; every
// action changes the meters of the movement (which the weekly close, the polls, the paper and the territories read), and nothing is guaranteed: the end is computed from the meters, with a measured luck.
export const MOVEMENT_RULES = Object.freeze({
  startCapital: 4, startPressure: 45, startFunds: 0,   // to found the movement: capital, minimum pressure in the country
  maxActionsPerWeek: 2, actionCooldown: 2,             // an action cannot be repeated before this many weeks
  decisionWeeks: 2,                                    // a decision left unanswered resolves by itself (the worst option) after this wait
  collapseWeeks: 5, collapseBelow: 14, splitBelow: 28, progressScale: 0.7,                 // support or cohesion under this for this many weeks dissolves the movement
  maxWeeks: 120,                                       // a movement that drags on this long fades
  failCooldownWeeks: 52
});

export const METERS = Object.freeze({
  support: 'Sostegno popolare', organisation: 'Organizzazione', territory: 'Radicamento territoriale', alliances: 'Alleanze', institutions: 'Apertura delle istituzioni', cohesion: 'Coesione interna', heat: 'Tensione e rischio di degenerazione'
});

// The manifestos: what the movement stands for. Each starts the meters differently and leans toward a different end.
export const MANIFESTOS = Object.freeze({
  costituente: { label: 'Assemblea costituente', detail: 'Riscrivere le regole del gioco: la via più ambiziosa, che divide molto e può portare più lontano.', start: { support: 22, organisation: 8, territory: 6, alliances: 4, institutions: 4, cohesion: 42, heat: 14 }, lean: 'transizione-costituzionale' },
  riforma: { label: 'Riforma delle istituzioni', detail: 'Cambiare le regole dall’interno: meno slancio, più dialogo con Parlamento e Governo.', start: { support: 20, organisation: 12, territory: 8, alliances: 10, institutions: 14, cohesion: 48, heat: 6 }, lean: 'riforma-concordata' },
  democrazia: { label: 'Democrazia diretta', detail: 'Più referendum, iniziativa popolare e partecipazione: forte fra i giovani, difficile da organizzare.', start: { support: 24, organisation: 4, territory: 10, alliances: 6, institutions: 6, cohesion: 38, heat: 8 }, lean: 'riforma-concordata' },
  giustizia: { label: 'Giustizia sociale e lavoro', detail: 'Sindacati, associazioni e territori in piazza: sostegno solido, istituzioni più fredde.', start: { support: 28, organisation: 10, territory: 12, alliances: 12, institutions: 2, cohesion: 44, heat: 10 }, lean: 'transizione-costituzionale' }
});

// The eight stages. `focus` is the meter that moves the progress most; `need` are the requirements to ENTER the stage (meters at least); `weeks` the expected length without the player's actions.
// An action: cost (capital, funds), effects on the meters (and `progress` of the stage), a risk (probability of a setback that week), and why it matters.
const action = (id, label, detail, cost, effects, risk = 0.1) => Object.freeze({ id, label, detail, cost: Object.freeze(cost), effects: Object.freeze(effects), risk });
export const STAGES = Object.freeze([
  { id: 'fondazione', label: 'Fondazione e manifesto', focus: 'cohesion', need: {}, detail: 'Dai un nome al movimento, scrivi il manifesto e scegli chi lo guida.', actions: [
    action('manifesto-pubblico', 'Presentare il manifesto in pubblico', 'Un testo chiaro e una conferenza: il movimento esiste e ha un volto.', { capital: 1, funds: 150 }, { support: 5, cohesion: 3, heat: 2, progress: 22 }, 0.12),
    action('comitato-fondatori', 'Riunire il comitato dei fondatori', 'Poche persone fidate: la squadra nasce coesa ma stretta.', { capital: 1, funds: 0 }, { organisation: 4, cohesion: 6, progress: 24 }, 0.06),
    action('carta-dei-valori', 'Scrivere la carta dei valori con un’assemblea aperta', 'Più lenta, più condivisa: costa tempo e rende il movimento meno fragile.', { capital: 0, funds: 100 }, { cohesion: 5, support: 2, organisation: 2, progress: 16 }, 0.04)] },
  { id: 'organizzazione', label: 'Organizzazione e leadership', focus: 'organisation', need: { cohesion: 30 }, detail: 'Struttura, regole, finanziamento e responsabili: senza organizzazione la piazza non dura.', actions: [
    action('coordinamento', 'Nominare il coordinamento nazionale', 'Ruoli chiari e responsabilità: guadagni organizzazione, qualcuno si sente escluso.', { capital: 1, funds: 200 }, { organisation: 7, cohesion: -2, progress: 22 }, 0.1),
    action('regole-interne', 'Approvare le regole interne e il codice di condotta', 'Meno improvvisazione: la coesione regge anche sotto pressione.', { capital: 0, funds: 80 }, { cohesion: 6, heat: -3, progress: 16 }, 0.03),
    action('finanziamento-popolare', 'Lanciare il finanziamento popolare', 'Piccole donazioni e trasparenza: costa fatica, dà indipendenza e credibilità.', { capital: 0, funds: 120 }, { organisation: 4, support: 3, progress: 18 }, 0.08)] },
  { id: 'diffusione', label: 'Diffusione e radicamento territoriale', focus: 'territory', need: { organisation: 22 }, detail: 'Dalla capitale ai territori: circoli, referenti locali, presenza dove si vota davvero.', actions: [
    action('assemblee-territoriali', 'Tenere assemblee nei territori', 'Il movimento incontra le persone: radicamento e fiducia crescono, a costo di tempo.', { capital: 1, funds: 250 }, { territory: 8, support: 3, progress: 22 }, 0.1),
    action('referenti-locali', 'Formare i referenti locali', 'Persone del posto che portano avanti il lavoro quando la capitale non c’è.', { capital: 0, funds: 180 }, { territory: 6, organisation: 3, progress: 18 }, 0.07),
    action('campagna-digitale', 'Campagna digitale e passaparola', 'Ampia e veloce, ma meno radicata: il sostegno sale più del radicamento.', { capital: 0, funds: 100 }, { support: 6, territory: 2, heat: 2, progress: 16 }, 0.14)] },
  { id: 'alleanze', label: 'Alleanze politiche e civili', focus: 'alliances', need: { territory: 22 }, detail: 'Sindacati, associazioni, intellettuali, partiti vicini: nessun movimento vince da solo.', actions: [
    action('sindacati-associazioni', 'Aprire il tavolo con sindacati e associazioni', 'Porta braccia e credibilità sociale; chiede in cambio che il manifesto si sposti.', { capital: 1, funds: 120 }, { alliances: 8, support: 3, cohesion: -2, progress: 22 }, 0.1),
    action('partiti-vicini', 'Cercare l’appoggio di forze politiche vicine', 'Apre le porte del Parlamento, ma c’è chi ti accusa di compromesso.', { capital: 2, funds: 0 }, { alliances: 6, institutions: 6, cohesion: -4, progress: 20 }, 0.15),
    action('giuristi-intellettuali', 'Coinvolgere giuristi e intellettuali', 'Danno forma costituzionale alle richieste e diminuiscono il rischio di degenerazione.', { capital: 1, funds: 80 }, { alliances: 4, institutions: 4, heat: -3, progress: 18 }, 0.05)] },
  { id: 'mobilitazione', label: 'Mobilitazione non violenta', focus: 'support', need: { alliances: 16, support: 28 }, detail: 'Cortei, scioperi civici, presidi: la forza del movimento si misura in piazza, senza violenza.', actions: [
    action('manifestazione-nazionale', 'Manifestazione nazionale', 'La prova di forza: sostegno e visibilità, ma più tensione e più rischi per l’ordine pubblico.', { capital: 2, funds: 400 }, { support: 8, heat: 5, institutions: -2, progress: 26 }, 0.2),
    action('sciopero-civico', 'Sciopero civico e disobbedienza pacifica', 'Colpisce il Paese ma tiene il fronte unito; può costare consenso a chi ne subisce i disagi.', { capital: 2, funds: 200 }, { support: 4, alliances: 3, heat: 4, progress: 22 }, 0.18),
    action('presidi-fiaccolate', 'Presidi e fiaccolate nelle città', 'Meno clamore, più continuità: abbassa la tensione e consolida il radicamento.', { capital: 0, funds: 150 }, { territory: 3, support: 3, heat: -2, progress: 16 }, 0.06)] },
  { id: 'istituzioni', label: 'Petizioni, assemblee e iniziative istituzionali', focus: 'institutions', need: { support: 34, organisation: 28 }, detail: 'Dalla piazza alle sedi formali: petizioni, iniziativa popolare, audizioni, rapporti con maggioranza e opposizioni.', actions: [
    action('petizione-nazionale', 'Petizione nazionale con raccolta firme', 'Firme verificabili: costringono le istituzioni ad ascoltare.', { capital: 1, funds: 300 }, { institutions: 7, support: 3, progress: 24 }, 0.08),
    action('iniziativa-popolare', 'Presentare una proposta di legge di iniziativa popolare', 'Porta il testo in Parlamento: serve organizzazione, e dà un terreno di trattativa.', { capital: 2, funds: 250 }, { institutions: 8, organisation: -2, progress: 26 }, 0.12),
    action('audizioni-opposizioni', 'Audizioni e incontri con maggioranza e opposizioni', 'Ascolto reciproco: apre il dialogo, chiede flessibilità e può dividere il movimento.', { capital: 2, funds: 0 }, { institutions: 6, alliances: 3, cohesion: -3, progress: 20 }, 0.14)] },
  { id: 'trattativa', label: 'Trattativa e compromessi', focus: 'institutions', need: { institutions: 28 }, detail: 'Il momento più delicato: ciò che si ottiene, ciò a cui si rinuncia, e chi accetta.', actions: [
    action('tavolo-governo', 'Aprire un tavolo con il Governo', 'Una trattativa vera: porta risultati e rischia di apparire come una resa.', { capital: 2, funds: 0 }, { institutions: 7, cohesion: -3, heat: -3, progress: 26 }, 0.14),
    action('piattaforma-minima', 'Definire una piattaforma minima condivisa', 'Poche richieste non negoziabili: più forza al tavolo e meno spazio di manovra.', { capital: 1, funds: 0 }, { cohesion: 5, institutions: 3, progress: 20 }, 0.06),
    action('rilancio-pubblico', 'Rilanciare in pubblico per alzare il prezzo', 'Pressione sul tavolo, ma se il Paese si stanca il consenso si consuma.', { capital: 1, funds: 150 }, { support: 3, heat: 4, institutions: -3, progress: 14 }, 0.2)] }
]);
export const FINAL_STAGE = 'esito';
export const STAGE_ORDER = Object.freeze([...STAGES.map(item => item.id), FINAL_STAGE]);
export const STAGE_BY_ID = Object.freeze(Object.fromEntries(STAGES.map(item => [item.id, item])));

// Setbacks and openings that arrive by themselves, with a choice. `when` selects the stages and the meters that make them likelier; each option changes the meters.
export const EVENTS = Object.freeze([
  { id: 'scandalo-interno', label: 'Scandalo nel movimento', detail: 'Un dirigente è accusato di aver usato il nome del movimento per interessi personali.', stages: 'all', weight: m => (60 - m.cohesion) / 60, options: [
    { id: 'espellere', label: 'Espellerlo subito', detail: 'Fermezza: il movimento ne esce più credibile ma più piccolo.', effects: { cohesion: -3, support: 2, organisation: -3 } },
    { id: 'indagine', label: 'Aprire un’indagine interna', detail: 'Più lenta: il sospetto resta per qualche settimana.', effects: { cohesion: 2, support: -3, heat: 2 } }] },
  { id: 'provocatori', label: 'Provocatori in piazza', detail: 'Un piccolo gruppo cerca lo scontro durante un presidio e le immagini fanno il giro dei giornali.', stages: ['mobilitazione', 'diffusione', 'istituzioni'], weight: m => m.heat / 60, options: [
    { id: 'dissociarsi', label: 'Dissociarsi pubblicamente e collaborare con le autorità', detail: 'Perdi un po’ di slancio, ma tieni la linea non violenta.', effects: { heat: -6, support: -2, institutions: 3 } },
    { id: 'minimizzare', label: 'Minimizzare e andare avanti', detail: 'Tieni compatti i tuoi, ma l’opinione pubblica si irrigidisce.', effects: { heat: 5, support: -5, cohesion: 2 } }] },
  { id: 'apertura-governo', label: 'Il Governo apre uno spiraglio', detail: 'Un ministro offre un incontro riservato: non è una concessione, ma è un segnale.', stages: ['istituzioni', 'trattativa', 'mobilitazione'], weight: m => (m.support + m.institutions) / 160, options: [
    { id: 'accettare', label: 'Accettare l’incontro', detail: 'Il dialogo si apre; una parte del movimento storce il naso.', effects: { institutions: 8, cohesion: -4, heat: -3 } },
    { id: 'rifiutare', label: 'Rifiutare finché non c’è un impegno scritto', detail: 'Tieni la linea, ma il canale si raffredda.', effects: { institutions: -3, cohesion: 3, support: 2 } }] },
  { id: 'adesione', label: 'Un’associazione aderisce', detail: 'Una rete nazionale di associazioni chiede di entrare nel movimento con le proprie richieste.', stages: ['alleanze', 'diffusione', 'mobilitazione'], weight: m => (m.support + m.territory) / 160, options: [
    { id: 'accogliere', label: 'Accoglierla e integrare le richieste', detail: 'Più forza e più voci, meno coerenza del manifesto.', effects: { alliances: 7, support: 3, cohesion: -4 } },
    { id: 'alleanza-limitata', label: 'Proporre un’alleanza solo su alcuni punti', detail: 'Meno slancio, ma il manifesto resta intatto.', effects: { alliances: 4, cohesion: 1 } }] },
  { id: 'inchiesta-stampa', label: 'Inchiesta della stampa sui finanziamenti', detail: 'Un giornale chiede conto dei conti del movimento.', stages: 'all', weight: m => 0.35 + m.heat / 200, options: [
    { id: 'trasparenza', label: 'Pubblicare tutti i conti', detail: 'Costa imbarazzo oggi, dà credibilità domani.', effects: { support: 1, organisation: 2, heat: -2 }, funds: -100 },
    { id: 'silenzio', label: 'Non rispondere', detail: 'Il sospetto cresce e i giornali non dimenticano.', effects: { support: -5, heat: 3 } }] },
  { id: 'divisione-corrente', label: 'Una corrente chiede più radicalità', detail: 'Un’ala del movimento vuole alzare lo scontro e minaccia di staccarsi.', stages: 'all', weight: m => (50 - m.cohesion) / 50 + m.heat / 150, options: [
    { id: 'mediare', label: 'Mediare e concedere un ruolo alla corrente', detail: 'Il movimento resta unito, ma più esposto.', effects: { cohesion: 3, heat: 4, organisation: -2 } },
    { id: 'tenere-la-linea', label: 'Tenere la linea non violenta', detail: 'Rischi una scissione, ma il metodo non cambia.', effects: { cohesion: -7, heat: -4, support: 1 } }] }
]);

// The last stage is never watched: the reckoning opens with this decision. It can move the end (`compromise`, `vote`) but does not decide it: the meters still do. Left unanswered, the movement waits (last option).
export const FINAL_EVENT = Object.freeze({ id: 'resa-dei-conti', label: 'La resa dei conti', detail: 'Le Camere sono riunite, la piazza è piena, il Governo aspetta una tua parola. Come porti a termine il movimento?', options: [
  { id: 'accordo', label: 'Firmare un accordo con il Governo', detail: 'Meno di quello che volevi, ma scritto nero su bianco: apre la strada a una riforma concordata.', effects: { institutions: 6, cohesion: -5, heat: -6 }, compromise: true },
  { id: 'voto', label: 'Chiedere che decidano gli elettori', detail: 'Se il movimento regge si torna alle urne; se è debole, il Paese lo dimentica.', effects: { support: 3, organisation: 2 }, vote: true },
  { id: 'oltranza', label: 'Restare in piazza a oltranza', detail: 'Tutto o niente: più slancio e più rischio di spaccarsi o di degenerare.', effects: { support: 7, heat: 12, cohesion: -6 } },
  { id: 'attendere', label: 'Lasciare che parlino i fatti', detail: 'Nessuna mossa: l’esito dipende solo da come hai costruito il movimento.', effects: {} }] });

// How the social groups of «Società e istituzioni» take an action of the movement (the same groups, the same relationship: civic-engine.js), shown on the action before it is done.
export const ACTION_GROUPS = Object.freeze({ 'finanziamento-popolare': { pensionati: 1 }, 'assemblee-territoriali': { agricoltori: 2, pensionati: 1 }, 'campagna-digitale': { studenti: 2 }, 'sindacati-associazioni': { sindacati: 4, imprese: -1 }, 'manifestazione-nazionale': { studenti: 2, sindacati: 1, imprese: -2 }, 'sciopero-civico': { sindacati: 3, imprese: -4 }, 'presidi-fiaccolate': { ambientalisti: 2 }, 'petizione-nazionale': { pensionati: 2 }, 'tavolo-governo': { imprese: 2, sindacati: -1 }, 'rilancio-pubblico': { imprese: -2, studenti: 1 } });

// The direct attempt has three roads: `chance` moves the probability shown, `cost` is added to the capital, `softer` halves what a failure takes from the player.
export const PROMOTE_PATHS = Object.freeze([
  { id: 'piazza', label: 'Mobilitazione nelle città', detail: 'La strada di sempre: tutto si gioca sul consenso che hai oggi.', chance: 0, cost: 0 },
  { id: 'fronte', label: 'Un fronte in Parlamento', detail: 'Convinci prima gli eletti: costa di più, riesce più spesso e porta più facilmente al voto.', chance: 0.05, cost: 2 },
  { id: 'appello', label: 'Un appello al Paese', detail: 'Esponi un’idea, non la tua persona: meno probabilità, ma se fallisce perdi la metà.', chance: -0.04, cost: 0, softer: true }
]);

// What each end leaves for good (weekly small effects on the country, plus one-off ones on the party and the player). `legacy` entries are kept in the save.
export const OUTCOME_LEGACY = Object.freeze({
  'transizione-costituzionale': { id: 'costituente', label: 'Fase costituente', weekly: { trust: 0.05, satisfaction: 0.03 }, party: { cohesion: 4, support: 5 }, detail: 'Il Paese ha una fase costituente aperta: più fiducia nelle regole, ma ogni riforma è contesa.' },
  'riforma-concordata': { id: 'riforma-istituzionale', label: 'Riforma concordata', weekly: { trust: 0.03, stability: 0.02 }, party: { cohesion: 2, support: 3 }, detail: 'Una riforma negoziata resta in vigore: meno slancio, più stabilità.' },
  'elezioni-anticipate': { id: 'voto-anticipato', label: 'Voto anticipato', weekly: { satisfaction: 0.01 }, party: { support: 2 }, detail: 'Il Paese ha scelto di tornare alle urne: la partita si sposta nelle liste.' },
  'cambio-di-regime': { id: 'ordine-nuovo', label: 'Ordine nuovo', weekly: { trust: -0.04, stability: -0.03 }, party: { cohesion: -6, support: -4 }, detail: 'L’ordine che c’era è finito: quello nuovo è fragile e contestato.' },
  'movimento-diviso': { id: 'scissione', label: 'Il movimento si è diviso', weekly: { satisfaction: -0.02 }, party: { cohesion: -8, support: -3 }, detail: 'Il movimento si è spaccato: due sigle, un’idea e molti rancori.' },
  'mobilitazione-fallita': { id: 'sconfitta', label: 'Mobilitazione senza esito', weekly: { trust: -0.02 }, party: { cohesion: -3, support: -2 }, detail: 'Le piazze non hanno bastato: il sistema ha stretto i ranghi e te lo ricorda.' },
  'movimento-dissolto': { id: 'dissolto', label: 'Il movimento si è dissolto', weekly: {}, party: { cohesion: -2 }, detail: 'Senza sostegno o senza coesione il movimento si è spento da solo.' }
});
