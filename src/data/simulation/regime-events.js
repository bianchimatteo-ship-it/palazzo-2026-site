// The events of the alternative scenarios: they belong to the form of State of the career (monarchy, absolute monarchy, dictatorship and authoritarian regime, republic in crisis) and are NOT drawn in the classic modes.
// Same format as the other events of the agenda; `effects.regime` moves the meters of the regime (legitimacy, stability, loyalty, dissent, opposition, repression, resentment). All simulated.
const forms = list => sit => Boolean(sit.regimeForm) && list.includes(sit.regimeForm);
const r = (id, category, list, rest) => ({ id, category, cooldown: 12, weight: 2.4, days: [0, 1, 2, 3, 4], regimeOnly: true, when: forms(list), ...rest });
const c = (id, label, rest = {}) => ({ id, label, ...rest });
export const REGIME_EVENTS = Object.freeze([
  r("corte-scandalo-reale", "scandalo", ["monarchia-costituzionale", "monarchia-assoluta"], { title: "Un pettegolezzo scuote la Corte", body: "Un giornale racconta le spese di un principe: la Corona è imbarazzata e tutti guardano chi parlerà.", defaultChoice: "tace", choices: [
    c("difendi", "Difendi la famiglia reale", { effects: { stats: { reputation: -0.6 }, regime: { legitimacy: 1, dissent: 1 } } }),
    c("chiedi", "Chiedi trasparenza alla Corte", { cost: { ap: 1 }, effects: { stats: { reputation: 1.2, influence: -0.4 }, regime: { legitimacy: -0.5, dissent: -1 } } }),
    c("tace", "Non commenti", { effects: {} })] }),
  r("corte-nozze-reali", "cerimonie", ["monarchia-costituzionale", "monarchia-assoluta"], { title: "Nozze nella famiglia reale", body: "La Corona prepara una cerimonia solenne: il Paese si divide tra entusiasmo e fastidio per i costi.", defaultChoice: "assente", choices: [
    c("partecipa", "Partecipi alla cerimonia", { cost: { ap: 1 }, effects: { stats: { notoriety: 1.2, popularity: 0.4 }, regime: { legitimacy: 1.5 } } }),
    c("sobrio", "Chiedi sobrietà", { effects: { stats: { reputation: 0.8 }, regime: { dissent: -0.8 } } }),
    c("assente", "Non vai", { effects: { stats: { notoriety: -0.3 } } })] }),
  r("corte-erede-capriccio", "partito", ["monarchia-costituzionale", "monarchia-assoluta"], { title: "L’erede fa discutere", body: "Il giovane erede esprime opinioni che non piacciono alla Corte e piacciono troppo ai giornali.", defaultChoice: "lascia", choices: [
    c("consiglia", "Consigliagli prudenza", { cost: { ap: 1 }, effects: { stats: { influence: 1 }, regime: { stability: 1 } } }),
    c("sostieni", "Lo sostieni in pubblico", { effects: { stats: { popularity: 0.8, influence: -0.6 }, regime: { stability: -1, legitimacy: 0.6 } } }),
    c("lascia", "Lasci correre", { effects: {} })] }),
  r("corte-cortigiani", "partito", ["monarchia-costituzionale", "monarchia-assoluta"], { title: "I cortigiani si dividono", body: "Due fazioni di corte si contendono l’orecchio del Sovrano: chi ti vede vicino all’una si fa un nemico dell’altra.", defaultChoice: "mediazione", choices: [
    c("prima", "Ti schieri con la prima fazione", { cost: { capital: 1 }, effects: { stats: { influence: 1.5 }, regime: { stability: -0.8 } } }),
    c("seconda", "Ti schieri con la seconda", { cost: { capital: 1 }, effects: { stats: { influence: 1.5 }, regime: { stability: -0.8, loyalty: 0.6 } } }),
    c("mediazione", "Proponi un patto tra le fazioni", { cost: { ap: 1 }, effects: { stats: { reputation: 1 }, regime: { stability: 1.5 } } })] }),
  r("corte-appello-repubblicano", "sociale", ["monarchia-costituzionale", "monarchia-assoluta"], { title: "Un appello repubblicano", body: "Intellettuali e sindacati chiedono un referendum sulla forma dello Stato: i giornali ne parlano per giorni.", defaultChoice: "rinvia", choices: [
    c("ascolti", "Ascolti i promotori", { cost: { ap: 1 }, effects: { stats: { reputation: 1, popularity: 0.8 }, regime: { dissent: -0.8, legitimacy: -0.6 } } }),
    c("respingi", "Difendi la Corona", { effects: { stats: { influence: 0.6 }, regime: { legitimacy: 0.8, dissent: 1.2, opposition: 0.8 } } }),
    c("rinvia", "Rinvii", { effects: {} })] }),
  r("assoluta-decreto-reale", "governo", ["monarchia-assoluta"], { title: "Un decreto del Sovrano", body: "Il Sovrano firma un decreto senza passare da alcuna assemblea: i ministri attendono di sapere come applicarlo.", defaultChoice: "modera", choices: [
    c("applica", "Lo fai applicare con zelo", { cost: { ap: 1 }, effects: { stats: { influence: 1.2 }, regime: { loyalty: 1, dissent: 1.4 } } }),
    c("modera", "Lo applichi con discrezione", { effects: { stats: { reputation: 0.5 }, regime: { dissent: 0.3 } } }),
    c("ritarda", "Lo lasci arenare negli uffici", { effects: { stats: { influence: -0.8 }, regime: { loyalty: -0.8, dissent: -0.4 } } })] }),
  r("assoluta-petizione-sudditi", "sociale", ["monarchia-assoluta"], { title: "I sudditi presentano una supplica", body: "Una delegazione di contadini e artigiani chiede alla Corona di ridurre i tributi: nessuna assemblea può riceverla.", defaultChoice: "rimandi", choices: [
    c("porti", "La porti al Sovrano", { cost: { ap: 1, capital: 1 }, effects: { stats: { popularity: 1.6, influence: 0.6 }, regime: { dissent: -1.5, legitimacy: 0.8 } } }),
    c("rimandi", "La rimandi al ministro", { effects: { regime: { dissent: 0.6 } } }),
    c("disperdi", "Fai disperdere la delegazione", { effects: { stats: { reputation: -1.2 }, regime: { repression: 2, dissent: 1.8, resentment: 1.5 } } })] }),
  r("regime-parata-nazionale", "cerimonie", ["dittatura", "regime-autoritario", "giunta-militare"], { title: "Una parata nazionale", body: "Il regime prepara una grande parata: la piazza sarà piena, ma non tutti ci vanno di loro volontà.", defaultChoice: "partecipi", choices: [
    c("guida", "Guidi la delegazione", { cost: { ap: 1 }, effects: { stats: { notoriety: 1.6, influence: 0.8 }, regime: { legitimacy: 1.5, dissent: 0.6 } } }),
    c("partecipi", "Partecipi in seconda fila", { effects: { stats: { notoriety: 0.4 }, regime: { legitimacy: 0.5 } } }),
    c("evita", "Trovi un impegno altrove", { effects: { stats: { influence: -0.6 }, regime: { loyalty: -0.5 } } })] }),
  r("regime-epurazione-voci", "partito", ["dittatura", "regime-autoritario", "giunta-militare"], { title: "Corrono voci di epurazione", body: "Si dice che un gruppo di funzionari sarà rimosso: la paura fa tacere, ma anche cercare alleati.", defaultChoice: "dimentichi", choices: [
    c("protegge", "Proteggi un funzionario fedele", { cost: { capital: 1 }, effects: { stats: { influence: 1, reputation: 0.6 }, regime: { loyalty: -0.5, stability: 0.5 } } }),
    c("firmi", "Firmi l’elenco", { effects: { stats: { influence: 1.4, reputation: -1.2 }, regime: { loyalty: 1.2, repression: 1.5, resentment: 1.2 } } }),
    c("dimentichi", "Fai finta di non sapere", { effects: {} })] }),
  r("regime-giornale-censurato", "media", ["dittatura", "regime-autoritario", "giunta-militare"], { title: "Un giornale viene censurato", body: "Un quotidiano è sospeso per un articolo critico: i lettori protestano in silenzio e i colleghi aspettano di capire.", defaultChoice: "silenzio", choices: [
    c("difendi", "Chiedi di riaprirlo", { cost: { capital: 1 }, effects: { stats: { reputation: 1.4, influence: -0.6 }, regime: { dissent: -1, repression: -1, loyalty: -0.4 } } }),
    c("approvi", "Approvi la sospensione", { effects: { stats: { reputation: -0.8, influence: 0.6 }, regime: { repression: 1.2, dissent: 0.8, loyalty: 0.5 } } }),
    c("silenzio", "Resti in silenzio", { effects: {} })] }),
  r("regime-sciopero-clandestino", "sociale", ["dittatura", "regime-autoritario", "giunta-militare"], { title: "Uno sciopero clandestino", body: "Gli operai di una fabbrica si fermano senza annunci: la polizia aspetta ordini e il padrone chiede il pugno duro.", defaultChoice: "attendi", choices: [
    c("tratta", "Apri una trattativa", { cost: { ap: 1 }, effects: { stats: { popularity: 1.2, reputation: 0.8 }, regime: { dissent: -1.5, loyalty: -0.5 } } }),
    c("reprimi", "Fai intervenire la polizia", { effects: { stats: { reputation: -1.4 }, regime: { repression: 2.2, dissent: 1.5, resentment: 2, loyalty: 0.8 } } }),
    c("attendi", "Attendi", { effects: { regime: { dissent: 0.5 } } })] }),
  r("regime-ufficiale-malcontento", "partito", ["dittatura", "regime-autoritario", "giunta-militare"], { title: "Un ufficiale è scontento", body: "Un comandante di rango lamenta di essere stato scavalcato: potrebbe essere un alleato prezioso, o un problema.", defaultChoice: "ignora", choices: [
    c("incontri", "Lo incontri in privato", { cost: { ap: 1 }, effects: { stats: { influence: 1.2 }, regime: { loyalty: 1.5 } } }),
    c("promuovi", "Ne sostieni la promozione", { cost: { capital: 1 }, effects: { stats: { influence: 0.8 }, regime: { loyalty: 2.2, resentment: 0.4 } } }),
    c("ignora", "Lo ignori", { effects: { regime: { loyalty: -1.2 } } })] }),
  r("regime-elezioni-di-facciata", "elezioni", ["dittatura", "regime-autoritario", "giunta-militare"], { title: "Si annunciano elezioni di facciata", body: "Il regime annuncia un voto con lista unica: l’opposizione chiama al boicottaggio.", defaultChoice: "silenzio", choices: [
    c("sostieni", "Sostieni la lista", { cost: { ap: 1 }, effects: { stats: { notoriety: 1 }, regime: { legitimacy: 1.2, dissent: 1 } } }),
    c("apri", "Chiedi più liste", { cost: { capital: 1 }, effects: { stats: { reputation: 1.2, influence: -0.6 }, regime: { legitimacy: -0.4, dissent: -1.2, opposition: 0.6 } } }),
    c("silenzio", "Non ti esponi", { effects: {} })] }),
  r("crisi-ultimatum-comandi", "crisi", ["repubblica-in-crisi"], { title: "Un ultimatum dei comandi", body: "Gli alti comandi chiedono che il Governo «riporti l’ordine» entro dieci giorni: nessuno dice cosa accadrà dopo.", defaultChoice: "attendi", choices: [
    c("rifiuti", "Respingi pubblicamente l’ultimatum", { cost: { capital: 1 }, effects: { stats: { reputation: 1.6, popularity: 1 }, regime: { legitimacy: 1.2, loyalty: -1.5, stability: -0.8 } } }),
    c("tratti", "Apri un canale con i comandi", { cost: { ap: 1 }, effects: { stats: { influence: 1 }, regime: { loyalty: 1, legitimacy: -1, stability: 0.6 } } }),
    c("attendi", "Aspetti gli eventi", { effects: { regime: { stability: -1 } } })] }),
  r("crisi-piazze-contrapposte", "sociale", ["repubblica-in-crisi"], { title: "Due piazze si fronteggiano", body: "Manifestanti pro e contro il Governo riempiono due piazze vicine: basta una scintilla perché degeneri.", defaultChoice: "cordone", choices: [
    c("appello", "Lanci un appello alla calma", { cost: { ap: 1 }, effects: { stats: { reputation: 1.2, popularity: 0.8 }, regime: { dissent: -1.5, stability: 0.8 } } }),
    c("cordone", "Chiedi di tenere separate le piazze", { effects: { stats: { influence: 0.6 }, regime: { repression: 0.8, dissent: -0.4 } } }),
    c("parli", "Parli alla tua piazza", { effects: { stats: { popularity: 1.5, notoriety: 1.4 }, regime: { dissent: 1.4, stability: -1.2 } } })] }),
  r("crisi-giudici-intimiditi", "scandalo", ["repubblica-in-crisi"], { title: "I giudici ricevono minacce", body: "Una corte che deve decidere sulla legittimità di un atto del Governo riceve lettere minatorie.", defaultChoice: "taci", choices: [
    c("proteggi", "Chiedi una scorta per i giudici", { cost: { capital: 1 }, effects: { stats: { reputation: 1.4 }, regime: { legitimacy: 1.5, stability: 0.6 } } }),
    c("condanni", "Condanni le minacce in pubblico", { effects: { stats: { reputation: 0.8, notoriety: 0.6 }, regime: { legitimacy: 0.6 } } }),
    c("taci", "Non intervieni", { effects: { regime: { legitimacy: -1 } } })] }),
  r("crisi-generale-silenzioso", "partito", ["repubblica-in-crisi"], { title: "Un generale tace", body: "Un comandante che tutti ritengono decisivo non ha preso posizione: una parola sua basterebbe a spostare gli equilibri.", defaultChoice: "attendi", choices: [
    c("sondi", "Mandi un messaggero", { cost: { ap: 1 }, effects: { stats: { influence: 1 }, regime: { loyalty: 1.2, opposition: -0.5 } } }),
    c("incontri", "Lo incontri di persona", { cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 1.5, experience: 0.8 }, regime: { loyalty: 2, stability: 0.8 } } }),
    c("attendi", "Aspetti che parli lui", { effects: {} })] }),
  r("crisi-referendum-poteri", "parlamento", ["repubblica-in-crisi"], { title: "Si parla di poteri straordinari", body: "Una parte della maggioranza propone poteri speciali «per fronteggiare la crisi»: l’altra teme una scorciatoia.", defaultChoice: "limiti", choices: [
    c("sostieni", "Sostieni i poteri speciali", { cost: { capital: 1 }, effects: { stats: { influence: 1.2, reputation: -0.8 }, regime: { stability: 1.5, legitimacy: -1.8, repression: 1 } } }),
    c("limiti", "Chiedi limiti e scadenza", { cost: { ap: 1 }, effects: { stats: { reputation: 1.2 }, regime: { legitimacy: 0.8, stability: 0.4 } } }),
    c("contrasti", "Voti contro", { effects: { stats: { reputation: 1.4, influence: -0.6 }, regime: { legitimacy: 1.2, stability: -0.8 } } })] })
]);
export const REGIME_EVENT_IDS = Object.freeze(REGIME_EVENTS.map(item => item.id));
