// Player preferences, kept apart from the career save: they survive new games and loads.
const SETTINGS_KEY = 'politicando.settings.v1';

// The languages a player can choose. Italian and English are complete; French, Spanish and Russian have the phrase book of the interface and of the essential screens, the rest is translated on request (core/i18n.js).
export const AVAILABLE_LANGUAGES = Object.freeze(['it', 'en', 'fr', 'es', 'ru']);
export const isLanguageAvailable = id => AVAILABLE_LANGUAGES.includes(id);
export const SETTINGS_SCHEMA = Object.freeze({
  // the language of the interface: a preference of the browser, apart from every career (see core/i18n.js)
  language: { label: 'Lingua', options: [['it', 'Italiano'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['ru', 'Русский']], default: 'it' },
  // Shown in Settings only while the Christmas theme is on (core/season.js); on by default; the choice is kept with the other preferences (it survives restarts and new careers).
  xmasSnow: { label: 'Neve natalizia', options: [['on', 'Attiva'], ['off', 'Disattivata']], default: 'on', hint: { on: 'La neve cade piano dietro i contenuti.', off: 'Niente neve; luci e decorazioni natalizie restano.' } },
  sound: { label: 'Effetti sonori', options: [['on', 'Attivi'], ['off', 'Disattivati']], default: 'on', hint: { on: 'Tocchi, conferme, avvisi e scene hanno il loro suono.', off: 'Il gioco resta muto: ogni avviso si legge comunque sullo schermo.' } },
  volume: { label: 'Volume', options: [['30', 'Basso'], ['60', 'Medio'], ['100', 'Alto']], default: '60', hint: { 30: 'Suoni appena percepibili.', 60: 'Suoni chiari, senza coprire il resto.', 100: 'Suoni pieni.' } },
  // A short vibration on the confirmations, the failures and the alerts (only on a phone that can vibrate; off until the player turns it on).
  haptics: { label: 'Vibrazione', options: [['on', 'Attiva'], ['off', 'Disattivata']], default: 'off', hint: { on: 'Una breve vibrazione accompagna conferme, errori e avvisi.', off: 'Il telefono non vibra mai.' } },
  // Two independent preferences (never one for both): the motion of the interface (texts, panels, notices, counters, decorative effects) is COMPLETE by default for a NEW player (a player who already used the game and never chose keeps what they had: off — see legacyMotion); the motion of the game scenes (rallies,
  // protests, television, the vote at the polling station, the election night, the Aula and the political scenes) is COMPLETE by default.
  interfaceMotion: { label: 'Animazioni dell’interfaccia', options: [['full', 'Complete'], ['reduced', 'Ridotte'], ['off', 'Disattivate']], default: 'full',
    hint: { full: 'Testi, pannelli, notifiche e contatori si animano.', reduced: 'Movimenti dell’interfaccia più brevi e discreti.', off: 'Testi e pannelli compaiono subito, senza movimenti o effetti decorativi.' } },
  sceneMotion: { label: 'Animazioni delle scene di gioco', options: [['full', 'Complete'], ['reduced', 'Ridotte'], ['off', 'Disattivate']], default: 'full',
    hint: { full: 'Comizi, proteste, studi TV, voto, Notte elettorale e Aula con personaggi in movimento.', reduced: 'Le scene mostrano le pose senza percorsi e movimenti lunghi.', off: 'Le scene mostrano la posizione di ogni momento, senza movimento.' } },
  toasts: { label: 'Messaggi a comparsa', options: [['on', 'Mostra'], ['off', 'Nascondi']], default: 'on', hint: { on: 'Conferme e avvisi compaiono in basso, uno alla volta.', off: 'Compaiono solo gli avvisi importanti, per esempio un’azione non riuscita. Il resto è in Informazione, alla voce Avvisi.' } },
  toastLength: { label: 'Durata dei messaggi', options: [['short', 'Breve'], ['normal', 'Normale'], ['long', 'Lunga']], default: 'normal', hint: { short: 'Spariscono in fretta.', normal: 'Restano il tempo di leggerli con calma.', long: 'Restano più a lungo: utile se leggi piano o con lo zoom.' } },
  // `scoped`: the choice belongs to the account that is signed in (or to the browser when nobody is), so that one account never changes another's; see saveSetting.
  newsPopup: { label: 'Popup notizie settimanali', options: [['on', 'Attivo'], ['off', 'Disattivato']], default: 'on', scoped: true,
    hint: { on: 'Ogni settimana compare un riepilogo delle notizie principali.', off: 'Nessun riepilogo automatico: le notizie restano in Informazione e nella Home.' } },
  // The promotions (ui/pass-promo.js): the card of the menu, the window of the day and the bar of the Pass, one a day in all. Off = neither; the Pass stays in the shop and in the profile.
  promotions: { label: 'Promozioni nel gioco', options: [['on', 'Mostra'], ['off', 'Non mostrare']], default: 'on', hint: { on: 'Al massimo una al giorno, mai durante una partita, una scena, un voto o il Multiplayer.', off: 'Nessuna promozione: Pass e prodotti restano nel Negozio e nel tuo profilo.' } },
  electionNight: { label: 'Notte Elettorale', options: [['on', 'Da giocare ora per ora'], ['off', 'Salta (risultato subito)']], default: 'on', hint: { on: 'Alla fine di ogni voto vivi le dodici ore dello scrutinio in diretta.', off: 'Il risultato viene registrato subito, senza la giornata elettorale.' } },
  weeklyReport: { label: 'Resoconto a fine settimana', options: [['on', 'Mostra'], ['off', 'Non mostrare']], default: 'on', hint: { on: 'Chiusa la settimana leggi che cosa è cambiato e perché.', off: 'Passi subito alla settimana nuova: gli effetti restano nel diario.' } },
  autosave: { label: 'Salvataggio automatico', options: [['action', 'Dopo ogni azione'], ['week', 'A fine settimana'], ['manual', 'Solo manuale']], default: 'action', hint: { action: 'Non perdi nulla, anche se chiudi all’improvviso.', week: 'Se chiudi a metà settimana, riparti dall’inizio di quella settimana.', manual: 'Salvi solo tu, da «Carica partita»: se dimentichi, perdi ciò che hai fatto.' } },
  weeksPerTurn: { label: 'Velocità della simulazione', options: [['1', '1 settimana per turno'], ['2', '2 settimane per turno'], ['4', '4 settimane per turno']], default: '1', hint: { 1: 'Decidi ogni settimana: il ritmo più preciso.', 2: 'Il tempo corre il doppio, con la metà delle occasioni per agire.', 4: 'Un mese per turno: adatto a lunghe carriere, con meno controllo.' } },
  advanceMode: { label: 'Avanzamento di più settimane', options: [['decisioni', 'Fermati per le decisioni importanti'], ['delega', 'Delega tutto allo staff']], default: 'decisioni', hint: { decisioni: 'Lo staff vota secondo l’impostazione qui sotto; fiducia, bilancio, le tue proposte, le decisioni urgenti, la campagna e la Notte Elettorale fermano l’avanzamento, con il motivo e le settimane trascorse.', delega: 'Lo staff decide anche fiducia, bilancio e le tue proposte (tue proposte: a favore; le altre: linea del tuo gruppo), le questioni aperte prendono l’esito predefinito e la Notte Elettorale non si gioca. Ogni voto dello staff va nel diario. Si ferma solo se un voto non ha una linea da seguire.' } },
  staffVotes: { label: 'Votazioni delegate allo staff', options: [['ferma', 'Mi fermo e voto io'], ['linea', 'Lo staff segue la linea del gruppo'], ['astensione', 'Lo staff si astiene']], default: 'ferma', hint: { ferma: 'Quando delegi lo staff, l’avanzamento si ferma a ogni votazione in cui hai un seggio.', linea: 'Delegando lo staff, le votazioni non essenziali seguono la linea del tuo gruppo; fiducia, leggi tue e bilancio ti fermano sempre.', astensione: 'Delegando lo staff, le votazioni non essenziali si chiudono con un’astensione; fiducia, leggi tue e bilancio ti fermano sempre.' } },
  textSize: { label: 'Dimensione del testo', options: [['100', 'Normale'], ['112', 'Grande'], ['125', 'Molto grande']], default: '100', hint: { 100: 'La misura con cui il gioco è disegnato.', 112: 'Testi e pulsanti più grandi: le pagine si allungano un poco.', 125: 'La misura più leggibile: scorri di più, ma non si taglia nulla.' } },
  contrast: { label: 'Contrasto', options: [['normal', 'Normale'], ['high', 'Alto']], default: 'normal', hint: { normal: 'I toni originali del gioco.', high: 'Testi più chiari e bordi più marcati, per leggere meglio anche al sole.' } },
  density: { label: 'Densità dell’interfaccia', options: [['comfortable', 'Comoda'], ['compact', 'Compatta']], default: 'comfortable', hint: { comfortable: 'Più aria tra i riquadri: si tocca con sicurezza.', compact: 'Più informazioni nello stesso schermo.' } }
});
const defaults = () => Object.fromEntries(Object.entries(SETTINGS_SCHEMA).map(([key, spec]) => [key, spec.default]));

// The preferences are kept in this browser, apart from the career saves. The ones marked `scoped` are kept per account: `scope` is «account:<username>» while an account is signed in, else null
// (the browser's own choice). An account that never chose reads the browser's value (what every existing player already has), and its own choice is written only under its own name: it
// never reaches another account, nor the browser's value, nor a career save.
const SCOPED_KEY = 'politicando.settings.scoped.v1';
const readJson = key => { try { const value = JSON.parse(localStorage.getItem(key) ?? '{}'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch { return {}; } };
const validFor = (spec, value) => spec.options.some(([option]) => option === value);

const MOTION_MARK = 'politicando.motion-default.v1';
// 'off' for a player who already used the game before the default changed, 'full' for a new one; decided at the first load and kept.
function legacyMotion() {
  try {
    const mark = localStorage.getItem(MOTION_MARK);
    if (mark === 'off' || mark === 'full') return mark;
    // a saved career is found through the storage prefix below (only core/storage.js names the career key: check-harness)
    const known = [SETTINGS_KEY, 'politicando.hall.v1'];
    const names = typeof localStorage.length === 'number' && typeof localStorage.key === 'function' ? Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)) : [];
    const existing = known.some(key => localStorage.getItem(key) != null) || names.some(key => String(key).startsWith('palazzo-2026.'));
    const decided = existing ? 'off' : 'full';
    localStorage.setItem(MOTION_MARK, decided);
    return decided;
  } catch { return 'full'; }
}
export function loadSettings(scope = null) {
  const saved = readJson(SETTINGS_KEY);
  const own = scope ? readJson(SCOPED_KEY)[scope] ?? {} : {};
  const settings = defaults();
  for (const [key, spec] of Object.entries(SETTINGS_SCHEMA)) {
    if (spec.scoped && validFor(spec, own?.[key])) settings[key] = own[key];
    else if (validFor(spec, saved[key])) settings[key] = saved[key];
    if (key === 'language' && !isLanguageAvailable(settings.language)) settings.language = 'it';   // a language saved before it was announced only: back to Italian, no error
  }
  // The default of the interface motion is «complete» for a new player; whoever already had the game (an earlier career, settings or hall of fame) and never chose keeps the old default («off»). The decision is taken once and written.
  if (!validFor(SETTINGS_SCHEMA.interfaceMotion, saved.interfaceMotion) && !validFor(SETTINGS_SCHEMA.interfaceMotion, own?.interfaceMotion) && !['full', 'reduced', 'off'].includes(saved.motion)) settings.interfaceMotion = legacyMotion();
  // A choice made before the two preferences existed (the single `motion` key, written only when the player chose it) is kept for both, until they are separated; an automatic default is never taken for a choice.
  const old = saved.motion;
  if (['full', 'reduced', 'off'].includes(old)) {
    if (!validFor(SETTINGS_SCHEMA.sceneMotion, saved.sceneMotion)) settings.sceneMotion = old;
    if (!validFor(SETTINGS_SCHEMA.interfaceMotion, saved.interfaceMotion)) settings.interfaceMotion = old;
  }
  return settings;
}
export function saveSetting(key, value, scope = null) {
  const spec = SETTINGS_SCHEMA[key];
  if (key === 'language' && !isLanguageAvailable(value)) throw new Error('Lingua non ancora disponibile.');
  if (!spec || !validFor(spec, value)) throw new Error('Impostazione non valida.');
  try {
    if (spec.scoped && scope) {
      const all = readJson(SCOPED_KEY);
      localStorage.setItem(SCOPED_KEY, JSON.stringify({ ...all, [scope]: { ...(all[scope] ?? {}), [key]: value } }));
    } else localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readJson(SETTINGS_KEY), [key]: value }));
  } catch { /* preferences stay for this session */ }
  return loadSettings(scope);
}
export function resetSettings(scope = null) {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.setItem(MOTION_MARK, 'full');   // restoring the defaults gives the current default of the interface motion (complete), also to a player who had the old one
    // the signed-in account takes back its own choice only; the other accounts keep theirs
    if (scope) { const all = readJson(SCOPED_KEY); delete all[scope]; localStorage.setItem(SCOPED_KEY, JSON.stringify(all)); }
  } catch { /* nothing to remove */ }
  return loadSettings(scope);
}
