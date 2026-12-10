// SCENES OF THE COUNTRY: short playable scenes (three beats, three choices each) for the civic and institutional life — a hearing in committee, a meeting with a social group, an
// administrative assembly in front of an animated crowd — and for the regimes — the night of the coup, the square in protest, the negotiation with the opposition, the crisis
// at the palace. Every choice moves the REAL engines: the civic engine (groups, administration, media, justice), the society (trust) and the regime meters; the scene ends with an
// outcome written in the chronicle and in the chain of causes. A scene costs one day of the week to start (the price is said on the button) and can be left at any beat: leaving
// it applies only what was already chosen. Then the CINEMATICS: automatic, skippable sequences (coronation, succession, oath of the Government, inauguration of the President),
// queued by the store when the event happens; they change nothing — they show what happened.
// Pure: the store keeps state.countryScene and state.cinematics and applies the effects this module returns.
const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value));
const round1 = value => Math.round(value * 10) / 10;
const hashOf = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };

// fx keys: group:<id> (stance of a social group), efficiency (administration), freedom/scrutiny (media), independence (justice), trust, satisfaction (society),
// legitimacy/stability/loyalty/dissent/opposition/repression/resentment (regime meters), stabilityGov (the Government)
export const COUNTRY_SCENES = Object.freeze({
  udienza: {
    family: 'civica', title: 'Audizione in commissione', setting: 'commissione', crowd: 0, needs: 'parliament',
    intro: 'La commissione ascolta i dirigenti del ministero sul ritardo dei pagamenti alle imprese. Le telecamere della web-tv sono accese.',
    beats: [
      { q: 'Il direttore generale minimizza: «Siamo nei tempi medi europei».', choices: [
        { id: 'dati', label: 'Lo incalzi con i dati dei ritardi', fx: { efficiency: 1.5, scrutiny: 2, 'group:imprese': 4 }, line: 'Hai messo il ministero davanti ai suoi numeri.' },
        { id: 'collabora', label: 'Proponi un tavolo tecnico', fx: { efficiency: 2.5, 'group:imprese': 2 }, line: 'Il tavolo tecnico parte la settimana prossima.' },
        { id: 'show', label: 'Fai un intervento per le telecamere', fx: { scrutiny: 4, trust: -0.2 }, line: 'Il tuo intervento gira sui social, il ministero si irrigidisce.' }] },
      { q: 'Un sindacalista chiede la parola: i dipendenti sono pochi e senza strumenti.', choices: [
        { id: 'ascolta', label: 'Gli dai la parola', fx: { 'group:sindacati': 5, efficiency: 0.5 }, line: 'Il sindacato apprezza l’ascolto.' },
        { id: 'digitale', label: 'Chiedi un piano di digitalizzazione', fx: { efficiency: 2, 'group:sindacati': -2 }, line: 'Il piano digitale entra nella risoluzione.' },
        { id: 'taglia', label: 'Tagli corto: i tempi sono stretti', fx: { 'group:sindacati': -5 }, line: 'Il sindacato esce dall’aula contrariato.' }] },
      { q: 'Il presidente chiede una sintesi per la risoluzione finale.', choices: [
        { id: 'scadenze', label: 'Scadenze precise e controlli', fx: { efficiency: 3, independence: 1, trust: 0.3 }, line: 'La risoluzione fissa scadenze e controlli.' },
        { id: 'fondi', label: 'Più fondi al ministero', fx: { efficiency: 2, satisfaction: 0.2, 'group:sindacati': 3 }, line: 'La risoluzione chiede più risorse.' },
        { id: 'rinvio', label: 'Un rinvio per approfondire', fx: { trust: -0.3 }, line: 'Tutto rinviato: la stampa parla di occasione persa.' }] }
    ]
  },
  'incontro-gruppo': {
    family: 'civica', title: 'Incontro con un gruppo sociale', setting: 'sala', crowd: 14,
    intro: 'Una delegazione entra con le sue richieste scritte. Dietro di loro, altri aspettano fuori.',
    beats: [
      { q: 'Aprono con la loro richiesta principale: {demand}', choices: [
        { id: 'impegno', label: 'Prendi un impegno preciso', fx: { 'group:@': 8, trust: 0.2 }, line: 'Hai preso un impegno: ora lo ricorderanno.' },
        { id: 'ascolto', label: 'Ascolti e prendi appunti', fx: { 'group:@': 3 }, line: 'Si sentono ascoltati, non ancora convinti.' },
        { id: 'realismo', label: 'Spieghi i limiti di bilancio', fx: { 'group:@': -3, trust: 0.2 }, line: 'Apprezzano la franchezza, non la risposta.' }] },
      { q: 'Uno di loro alza la voce: «Ce l’avete promesso anche l’anno scorso».', choices: [
        { id: 'calma', label: 'Riconosci gli errori passati', fx: { 'group:@': 4 }, line: 'Il tono si abbassa.' },
        { id: 'difendi', label: 'Difendi il lavoro fatto', fx: { 'group:@': -4, scrutiny: 1 }, line: 'La discussione si accende.' },
        { id: 'tavolo', label: 'Proponi un tavolo permanente', fx: { 'group:@': 5, efficiency: 0.5 }, line: 'Il tavolo permanente è fissato.' }] },
      { q: 'Fuori ci sono i giornalisti: cosa dici uscendo?', choices: [
        { id: 'insieme', label: '«Lavoriamo insieme»', fx: { 'group:@': 3, trust: 0.3 }, line: 'L’incontro va sui giornali come un passo avanti.' },
        { id: 'nessuna', label: 'Nessuna dichiarazione', fx: {}, line: 'Esci senza dire nulla.' },
        { id: 'merito', label: 'Ti prendi il merito', fx: { 'group:@': -2, scrutiny: 2 }, line: 'La delegazione non gradisce il tuo protagonismo.' }] }
    ]
  },
  assemblea: {
    family: 'civica', title: 'Assemblea pubblica', setting: 'piazza', crowd: 40,
    intro: 'La sala del consiglio non basta: l’assemblea si sposta in piazza. Centinaia di persone, i microfoni che fischiano.',
    beats: [
      { q: 'Il primo intervento attacca: servizi lenti, uffici chiusi, nessuno risponde.', choices: [
        { id: 'scuse', label: 'Chiedi scusa e prometti orari più lunghi', fx: { efficiency: 1, satisfaction: 0.3, trust: 0.2 }, line: 'La piazza applaude a metà.' },
        { id: 'numeri', label: 'Mostri i numeri dei miglioramenti', fx: { trust: 0.1, scrutiny: 1 }, line: 'Qualcuno fischia, qualcuno annuisce.' },
        { id: 'colpa', label: 'Dai la colpa a chi c’era prima', fx: { trust: -0.4 }, line: 'La piazza rumoreggia.' }] },
      { q: 'Una madre chiede della scuola del quartiere, chiusa per lavori da due anni.', choices: [
        { id: 'data', label: 'Dai una data per la riapertura', fx: { satisfaction: 0.5, 'group:studenti': 4 }, line: 'Una data detta in piazza: ora va rispettata.' },
        { id: 'sopralluogo', label: 'Proponi un sopralluogo insieme', fx: { 'group:studenti': 3, trust: 0.2 }, line: 'Il sopralluogo è fissato per sabato.' },
        { id: 'tecnici', label: 'Rimandi ai tecnici', fx: { trust: -0.2 }, line: 'La risposta non convince.' }] },
      { q: 'In chiusura, il comitato di quartiere chiede un impegno scritto.', choices: [
        { id: 'firma', label: 'Firmi davanti a tutti', fx: { trust: 0.5, efficiency: 1, 'group:pensionati': 3 }, line: 'Hai firmato: la piazza ti applaude.' },
        { id: 'delibera', label: 'Prometti una delibera', fx: { trust: 0.2 }, line: 'La delibera è promessa per il mese prossimo.' },
        { id: 'esci', label: 'Chiudi l’assemblea', fx: { trust: -0.3, 'group:pensionati': -2 }, line: 'Te ne vai tra i fischi.' }] }
    ]
  },
  golpe: {
    family: 'regime', title: 'La notte del colpo di Stato', setting: 'palazzo', crowd: 10, needs: 'regime',
    intro: 'Le tre del mattino. I carri sono davanti alla radio di Stato, i telefoni del palazzo squillano a vuoto.',
    beats: [
      { q: 'Il capo di stato maggiore chiede ordini.', choices: [
        { id: 'lealisti', label: 'Chiami i reparti leali', fx: { loyalty: 4, repression: 3, stability: 2 }, line: 'I reparti leali circondano il palazzo.' },
        { id: 'tratta', label: 'Mandi un emissario ai golpisti', fx: { loyalty: -2, opposition: -2, stability: 1 }, line: 'L’emissario parte nella notte.' },
        { id: 'fuggi', label: 'Prepari la fuga', fx: { loyalty: -6, legitimacy: -4 }, line: 'L’auto aspetta sul retro.' }] },
      { q: 'La radio trasmette un proclama dei golpisti.', choices: [
        { id: 'tv', label: 'Parli al Paese dalla televisione', fx: { legitimacy: 4, dissent: -2 }, line: 'Il tuo messaggio arriva prima dell’alba.' },
        { id: 'piazza', label: 'Chiami la gente in piazza', fx: { opposition: -3, dissent: 3, legitimacy: 2 }, line: 'Le piazze si riempiono.' },
        { id: 'silenzio', label: 'Resti in silenzio', fx: { legitimacy: -3 }, line: 'Il silenzio del palazzo pesa.' }] },
      { q: 'All’alba i golpisti esitano. Ultima mossa.', choices: [
        { id: 'perdona', label: 'Amnistia per chi si arrende', fx: { loyalty: 3, resentment: -3, stability: 3 }, line: 'Molti depongono le armi.' },
        { id: 'punisci', label: 'Arresti e processi', fx: { repression: 6, resentment: 4, stability: 2 }, line: 'Gli arresti cominciano all’alba.' },
        { id: 'elezioni', label: 'Prometti elezioni', fx: { legitimacy: 5, loyalty: -2, opposition: 2 }, line: 'La promessa di elezioni divide i golpisti.' }] }
    ]
  },
  piazza: {
    family: 'regime', title: 'La piazza in rivolta', setting: 'piazza', crowd: 46, needs: 'regime',
    intro: 'Decine di migliaia in piazza. Gli slogan arrivano fino alle finestre del palazzo.',
    beats: [
      { q: 'Il prefetto chiede se disperdere la folla.', choices: [
        { id: 'contieni', label: 'Contenere senza cariche', fx: { dissent: -1, repression: 1 }, line: 'La polizia fa cordone, nessuna carica.' },
        { id: 'disperdi', label: 'Disperdere la piazza', fx: { dissent: -4, repression: 6, resentment: 5, legitimacy: -3 }, line: 'Le cariche svuotano la piazza; le immagini fanno il giro del mondo.' },
        { id: 'lascia', label: 'Lasciarli manifestare', fx: { opposition: 2, legitimacy: 2 }, line: 'La piazza resta, pacifica.' }] },
      { q: 'I leader della protesta chiedono di essere ricevuti.', choices: [
        { id: 'ricevi', label: 'Li ricevi a palazzo', fx: { dissent: -3, opposition: 1, legitimacy: 2 }, line: 'L’incontro dura tre ore.' },
        { id: 'arresta', label: 'Li fai arrestare', fx: { repression: 5, resentment: 6, opposition: -2 }, line: 'Gli arresti infiammano la protesta.' },
        { id: 'ignora', label: 'Li ignori', fx: { dissent: 2 }, line: 'La protesta continua.' }] },
      { q: 'La notte cala. Cosa concedi?', choices: [
        { id: 'riforma', label: 'Una riforma promessa', fx: { dissent: -4, legitimacy: 3, loyalty: -1 }, line: 'La promessa raffredda la piazza.' },
        { id: 'coprifuoco', label: 'Il coprifuoco', fx: { dissent: -2, repression: 4, resentment: 3 }, line: 'Il coprifuoco svuota le strade.' },
        { id: 'nulla', label: 'Niente', fx: { dissent: 3, opposition: 2 }, line: 'La piazza annuncia che tornerà.' }] }
    ]
  },
  trattativa: {
    family: 'regime', title: 'La trattativa segreta', setting: 'sala', crowd: 4, needs: 'regime',
    intro: 'Una villa fuori città. Al tavolo l’opposizione, un vescovo come garante, i tuoi emissari.',
    beats: [
      { q: 'L’opposizione chiede la liberazione dei detenuti politici.', choices: [
        { id: 'concedi', label: 'Concedi', fx: { resentment: -5, legitimacy: 3, loyalty: -2 }, line: 'I primi detenuti escono la sera stessa.' },
        { id: 'meta', label: 'Solo una parte', fx: { resentment: -2, opposition: 1 }, line: 'Un gesto, non una svolta.' },
        { id: 'no', label: 'Rifiuti', fx: { opposition: 2, dissent: 2 }, line: 'L’opposizione minaccia di lasciare il tavolo.' }] },
      { q: 'Chiedono una data per elezioni libere.', choices: [
        { id: 'data', label: 'Dai una data', fx: { legitimacy: 5, opposition: 3, loyalty: -3 }, line: 'La data è fissata.' },
        { id: 'commissione', label: 'Una commissione costituente', fx: { legitimacy: 3, stability: 1 }, line: 'Nasce la commissione costituente.' },
        { id: 'rinvio', label: 'Rinvii', fx: { dissent: 2, legitimacy: -1 }, line: 'La trattativa si raffredda.' }] },
      { q: 'Il garante propone un comunicato congiunto.', choices: [
        { id: 'firma', label: 'Firmi', fx: { legitimacy: 3, dissent: -3, stability: 2 }, line: 'Il comunicato congiunto esce in serata.' },
        { id: 'riserva', label: 'Firmi con riserva', fx: { legitimacy: 1 }, line: 'Un comunicato pieno di distinguo.' },
        { id: 'rompi', label: 'Rompi la trattativa', fx: { opposition: 3, dissent: 3, repression: 2 }, line: 'La trattativa è finita.' }] }
    ]
  },
  'crisi-palazzo': {
    family: 'regime', title: 'Crisi a palazzo', setting: 'palazzo', crowd: 6, needs: 'regime',
    intro: 'Il consiglio ristretto è spaccato: i generali da una parte, i tecnocrati dall’altra, la corte in mezzo.',
    beats: [
      { q: 'I generali chiedono più fondi e più poteri.', choices: [
        { id: 'concedi', label: 'Concedi', fx: { loyalty: 5, legitimacy: -2, satisfaction: -0.3 }, line: 'I generali sono soddisfatti, il bilancio meno.' },
        { id: 'parte', label: 'Una parte', fx: { loyalty: 2 }, line: 'Un compromesso che non convince nessuno.' },
        { id: 'no', label: 'Rifiuti', fx: { loyalty: -5, stability: -2 }, line: 'I generali escono senza salutare.' }] },
      { q: 'I tecnocrati propongono un piano di riforme economiche.', choices: [
        { id: 'riforme', label: 'Approvi il piano', fx: { satisfaction: 0.5, legitimacy: 2, loyalty: -1 }, line: 'Il piano parte.' },
        { id: 'parziale', label: 'Solo le misure popolari', fx: { satisfaction: 0.3, dissent: -1 }, line: 'Le misure popolari passano.' },
        { id: 'rinvia', label: 'Rinvii', fx: { stability: -1 }, line: 'I tecnocrati minacciano le dimissioni.' }] },
      { q: 'Bisogna scegliere chi esce dal consiglio.', choices: [
        { id: 'generale', label: 'Il generale più ambizioso', fx: { loyalty: -2, stability: 3, opposition: -1 }, line: 'Il generale è mandato in un’ambasciata lontana.' },
        { id: 'tecnocrate', label: 'Il tecnocrate più critico', fx: { loyalty: 2, legitimacy: -2 }, line: 'Il tecnocrate si dimette con una lettera durissima.' },
        { id: 'nessuno', label: 'Nessuno', fx: { stability: -2 }, line: 'Il consiglio resta spaccato.' }] }
    ]
  }
});
export const COUNTRY_SCENE_RULES = Object.freeze({ ap: 1, cooldownWeeks: 3 });

// which scenes the player can start now: the civic ones in any form where the institution exists (the hearing needs a Parliament), the regime ones only under a regime
export function countrySceneList(state, { hasParliament = true, regime = false, week = 0, ap = 0 } = {}) {
  return Object.entries(COUNTRY_SCENES).map(([id, spec]) => {
    const last = state?.countrySceneUses?.[id];
    const wait = last == null ? 0 : Math.max(0, COUNTRY_SCENE_RULES.cooldownWeeks - (week - last));
    const reason = spec.needs === 'regime' && !regime ? null : spec.needs === 'parliament' && !hasParliament ? 'Senza un Parlamento non ci sono audizioni.' : wait ? `Di nuovo possibile tra ${wait} settimane.` : ap < COUNTRY_SCENE_RULES.ap ? 'Non hai giorni a sufficienza.' : null;
    if (spec.needs === 'regime' && !regime) return null;
    if (spec.family === 'civica' && regime && spec.needs === 'parliament' && !hasParliament) return null;
    return { id, title: spec.title, family: spec.family, intro: spec.intro, available: !reason, reason, priceText: `${COUNTRY_SCENE_RULES.ap} giorno` };
  }).filter(Boolean);
}
// the group of the meeting: the most hostile strong one (it is the one that asks to be heard)
export const sceneGroupOf = civic => Object.entries(civic?.groups ?? {}).sort((a, b) => (a[1].stance - a[1].strength / 4) - (b[1].stance - b[1].strength / 4))[0]?.[0] ?? 'sindacati';

export function startCountryScene(kind, { week, date, civic = null, groups = {} } = {}) {
  const spec = COUNTRY_SCENES[kind];
  if (!spec) throw new Error('Scena sconosciuta.');
  const group = kind === 'incontro-gruppo' ? sceneGroupOf(civic) : null;
  return { kind, title: spec.title, family: spec.family, setting: spec.setting, crowd: spec.crowd, group, groupLabel: group ? groups[group]?.label ?? group : null, demand: group ? civic?.groups?.[group]?.demand ?? groups[group]?.demand ?? '' : '', beat: 0, choices: [], fx: {}, lines: [], week, date, seed: `${kind}|${date}`, done: false };
}
const resolveKey = (key, scene) => key.replace('@', scene.group ?? 'sindacati');
export function chooseCountryScene(scene, choiceId) {
  const spec = COUNTRY_SCENES[scene?.kind];
  const beat = spec?.beats[scene.beat];
  const choice = beat?.choices.find(item => item.id === choiceId);
  if (!choice || scene.done) throw new Error('Scelta non valida.');
  const fx = { ...scene.fx };
  for (const [key, value] of Object.entries(choice.fx)) { const k = resolveKey(key, scene); fx[k] = round1((fx[k] ?? 0) + value); }
  const next = { ...scene, beat: scene.beat + 1, choices: [...scene.choices, choiceId], fx, lines: [...scene.lines, choice.line] };
  return { ...next, done: next.beat >= spec.beats.length };
}
export function countrySceneNode(scene) {
  const spec = COUNTRY_SCENES[scene?.kind];
  if (!spec) return null;
  const beat = spec.beats[scene.beat];
  return { title: spec.title, intro: spec.intro, setting: spec.setting, crowd: spec.crowd, beat: scene.beat, beats: spec.beats.length, done: scene.done, question: beat ? beat.q.replace('{demand}', scene.demand || 'più attenzione.') : null, choices: beat ? beat.choices.map(item => ({ id: item.id, label: item.label })) : [], lines: scene.lines, groupLabel: scene.groupLabel, fx: scene.fx };
}
// the effects of a scene on the engines (applied by the store once, at the end or when the player leaves)
export function applyCountryScene(state, scene) {
  let next = state;
  const fx = scene.fx ?? {};
  const civic = next.civic ? structuredClone(next.civic) : null;
  if (civic) {
    for (const [key, value] of Object.entries(fx)) if (key.startsWith('group:')) { const id = key.slice(6); if (civic.groups[id]) civic.groups[id] = { ...civic.groups[id], stance: clamp(civic.groups[id].stance + value, -100, 100), ignoredWeeks: 0 }; }
    if (fx.efficiency) civic.administration = { ...civic.administration, efficiency: clamp(round1(civic.administration.efficiency + fx.efficiency)) };
    if (fx.scrutiny) civic.media = { ...civic.media, scrutiny: clamp(round1(civic.media.scrutiny + fx.scrutiny)) };
    if (fx.freedom) civic.media = { ...civic.media, freedom: clamp(round1(civic.media.freedom + fx.freedom)) };
    if (fx.independence) civic.justice = { ...civic.justice, independence: clamp(round1(civic.justice.independence + fx.independence)) };
    next = { ...next, civic };
  }
  if (next.society && (fx.trust || fx.satisfaction)) next = { ...next, society: { ...next.society, trust: clamp(round1((next.society.trust ?? 50) + (fx.trust ?? 0))), satisfaction: clamp(round1((next.society.satisfaction ?? 50) + (fx.satisfaction ?? 0))) } };
  const meterKeys = ['legitimacy', 'stability', 'loyalty', 'dissent', 'opposition', 'repression', 'resentment'];
  if (next.regime?.meters && meterKeys.some(key => fx[key])) next = { ...next, regime: { ...next.regime, meters: Object.fromEntries(Object.entries(next.regime.meters).map(([key, value]) => [key, fx[key] ? clamp(round1(value + fx[key])) : value])) } };
  return next;
}
export function countrySceneSummary(scene) {
  const fx = scene.fx ?? {};
  const words = { efficiency: 'efficienza della PA', scrutiny: 'attenzione dei media', freedom: 'libertà di stampa', independence: 'indipendenza della giustizia', trust: 'fiducia', satisfaction: 'soddisfazione', legitimacy: 'legittimità', stability: 'stabilità', loyalty: 'fedeltà dell’apparato', dissent: 'dissenso', opposition: 'opposizione', repression: 'repressione', resentment: 'risentimento' };
  return Object.entries(fx).filter(([, value]) => value).map(([key, value]) => `${key.startsWith('group:') ? (scene.groupLabel && key.endsWith(scene.group) ? scene.groupLabel : key.slice(6)) : words[key] ?? key} ${value > 0 ? '+' : '−'}${String(Math.abs(value)).replace('.', ',')}`).join(' · ');
}

// ---------- the cinematics ----------
export const CINEMATICS = Object.freeze({
  incoronazione: { title: 'Incoronazione', frames: ['La cattedrale è piena dall’alba.', 'La corona passa di mano davanti alla corte e agli ambasciatori.', '{name} è il nuovo sovrano.'] },
  successione: { title: 'Successione', frames: ['Il palazzo annuncia la notizia con un comunicato di poche righe.', 'Le guardie cambiano davanti al portone.', '{name} assume la guida del Paese.'] },
  giuramento: { title: 'Giuramento del Governo', frames: ['Il Salone delle Feste del Quirinale.', 'Uno alla volta, i ministri leggono la formula.', '{name} giura nelle mani del Presidente della Repubblica.'] },
  'giuramento-corona': { title: 'Giuramento del Governo', frames: ['La sala del trono del palazzo reale.', 'Uno alla volta, i ministri leggono la formula davanti alla corte.', '{name} giura nelle mani del Sovrano.'] },
  insediamento: { title: 'Insediamento del Presidente', frames: ['Le Camere riunite in seduta comune.', 'Il giuramento sulla Costituzione, poi il messaggio al Paese.', '{name} è il Presidente della Repubblica.'] }
});
export const cinematicOf = (kind, name, date) => CINEMATICS[kind] ? { id: `${kind}|${date}|${hashOf(name)}`, kind, title: CINEMATICS[kind].title, frames: CINEMATICS[kind].frames.map(text => text.replace('{name}', name)), date } : null;
// what changed this week that deserves a cinematic (before → after)
export function cinematicsBetween(before, after, date) {
  const out = [];
  const headBefore = before?.regime?.head?.name, headAfter = after?.regime?.head?.name;
  if (headAfter && headBefore && headAfter !== headBefore) out.push(cinematicOf(/monarchia/.test(after.regime.form ?? '') ? 'incoronazione' : 'successione', headAfter, date));
  const govBefore = before?.parliament?.government, govAfter = after?.parliament?.government;
  if (govAfter && ['active'].includes(govAfter.status) && (govAfter.id ?? govAfter.formedAt) !== (govBefore?.id ?? govBefore?.formedAt) && govAfter.primeMinister === 'player') out.push(cinematicOf(/monarchia/.test(after.regime?.form ?? '') ? 'giuramento-corona' : 'giuramento', after.career?.firstName ? `${after.career.firstName} ${after.career.lastName ?? ''}`.trim() : 'Il nuovo Presidente del Consiglio', date));
  const presBefore = before?.presidency?.incumbent, presAfter = after?.presidency?.incumbent;
  if (presAfter && presAfter.kind === 'giocatore' && presBefore?.kind !== 'giocatore') out.push(cinematicOf('insediamento', presAfter.name ?? 'Il nuovo Presidente', date));
  return out.filter(Boolean);
}
