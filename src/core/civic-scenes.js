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
  return { kind: scene.kind, title: spec.title, intro: spec.intro, setting: spec.setting, crowd: spec.crowd, beat: scene.beat, beats: spec.beats.length, done: scene.done, question: beat ? beat.q.replace('{demand}', scene.demand || 'più attenzione.') : null, choices: beat ? beat.choices.map(item => ({ id: item.id, label: item.label })) : [], lines: scene.lines, groupLabel: scene.groupLabel, fx: scene.fx };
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
  'colpo-di-stato': { title: 'Colpo di Stato', frames: ['Nella notte i blindati circondano il palazzo del governo.', 'All’alba la radio di Stato legge un proclama dei militari.', '{name} guida la giunta: {other} è deposto.'] },
  transizione: { title: 'La transizione', frames: ['La giunta firma il decreto che convoca le elezioni.', 'I partiti tornano nelle piazze, i prigionieri politici escono.', '{name} accompagna il Paese verso istituzioni libere.'] },
  insediamento: { title: 'Insediamento del Presidente', frames: ['Le Camere riunite in seduta comune.', 'Il giuramento sulla Costituzione, poi il messaggio al Paese.', '{name} è il Presidente della Repubblica.'] }
});
// cast: who is on the stage of the ceremony — the protagonist (name, title, `player` when it is the player) and who officiates or loses the power (name, title); stored with the shot, so
// a cinematic seen later shows the people of that day. A shot saved before the cast simply has none (the view draws its emblem).
export const cinematicOf = (kind, name, date, { cast = null, other = '' } = {}) => CINEMATICS[kind] ? { id: `${kind}|${date}|${hashOf(name)}`, kind, title: CINEMATICS[kind].title, frames: CINEMATICS[kind].frames.map(text => text.replace('{name}', name).replace('{other}', other || 'il vecchio capo')), date, ...(cast ? { cast } : {}) } : null;
const castMember = (id, name, title, extra = {}) => ({ id: `cine-${hashOf(`${id}|${name}`)}`, name: String(name ?? ''), title, ...extra });
// what changed this week that deserves a cinematic (before → after)
export function cinematicsBetween(before, after, date) {
  const out = [];
  const regimeBefore = before?.regime, regimeAfter = after?.regime;
  const headBefore = regimeBefore?.head?.name, headAfter = regimeAfter?.head?.name;
  const playerName = [after?.career?.firstName, after?.career?.lastName].filter(Boolean).join(' ') || 'Il nuovo Presidente del Consiglio';
  const formChanged = regimeBefore?.form && regimeAfter?.form && regimeBefore.form !== regimeAfter.form;
  // a coup that took the power (the form became a junta) and a junta that hands it back are not a «succession»: they have their own ceremony
  if (formChanged && regimeAfter.form === 'giunta-militare' && headAfter) out.push(cinematicOf('colpo-di-stato', headAfter, date, { other: headBefore, cast: [castMember('golpe', headAfter, regimeAfter.head.title ?? 'Capo della giunta', { uniform: 'militare', player: Boolean(regimeAfter.head.player), ...(/^(Gen\.|Generale)\s/.test(headAfter) ? { gender: 'uomo' } : {}) }), castMember('deposto', headBefore ?? '', regimeBefore.head?.title ?? 'Capo deposto', { player: Boolean(regimeBefore.head?.player), crown: /monarchia/.test(regimeBefore.form ?? '') })] }));
  else if (formChanged && regimeAfter.form === 'transizione-democratica') out.push(cinematicOf('transizione', headAfter ?? headBefore ?? 'La giunta', date, { cast: [castMember('transizione', headAfter ?? headBefore ?? '', regimeAfter.head?.title ?? 'Capo della giunta', { uniform: regimeBefore.form === 'giunta-militare' ? 'militare' : null }), castMember('popolo', playerName, 'Tu', { player: true })] }));
  else if (headAfter && headBefore && headAfter !== headBefore) {
    const crown = /monarchia/.test(regimeAfter.form ?? '');
    out.push(cinematicOf(crown ? 'incoronazione' : 'successione', headAfter, date, { cast: [castMember('capo', headAfter, regimeAfter.head.title ?? (crown ? 'Sovrano' : 'Capo dello Stato'), { crown, player: Boolean(regimeAfter.head.player) }), castMember('officiante', crown ? 'Arcivescovo' : (headBefore ?? ''), crown ? 'Officia il rito' : 'Il predecessore')] }));
  }
  const govBefore = before?.parliament?.government, govAfter = after?.parliament?.government;
  if (govAfter && ['active'].includes(govAfter.status) && (govAfter.id ?? govAfter.formedAt) !== (govBefore?.id ?? govBefore?.formedAt) && govAfter.primeMinister === 'player') {
    const crown = /monarchia/.test(regimeAfter?.form ?? '');
    const officiant = crown ? castMember('sovrano', regimeAfter?.head?.name ?? 'Il Sovrano', regimeAfter?.head?.title ?? 'Sovrano', { crown: true }) : castMember('quirinale', after?.presidency?.incumbent?.name ?? 'Il Presidente della Repubblica', 'Presidente della Repubblica');
    out.push(cinematicOf(crown ? 'giuramento-corona' : 'giuramento', playerName, date, { cast: [castMember('premier', playerName, 'Presidente del Consiglio', { player: true }), officiant] }));
  }
  const presBefore = before?.presidency?.incumbent, presAfter = after?.presidency?.incumbent;
  if (presAfter && presAfter.kind === 'giocatore' && presBefore?.kind !== 'giocatore') out.push(cinematicOf('insediamento', presAfter.name ?? 'Il nuovo Presidente', date, { cast: [castMember('presidente', presAfter.name ?? 'Il nuovo Presidente', 'Presidente della Repubblica', { player: true }), castMember('camera', 'Presidente della Camera', 'Presiede la seduta comune')] }));
  return out.filter(Boolean);
}
// The people of a country scene: who the player faces, with a name, a title and the place, stable for that scene (its kind, week and group), so a scene resumed keeps its faces.
// The regime scenes put the real head of the regime (or the plotting general) in front of the player; the civic ones a person of the group, the committee or the square.
const FIRST = { m: ['Marco', 'Paolo', 'Stefano', 'Andrea', 'Luca', 'Giorgio', 'Roberto'], f: ['Anna', 'Chiara', 'Francesca', 'Laura', 'Silvia', 'Elena', 'Giulia'] };
const LAST = ['Ferrari', 'Galli', 'Rinaldi', 'Moretti', 'Fabbri', 'Bernardi', 'Colombo', 'Testa', 'Sartori', 'Marini', 'Leone', 'Pellegrini'];
export function sceneCounterpart(scene, { regime = null } = {}) {
  if (!scene) return null;
  const h = hashOf(`${scene.kind}|${scene.week}|${scene.group ?? ''}`);
  const female = h % 2 === 0;
  const name = `${(female ? FIRST.f : FIRST.m)[h % 7]} ${LAST[(h >>> 4) % LAST.length]}`;
  const person = (title, place, extra = {}) => ({ id: `cs-${scene.kind}-${h}`, name, gender: female ? 'donna' : 'uomo', title, place, ...extra });
  const head = regime?.head && !regime.ended ? regime.head : null;
  const headPerson = (place, extra = {}) => ({ id: `cs-capo-${hashOf(head.name)}`, name: head.name, title: head.title ?? 'Capo dello Stato', place, crown: /monarchia/.test(regime.form ?? ''), uniform: regime.form === 'giunta-militare' ? 'militare' : null, ...(/^(Gen\.|Generale)\s/.test(head.name) ? { gender: 'uomo' } : {}), ...extra });
  switch (scene.kind) {
    case 'udienza': return person(female ? 'Presidente della commissione' : 'Presidente della commissione', 'Aula della commissione');
    case 'incontro-gruppo': return person(`Portavoce · ${scene.groupLabel ?? 'gruppo sociale'}`, `Sede · ${scene.groupLabel ?? 'gruppo sociale'}`);
    case 'assemblea': return person(female ? 'Moderatrice dell’assemblea' : 'Moderatore dell’assemblea', 'Piazza del municipio');
    case 'golpe': return regime?.coup?.leader ? { id: `cs-golpe-${hashOf(regime.coup.leader)}`, name: regime.coup.leader, gender: 'uomo', title: 'Capo dei congiurati', place: 'Palazzo del governo · notte', uniform: 'militare' } : person('Ufficiale dei congiurati', 'Palazzo del governo · notte', { uniform: 'militare' });
    case 'piazza': return person(female ? 'Portavoce dei manifestanti' : 'Portavoce dei manifestanti', 'Piazza centrale della capitale');
    case 'trattativa': return head && !head.player ? headPerson('Una sala riservata') : person(female ? 'Leader dell’opposizione' : 'Leader dell’opposizione', 'Una sala riservata');
    case 'crisi-palazzo': return head && !head.player ? headPerson('Palazzo del potere') : person(female ? 'Capo di gabinetto' : 'Capo di gabinetto', 'Palazzo del potere');
    default: return person('Interlocutore', 'Sala');
  }
}
