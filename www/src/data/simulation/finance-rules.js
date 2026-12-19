// Political finances of the player: a simulated committee with income, recurring budget and debt.
// Amounts are game values, not real salaries, allowances or accounts.

export const FINANCE_CATEGORIES = Object.freeze({
  base: { label: 'Sostenitori ricorrenti', kind: 'entrata' },
  indennita: { label: 'Indennità di carica', kind: 'entrata' },
  rimborsi: { label: 'Rimborsi del partito', kind: 'entrata' },
  donazioni: { label: 'Donazioni e raccolte fondi', kind: 'entrata' },
  professione: { label: 'Reddito professionale', kind: 'entrata' },
  territorio: { label: 'Attività territoriali', kind: 'uscita' },
  comunicazione: { label: 'Comunicazione', kind: 'uscita' },
  eventi: { label: 'Eventi e appuntamenti', kind: 'uscita' },
  personale: { label: 'Personale', kind: 'uscita' },
  sede: { label: 'Sede e segreteria', kind: 'uscita' },
  campagne: { label: 'Campagne elettorali', kind: 'uscita' },
  partito: { label: 'Contributi al partito', kind: 'uscita' },
  relazioni: { label: 'Relazioni e rappresentanza', kind: 'uscita' },
  interessi: { label: 'Interessi sul debito', kind: 'uscita' },
  debito: { label: 'Rimborso del debito', kind: 'uscita' },
  investimenti: { label: 'Investimenti', kind: 'uscita' },
  manutenzione: { label: 'Mantenimento e utenze', kind: 'uscita' },
  formazione: { label: 'Formazione e squadra', kind: 'uscita' },
  imprevisti: { label: 'Imprevisti', kind: 'uscita' },
  fondi_partito: { label: 'Fondi dal partito', kind: 'entrata' },
  ricompense: { label: 'Ricompense di gioco', kind: 'entrata' },
  fondo: { label: 'Fondo elettorale', kind: 'movimento' },
  riserva: { label: 'Riserva di emergenza', kind: 'movimento' },
  altro: { label: 'Altro', kind: 'uscita' }
});

// Where the money of a weekly activity goes.
export const ACTIVITY_FINANCE_CATEGORY = Object.freeze({
  territorio: 'territorio', media: 'comunicazione', partito: 'partito', parlamento: 'relazioni', relazioni: 'relazioni', risorse: 'donazioni', elezioni: 'campagne'
});

// Recurring budget lines: every level is paid each week and works every week.
export const BUDGET_LINES = Object.freeze([
  { id: 'personale', label: 'Staff e collaboratori', icon: 'users', category: 'personale', levels: [
    { cost: 0, label: 'Nessuno', effect: 'Fai tutto da solo.' },
    { cost: 380, label: 'Un collaboratore', effect: '+1 giorno ogni due settimane.' },
    { cost: 850, label: 'Segreteria completa', effect: '+1 giorno ogni settimana, +1 capitale politico.' }] },
  { id: 'comunicazione', label: 'Comunicazione e social', icon: 'megaphone', category: 'comunicazione', levels: [
    { cost: 0, label: 'Spenta', effect: 'Nessuna presenza programmata.' },
    { cost: 180, label: 'Essenziale', effect: 'Notorietà +0,5 e redazioni +0,5 a settimana.' },
    { cost: 460, label: 'Intensa', effect: 'Notorietà +1,1, popolarità +0,3, redazioni +1 a settimana.' }] },
  { id: 'territorio', label: 'Presenza sul territorio', icon: 'pin', category: 'territorio', levels: [
    { cost: 0, label: 'Occasionale', effect: 'Solo le attività che scegli tu.' },
    { cost: 160, label: 'Costante', effect: 'Popolarità +0,5, associazioni +0,5; nessun calo per assenza.' },
    { cost: 420, label: 'Capillare', effect: 'Popolarità +1, consenso +0,2, associazioni +1 a settimana.' }] },
  { id: 'sede', label: 'Sede e comitato', icon: 'town', category: 'sede', levels: [
    { cost: 0, label: 'Nessuna sede', effect: 'Nessun presidio fisso.' },
    { cost: 260, label: 'Sede aperta', effect: 'Preparazione elettorale +1,5 e sostegno nel partito +0,3 a settimana.' }] },
  // Programmes with a memory: what they return builds up week after week (the ramp) and fades when the money stops.
  { id: 'formazione', label: 'Formazione e scouting', icon: 'book', category: 'formazione', ramp: 12, levels: [
    { cost: 0, label: 'Nessuna', effect: 'Nessun investimento sulle persone.' },
    { cost: 140, label: 'Corsi periodici', effect: 'Volontari più preparati e candidati meglio selezionati (a regime dopo circa 12 settimane).', weekly: { quality: 3, selection: 0.1, stats: { experience: 0.15 } } },
    { cost: 320, label: 'Scuola quadri', effect: 'Quadri e candidati di livello: qualità dei volontari, sostegno interno e candidature più forti.', weekly: { quality: 7, selection: 0.25, party: 0.2, stats: { experience: 0.3 } } }] },
  { id: 'digitale', label: 'Sito, app e dati', icon: 'chart', category: 'comunicazione', ramp: 10, levels: [
    { cost: 0, label: 'Solo i social', effect: 'Nessuna infrastruttura propria.' },
    { cost: 90, label: 'Sito e newsletter', effect: 'Un archivio di contatti: notorietà +0,3 e qualche donazione in più col tempo.', weekly: { stats: { notoriety: 0.3 }, donations: 35, recruit: 0.0004 } },
    { cost: 240, label: 'App e piattaforma dati', effect: 'Notorietà +0,6, volontari e donazioni in crescita; costa e va tenuta aggiornata.', weekly: { stats: { notoriety: 0.6 }, donations: 95, recruit: 0.001, volunteers: 2 } }] },
  { id: 'raccolta', label: 'Raccolta fondi', icon: 'wallet', category: 'formazione', ramp: 16, levels: [
    { cost: 0, label: 'Spenta', effect: 'Solo i sostenitori che ti trovano da soli.' },
    { cost: 120, label: 'Campagna donatori', effect: 'Ritorno lento: dopo qualche mese le donazioni superano il costo.', weekly: { donations: 210 } },
    { cost: 300, label: 'Grandi donatori', effect: 'Donazioni più alte a regime, ma i grandi sostenitori vogliono attenzioni e c’è il rischio di un caso.', weekly: { donations: 520, risk: { chance: 0.012, label: 'Un grande donatore finisce sui giornali', stats: { reputation: -1.2 }, cost: 600 } } }] },
  { id: 'logistica', label: 'Mezzi e logistica', icon: 'pin', category: 'territorio', ramp: 4, levels: [
    { cost: 0, label: 'Si arrangia chi può', effect: 'Nessun mezzo organizzato.' },
    { cost: 80, label: 'Mezzi in comodato', effect: 'Più presenza sul territorio con meno spese per le attività: volontari +1 nelle campagne.', weekly: { volunteers: 1, stats: { popularity: 0.15 } } },
    { cost: 210, label: 'Mezzi propri e logistica', effect: 'Eventi e mobilitazione senza intoppi: popolarità +0,3, volontari +3 e organizzazione +2 nelle campagne.', weekly: { volunteers: 3, organization: 2, stats: { popularity: 0.3 }, risk: { chance: 0.008, label: 'Un guasto ai mezzi blocca un evento', cost: 350 } } }] },
  { id: 'eventi', label: 'Eventi ricorrenti sul territorio', icon: 'megaphone', category: 'eventi', ramp: 6, levels: [
    { cost: 0, label: 'Nessun calendario', effect: 'Solo gli eventi che scegli tu.' },
    { cost: 200, label: 'Un appuntamento al mese', effect: 'Un incontro pubblico fisso: popolarità +0,25 e notorietà +0,2 a settimana.', weekly: { stats: { popularity: 0.25, notoriety: 0.2 } } },
    { cost: 480, label: 'Calendario fitto', effect: 'Più incontri ogni mese: popolarità +0,5, notorietà +0,4 e volontari +1; ogni tanto un evento va male.', weekly: { volunteers: 1, stats: { popularity: 0.5, notoriety: 0.4 }, risk: { chance: 0.01, label: 'Un evento va male e costa più del previsto', cost: 250, stats: { popularity: -0.3 } } } }] },
  { id: 'consulenze', label: 'Consulenze legali e contabili', icon: 'scales', category: 'relazioni', ramp: 4, levels: [
    { cost: 0, label: 'Fai da te', effect: 'Nessun supporto professionale: i conti e i contratti li controlli tu.' },
    { cost: 120, label: 'Consulente a chiamata', effect: 'Conti in ordine e contratti letti da un professionista: reputazione +0,08 a settimana.', weekly: { stats: { reputation: 0.08 } } },
    { cost: 300, label: 'Studio di fiducia', effect: 'Un legale e un commercialista seguono tutto: reputazione +0,15 e sostegno nel partito +0,05 a settimana.', weekly: { party: 0.05, stats: { reputation: 0.15 } } }] },
  { id: 'volontari', label: 'Coordinamento e rimborsi dei volontari', icon: 'users', category: 'territorio', ramp: 6, levels: [
    { cost: 0, label: 'Spontaneo', effect: 'I volontari vengono quando possono.' },
    { cost: 100, label: 'Rimborsi e un referente', effect: 'Un referente e il rimborso delle spese vive: volontari +1 a settimana.', weekly: { volunteers: 1 } },
    { cost: 260, label: 'Coordinamento stabile', effect: 'Turni, formazione e riconoscimenti: volontari +3 e organizzazione +1 a settimana.', weekly: { volunteers: 3, organization: 1 } }] },
]);

// Investments: some become lasting assets that cost to keep (upkeep), return something every week, lose value (decay) and
// carry a risk; upgrades need the asset they improve. Others buy information or preparation once.
export const INVESTMENTS = Object.freeze([
  { id: 'piattaforma', label: 'Piattaforma per volontari e contatti', icon: 'users', cost: 2500, value: 1200, upkeep: 20, decay: 0.004, effect: 'Notorietà +0,3 a settimana; 3 volontari in più all’avvio di ogni campagna. Costa 20 € a settimana tra server e assistenza.' },
  { id: 'piattaforma-pro', label: 'Piattaforma evoluta (CRM e app)', icon: 'chart', cost: 4200, value: 2000, upkeep: 55, decay: 0.006, requires: 'piattaforma', weekly: { stats: { notoriety: 0.3 }, donations: 45, volunteers: 2 }, risk: { chance: 0.004, label: 'Un incidente sui dati degli iscritti', cost: 900, stats: { reputation: -1 } }, effect: 'Potenzia la piattaforma: +0,3 notorietà, 2 volontari nelle campagne e donazioni che crescono; costa 55 € a settimana e un guasto sui dati ha un prezzo.' },
  { id: 'sede-propria', label: 'Acquisto della sede del comitato', icon: 'town', cost: 6000, value: 5400, effect: 'Con la sede aperta paghi solo le utenze (60 € invece di 260 €); resta nel tuo patrimonio.' },
  { id: 'sede-ampliata', label: 'Ampliamento della sede', icon: 'town', cost: 5200, value: 3600, upkeep: 90, requires: 'sede-propria', weekly: { prep: 1, party: 0.2, volunteers: 2 }, effect: 'Sala riunioni e segreteria: preparazione +1 a settimana, sostegno nel partito +0,2, 2 volontari nelle campagne; 90 € a settimana di mantenimento.' },
  { id: 'mezzi', label: 'Mezzi per eventi e trasferte', icon: 'pin', cost: 3400, value: 2600, upkeep: 40, decay: 0.012, weekly: { volunteers: 2, stats: { popularity: 0.15 } }, risk: { chance: 0.01, label: 'Un guasto ai mezzi blocca un evento', cost: 450 }, effect: 'Presenza sul territorio senza chiedere favori: popolarità +0,15 e 2 volontari nelle campagne. Si usurano (−1,2% a settimana), costano 40 € a settimana e ogni tanto si rompono.' },
  { id: 'archivio-dati', label: 'Archivio dati e ricerca sul territorio', icon: 'chart', cost: 2900, value: 0, upkeep: 30, weeks: 78, weekly: { prep: 0.6, organization: 1 }, effect: 'Sai dove cercare i voti: preparazione +0,6 a settimana e +1 organizzazione nelle campagne per un anno e mezzo; 30 € a settimana.' },
  { id: 'scouting', label: 'Scouting e formazione dei candidati', icon: 'ballot', cost: 2600, value: 0, upkeep: 25, weeks: 52, weekly: { selection: 0.35, party: 0.15, organization: 1 }, effect: 'Candidati preparati e liste più forti: peso nelle candidature +0,35 e +1 organizzazione nelle campagne per un anno; 25 € a settimana.' },
  { id: 'media-locali', label: 'Presenza sui media locali (un anno)', icon: 'megaphone', cost: 2200, value: 0, upkeep: 30, weeks: 52, weekly: { relations: { media: 0.3 }, stats: { popularity: 0.2, notoriety: 0.1 } }, effect: 'Rubrica fissa, radio e testate del territorio: redazioni +0,3, popolarità +0,2 e notorietà +0,1 a settimana per un anno; 30 € a settimana.' },
  { id: 'sondaggio', label: 'Sondaggio riservato sul territorio', icon: 'chart', cost: 1500, value: 0, repeatable: true, effect: 'Sai dove concentrarti: preparazione elettorale +8 e capitale politico +2.' },
  { id: 'ufficio-stampa', label: 'Ufficio stampa esterno (un anno)', icon: 'news', cost: 3200, value: 0, weeks: 52, effect: 'Per 52 settimane i rischi delle attività sui media si dimezzano e le redazioni +0,5 a settimana.' },
  { id: 'sede-secondaria', label: 'Seconda sede sul territorio', icon: 'town', group: 'struttura', cost: 4800, value: 3200, upkeep: 70, decay: 0.004, requires: 'sede-propria', weekly: { prep: 0.8, party: 0.15, volunteers: 1 }, effect: 'Un secondo presidio in un’altra zona: preparazione +0,8, sostegno nel partito +0,15 e un volontario in più a settimana.' },
  { id: 'sala-conferenze', label: 'Sala per conferenze e incontri', icon: 'megaphone', group: 'struttura', cost: 3600, value: 2800, upkeep: 45, decay: 0.005, requires: 'sede-propria', weekly: { prep: 0.5, donations: 40 }, effect: 'Si possono ospitare incontri a pagamento e corsi: preparazione +0,5 e circa 40 € a settimana di offerte.' },
  { id: 'attrezzature-eventi', label: 'Attrezzature per eventi (palco, audio, gazebo)', icon: 'pin', group: 'strumenti', cost: 1800, value: 900, upkeep: 12, decay: 0.01, weekly: { volunteers: 1, stats: { popularity: 0.1 } }, risk: { chance: 0.006, label: 'Un guasto alle attrezzature blocca un evento', cost: 300 }, effect: 'Eventi più curati con meno affitti: un volontario in più e popolarità +0,1 a settimana.' },
  { id: 'studio-video', label: 'Studio per video e podcast', icon: 'mic', group: 'strumenti', cost: 2400, value: 1400, upkeep: 25, decay: 0.008, requires: 'piattaforma', weekly: { stats: { notoriety: 0.25 } }, effect: 'Contenuti tuoi, senza dipendere dai media: notorietà +0,25 a settimana. Serve la piattaforma per i contatti.' },
  { id: 'gestionale-tesseramento', label: 'Gestionale per tesseramento e rinnovi', icon: 'ballot', group: 'strumenti', cost: 1400, value: 600, upkeep: 12, decay: 0.006, requires: 'piattaforma', weekly: { donations: 30, recruit: 0.0006 }, effect: 'Quote e rinnovi sempre sotto controllo: circa 30 € a settimana in più e qualche iscritto in più.' },
  { id: 'responsabile-organizzazione', label: 'Responsabile dell’organizzazione (un anno)', icon: 'users', group: 'personale', cost: 3000, value: 0, upkeep: 55, weeks: 52, weekly: { organization: 1.5, party: 0.15, volunteers: 1 }, effect: 'Una persona che tiene insieme sezioni, volontari e calendario: organizzazione +1,5, volontari +1 e sostegno nel partito +0,15 a settimana per un anno.' },
  { id: 'consulente-fiscale', label: 'Consulente fiscale e legale (un anno)', icon: 'scales', group: 'organizzazione', cost: 1600, value: 0, upkeep: 20, weeks: 52, weekly: { stats: { reputation: 0.05 } }, effect: 'Conti trasparenti e meno rischi di contestazioni: reputazione +0,05 a settimana per un anno.' }
]);
// A reserve is not spent: it absorbs the unexpected, so that a bad week does not become a debt.
export const RESERVE = Object.freeze({ min: 200, deposits: [500, 1000, 2500], cap: 12000 });
// The unexpected: every week each shock may happen with its chance (higher where the cause is there); the reserve pays first.
export const FINANCE_SHOCKS = Object.freeze([
  { id: 'spese-legali', label: 'Spese legali', chance: 0.007, risky: ({ game }) => (game.flags?.opaqueFunding ? 0.02 : 0) + ((game.memory ?? []).slice(0, 12).some(item => item.kind === 'scandalo') ? 0.006 : 0), cost: [250, 900], effects: { stats: { reputation: -0.4 } }, text: 'Una causa e le spese del legale: si paga anche quando si ha ragione.' },
  { id: 'imprevisto-personale', label: 'Imprevisto personale', chance: 0.006, cost: [150, 600], effects: {}, text: 'Una spesa urgente fuori dalla politica: capita.' },
  { id: 'donatore-ritira', label: 'Un sostenitore ritira il contributo', chance: 0.005, when: ({ game }) => (game.finance?.budget?.raccolta ?? 0) > 0, cost: [120, 450], effects: { stats: { notoriety: -0.2 } }, text: 'Un donatore importante si sfila: l’entrata prevista non arriva.' },
  { id: 'danno-sede', label: 'Danni alla sede', chance: 0.005, when: ({ game }) => (game.finance?.budget?.sede ?? 0) > 0, cost: [200, 800], effects: {}, text: 'Un danno alla sede: riparazioni e qualche giorno di lavoro perso.' },
  { id: 'guasto-attrezzature', label: 'Guasto alle attrezzature', chance: 0.005, when: ({ game }) => (game.finance?.assets ?? []).some(asset => ['attrezzature-eventi', 'mezzi', 'studio-video'].includes(asset.id)), cost: [150, 600], effects: {}, text: 'Un guasto a un mezzo o a un’attrezzatura: riparazione urgente.' },
  { id: 'ritardo-rimborsi', label: 'Ritardo nei rimborsi del partito', chance: 0.004, when: ({ game }) => Boolean(game.party?.org), cost: [100, 350], effects: { stats: { reputation: -0.1 } }, text: 'Un rimborso arriva in ritardo e anticipi tu le spese: capita.' },
  { id: 'adeguamento-normativo', label: 'Adeguamento a una nuova norma', chance: 0.004, cost: [200, 700], effects: {}, text: 'Una nuova norma su dati, trasparenza o sicurezza costringe a una spesa straordinaria.' }
]);
// A role costs: the higher the office, the more it takes to represent it (guests, staff, security).
export const ROLE_COST_SHARE = 0.2;
export const ELECTION_FUND_MATCH = 0.15;
export const DEBT_WEEKLY_INTEREST = 0.01;
export const DEBT_CRISIS_THRESHOLD = 2500;
export const RESERVE_BEFORE_REPAYING = 1500;
export const LEDGER_SIZE = 80;
export const HISTORY_WEEKS = 52;

// The regular supporters: how many there are and what each gives follow how the politician stands, week after week. `target` is the number the standing would sustain (notoriety, consensus and
// popularity widen the circle); the real number follows it slowly (`inertia`), so a scandal or a victory is felt over weeks, not in one tick. Each supporter gives `perHead`, which grows with the
// reputation; the week's cashing varies (`swing`). Game values: not real donations.
export const SUPPORTERS = Object.freeze({
  base: 20, perNotoriety: 4.5, perConsensus: 12, perPopularity: 0.7, min: 10, max: 4000,
  inertia: 0.06, noise: 0.03,
  perHeadMin: 0.6, perHeadSpan: 0.8, swing: [0.92, 1.08]
});
// Transfers between the politician's funds and the party's treasury: separate pots (the politician's own funds, the treasury of the party), and every movement is in both registers.
//  - «Richiedi fondi al partito»: by rank, with a cap per request; below the secretary the leadership decides (approval at the weekly close, not guaranteed), the secretary and the founder dispose
//    directly but never of more than `leaderShare` of the treasury at a time. The treasury never goes under `floor` because of a request.
//  - «Versa fondi al partito»: from the politician's funds, immediate, never more than what is in the funds.
export const TRANSFERS = Object.freeze({
  presets: [200, 500, 1000, 2500], min: 50, max: 25000,
  floor: 300, leaderShare: 0.25, cooldownWeeks: 4, historyKept: 60,
  // rank -> { cap per request, approval needed }: 0 (iscritto) cannot ask, 5 and the founder dispose directly
  ranks: Object.freeze({ 1: { cap: 300, approval: true }, 2: { cap: 800, approval: true }, 3: { cap: 1500, approval: true }, 4: { cap: 2500, approval: true }, 5: { cap: 5000, approval: false } }),
  approval: Object.freeze({ base: 0.4, perSupport: 0.004, perReputation: 0.002, flush: 0.12, tight: -0.15, weeks: 1 }),
  askedCost: 0.6, giftSupport: 2500, giftSupportMax: 1
});
// One-off treasury operations: fundraising dinners, membership drives, party events, an online appeal. Each costs days and money NOW, takes weeks, and what it brings is NOT guaranteed: the
// outcome is drawn when it falls due (one of `outcomes`, with its chance), and a risk can make it cost more. Game values and simulated outcomes: no real money, donation or transaction.
// income / members are [min, max] ranges; `scale: 'notoriety'` makes the income grow with how well known the politician is. The cost is paid at the start and booked in `category`.
export const TREASURY_OPERATIONS = Object.freeze([
  { id: 'cena-raccolta', label: 'Cena di raccolta fondi', icon: 'wallet', category: 'eventi', cost: { ap: 1, funds: 300 }, weeks: 2, requiresParty: false,
    detail: 'Una cena con sostenitori e piccoli imprenditori: l’incasso arriva dopo due settimane e non è garantito.',
    outcomes: [{ chance: 0.2, label: 'Serata fiacca', tone: 'warn', income: [150, 450] }, { chance: 0.55, label: 'Buon incasso', tone: 'good', income: [600, 1300] }, { chance: 0.25, label: 'Serata riuscita', tone: 'good', income: [1400, 2400] }],
    effects: { stats: { notoriety: 0.3 } }, risk: { chance: 0.07, label: 'Un invitato fa discutere e ne parlano i giornali', stats: { reputation: -0.8 } } },
  { id: 'campagna-adesioni', label: 'Campagna di adesioni', icon: 'users', category: 'partito', cost: { ap: 1, funds: 250 }, weeks: 3, requiresParty: true,
    detail: 'Banchetti, passaparola e moduli online: nuovi iscritti e le loro quote di tessera, ma quanti sono non è garantito.',
    outcomes: [{ chance: 0.25, label: 'Poche adesioni', tone: 'warn', members: [10, 40] }, { chance: 0.5, label: 'Adesioni nella media', tone: 'good', members: [60, 150] }, { chance: 0.25, label: 'Adesioni oltre le attese', tone: 'good', members: [160, 320] }],
    incomePerMember: 12, effects: { party: 0.2 }, risk: null },
  { id: 'evento-partito', label: 'Festa o evento del partito', icon: 'megaphone', category: 'eventi', cost: { ap: 2, funds: 600 }, weeks: 4, requiresParty: true,
    detail: 'Una festa con stand, dibattiti e ospiti: notorietà, volontari e qualche incasso; con il maltempo o un ospite sbagliato può costare più di quanto rende.',
    outcomes: [{ chance: 0.25, label: 'Poca affluenza', tone: 'warn', income: [100, 400] }, { chance: 0.5, label: 'Buona partecipazione', tone: 'good', income: [500, 1100] }, { chance: 0.25, label: 'Grande successo', tone: 'good', income: [1200, 2200] }],
    effects: { stats: { notoriety: 0.8, popularity: 0.4 } }, risk: { chance: 0.15, label: 'Maltempo e organizzazione in affanno: costi in più', cost: 300, stats: {} } },
  { id: 'raccolta-online', label: 'Raccolta fondi online (simulata)', icon: 'chart', category: 'comunicazione', cost: { ap: 1, funds: 120 }, weeks: 4, requiresParty: false, scale: 'notoriety',
    detail: 'Un appello online: rende di più se sei conosciuto e meno se non lo sei, e può restare sotto la spesa. Nessuna donazione è reale.',
    outcomes: [{ chance: 0.3, label: 'Appello ignorato', tone: 'warn', income: [20, 120] }, { chance: 0.5, label: 'Risposta discreta', tone: 'good', income: [200, 600] }, { chance: 0.2, label: 'Appello virale', tone: 'good', income: [700, 1500] }],
    effects: { stats: { notoriety: 0.2 } }, risk: { chance: 0.05, label: 'Una polemica sui toni dell’appello', stats: { reputation: -0.4 } } },
  { id: 'crowdfunding', label: 'Crowdfunding per un progetto (simulato)', icon: 'chart', category: 'comunicazione', cost: { ap: 1, funds: 200 }, weeks: 5, requiresParty: false, scale: 'notoriety',
    detail: 'Una raccolta online per un progetto preciso sul territorio: rende se il progetto convince e sei conosciuto, altrimenti non copre nemmeno la spesa. Nessuna donazione è reale.',
    outcomes: [{ chance: 0.3, label: 'Obiettivo mancato', tone: 'warn', income: [60, 260] }, { chance: 0.5, label: 'Obiettivo quasi raggiunto', tone: 'good', income: [350, 900] }, { chance: 0.2, label: 'Obiettivo superato', tone: 'good', income: [1000, 2200] }],
    effects: { stats: { notoriety: 0.3 } }, risk: { chance: 0.06, label: 'Una critica sulla trasparenza dei conti del progetto', stats: { reputation: -0.5 } } },
  { id: 'presentazione-libro', label: 'Presentazione di un libro', icon: 'book', category: 'eventi', cost: { ap: 2, funds: 500 }, weeks: 6, requiresParty: false, scale: 'notoriety',
    detail: 'Un libro e un giro di presentazioni: la tiratura e le serate costano subito, le copie vendute e gli inviti arrivano nelle settimane dopo. Più sei noto, più rende, ma non è garantito.',
    outcomes: [{ chance: 0.35, label: 'Vendite modeste', tone: 'warn', income: [120, 420] }, { chance: 0.45, label: 'Discreto successo', tone: 'good', income: [600, 1400] }, { chance: 0.2, label: 'Caso editoriale locale', tone: 'good', income: [1600, 3200] }],
    effects: { stats: { notoriety: 0.9, reputation: 0.3 } }, risk: { chance: 0.08, label: 'Una pagina del libro fa discutere', stats: { reputation: -0.7 } } },
  { id: 'conferenza-retribuita', label: 'Conferenza o seminario a pagamento', icon: 'megaphone', category: 'eventi', cost: { ap: 1, funds: 120 }, weeks: 2, requiresParty: false, scale: 'notoriety',
    detail: 'Un intervento su invito di un’associazione o di un ente di formazione: un compenso, se ti conoscono, e un po’ di visibilità. Il compenso varia, non è garantito, e a volte l’evento salta.',
    outcomes: [{ chance: 0.25, label: 'Evento annullato, solo un rimborso', tone: 'warn', income: [0, 120] }, { chance: 0.55, label: 'Compenso regolare', tone: 'good', income: [180, 520] }, { chance: 0.2, label: 'Invito di prestigio', tone: 'good', income: [600, 1100] }],
    effects: { stats: { notoriety: 0.3 } }, risk: null },
  { id: 'collaborazione-editoriale', label: 'Rubrica su una testata locale', icon: 'news', category: 'comunicazione', cost: { ap: 1, funds: 100 }, weeks: 3, requiresParty: false, scale: 'notoriety',
    detail: 'Una rubrica o una serie di articoli retribuiti: il compenso è modesto, non è garantito e dipende dalla testata; ti espone, nel bene e nel male, alle reazioni dei lettori.',
    outcomes: [{ chance: 0.3, label: 'Compenso simbolico', tone: 'warn', income: [40, 160] }, { chance: 0.55, label: 'Compenso regolare', tone: 'good', income: [200, 480] }, { chance: 0.15, label: 'Rubrica molto letta', tone: 'good', income: [500, 900] }],
    effects: { stats: { notoriety: 0.5, reputation: 0.2 } }, risk: { chance: 0.1, label: 'Una polemica sui toni di un articolo', stats: { reputation: -0.6 } } },
  { id: 'consulenza-professionale', label: 'Lavoro professionale (consulenze, incarichi)', icon: 'wallet', category: 'professione', cost: { ap: 1, funds: 100 }, weeks: 1, requiresParty: false, maxIndemnity: 450,
    detail: 'Nelle prime fasi della carriera il lavoro di prima porta ancora un reddito: un giorno di lavoro, un compenso che cambia da una settimana all’altra e non è garantito. Con l’indennità di un incarico alto non è più compatibile.',
    outcomes: [{ chance: 0.25, label: 'Settimana scarica', tone: 'warn', income: [60, 180] }, { chance: 0.6, label: 'Incarico regolare', tone: 'good', income: [220, 480] }, { chance: 0.15, label: 'Incarico ben pagato', tone: 'good', income: [520, 820] }],
    effects: { stats: {} }, risk: null },
  // ---- more activities of the politician and of the party: each one has a cost, a time, requirements, a chance, an economic and a political result (some outcomes move the standing, not the money), and risks ----
  { id: 'rinnovo-tessere', label: 'Campagna di rinnovo delle iscrizioni', icon: 'users', group: 'tesseramento', category: 'partito', cost: { ap: 1, funds: 150 }, weeks: 3, requiresParty: true,
    detail: 'Telefonate, promemoria e un incontro con gli iscritti: chi rinnova versa la quota, una parte lascia. Il risultato dipende da quanto il partito è vivo.',
    outcomes: [{ chance: 0.25, label: 'Molti non rinnovano', tone: 'warn', income: [80, 250] }, { chance: 0.5, label: 'Rinnovi nella media', tone: 'good', income: [350, 800] }, { chance: 0.25, label: 'Rinnovi oltre le attese', tone: 'good', income: [850, 1500], stats: { notoriety: 0.1 } }],
    effects: { party: 0.15 }, risk: null },
  { id: 'gazebo-territorio', label: 'Gazebo e assemblee sul territorio', icon: 'pin', group: 'territorio', category: 'eventi', cost: { ap: 2, funds: 280 }, weeks: 3, requiresParty: false,
    detail: 'Due fine settimana tra le piazze con banchetti, raccolta di firme e ascolto: poche entrate, soprattutto popolarità e notorietà locale.',
    outcomes: [{ chance: 0.25, label: 'Poche persone', tone: 'warn', income: [40, 160] }, { chance: 0.5, label: 'Buona partecipazione', tone: 'good', income: [200, 600], stats: { popularity: 0.4 } }, { chance: 0.25, label: 'Piazze piene', tone: 'good', income: [500, 900], stats: { popularity: 0.9, notoriety: 0.4 } }],
    effects: { stats: { notoriety: 0.3 } }, risk: { chance: 0.08, label: 'Maltempo e permessi in ritardo: costi in più', cost: 120, stats: {} } },
  { id: 'incontro-sostenitori', label: 'Incontro con i sostenitori', icon: 'users', group: 'sostenitori', category: 'eventi', cost: { ap: 1, funds: 120 }, weeks: 2, requiresParty: false, requires: { notoriety: 15 },
    detail: 'Un incontro riservato a chi ti sostiene: si presentano i risultati, si chiede una mano. Le offerte dipendono da quanto sei conosciuto e da come hai lavorato.',
    outcomes: [{ chance: 0.25, label: 'Serata tiepida', tone: 'warn', income: [60, 220] }, { chance: 0.5, label: 'Buone offerte', tone: 'good', income: [300, 800] }, { chance: 0.25, label: 'Sostenitori generosi', tone: 'good', income: [800, 1500], stats: { reputation: 0.2 } }],
    effects: { stats: { reputation: 0.1 } }, scale: 'notoriety', risk: null },
  { id: 'colazione-imprese', label: 'Colazione con le imprese del territorio', icon: 'wallet', group: 'sostenitori', category: 'eventi', cost: { ap: 1, funds: 200 }, weeks: 3, requiresParty: false, requires: { notoriety: 25 },
    detail: 'Un incontro con imprenditori e associazioni di categoria: possibili contributi, ma l’opinione pubblica guarda ai legami che nascono.',
    outcomes: [{ chance: 0.3, label: 'Nessun impegno concreto', tone: 'warn', income: [0, 200] }, { chance: 0.5, label: 'Contributi ragionevoli', tone: 'good', income: [450, 1100] }, { chance: 0.2, label: 'Appoggio importante', tone: 'good', income: [1200, 2400], stats: { notoriety: 0.3 } }],
    effects: { stats: {} }, scale: 'notoriety', risk: { chance: 0.1, label: 'Si parla di conflitto di interessi', stats: { reputation: -0.6 } } },
  { id: 'campagna-social', label: 'Campagna di comunicazione sui social', icon: 'megaphone', group: 'comunicazione', category: 'comunicazione', cost: { ap: 1, funds: 450 }, weeks: 4, requiresParty: false,
    detail: 'Una campagna a pagamento con video e messaggi mirati: non rende in denaro, serve a farsi conoscere. L’effetto varia molto da una campagna all’altra.',
    outcomes: [{ chance: 0.3, label: 'Messaggio che non decolla', tone: 'warn', income: [0, 0], stats: { notoriety: 0.2 } }, { chance: 0.5, label: 'Buona diffusione', tone: 'good', income: [0, 120], stats: { notoriety: 1, popularity: 0.3 } }, { chance: 0.2, label: 'Campagna virale', tone: 'good', income: [60, 300], stats: { notoriety: 2, popularity: 0.6 } }],
    effects: { stats: {} }, risk: { chance: 0.06, label: 'Una polemica sul tono della campagna', stats: { reputation: -0.5 } } },
  { id: 'video-podcast', label: 'Serie di video e podcast', icon: 'mic', group: 'comunicazione', category: 'comunicazione', cost: { ap: 2, funds: 600 }, weeks: 6, requiresParty: false, scale: 'notoriety',
    detail: 'Una serie di puntate sul territorio: costa tempo e denaro, costruisce un pubblico stabile; qualche inserzionista locale e qualche offerta.',
    outcomes: [{ chance: 0.3, label: 'Pubblico ristretto', tone: 'warn', income: [0, 150], stats: { notoriety: 0.2 } }, { chance: 0.5, label: 'Un pubblico fedele', tone: 'good', income: [250, 800], stats: { notoriety: 0.8, reputation: 0.2 } }, { chance: 0.2, label: 'Serie molto seguita', tone: 'good', income: [900, 1900], stats: { notoriety: 1.6, reputation: 0.3 } }],
    effects: { stats: {} }, risk: { chance: 0.05, label: 'Una frase estrapolata dal contesto', stats: { reputation: -0.5 } } },
  { id: 'newsletter-donatori', label: 'Newsletter ai sostenitori con appello', icon: 'news', group: 'comunicazione', category: 'comunicazione', cost: { ap: 1, funds: 90 }, weeks: 2, requiresParty: false, scale: 'notoriety', requires: { asset: 'piattaforma' },
    detail: 'Un messaggio ben scritto a chi ti segue, con un appello a sostenere un’iniziativa. Serve la piattaforma per i contatti.',
    outcomes: [{ chance: 0.3, label: 'Risposta debole', tone: 'warn', income: [30, 150] }, { chance: 0.5, label: 'Risposta discreta', tone: 'good', income: [200, 500] }, { chance: 0.2, label: 'Risposta ottima', tone: 'good', income: [550, 1100] }],
    effects: { stats: { notoriety: 0.1 } }, risk: null },
  { id: 'opuscolo-territorio', label: 'Opuscolo sul territorio', icon: 'book', group: 'editoria', category: 'comunicazione', cost: { ap: 1, funds: 220 }, weeks: 3, requiresParty: false,
    detail: 'Un fascicolo che spiega i problemi del territorio e le proposte: distribuito a mano, poco venduto, molto letto da chi conta.',
    outcomes: [{ chance: 0.3, label: 'Poche copie lette', tone: 'warn', income: [0, 150] }, { chance: 0.5, label: 'Discreta diffusione', tone: 'good', income: [150, 450], stats: { reputation: 0.2 } }, { chance: 0.2, label: 'Citato dai giornali', tone: 'good', income: [500, 900], stats: { reputation: 0.4, notoriety: 0.5 } }],
    effects: { stats: { notoriety: 0.2 } }, risk: null },
  { id: 'corso-amministrazione', label: 'Corso a pagamento sull’amministrazione locale', icon: 'book', group: 'editoria', category: 'eventi', cost: { ap: 2, funds: 300 }, weeks: 4, requiresParty: false, requires: { notoriety: 30 },
    detail: 'Una serie di lezioni per amministratori e cittadini: un compenso se hai credibilità, reputazione se funziona; non è garantito.',
    outcomes: [{ chance: 0.3, label: 'Poche iscrizioni', tone: 'warn', income: [100, 350] }, { chance: 0.5, label: 'Corso pieno', tone: 'good', income: [600, 1300], stats: { reputation: 0.3 } }, { chance: 0.2, label: 'Lista d’attesa', tone: 'good', income: [1400, 2400], stats: { reputation: 0.5, notoriety: 0.4 } }],
    effects: { stats: {} }, scale: 'notoriety', risk: null },
  { id: 'festa-quartiere', label: 'Festa di quartiere', icon: 'megaphone', group: 'territorio', category: 'eventi', cost: { ap: 2, funds: 450 }, weeks: 3, requiresParty: false,
    detail: 'Musica, cibo e giochi per le famiglie: un’iniziativa sul territorio che costa e rende in simpatia, con qualche incasso dagli stand.',
    outcomes: [{ chance: 0.25, label: 'Pochi presenti', tone: 'warn', income: [100, 350] }, { chance: 0.5, label: 'Quartiere in festa', tone: 'good', income: [500, 1000], stats: { popularity: 0.5 } }, { chance: 0.25, label: 'Festa memorabile', tone: 'good', income: [1100, 1900], stats: { popularity: 1, notoriety: 0.4 } }],
    effects: { stats: {} }, risk: { chance: 0.1, label: 'Maltempo e costi di sicurezza in più', cost: 200, stats: {} } },
  { id: 'sponsor-locale', label: 'Sponsorizzazione di un evento da imprese locali', icon: 'wallet', group: 'contributi', category: 'eventi', cost: { ap: 1, funds: 100 }, weeks: 4, requiresParty: false, requires: { notoriety: 35 },
    detail: 'Alcune aziende del territorio finanziano un tuo evento in cambio di visibilità: condizioni da rispettare e un occhio dell’opinione pubblica.',
    outcomes: [{ chance: 0.3, label: 'Una sola azienda aderisce', tone: 'warn', income: [200, 600] }, { chance: 0.5, label: 'Sponsor adeguati', tone: 'good', income: [800, 1800] }, { chance: 0.2, label: 'Sponsorizzazione ricca', tone: 'good', income: [2000, 3500] }],
    effects: { stats: { notoriety: 0.3 } }, scale: 'notoriety', risk: { chance: 0.12, label: 'Si parla dei legami con gli sponsor', stats: { reputation: -0.8 } } },
  { id: 'contributo-civico', label: 'Contributo per iniziative civiche (simulato)', icon: 'ballot', group: 'contributi', category: 'eventi', cost: { ap: 2, funds: 350 }, weeks: 8, requiresParty: false, requires: { notoriety: 20 },
    detail: 'Un bando pubblico simulato per un progetto civico: serve un progetto scritto bene (costa subito), l’esito arriva dopo due mesi, il contributo copre solo una parte e va rendicontato.',
    outcomes: [{ chance: 0.35, label: 'Domanda respinta', tone: 'warn', income: [0, 0] }, { chance: 0.4, label: 'Contributo parziale', tone: 'good', income: [1200, 2200], stats: { reputation: 0.2 } }, { chance: 0.25, label: 'Contributo pieno', tone: 'good', income: [2800, 4500], stats: { reputation: 0.4, notoriety: 0.3 } }],
    effects: { stats: {} }, risk: { chance: 0.2, label: 'Rendicontazione onerosa: costi amministrativi in più', cost: 400, stats: {} } },
  { id: 'contributo-sede', label: 'Contributo per la sede (simulato)', icon: 'town', group: 'contributi', category: 'sede', cost: { ap: 1, funds: 200 }, weeks: 6, requiresParty: false, requires: { asset: 'sede-propria' },
    detail: 'Un contributo per adeguare e aprire la sede alla cittadinanza: possibile solo se la sede è tua; condizioni rigide e esito incerto.',
    outcomes: [{ chance: 0.4, label: 'Domanda respinta', tone: 'warn', income: [0, 0] }, { chance: 0.4, label: 'Contributo parziale', tone: 'good', income: [600, 1200] }, { chance: 0.2, label: 'Contributo pieno', tone: 'good', income: [1400, 2600], stats: { reputation: 0.2 } }],
    effects: { stats: {} }, risk: { chance: 0.15, label: 'Controlli e documenti: costi in più', cost: 250, stats: {} } },
]);
export const TREASURY_OPERATIONS_KEPT = 40;
// The families of the activities (the screen colours and orders them by it): the old ones have their own, the new ones carry it.
export const OPERATION_GROUPS = Object.freeze({ tesseramento: 'Tesseramento e rinnovi', territorio: 'Eventi e iniziative sul territorio', sostenitori: 'Sostenitori e raccolte fondi', editoria: 'Pubblicazioni, conferenze e formazione', comunicazione: 'Comunicazione e iniziative digitali', contributi: 'Contributi e finanziamenti (simulati)', lavoro: 'Lavoro e compensi' });
export const OPERATION_GROUP_OF = Object.freeze({ 'cena-raccolta': 'sostenitori', 'campagna-adesioni': 'tesseramento', 'evento-partito': 'territorio', 'raccolta-online': 'comunicazione', crowdfunding: 'comunicazione', 'presentazione-libro': 'editoria', 'conferenza-retribuita': 'editoria', 'collaborazione-editoriale': 'editoria', 'consulenza-professionale': 'lavoro' });
export const INVESTMENT_GROUP_OF = Object.freeze({ piattaforma: 'strumenti', 'piattaforma-pro': 'strumenti', 'sede-propria': 'struttura', 'sede-ampliata': 'struttura', mezzi: 'strumenti', 'archivio-dati': 'organizzazione', scouting: 'organizzazione', 'media-locali': 'strumenti', sondaggio: 'organizzazione', 'ufficio-stampa': 'personale' });
export const INVESTMENT_GROUPS = Object.freeze({ struttura: 'Sedi e strutture', strumenti: 'Strumenti e tecnologie', personale: 'Personale', organizzazione: 'Organizzazione e consulenze', altro: 'Altri investimenti' });
