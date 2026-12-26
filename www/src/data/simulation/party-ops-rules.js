// The operations of the PARTY TREASURY (the national leadership's decisions): a membership drive, a fundraising dinner, an online appeal, a party festival, a new office, training of the cadres and of the
// candidates, a national communication campaign, support to the local committees, secretariat staff. They are NOT the personal operations of the player (data/simulation/finance-rules.js TREASURY_OPERATIONS, paid
// with the player's own funds): here the money is the party's (org.treasury), the roles are the party's (the secretary or the founder decides), and the results are the party's too — members, committees,
// cohesion, support in the polls, the cadres and the weight of the candidates the party fields.
// An operation costs days (`ap`) and treasury money now, takes `weeks`, and when it falls due one of its `outcomes` happens (drawn with the game's own generator, so it never changes for the same game); a `risk`
// can make it cost more or leave a trace. Nothing is real money: every figure is simulated. `income` is [low, high] in euro (`perMember` a fee for each member, held to `cap`); `members` [low, high] new members (before the scale of the party); `committees` moves the
// weakest `count` committees; `upkeep` is paid every week while the operation runs (`runs` weeks after the result).
export const PARTY_OP_GROUPS = Object.freeze({
  raccolta: 'Raccolta fondi e tesseramento',
  organizzazione: 'Sedi, comitati e personale',
  formazione: 'Formazione',
  comunicazione: 'Comunicazione e campagne politiche'
});
// Weeks of history kept in the register of the operations.
export const PARTY_OPS_KEPT = 24;
const out = (id, label, chance, effects) => Object.freeze({ id, label, chance, ...effects });
export const PARTY_OPS = Object.freeze([
  { id: 'tesseramento-comitati', group: 'raccolta', label: 'Tesseramento straordinario nei comitati', icon: 'users', category: 'quote', cost: { treasury: 1800, ap: 1 }, weeks: 4, cooldown: 12,
    detail: 'La direzione coordina i comitati per una tornata di tesseramento in tutto il territorio: nuove tessere dove il partito ha più volontari, ma il lavoro si vede solo alla scadenza.',
    outcomes: Object.freeze([out('scarsa', 'Poche adesioni', 0.25, { members: [8, 24], feeIncome: true }), out('buona', 'Una buona raccolta di tessere', 0.55, { members: [35, 90], feeIncome: true, cohesion: 1 }), out('ottima', 'Un’ondata di iscrizioni', 0.2, { members: [100, 190], feeIncome: true, cohesion: 1, support: 0.2 })]),
    risk: Object.freeze({ chance: 0.1, label: 'adesioni gonfiate: polemica nel partito', treasuryCost: 300, cohesion: -2 }) },
  { id: 'cena-finanziatori', group: 'raccolta', label: 'Cena di gala per i finanziatori del partito', icon: 'wallet', category: 'donazioni', cost: { treasury: 1500, ap: 1 }, weeks: 3, cooldown: 10,
    detail: 'Una serata nazionale con i grandi sostenitori e le imprese vicine al partito: gli assegni arrivano dopo, ma c’è chi chiede un favore.',
    outcomes: Object.freeze([out('fiacca', 'Una serata fiacca', 0.3, { income: [900, 1800] }), out('buona', 'Una buona serata', 0.5, { income: [2500, 4200] }), out('ottima', 'Una serata di successo', 0.2, { income: [5000, 7500], support: 0.1 })]),
    risk: Object.freeze({ chance: 0.08, label: 'polemica sull’identità di un finanziatore', cohesion: -2, support: -0.4 }) },
  { id: 'campagna-duepermille', group: 'raccolta', label: 'Campagna per il 2×1000 al partito', icon: 'ballot', category: 'duepermille', cost: { treasury: 700, ap: 1 }, weeks: 6, cooldown: 26,
    detail: 'Un invito ai simpatizzanti a destinare al partito il 2×1000 nella dichiarazione dei redditi: costa poco, rende in proporzione al seguito del partito e arriva con calma (importi di gioco, simulati).',
    outcomes: Object.freeze([out('scarsa', 'Pochi donatori', 0.35, { income: [250, 900] }), out('buona', 'Una buona risposta', 0.5, { income: [1200, 2600] }), out('ottima', 'Un appello virale', 0.15, { income: [3000, 5200], support: 0.2 })]),
    risk: Object.freeze({ chance: 0.03, label: 'un errore nel testo dell’appello', support: -0.2 }) },
  { id: 'festa-nazionale', group: 'raccolta', label: 'Festa nazionale del partito', icon: 'flag', category: 'donazioni', cost: { treasury: 4500, ap: 2 }, weeks: 6, cooldown: 26,
    detail: 'Tre giorni di stand, dibattiti e musica organizzati dalla direzione: richiamano simpatizzanti, portano nuovi iscritti e un incasso, se il tempo regge.',
    outcomes: Object.freeze([out('media', 'Un’edizione tiepida', 0.3, { income: [2800, 4800], members: [10, 30] }), out('buona', 'Una buona edizione', 0.5, { income: [5500, 8500], members: [30, 70], support: 0.3, cohesion: 1 }), out('ottima', 'Una festa partecipatissima', 0.2, { income: [9500, 14000], members: [70, 140], support: 0.6, cohesion: 2 })]),
    risk: Object.freeze({ chance: 0.12, label: 'maltempo e costi di sicurezza in più', treasuryCost: 1500 }) },
  { id: 'sottoscrizione-iscritti', group: 'raccolta', label: 'Sottoscrizione tra gli iscritti', icon: 'wallet', category: 'quote', cost: { treasury: 300, ap: 1 }, weeks: 3, cooldown: 20,
    detail: 'Un contributo volontario chiesto a chi è già nel partito: rende in proporzione agli iscritti e alla coesione, e chi non risponde se ne ricorda.',
    outcomes: Object.freeze([out('tiepida', 'Risposta tiepida', 0.35, { perMember: [0.05, 0.15], cap: 6000 }), out('buona', 'Risposta buona', 0.5, { perMember: [0.2, 0.45], cap: 6000, cohesion: 1 }), out('generosa', 'Risposta generosa', 0.15, { perMember: [0.5, 0.8], cap: 6000, cohesion: 2 })]),
    risk: Object.freeze({ chance: 0.1, label: 'qualcuno vive l’appello come una pressione', cohesion: -2 }) },
  { id: 'apri-sede', group: 'organizzazione', label: 'Apertura di una sede territoriale', icon: 'town', category: 'sedi', cost: { treasury: 3500, ap: 1 }, weeks: 5, cooldown: 16, upkeep: 60, runs: 52,
    detail: 'Una sede in più nella regione dove il partito è più debole: iscritti e vitalità tornano a salire, e si paga l’affitto ogni settimana.',
    outcomes: Object.freeze([out('lenta', 'Una sede che decolla piano', 0.3, { section: true, committees: { count: 2, organization: 3, activity: 3 } }), out('buona', 'Una sede ben avviata', 0.55, { section: true, committees: { count: 3, organization: 6, activity: 5 }, cadres: 1 }), out('ottima', 'Una sede subito viva', 0.15, { section: true, committees: { count: 4, organization: 9, activity: 8 }, cadres: 2, support: 0.2 })]),
    risk: Object.freeze({ chance: 0.06, label: 'lavori e permessi in ritardo', treasuryCost: 600 }) },
  { id: 'sostegno-comitati', group: 'organizzazione', label: 'Fondo di sostegno ai comitati locali', icon: 'map', category: 'sostegno', cost: { treasury: 2500, ap: 1 }, weeks: 3, cooldown: 12,
    detail: 'Risorse ai comitati più deboli: materiali, trasferte e un coordinamento: organizzazione, attività e fedeltà risalgono.',
    outcomes: Object.freeze([out('parziale', 'Aiuto che arriva a metà', 0.3, { committees: { count: 4, organization: 4, activity: 3, loyalty: 1 } }), out('buona', 'Comitati rimessi in moto', 0.55, { committees: { count: 6, organization: 8, activity: 6, loyalty: 3 }, cohesion: 1 }), out('ottima', 'Una rete che riparte', 0.15, { committees: { count: 8, organization: 11, activity: 9, loyalty: 4 }, cohesion: 2, support: 0.2 })]),
    risk: Object.freeze({ chance: 0.07, label: 'un comitato contesta il criterio con cui si divide il fondo', cohesion: -2 }) },
  { id: 'personale-segreteria', group: 'organizzazione', label: 'Assunzioni in segreteria', icon: 'user', category: 'personale', cost: { treasury: 2000, ap: 1 }, weeks: 2, cooldown: 52, upkeep: 90, runs: 26,
    detail: 'Collaboratori stabili per la segreteria: più quadri e comitati meglio seguiti, ma un costo fisso ogni settimana per sei mesi.',
    outcomes: Object.freeze([out('base', 'Una squadra ridotta ma utile', 0.4, { cadres: 2, committees: { count: 3, organization: 3, activity: 2 } }), out('buona', 'Una squadra affiatata', 0.5, { cadres: 3, committees: { count: 5, organization: 5, activity: 4 }, cohesion: 1 }), out('ottima', 'Una squadra eccellente', 0.1, { cadres: 4, committees: { count: 6, organization: 7, activity: 5 }, cohesion: 2 })]),
    risk: Object.freeze({ chance: 0.05, label: 'una selezione che scontenta un’area interna', cohesion: -2 }) },
  { id: 'formazione-dirigenti', group: 'formazione', label: 'Formazione dei dirigenti', icon: 'book', category: 'formazione', cost: { treasury: 3000, ap: 1 }, weeks: 6, cooldown: 20,
    detail: 'Un ciclo di incontri per i responsabili locali: volontari di qualità più alta, dirigenti più preparati e un partito più compatto.',
    outcomes: Object.freeze([out('modesta', 'Una partecipazione modesta', 0.3, { cadres: 1, cohesion: 1, committees: { count: 4, quality: 3 } }), out('buona', 'Un ciclo ben riuscito', 0.55, { cadres: 2, cohesion: 2, committees: { count: 7, quality: 6 } }), out('ottima', 'Un ciclo che fa scuola', 0.15, { cadres: 3, cohesion: 3, committees: { count: 10, quality: 9 }, support: 0.1 })]),
    risk: Object.freeze({ chance: 0.04, label: 'qualcuno diserta gli incontri', cohesion: -1 }) },
  { id: 'formazione-candidati', group: 'formazione', label: 'Formazione dei candidati', icon: 'target', category: 'formazione', cost: { treasury: 2500, ap: 1 }, weeks: 5, cooldown: 20, trains: 26,
    detail: 'Comunicazione, dossier locali e simulazioni di dibattito: per sei mesi i candidati che il partito schiera nelle corse territoriali partono più preparati.',
    outcomes: Object.freeze([out('modesta', 'Una preparazione sommaria', 0.3, { training: 3 }), out('buona', 'Candidati ben preparati', 0.55, { training: 6 }), out('ottima', 'Candidati molto preparati', 0.15, { training: 9, support: 0.1 })]),
    risk: Object.freeze({ chance: 0.04, label: 'un candidato giudica il corso un’imposizione', cohesion: -1 }) },
  { id: 'comunicazione-nazionale', group: 'comunicazione', label: 'Campagna di comunicazione nazionale', icon: 'megaphone', category: 'comunicazione', cost: { treasury: 5000, ap: 1 }, weeks: 4, cooldown: 14,
    detail: 'Spot, affissioni e presenza sui media: più visibilità nei sondaggi, ma un messaggio sbagliato si paga.',
    outcomes: Object.freeze([out('debole', 'Un effetto limitato', 0.3, { support: 0.3 }), out('buona', 'Un buon ritorno d’immagine', 0.5, { support: 0.8, members: [10, 30] }), out('ottima', 'Una campagna che si ricorda', 0.2, { support: 1.4, members: [30, 80] })]),
    risk: Object.freeze({ chance: 0.15, label: 'un messaggio giudicato aggressivo dalla stampa', support: -0.6 }) }
]);
export const partyOpEn = id => EN[id] ?? null;

// The English of every operation (label, detail, the name of each outcome, the risk): the dictionary of the interface and the result of a settled operation read it from here, so there is ONE source of the two languages.
const EN = Object.freeze({
  'tesseramento-comitati': { label: 'Extraordinary membership drive in the committees', detail: 'The leadership coordinates the committees for a round of membership drives across the territory: new cards where the party has the most volunteers, but the work shows only when it falls due.', outcomes: { scarsa: 'Few new members', buona: 'A good haul of cards', ottima: 'A wave of sign-ups' }, risk: 'inflated sign-ups: a row in the party' },
  'cena-finanziatori': { label: 'Gala dinner for the party’s funders', detail: 'A national evening with the big supporters and the businesses close to the party: the cheques come later, but someone asks for a favour.', outcomes: { fiacca: 'A flat evening', buona: 'A good evening', ottima: 'A successful evening' }, risk: 'a row over the identity of a funder' },
  'campagna-duepermille': { label: 'Campaign for the 2×1000 to the party', detail: 'An invitation to supporters to give the party their 2×1000 in the tax return: it costs little, pays in proportion to the party’s following and arrives slowly (game figures, simulated).', outcomes: { scarsa: 'Few donors', buona: 'A good response', ottima: 'A viral appeal' }, risk: 'a mistake in the text of the appeal' },
  'festa-nazionale': { label: 'National party festival', detail: 'Three days of stands, debates and music run by the leadership: they bring in supporters, new members and takings, if the weather holds.', outcomes: { media: 'A lukewarm edition', buona: 'A good edition', ottima: 'A very well attended festival' }, risk: 'bad weather and extra security costs' },
  'sottoscrizione-iscritti': { label: 'Subscription among the members', detail: 'A voluntary contribution asked of those already in the party: it pays in proportion to the members and to cohesion, and whoever does not answer remembers it.', outcomes: { tiepida: 'A lukewarm response', buona: 'A good response', generosa: 'A generous response' }, risk: 'some feel the appeal as pressure' },
  'apri-sede': { label: 'Opening a territorial office', detail: 'One more office in the region where the party is weakest: members and vitality start to climb, and the rent is paid every week.', outcomes: { lenta: 'An office that takes off slowly', buona: 'A well started office', ottima: 'An office that is alive at once' }, risk: 'works and permits delayed' },
  'sostegno-comitati': { label: 'Support fund for the local committees', detail: 'Resources for the weakest committees: materials, travel and coordination: organisation, activity and loyalty go back up.', outcomes: { parziale: 'Help that arrives halfway', buona: 'Committees back in motion', ottima: 'A network that starts again' }, risk: 'a committee disputes how the fund is divided' },
  'personale-segreteria': { label: 'Hiring for the secretariat', detail: 'Steady staff for the secretariat: more cadres and committees better followed, but a fixed cost every week for six months.', outcomes: { base: 'A small but useful team', buona: 'A close-knit team', ottima: 'An excellent team' }, risk: 'a selection that upsets an internal faction' },
  'formazione-dirigenti': { label: 'Training of the cadres', detail: 'A cycle of meetings for the local managers: higher quality volunteers, better prepared cadres and a more compact party.', outcomes: { modesta: 'A modest turnout', buona: 'A well run cycle', ottima: 'A cycle that sets the standard' }, risk: 'some skip the meetings' },
  'formazione-candidati': { label: 'Training of the candidates', detail: 'Communication, local dossiers and debate rehearsals: for six months the candidates the party fields in the territorial races start better prepared.', outcomes: { modesta: 'A rough preparation', buona: 'Well prepared candidates', ottima: 'Very well prepared candidates' }, risk: 'a candidate sees the course as an imposition' },
  'comunicazione-nazionale': { label: 'National communication campaign', detail: 'Ads, posters and a presence in the media: more visibility in the polls, but a wrong message is paid for.', outcomes: { debole: 'A limited effect', buona: 'A good return in image', ottima: 'A campaign that is remembered' }, risk: 'a message the press judged aggressive' }
});
export const PARTY_OP_GROUPS_EN = Object.freeze({ raccolta: 'Fundraising and membership', organizzazione: 'Offices, committees and staff', formazione: 'Training', comunicazione: 'Communication and political campaigns' });
export const partyOp = id => PARTY_OPS.find(item => item.id === id) ?? null;
