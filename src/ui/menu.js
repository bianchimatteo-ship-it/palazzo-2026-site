// Main menu, how-to-play, settings, save slots and the end-of-week report.
import { activeSeason } from '../core/season.js?v=20261219-5';
import { SETTINGS_SCHEMA, isLanguageAvailable } from '../core/settings.js?v=20261219-5';
import { menuArt } from './menu-art.js?v=20261219-5';
import { hallView, renderGuideView, renderLogoCatalog } from './lazy-views.js?v=20261219-5';
import { STAT_LABELS } from '../data/simulation/career-rules.js?v=20261219-5';
import { formatDate } from '../core/time.js?v=20261219-5';
import { glyph } from './visuals.js?v=20261219-5';
import { avatarSvg } from './avatar-svg.js?v=20261219-5';
import { identityMark, identityVars } from './party-identity.js?v=20261219-5';
import { CAREER_LEVELS } from '../data/regions.js?v=20261219-5';
import { esc, signed } from './charts.js?v=20261219-5';
import { renderWeeklyPaper } from './lazy-views.js?v=20261219-5';
import { publicSiteBase } from '../data/repositories/account-sync.js?v=20261219-5';

const when = iso => { try { return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch { return ''; } };
// The actions of the opening screen, in order of importance: starting a career and resuming one are the two main ones (drawn apart, below); then what concerns the
// careers already made, then the help. Every entry is a real function of the game.
const MENU_GROUPS = [
  ['Le tue carriere', [
    ['carica', 'book', 'Carica partita', 'Slot, file esportati e importati'],
    ['hall', 'crown', 'Hall of Fame', 'Le carriere concluse e la loro eredità'],
    ['loghi', 'flag', 'Loghi dei partiti', 'Il tuo catalogo personale, sul dispositivo'],
    ['account', 'users', 'Account e salvataggi online', 'Ritrova le carriere su ogni dispositivo']
  ]],
  ['Aiuto e opzioni', [
    ['guida', 'target', 'Come giocare', 'Obiettivo, tempo, decisioni, elezioni'],
    ['impostazioni', 'shield', 'Impostazioni', 'Audio, animazioni, salvataggi, accessibilità']
  ]]
];

// First opening without an account: why the account, what it does with the careers.
const WELCOME_POINTS = [
  ['shield', 'Perché serve', 'Le carriere durano anni di gioco: l’account le tiene al sicuro anche se il browser viene svuotato o cambi dispositivo.'],
  ['book', 'Salvataggi e sincronizzazione', 'Ogni volta che la partita si salva, ne va una copia anche online: su un altro dispositivo accedi e riprendi da dove eri.'],
  ['globe', 'I salvataggi online', 'Online resta una copia di ogni carriera, con il numero di revisione. Se due dispositivi salvano versioni diverse, scegli tu quale tenere; puoi eliminare una copia online quando vuoi.'],
  ['route', 'Nessuna perdita', 'Il browser conserva comunque la sua copia per giocare anche senza connessione: passando da un dispositivo all’altro i dati della partita non si perdono.']
];
// After the registration: how POLITICANDO works, in five steps.
export const TOUR_STEPS = Object.freeze([
  ['map', 'Scegli da dove partire', 'Regione, Comune (elenco ISTAT), percorso, partito e difficoltà: il comune diventa il tuo territorio iniziale.'],
  ['clock', 'Una settimana alla volta', 'Hai 6 giorni a settimana per attività, riunioni, campagne e lavoro in Aula. Poi chiudi la settimana e il mondo reagisce.'],
  ['alert', 'Decisioni con conseguenze', 'Ogni scelta ha costi, effetti e rischi, anche a distanza di settimane: partito, alleati, media e cittadini se ne ricordano.'],
  ['chart', 'Consenso e sondaggi', 'Si parte dall’ultimo sondaggio reale; poi i sondaggi simulati si muovono in modo graduale con quello che succede, e con quello che fai tu.'],
  ['shield', 'Reale e simulato, sempre distinti', 'Partiti, parlamentari, governo e leggi sono reali e verificati; tutto ciò che accade in partita è simulazione dichiarata. Le tue carriere si salvano anche online.']
]);

// Resuming the career: the logo (or mark) and the colour of the party the player is in, who the player is, where, and when it was saved.
function continueCard(meta, lastSaved, unsaved, identity, gate = null) {
  if (gate) {
    const mark = identity ? identityMark(identity, 'lg') : '';
    const style = identity ? ` style="${esc(identityVars(identity))}"` : '';
    return `<div class="menu-continue is-locked" data-career-gate="${esc(gate.owner)}"${style}>${mark}<span class="menu-continue-body"><span class="menu-continue-kicker">${glyph('shield', 16)} CARRIERA COLLEGATA A UN ACCOUNT</span><strong>${esc(meta.player)}</strong><span class="menu-continue-role">${esc(meta.role ?? 'Senza incarico')} · <b>${esc(meta.party)}</b></span><small>Appartiene all’account «${esc(gate.owner)}»${gate.signedIn ? `, tu sei collegato come «${esc(gate.signedIn)}»` : ': non hai effettuato l’accesso'}. Settimana ${meta.week} · ${esc(formatDate(meta.gameDate))}.</small><span class="slot-actions"><button class="primary-button" data-menu-action="gate-login">${gate.signedIn ? 'Cambia account' : `Accedi come «${esc(gate.owner)}»`}</button><button class="secondary-button" data-menu-action="gate-local">Usa localmente</button></span></span></div>`;
  }
  const ended = meta.status === 'ended';
  const mark = identity ? identityMark(identity, 'lg') : '';
  const style = identity ? ` style="${esc(identityVars(identity))}"` : '';
  return `<button class="menu-continue ${ended ? 'is-ended' : ''}" data-menu="continua"${style}>${mark}<span class="menu-continue-body"><span class="menu-continue-kicker">${glyph('route', 16)} ${ended ? 'CARRIERA CONCLUSA' : 'CONTINUA LA PARTITA'}</span><strong>${esc(meta.player)}</strong><span class="menu-continue-role">${esc(meta.role ?? 'Senza incarico')} · <b>${esc(meta.party)}</b></span><small>Settimana ${meta.week} · ${esc(formatDate(meta.gameDate))} · ${esc(unsaved ? 'modifiche non salvate' : lastSaved)}</small></span><span class="menu-continue-go" aria-hidden="true">${glyph('steady', 22)}</span></button>`;
}
// The five languages, each named in its own language with its flag; the active one is a card with a border, a tinted background and a visible check (same markup in the first-run gate, the quick menu and Settings).
const LANGS = [['it', '🇮🇹', 'Italiano'], ['en', '🇬🇧', 'English'], ['fr', '🇫🇷', 'Français'], ['es', '🇪🇸', 'Español'], ['ru', '🇷🇺', 'Русский']];
// «In arrivo» in each language, for the languages that are announced and not yet open
const SOON = { it: 'In arrivo', en: 'Coming soon', fr: 'Bientôt disponible', es: 'Próximamente', ru: 'Скоро' };
const soonTag = id => `<span class="lang-soon" lang="${id}">${SOON[id]}</span>`;
const currentLanguage = settings => LANGS.some(([id]) => id === settings?.language && isLanguageAvailable(id)) ? settings.language : 'it';
const langCheck = '<span class="lang-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const langCards = current => `<div class="lang-cards" role="group" aria-label="Lingua / Language" data-no-translate>${LANGS.map(([id, flag, label]) => isLanguageAvailable(id)
  ? `<button type="button" class="lang-card${current === id ? ' is-active active' : ''}" data-setting-key="language" data-setting-value="${id}" aria-pressed="${current === id}" lang="${id}"><span class="lang-flag" aria-hidden="true">${flag}</span><span class="lang-name">${label}</span>${current === id ? langCheck : ''}</button>`
  : `<button type="button" class="lang-card is-soon" disabled aria-disabled="true" tabindex="-1" lang="${id}"><span class="lang-flag" aria-hidden="true">${flag}</span><span class="lang-name">${label}</span>${soonTag(id)}</button>`).join('')}</div>`;
// The language of the interface, visible before any career is started: Italian is the default; the choice is kept in this browser, apart from every save.
function languageSwitch(settings) {
  const known = LANGS;
  const current = currentLanguage(settings);
  const [, flag, name] = known.find(([id]) => id === current);
  const chevron = '<svg class="menu-lang-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  return `<details class="menu-lang menu-lang-dd" data-no-translate data-language-menu><summary aria-label="Lingua / Language: ${esc(name)}"><span class="menu-lang-flag" aria-hidden="true">${flag}</span><span class="menu-lang-label" lang="${current}">${name}</span>${chevron}</summary><div class="menu-lang-list" role="group" aria-label="Lingua / Language">${known.map(([id, f, label]) => isLanguageAvailable(id)
  ? `<button type="button" class="${current === id ? 'active is-active' : ''}" data-setting-key="language" data-setting-value="${id}" aria-pressed="${current === id}" lang="${id}"><span class="menu-lang-flag" aria-hidden="true">${f}</span><span class="menu-lang-label">${label}</span>${current === id ? langCheck : ''}</button>`
  : `<button type="button" class="is-soon" disabled aria-disabled="true" tabindex="-1" lang="${id}"><span class="menu-lang-flag" aria-hidden="true">${f}</span><span class="menu-lang-label">${label}</span>${soonTag(id)}</button>`).join('')}</div></details>`;
}
// Starting a career: the main action of the screen, with what it leads to (all of it chosen in the new-game steps).
// While the index of the real data and the starting collections are still arriving (`loading`), the card is there but waits: it is not an action yet, and says why.
function newCareerCard(loading = false) {
  return `<button class="menu-new" data-menu="nuova"${loading ? ' disabled aria-disabled="true" aria-busy="true"' : ''}><span class="menu-new-icon">${glyph('flag', 24)}</span><span class="menu-new-body"><strong>Nuova partita</strong><small>${loading ? 'Carico i dati reali…' : 'Scegli dove partire e crea il tuo politico in sei passaggi.'}</small></span><span class="menu-new-go" aria-hidden="true">${glyph('steady', 22)}</span></button>`;
}

// Multiplayer is a destination of its own, beside «Nuova partita» and «Continua»: a card on the opening screen, and a full screen (not a dialog) when it is opened.
function multiplayerCard() {
  return `<button type="button" class="menu-multiplayer" data-menu="multiplayer"><span class="menu-mp-icon">${glyph('users', 24)}</span><span class="menu-mp-body"><span class="menu-mp-kicker">MODALITÀ COMPETITIVA</span><strong>Multiplayer · Partito contro partito</strong><small>Sfida un amico oppure l’intelligenza artificiale: stesso scenario, stesse regole, un solo vincitore.</small></span><span class="menu-new-go" aria-hidden="true">${glyph('steady', 22)}</span></button>`;
}
// The full-screen page of the mode: its own header (logo, title, way back to the main menu) and the host of the game (ui/multiplayer-page.js). No backdrop, no dialog, no «Annulla».
function multiplayerScreen() {
  return `<div class="mp-screen" data-mp-screen><header class="mp-screen-head"><button type="button" class="secondary-button mp-screen-back" data-menu="multiplayer" aria-label="Torna al menu principale">${glyph('steady', 16)}<span>Menu</span></button><img class="mp-screen-logo" src="icons/logo-politicando-240.webp" width="44" height="44" alt="POLITICANDO 2026" /><div class="mp-screen-title"><span class="section-kicker">PARTITO CONTRO PARTITO</span><h1>Multiplayer</h1></div></header><main class="mp-screen-body"><politicando-multiplayer></politicando-multiplayer></main></div>`;
}

// The shop, under «Nuova partita» and «Continua»: compact and quieter than both (no price, no offer: only what the shop holds). It opens the shop at its first section.
function shopCard() {
  return `<button type="button" class="menu-shop" data-menu="negozio"><span class="menu-shop-icon">${glyph('bag', 20)}</span><span class="menu-shop-body"><strong>Negozio Politicando</strong><small>Ad-Free, fondi, Archivio Plus e personalizzazione dell’avatar.</small></span><span class="menu-shop-preview" aria-hidden="true">${avatarSvg({ face: 'maschile', skin: 'chiara', hair: 'castano', hairstyle: 'corto', beard: 'nessuna', glasses: 'nessuno', jacket: 'blu', eyes: 'marroni', expression: 'serena', moustache: 'nessuno', outfit: 'presidenziale', accessory: 'spilla-tricolore' }, { size: 44, label: '', focus: true, preview: true, crop: '12 34 96 90' })}</span><span class="menu-shop-go" aria-hidden="true">${glyph('steady', 20)}</span></button>`;
}

// Why the game kept a copy aside, in words.
const VERSION_REASONS = { 'versione-precedente': 'Versione prima dell’ultimo salvataggio', 'backup-precedente': 'Copia di sicurezza precedente', 'slot-precedente': 'Slot sostituito da un salvataggio più recente', 'conflitto-versione-obsoleta': 'Salvataggio obsoleto messo da parte', 'conflitto-carriera-diversa': 'Salvataggio di un’altra carriera messo da parte', 'conflitto-scrittura-concorrente': 'Scrittura concorrente messa da parte', 'recovery-copia-avanzata': 'Copia più avanzata recuperata', 'recovery-main-precedente': 'Partita principale prima del recupero', 'salvataggio-main-non-recuperabile': 'Salvataggio non leggibile messo da parte' };
const versionReason = reason => VERSION_REASONS[reason] ?? (String(reason).startsWith('aggiornamento-v') ? 'Prima dell’aggiornamento del gioco' : 'Copia di sicurezza');
const savedOn = iso => { try { return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch { return ''; } };
// The state of the save of the running game, as it really is: saved here, being written, not saved, not confirmed.
function currentStatus(saving, lastSaved, unsaved) {
  if (saving && saving.ok === false) return `<small class="save-state is-failed" data-save-state="failed">Salvataggio non riuscito: ${esc(saving.error)}</small>`;
  if (saving?.pending) return '<small class="save-state is-pending" data-save-state="pending">Il browser sta ancora scrivendo la copia: non chiudere la pagina.</small>';
  if (unsaved) return `<small class="save-state is-dirty" data-save-state="dirty">Modifiche non salvate in questo browser (${esc(lastSaved ?? '')})</small>`;
  return `<small class="save-state is-saved" data-save-state="saved">${esc(lastSaved || 'Salvata in questo browser')}</small>`;
}
function slotWhere(info) {
  if (!info) return '';
  if (!info.durable) return '<small class="save-state is-pending">Scrittura non ancora confermata dal browser</small>';
  return info.where === 'database' ? '<small class="save-state">Nel database del browser (la memoria rapida era piena)</small>' : '<small class="save-state">In questo browser</small>';
}
function loadView({ hasCareer, meta, account = null, gate = null, protectedCount = 0, slots, versions = [], saving, lastSaved, unsaved, error, identity, identityOf }) {
  const rowOf = slot => `<article class="slot-row" data-slot-row="${esc(slot.id)}">${identityOf ? identityMark(identityOf(slot), 'sm') : ''}<div><strong>${esc(slot.name)}</strong>${slot.autoPreserve ? '<span class="slot-tag">Copia automatica prima di cambiare partita</span>' : ''}<span>${esc(slot.player ? `${slot.player} · ` : '')}${esc(slot.role ?? 'Senza incarico')} · ${esc(slot.party ?? '')}</span><small>Settimana ${slot.week} · ${esc(formatDate(slot.gameDate))} · salvato il ${esc(savedOn(slot.savedAt))}</small>${slotWhere(slot.info)}</div><div class="slot-actions"><button class="primary-button" data-slot-load="${esc(slot.id)}">Carica</button><button class="secondary-button" data-slot-export="${esc(slot.id)}" aria-label="Esporta ${esc(slot.name)} su file">Esporta su file</button><button class="icon-text-button" data-slot-delete="${esc(slot.id)}" aria-label="Elimina ${esc(slot.name)}">${glyph('alert', 15)} Elimina</button></div></article>`;
  const copies = versions.map(item => `<li data-version-row="${esc(item.id)}"><span><b>${esc(versionReason(item.reason))}</b> · ${esc(item.player)} · settimana ${esc(item.week)} · ${esc(formatDate(item.gameDate))}<small>salvata il ${esc(savedOn(item.savedAt))} · revisione ${esc(item.revision)}</small></span><span class="slot-actions"><button class="secondary-button" data-version-restore="${esc(item.id)}">${item.older ? 'Ripristina come nuova carriera' : 'Ripristina'}</button><button class="secondary-button" data-version-export="${esc(item.id)}">Esporta</button></span></li>`).join('');
  const ended = slot => slot.status && slot.status !== 'active';
  const active = slots.filter(slot => !ended(slot)), concluded = slots.filter(ended);
  const group = (title, list, empty, tag) => `<div class="load-group" data-load-group="${tag}"><h4>${title} <span class="load-count">${list.length}</span></h4><div class="slot-list">${list.map(rowOf).join('') || `<p class="quiet-copy">${empty}</p>`}</div></div>`;
  return `<h2>Carica partita</h2><p class="section-subtitle">La partita in corso si salva da sola; qui conservi fino a 5 salvataggi tuoi e li porti su altri dispositivi con un file. Il gioco non elimina mai un salvataggio fatto da te; le copie automatiche (una per carriera, al massimo 5) non occupano i tuoi slot: la più vecchia passa tra le copie di sicurezza.</p>
    <p class="load-legend" data-load-legend><span><b>Carica</b> apre uno slot (la partita in corso viene prima messa da parte)</span><span><b>Ripristina</b> riporta una copia di sicurezza</span><span><b>Esporta / Importa</b> passa da un file</span><span class="is-danger"><b>Elimina</b> è definitivo</span></p>
    <section class="load-section" data-load-section="current"><h3>${glyph('clock', 16)} Partita in corso</h3>
    ${hasCareer && !gate ? `<article class="slot-row is-current">${identity ? identityMark(identity, 'sm') : ''}<div><strong>Partita in corso</strong><span>${esc(meta.player)} · ${esc(meta.role ?? 'Senza incarico')}</span><small>Settimana ${meta.week} · ${esc(formatDate(meta.gameDate))}</small>${currentStatus(saving, lastSaved, unsaved)}</div><div class="slot-actions"><button class="secondary-button" data-menu-action="save-slot">Salva in uno slot</button><button class="secondary-button" data-menu-action="export">Esporta su file</button><button class="secondary-button" data-menu-action="export-archive" title="Partita, loghi dei suoi partiti e foto dell’avatar in un solo file .zip con controllo di integrità">Archivio completo (.zip)</button></div></article>` : ''}
    ${hasCareer && !gate ? '' : '<p class="quiet-copy">Nessuna partita in corso.</p>'}</section>
    <section class="load-section" data-load-section="slots"><h3>${glyph('book', 16)} Carriere su questo dispositivo</h3>
      ${group('Attive', active, 'Nessuna carriera attiva negli slot.', 'active')}${group('Concluse', concluded, 'Nessuna carriera conclusa negli slot.', 'ended')}
    ${(gate || protectedCount) && !account?.user ? '<p class="quiet-copy" data-protected-saves>Le carriere di questo dispositivo compaiono dopo l’accesso con il loro account. Nulla è stato eliminato.</p>' : gate || protectedCount ? `<p class="quiet-copy" data-protected-saves>${protectedCount + (gate ? 1 : 0) === 1 ? 'Una partita è collegata' : `${protectedCount + (gate ? 1 : 0)} partite sono collegate`} a un account e non ${protectedCount + (gate ? 1 : 0) === 1 ? 'è mostrata' : 'sono mostrate'}: accedi con l’account a cui appartengono. Nulla è stato eliminato.</p>` : ''}
    </section>
    <section class="load-section" data-load-section="backups"><h3>${glyph('shield', 16)} Backup di sicurezza</h3>
    ${copies ? `<details class="slot-versions"><summary>Copie di sicurezza di questo browser (${versions.length})</summary><p class="quiet-copy">Il gioco le tiene da parte quando un salvataggio viene sostituito, recuperato o rifiutato perché obsoleto. Ripristinandone una, la partita in corso viene prima messa in uno slot.</p><ul class="history-list" aria-label="Copie di sicurezza">${copies}</ul></details>` : ''}
    ${copies ? '' : '<p class="quiet-copy">Nessuna copia di sicurezza: compaiono quando un salvataggio viene sostituito o recuperato.</p>'}</section>
    <section class="load-section" data-load-section="files"><h3>${glyph('route', 16)} Importa da file</h3><label class="menu-import"><input type="file" accept="application/json,.json,application/zip,.zip" data-menu-import />${glyph('book', 16)} Importa una partita da file</label><p class="quiet-copy">Accetta il salvataggio semplice (.json) e l’archivio completo (.zip, con loghi e foto dell’avatar): l’archivio viene controllato per intero e mostrato in anteprima prima di sostituire qualcosa. Per esportare usa «Esporta su file» o «Archivio completo» accanto a una carriera. I salvataggi online si gestiscono in <button type="button" class="text-link" data-menu="account">Account e salvataggi online</button>.</p></section>
    ${error ? `<p class="menu-error" role="alert">${esc(error)}</p>` : ''}`;
}

// Account: sign up or sign in, then every career is also kept online and can be resumed on another device.
// The public pages (also reachable without the game): privacy notice, terms and the page to ask for the deletion of the account.
// Bugs and proposals: the address of the legal pages, one line, the mail opens already addressed with its subject. The game sends nothing by itself: no data of the player goes in the message.
export const SUPPORT_EMAIL = 'politicando2026simulazione@gmail.com';
export const SUPPORT_SUBJECT = 'Politicando 2026 - Segnalazione o proposta';
export const supportContact = (extraClass = '') => `<p class="support-contact${extraClass ? ` ${extraClass}` : ''}" data-support-contact><span>Bug o suggerimenti? Scrivici a</span> <a href="mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(SUPPORT_SUBJECT)}" data-support-mail>${SUPPORT_EMAIL}</a></p>`;
export const legalLinks = () => { const base = publicSiteBase(); return `${supportContact()}<nav class="legal-links" aria-label="Informazioni legali"><a href="${base}privacy.html" target="_blank" rel="noopener">Informativa sulla privacy</a><a href="${base}termini.html" target="_blank" rel="noopener">Termini di utilizzo</a><a href="${base}elimina-account.html" target="_blank" rel="noopener">Elimina l’account</a></nav>`; };
const SYNC_KIND_LABEL = { local: 'Salvata in questo browser', unsaved: 'Modifiche non salvate', pending: 'Sincronizzazione in attesa', synced: 'Sincronizzata', conflict: 'Conflitto', error: 'Errore', foreign: 'Di un altro account', unlinked: 'Solo su questo dispositivo' };
// The state of the online copy of the career being played, in words: saved here, waiting, synced, conflict, error.
export function syncStatusLine(sync) {
  if (!sync) return '';
  return `<p class="sync-status sync-${esc(sync.kind)}" role="status" data-sync-status="${esc(sync.kind)}"><b>${esc(sync.label ?? SYNC_KIND_LABEL[sync.kind])}</b>${sync.detail ? ` <small>${esc(sync.detail)}</small>` : ''}</p>`;
}
const CONFLICT_TEXT = {
  'remote-changed': ['Su un altro dispositivo c’è una versione più recente di questa carriera', 'Nulla è stato sovrascritto. Scegli quale tenere.'],
  'unlinked-remote': ['Nel tuo account c’è già una carriera con questo identificativo', 'Questa copia non è collegata a quella online e non si può sapere quale sia la più avanzata: scegli tu.'],
  'remote-missing': ['La copia online di questa carriera non c’è più', 'È stata eliminata dal tuo account. Puoi rimettere online questa copia o tenerla soltanto qui.'],
  'stale-copy': ['Questa copia è più indietro di quella online', 'Non è stata caricata. Puoi usare la versione online, oppure sostituirla (resta tra le versioni precedenti).'],
  'behind-online': ['Questa copia è più indietro della carriera online', 'Il server l’ha rifiutata per non cancellare i progressi. Scegli quale tenere.'],
  'base-ahead': ['Non si può verificare da quale versione online deriva questa copia', 'Per sicurezza non è stata caricata. Scegli quale tenere.'],
  'slot-mismatch': ['Online c’è un’altra carriera in questo spazio', 'Non è stato toccato nulla.']
};
function conflictCard(item) {
  const [title, hint] = CONFLICT_TEXT[item.kind] ?? CONFLICT_TEXT['remote-changed'];
  const remote = item.remote ? `Online: revisione ${esc(item.remote.revision)}${item.remote.updatedAt ? ` del ${esc(when(item.remote.updatedAt))}` : ''}. ` : '';
  const ref = `data-conflict-career="${esc(item.careerId)}"`;
  return `<div class="account-conflict" role="alert" data-conflict-kind="${esc(item.kind)}"><strong>${esc(title)}</strong><small>${remote}${esc(hint)}</small><div class="setting-actions">${item.remote ? `<button class="primary-button" data-conflict="download" ${ref}>Usa la versione online</button>` : ''}<button class="secondary-button" data-conflict="keep" ${ref}>${item.remote ? 'Sostituisci online con questa' : 'Rimetti online questa copia'}</button><button class="secondary-button" data-conflict="apart" ${ref}>Tieni solo qui</button></div></div>`;
}
function isolationCard(sync) {
  if (!sync || !['foreign', 'unlinked'].includes(sync.kind)) return '';
  const foreign = sync.kind === 'foreign';
  return `<div class="account-conflict account-isolation" role="status" data-isolation="${esc(sync.kind)}"><strong>${foreign ? `La carriera in corso è collegata all’account «${esc(sync.owner)}»` : 'La carriera in corso è solo su questo dispositivo'}</strong><small>${foreign ? 'Non viene caricata in questo account senza una tua scelta. La copia dell’altro account non viene toccata.' : 'Non viene portata online da sola: decidi tu se collegarla a questo account.'}</small><div class="setting-actions"><button class="primary-button" data-account-action="link">${foreign ? 'Collega a questo account' : 'Porta online su questo account'}</button><button class="secondary-button" data-account-action="keep-local">Tieni solo qui</button></div></div>`;
}
function historyList(account, slot) {
  if (account.history?.slot !== slot) return '';
  if (account.history.error) return `<p class="menu-error" role="alert">${esc(account.history.error)}</p>`;
  if (!account.history.items) return '<p class="parliament-note" role="status">Caricamento delle versioni precedenti…</p>';
  if (!account.history.items.length) return '<p class="quiet-copy">Nessuna versione precedente: compaiono quando una versione online viene sostituita.</p>';
  return `<ul class="history-list" aria-label="Versioni precedenti">${account.history.items.map(item => `<li><span><b>Revisione ${esc(item.revision)}</b> · settimana ${esc(item.meta?.week ?? item.progress?.[1] ?? '—')} · ${esc(item.meta?.gameDate ? formatDate(item.meta.gameDate) : item.progress?.[0] ? formatDate(item.progress[0]) : '')}<small> · sostituita il ${esc(when(item.archivedAt))}${item.reason === 'ripristino' ? ' · conservata da un ripristino' : ''}</small></span><button class="secondary-button" data-history-restore="${esc(item.id)}" data-history-slot="${esc(slot)}">Ripristina</button></li>`).join('')}</ul>`;
}
function emailSection(account) {
  const info = account.info?.email ?? null;
  const service = account.service ?? {};
  const note = service.email ? '' : '<small>Al momento il servizio non riesce a spedire e-mail: l’indirizzo viene salvato, ma il messaggio di verifica non parte. Puoi chiedere un nuovo invio più tardi, da questa stessa sezione.</small>';
  if (info?.verified) return `<div class="account-email" data-account-email="verified"><strong>Email verificata</strong><small>${esc(info.masked)} · serve a recuperare la password se la dimentichi.</small></div>`;
  const form = `<form class="account-form" data-account-form="email"><label>Indirizzo email<input name="email" type="email" autocomplete="email" required maxlength="254" ${info ? `placeholder="${esc(info.masked)}"` : ''} /></label><label>Password dell’account<input name="password" type="password" autocomplete="current-password" required minlength="8" /></label><button class="secondary-button" type="submit" ${account.busy ? 'disabled' : ''}>${info ? 'Cambia indirizzo e invia la verifica' : 'Collega l’email'}</button></form>`;
  const resend = info ? `<form class="account-form" data-account-form="resend"><label>Password dell’account<input name="password" type="password" autocomplete="current-password" required minlength="8" /></label><button class="secondary-button" type="submit" ${account.busy ? 'disabled' : ''}>Invia di nuovo il messaggio di verifica</button></form>` : '';
  return `<details class="account-email" data-remember="account-email" data-account-email="${info ? 'unverified' : 'none'}" ${info ? 'open' : ''}><summary>${info ? `Email da verificare · ${esc(info.masked)}` : 'Email per recuperare la password (facoltativa)'}</summary><p class="parliament-note">Senza un’email verificata la password non si può recuperare. L’indirizzo serve soltanto a questo e non è mostrato ad altri.</p>${note}${form}${resend}</details>`;
}
function accountView(account = {}) {
  const note = account.error ? `<p class="menu-error" role="alert">${esc(account.error)}</p>` : account.message ? `<p class="account-message" role="status">${esc(account.message)}</p>` : '';
  if (account.status === 'none' || (!account.status && !account.available)) return `<h2>Account e salvataggi online</h2><p class="section-subtitle">Gli account funzionano sul sito pubblicato. Da qui la partita resta salvata in questo browser: puoi esportarla su file dal menu Carica partita.</p>${note}`;
  // The service did not answer: said at once, with a new attempt and the local start (never a dead end).
  const down = !account.user && account.status === 'unreachable' ? `<div class="account-unreachable" role="status"><strong>Il servizio account non risponde in questo momento</strong><small>Puoi iniziare subito senza account: la partita resta salvata in questo browser e potrai collegarla al tuo account quando il servizio torna raggiungibile.</small><div class="setting-actions"><button class="primary-button" data-menu-action="start-local">Inizia senza account</button><button class="secondary-button" data-account-action="probe">Riprova</button></div></div>` : '';
  const checking = !account.user && account.status === 'checking' ? '<p class="parliament-note" role="status">Verifica del servizio account in corso…</p>' : '';
  const service = account.service ?? {};
  if (!account.user && account.mode === 'reset') return `<h2>Scegli una nuova password</h2>${account.reset ? `<p class="section-subtitle">Per l’account <strong>${esc(account.reset.username)}</strong>. La password non lascia il tuo browser in chiaro.</p><form class="account-form" data-account-form="reset"><label>Nuova password<input name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="Almeno 8 caratteri" /></label><label>Ripeti la nuova password<input name="confirm" type="password" autocomplete="new-password" required minlength="8" /></label><button class="primary-button" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'reset' ? 'Salvataggio…' : 'Cambia la password'}</button></form>` : '<p class="section-subtitle">Il collegamento non è valido o è scaduto.</p>'}${note}<div class="setting-actions"><button class="secondary-button" data-menu="account" data-account-mode="recover">Chiedi un nuovo collegamento</button><button class="secondary-button" data-menu="account" data-account-mode="login">Torna all’accesso</button></div>${legalLinks()}`;
  if (!account.user && account.mode === 'recover') return `<h2>Recupero della password</h2><p class="section-subtitle">Scrivi l’indirizzo email collegato all’account: se è verificato ti arriva un messaggio con il collegamento per scegliere una nuova password.</p>${service.email ? '' : '<p class="parliament-note" role="status">Al momento il servizio non riesce a spedire e-mail: il collegamento di recupero non può partire. Riprova più tardi; le partite salvate su questo dispositivo restano disponibili.</p>'}<form class="account-form" data-account-form="recover"><label>Indirizzo email<input name="email" type="email" autocomplete="email" required maxlength="254" /></label><button class="primary-button" type="submit" ${account.busy || !service.email ? 'disabled' : ''}>${account.busy === 'recover' ? 'Invio…' : 'Invia il collegamento'}</button></form>${note}<p class="parliament-note">Gli account creati senza email non possono usare il recupero: la password non può essere ricostruita da nessuno.</p><div class="setting-actions"><button class="secondary-button" data-menu="account" data-account-mode="login">Torna all’accesso</button></div>${legalLinks()}`;
  if (!account.user) return `<h2>Account e salvataggi online</h2><p class="section-subtitle">Con un account le tue carriere si salvano online e le ritrovi su qualsiasi dispositivo. Il browser ne conserva comunque una copia per giocare anche senza connessione.</p>${note}${down}${checking}
    <div class="acct-tabs" role="group" aria-label="Che cosa vuoi fare">${[['login', 'Accedi'], ['register', 'Crea un account'], ['recover', 'Password dimenticata']].map(([id, label]) => `<button type="button" class="${(account.mode ?? 'login') === id ? 'active' : ''}" data-menu="account" data-account-mode="${id}" aria-pressed="${(account.mode ?? 'login') === id}">${label}</button>`).join('')}</div>
    <div class="account-forms focus-${esc(account.mode ?? 'login')}">
      <form class="account-form" data-account-form="login"><h3>Accedi</h3><label>Nome utente<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="24" /></label><label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8" /></label><button class="${account.mode === 'register' ? 'secondary-button' : 'primary-button'}" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'login' ? 'Accesso in corso…' : 'Accedi'}</button><button type="button" class="text-link" data-menu="account" data-account-mode="recover">Password dimenticata?</button></form>
      <form class="account-form" data-account-form="register"><h3>Crea un account</h3><label>Nome utente<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="24" placeholder="3–24 caratteri: a-z, 0-9, . _ -" /></label><label>Email ${service.emailRequired ? '' : '(facoltativa)'}<input name="email" type="email" autocomplete="email" maxlength="254" ${service.emailRequired ? 'required' : ''} placeholder="Per recuperare la password" /></label><label>Password<input name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="Almeno 8 caratteri" /></label><label>La tua età (non viene salvata né inviata)<select name="ageBand" required><option value="">Scegli…</option><option value="under14">Ho meno di 14 anni</option><option value="adult14">Ho 14 anni o più</option></select></label><label>Ripeti la password<input name="confirm" type="password" autocomplete="new-password" required minlength="8" /></label><button class="${account.mode === 'register' ? 'primary-button' : 'secondary-button'}" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'register' ? 'Creazione in corso…' : 'Crea l’account'}</button><small>L’email serve soltanto a recuperare la password e va confermata con un collegamento. Senza email la password non può essere recuperata. La password non lascia mai il tuo browser in chiaro: conservala con cura.</small></form>
    </div>${legalLinks()}`;
  const rows = (account.saves ?? []).map(save => `<article class="slot-row ${save.slot === account.currentSlot ? 'is-current' : ''}"><div><strong>${esc(save.name || save.meta?.player || 'Carriera')}</strong><span>${esc(save.meta?.role ?? 'Senza incarico')} · ${esc(save.meta?.party ?? '')}${save.meta?.difficulty ? ` · ${esc(save.meta.difficulty)}` : ''}</span><small>Settimana ${esc(save.meta?.week ?? '—')} · ${esc(save.meta?.gameDate ? formatDate(save.meta.gameDate) : '')} · online dal ${esc(when(save.updatedAt))} · revisione ${esc(save.revision)}</small></div><button class="primary-button" data-cloud-load="${esc(save.slot)}">Carica</button><button class="secondary-button" data-history-open="${esc(save.slot)}" aria-expanded="${account.history?.slot === save.slot}">Versioni precedenti</button><button class="icon-text-button" data-cloud-delete="${esc(save.slot)}" aria-label="Elimina online ${esc(save.name || 'carriera')}">${glyph('alert', 15)} Elimina</button></article>${historyList(account, save.slot)}`).join('');
  const conflicts = (account.conflicts ?? (account.conflict ? [account.conflict] : [])).map(conflictCard).join('');
  return `<h2>Account e salvataggi online</h2><p class="section-subtitle">Connesso come <strong>${esc(account.user.username)}</strong>. Le carriere collegate a questo account vengono sincronizzate quando è possibile; quelle solo su questo dispositivo restano qui finché non le porti online${account.lastSync ? ` · ultima sincronizzazione ${esc(when(account.lastSync))}` : ''}.</p>
    ${note}<section class="acct-section" data-acct="sync"><h3 class="acct-h">${glyph('globe', 16)} Sincronizzazione</h3>${syncStatusLine(account.sync)}${conflicts}${conflicts ? '' : isolationCard(account.sync)}
    <div class="setting-actions"><button class="primary-button" data-account-action="sync" ${account.busy ? 'disabled' : ''}>${account.busy === 'sync' ? 'Sincronizzazione…' : 'Salva ora online'}</button><button class="secondary-button" data-account-action="refresh">Aggiorna elenco</button><button class="secondary-button" data-account-action="logout">Esci</button></div>
    </section>
    <section class="acct-section" data-acct="saves"><h3 class="acct-h">${glyph('book', 16)} Salvataggi online</h3><div class="slot-list">${rows || '<p class="quiet-copy">Nessuna carriera online su questo account. Le nuove carriere create dopo l’accesso vengono salvate online da sole; una carriera già presente qui si porta online con «Salva ora online».</p>'}</div></section>
    <section class="acct-section" data-acct="email"><h3 class="acct-h">${glyph('users', 16)} Email e recupero della password</h3>${emailSection(account)}</section>
    <section class="acct-section acct-danger" data-acct="danger"><h3 class="acct-h">${glyph('alert', 16)} Zona pericolosa</h3><details class="account-delete" data-remember="account-delete"><summary>Elimina il mio account</summary>
      <p class="parliament-note">Vengono eliminati subito l’account, le carriere salvate online con le loro versioni precedenti, l’email e le sessioni aperte. Non si può annullare. Le partite salvate in questo browser restano sul dispositivo: si eliminano dal menu Carica partita.</p>
      <form class="account-form" data-account-form="delete"><label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8" /></label><label>Scrivi ELIMINA per confermare<input name="confirm" autocomplete="off" autocapitalize="characters" spellcheck="false" required pattern="ELIMINA" /></label><button class="secondary-button danger" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'delete' ? 'Eliminazione in corso…' : 'Elimina definitivamente l’account'}</button></form>
    </details></section>${legalLinks()}`;
}

// First opening without an account: the account first, then the first career.
function welcomeView(account = {}, menu = {}) {
  const points = WELCOME_POINTS.map(([icon, title, text]) => `<article class="welcome-point">${glyph(icon, 20)}<div><strong>${esc(title)}</strong><p>${esc(text)}</p></div></article>`).join('');
  const status = account.status ?? (account.available ? 'available' : 'none');
  const blocked = menu.needAccount && status !== 'unreachable' ? '<p class="account-message" role="status">Per iniziare una nuova carriera crea il tuo account o accedi: bastano un nome utente e una password.</p>' : '';
  const offline = status === 'unreachable'
    ? '<p class="parliament-note" role="status">Il servizio account non risponde in questo momento: puoi iniziare subito, la partita resta salvata in questo browser e potrai collegarla a un account quando il servizio torna raggiungibile.</p><div class="setting-actions"><button class="primary-button" data-menu-action="start-local">Inizia senza account</button><button class="secondary-button" data-account-action="probe">Riprova</button></div>'
    : '<p class="parliament-note">Il servizio account non è raggiungibile da questa copia del gioco: puoi iniziare comunque, la partita resta salvata in questo browser e potrai collegarla a un account più avanti.</p><div class="setting-actions"><button class="primary-button" data-menu-action="start-local">Inizia senza account</button></div>';
  // While the service is being asked, the account comes first but the local start is already there.
  const checking = status === 'checking' ? '<p class="parliament-note" role="status">Verifica del servizio account in corso…</p><div class="setting-actions"><button type="button" class="secondary-button" data-menu-action="start-local">Inizia senza account</button></div>' : '';
  return `<span class="section-kicker">PRIMO AVVIO</span><h2>Prima di iniziare: il tuo account</h2><p class="section-subtitle">Un account personale conserva le tue carriere e le rende disponibili su ogni dispositivo.</p>${blocked}<div class="welcome-points">${points}</div>${['available', 'checking'].includes(status) ? `<div class="setting-actions welcome-actions"><button class="primary-button" data-menu="account" data-account-mode="register">Crea un account</button><button class="secondary-button" data-menu="account" data-account-mode="login">Ho già un account: accedi</button></div>${checking}<small class="welcome-note">Non serve un indirizzo email. La password non lascia mai il tuo browser in chiaro e non può essere recuperata: conservala con cura.</small>` : offline}`;
}
// After the registration: a short visual tour, skippable and shown once.
function tourView(step = 0) {
  const index = Math.max(0, Math.min(TOUR_STEPS.length - 1, Number(step) || 0));
  const [icon, title, text] = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  return `<span class="section-kicker">COME FUNZIONA · ${index + 1} DI ${TOUR_STEPS.length}</span><div class="tour-card"><span class="tour-icon">${glyph(icon, 34)}</span><h2>${esc(title)}</h2><p>${esc(text)}</p></div><div class="tour-dots" aria-hidden="true">${TOUR_STEPS.map((_, dot) => `<i class="${dot === index ? 'active' : ''}"></i>`).join('')}</div><div class="setting-actions tour-actions">${index ? '<button class="secondary-button" data-tour="prev">Indietro</button>' : ''}${last ? '<button class="primary-button" data-tour="finish">Inizia nuova carriera</button><button class="secondary-button" data-tour="finish" data-tutorial-also="start">Inizia con il tutorial guidato</button>' : '<button class="primary-button" data-tour="next">Avanti</button>'}<button class="text-link" data-tour="skip">Salta</button></div>`;
}
// Confirmation of an irreversible or far-reaching action, in the game's own style.
export function renderConfirmDialog(pending) {
  if (!pending) return '';
  const tone = pending.tone === 'danger' ? 'danger' : 'primary';
  const details = (pending.details ?? []).filter(Boolean);
  return `<div class="modal-backdrop report-backdrop confirm-backdrop" data-confirm-backdrop><section class="report-modal confirm-dialog tone-${tone}" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body">
    <span class="section-kicker">${glyph(tone === 'danger' ? 'alert' : 'shield', 14)} ${esc(pending.kicker ?? 'CONFERMA')}</span><h2 id="confirm-title">${esc(pending.title)}</h2><p id="confirm-body">${esc(pending.body ?? '')}</p>
    ${details.length ? `<ul class="report-lines">${details.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
    ${pending.option ? `<label class="confirm-option"><input type="checkbox" data-confirm-option ${pending.optionChecked ? 'checked' : ''} /> ${esc(pending.option)}</label>` : ''}
    <footer><button class="secondary-button" data-confirm="cancel" autofocus>${esc(pending.cancelLabel ?? 'Annulla')}</button><button class="primary-button ${tone === 'danger' ? 'danger' : ''}" data-confirm="ok">${esc(pending.confirmLabel ?? 'Conferma')}</button></footer>
  </section></div>`;
}

// ---- Notifiche push del telefono (Impostazioni) ----
// Two different things, said on the page: the MESSAGES INSIDE THE GAME (the group «Notifiche» above: toasts, weekly report, news popup — they exist only while the game is open) and the PUSH of the phone
// (this section: the system shows them also when the game is closed). The state comes from src/core/push-client.js through app.js; the token is never shown.
let pushSnapshotOf = () => null;
export const setPushSnapshot = provider => { pushSnapshotOf = typeof provider === 'function' ? provider : () => null; };
const PUSH_INTRO = 'Le notifiche push arrivano sul telefono anche quando il gioco è chiuso, solo per ciò che riguarda te: richieste di amicizia, sfide, turni e risultati delle partite Multiplayer. Non sono promozioni e le puoi spegnere in qualsiasi momento.';
export function pushSettings(push = pushSnapshotOf()) {
  const head = `<section class="settings-group" data-settings-group="Notifiche push"><h3>${glyph('alert', 16)} Notifiche push sul telefono</h3>`;
  const intro = `<p class="parliament-note">${esc(PUSH_INTRO)}</p><p class="parliament-note">I «messaggi nel gioco» del gruppo Notifiche qui sopra sono un’altra cosa: compaiono solo mentre giochi e non usano il telefono.</p>`;
  if (!push || !push.supported) return `${head}${intro}<p class="setting-hint" role="status" data-push-state="unsupported">Le notifiche push sono disponibili nell’app installata su Android e iPhone. Sul sito vedi soltanto i messaggi nel gioco.</p></section>`;
  const message = push.message ? `<p class="setting-hint" role="status" data-push-message>${esc(push.message)}</p>` : '';
  const busy = push.busy ? ' disabled aria-busy="true"' : '';
  if (!push.signedIn) return `${head}${intro}<p class="setting-hint" role="status" data-push-state="signed-out">Accedi con il tuo account per attivare le notifiche: servono a collegare il telefono ai tuoi amici e alle tue partite.</p><div class="setting-actions"><button class="secondary-button" data-menu="account" data-account-mode="login">Accedi</button></div></section>`;
  if (push.loaded && !push.available) return `${head}${intro}<p class="setting-hint" role="status" data-push-state="unavailable">Il servizio delle notifiche non è ancora attivo su questo sito: appena lo sarà potrai accenderle da qui.</p>${message}</section>`;
  if (push.permission === 'denied') return `${head}${intro}<p class="setting-hint" role="status" data-push-state="denied">Le notifiche sono bloccate nelle impostazioni del telefono. Per riceverle apri le impostazioni di sistema, scegli Politicando, poi Notifiche, e consentile; infine torna qui.</p><div class="setting-actions"><button class="secondary-button" data-push-action="refresh"${busy}>Ho cambiato le impostazioni: ricontrolla</button></div>${message}</section>`;
  if (!push.enabled || push.permission !== 'granted') return `${head}${intro}<p class="setting-hint" role="status" data-push-state="off">Spente su questo telefono. Quando le attivi, il telefono ti chiede il permesso (solo ora, mai prima).</p><div class="setting-actions"><button class="primary-button" data-push-action="enable"${busy}>Attiva le notifiche</button></div>${message}</section>`;
  const rows = (push.list ?? []).map(item => `<label class="confirm-option" data-push-category="${esc(item.id)}"><input type="checkbox" data-push-category-set="${esc(item.id)}" ${push.categories?.[item.id] === false ? '' : 'checked'}${busy} /> <span><strong>${esc(item.label)}</strong> <small>${esc(item.hint)}</small></span></label>`).join('');
  return `${head}${intro}<p class="setting-hint" role="status" data-push-state="on">Accese su questo telefono. Scegli quali vuoi ricevere:</p>${push.devices > 1 ? `<p class="setting-hint">${push.devices} dispositivi collegati al tuo account.</p>` : ''}<div class="push-categories">${rows}</div>
    <div class="setting-actions"><button class="secondary-button" data-push-action="test"${busy}>Invia una notifica di prova</button><button class="secondary-button danger" data-push-action="disable"${busy}>Disattiva su questo telefono</button></div>${message}</section>`;
}
export function settingsView(settings, { error = '', account = null, adsPrivacy = false, season = activeSeason() } = {}) {
  const groups = [['Audio', ['sound', 'volume', 'haptics'], 'megaphone'], ['Interfaccia', ['language', 'interfaceMotion', 'xmasSnow', 'density', 'textSize', 'contrast'], 'globe'], ['Animazioni delle scene', ['sceneMotion'], 'play'], ['Notifiche', ['toasts', 'toastLength', 'weeklyReport', 'newsPopup'], 'alert'], ['Partita', ['autosave', 'weeksPerTurn', 'advanceMode', 'staffVotes'], 'clock']];
  return `<h2>Impostazioni</h2><p class="section-subtitle">Valgono per tutte le partite in questo browser e si applicano subito; il popup delle notizie settimanali segue l’account con cui hai effettuato l’accesso.</p>
    ${groups.map(([title, keys, icon]) => `<section class="settings-group" data-settings-group="${esc(title)}"><h3>${glyph(icon, 16)} ${esc(title)}</h3>${title === 'Notifiche' ? '<p class="parliament-note">Messaggi che compaiono dentro il gioco mentre giochi. Le notifiche push del telefono si regolano più sotto.</p>' : ''}${keys.filter(key => (key !== 'xmasSnow' || season) && (key !== 'haptics' || typeof globalThis.navigator?.vibrate === 'function')).map(key => { const spec = SETTINGS_SCHEMA[key]; const hint = spec.hint ? `<small class="setting-hint" role="status" data-setting-state="${key}"><b>${esc(spec.options.find(([v]) => v === settings[key])?.[1] ?? '')}.</b> ${esc(spec.hint[settings[key]] ?? '')}${spec.scoped ? ` ${account?.user ? `Vale per l’account «${esc(account.user.username)}».` : 'Vale per questo browser.'}` : ''}</small>` : ''; return `<div class="setting-row ${spec.hint ? 'has-hint' : ''}" data-setting-row="${key}"><span>${esc(spec.label)}</span>${key === 'language' ? langCards(currentLanguage(settings)) : `<div class="segmented" role="group" aria-label="${esc(spec.label)}">${spec.options.map(([value, label]) => `<button data-setting-key="${key}" data-setting-value="${esc(value)}" class="${settings[key] === value ? 'active' : ''}" aria-pressed="${settings[key] === value}"${key === 'language' ? ` lang="${esc(value)}" data-no-translate` : ''}>${esc(label)}</button>`).join('')}</div>`}${hint}</div>`; }).join('')}</section>`).join('')}
    ${pushSettings()}
    <section class="settings-group" data-settings-group="Dati"><h3>${glyph('book', 16)} Dati di gioco</h3><div class="setting-actions"><button class="secondary-button" data-menu-action="export">Esporta la partita in corso</button><button class="secondary-button" data-menu-action="export-archive">Esporta l’archivio completo (.zip)</button><button class="secondary-button" data-menu-action="diag-copy">Copia il registro diagnostico</button><button class="secondary-button" data-menu-action="diag-clear">Svuota il registro diagnostico</button><label class="secondary-button menu-import-inline"><input type="file" accept="application/json,.json,application/zip,.zip" data-menu-import />Importa una partita o un archivio</label><button class="secondary-button" data-menu-action="reset-settings">Ripristina le impostazioni</button></div><p class="parliament-note">L’archivio dell’amministratore e i loghi personali restano separati e non vengono toccati.</p></section>
    ${adsPrivacy ? `<section class="settings-group" data-settings-group="Pubblicità"><h3>${glyph('shield', 16)} Pubblicità e privacy</h3><p class="parliament-note">Puoi rivedere o cambiare la scelta sui consensi per gli annunci in qualsiasi momento. Non inviamo posizione, data di nascita, genere né dati delle tue partite.</p><div class="setting-actions"><button class="secondary-button" data-menu-action="ads-privacy">Opzioni privacy della pubblicità</button></div></section>` : ''}
    <section class="settings-group" data-settings-group="Supporto"><h3>${glyph('users', 16)} Supporto</h3>${supportContact()}</section>
    <section class="settings-group settings-danger" data-settings-group="Pericolo"><h3>${glyph('alert', 16)} Zona pericolosa</h3><p class="parliament-note">Queste azioni sono definitive e chiedono una conferma.</p><div class="setting-actions"><button class="secondary-button danger" data-menu-action="clear-saves">Elimina tutti i salvataggi</button></div></section>
    ${error ? `<p class="menu-error" role="alert">${esc(error)}</p>` : ''}`;
}

// Everything the main menu opens (saves, Hall of Fame, account, guide, settings, the first-run steps) is a dialog over the homepage, never a panel added under it. It closes with the
// close button, «Annulla», Escape or a click on the backdrop (app.js); nothing behind it can be reached while it is open.
const POPUP_TITLES = { carica: 'Carica partita', hall: 'Hall of Fame', multiplayer: 'Multiplayer', loghi: 'Loghi dei partiti', account: 'Account e salvataggi online', guida: 'Come giocare', impostazioni: 'Impostazioni', benvenuto: 'Benvenuto', tour: 'Primo avvio' };
function menuPopup(view, content) {
  const title = POPUP_TITLES[view] ?? 'POLITICANDO 2026';
  return `<div class="modal-backdrop report-backdrop menu-popup-backdrop" data-menu-close data-menu-popup="${esc(view)}"><section class="report-modal menu-popup" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="menu-popup-head"><span class="section-kicker">${esc(title.toUpperCase())}</span><button type="button" class="icon-button menu-popup-x" data-menu-close aria-label="Chiudi: ${esc(title)}">×</button></header>
    <div class="menu-popup-body" tabindex="-1">${content}</div>
    <footer class="menu-popup-foot"><button type="button" class="secondary-button" data-menu-close>Annulla</button></footer>
  </section></div>`;
}

// The very first screen of a first installation: the language, in both languages so that everybody understands it, before any account screen. Italian and English are the two buttons; nothing is
// translated here (data-no-translate) because both texts are always shown. The choice is kept in the settings of the browser (politicando.settings.v1) and the selector stays on the home.
const gateButton = (id, flag, name, current) => `<button type="button" class="language-gate-button${current === id ? ' is-active' : ''}" data-language-choice="${id}" lang="${id}" aria-pressed="${current === id}"><span class="language-gate-flag" aria-hidden="true">${flag}</span><span class="language-gate-name">${name}</span>${current === id ? langCheck : ''}</button>`;
export function languageGate(settings = null) {
  const current = settings?.language && isLanguageAvailable(settings.language) ? settings.language : null;
  return `<div class="language-gate" role="dialog" aria-modal="true" aria-labelledby="language-gate-title" data-no-translate>
    <div class="language-gate-card">
      <img class="language-gate-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="(max-width:700px) 150px, 200px" width="200" height="200" alt="POLITICANDO 2026" decoding="async" />
      <span class="language-gate-rule" aria-hidden="true"></span>
      <h1 id="language-gate-title">Scegli la lingua<span> / </span><em>Choose your language</em></h1>
      <div class="language-gate-buttons">
        ${gateButton('it', '🇮🇹', 'Italiano', current)}
        ${gateButton('en', '🇬🇧', 'English', current)}
      </div>
      <p class="language-gate-hint">Seleziona una lingua per continuare<span> / </span><em>Select a language to continue</em></p>
    </div>
  </div>`;
}
export function renderMainMenu(menu, context) {
  if (menu.view === 'lingua') return languageGate(context.settings);
  if (menu.view === 'multiplayer') return multiplayerScreen();
  const { hasCareer, meta, lastSaved, unsaved, stats, settings, identity } = context;
  const facts = (stats ?? []).filter(([value]) => Number(value) > 0);
  const home = `<span class="section-kicker">POLITICANDO 2026</span><h2>La politica italiana, settimana dopo settimana</h2><p class="section-subtitle">Un gestionale di carriera in un mondo politico vivo: partiti, parlamentari, governo e leggi reali; tutto ciò che accade in partita è simulazione dichiarata.</p>
    ${facts.length ? `<div class="menu-facts">${facts.map(([value, label]) => `<div><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`).join('')}</div>` : ''}
    <ul class="menu-points"><li>${glyph('clock', 18)}<span><strong>Una settimana alla volta</strong> sei giorni da spendere, poi il mondo va avanti.</span></li><li>${glyph('route', 18)}<span><strong>Sei percorsi</strong> ${esc(Object.values(CAREER_LEVELS).map(level => level.shortLabel).join(', '))}.</span></li><li>${glyph('flag', 18)}<span><strong>Il tuo partito</strong> uno reale, uno fondato da te o nessuno: il gioco ne prende logo e colori.</span></li><li>${glyph('shield', 18)}<span><strong>Reale e simulato, sempre distinti</strong> i dati istituzionali sono verificati, il resto è dichiarato simulazione.</span></li></ul>`;
  const side = menu.view === 'benvenuto' ? welcomeView(context.account, menu) : menu.view === 'tour' ? tourView(menu.tourStep) : menu.view === 'carica' ? loadView(context) : menu.view === 'account' ? accountView(context.account) : menu.view === 'guida' ? renderGuideView(menu, context) : menu.view === 'hall' ? hallView(context.hall, { identityOf: context.hallIdentity }) : menu.view === 'loghi' ? renderLogoCatalog(context.logos ?? {}) : menu.view === 'multiplayer' ? '<politicando-multiplayer></politicando-multiplayer>' : menu.view === 'impostazioni' ? settingsView(settings, context) : home;
  const popup = menu.view !== 'home' ? menuPopup(menu.view, side) : '';
  const group = ([title, items]) => `<nav class="menu-group" aria-label="${esc(title)}"><h2 class="menu-group-title">${esc(title)}</h2><div class="menu-list">${items.map(([id, icon, label, detail]) => `<button class="menu-item ${menu.view === id ? 'active' : ''}" data-menu="${id}">${glyph(icon, 18)}<span><strong>${esc(label)}</strong><small>${esc(detail)}</small></span></button>`).join('')}</div></nav>`;
  return `<div class="main-menu ${hasCareer ? 'has-career' : ''}">
    ${menuArt('menu-art')}
    <div class="menu-column"${popup ? ' inert' : ''}>
      ${languageSwitch(settings)}
      <h1 class="menu-brand"><img class="brand-logo menu-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="(max-width:700px) 120px, 200px" width="200" height="200" alt="POLITICANDO 2026" decoding="async" /></h1>
      <p class="menu-tagline">Una carriera nella politica italiana</p>
      ${newCareerCard(context.loading)}
      ${hasCareer ? continueCard(meta, lastSaved, unsaved, identity, context.gate) : ''}${hasCareer && !context.gate && context.account?.sync ? syncStatusLine(context.account.sync) : ''}
      ${multiplayerCard()}
      ${shopCard()}
      ${MENU_GROUPS.map(group).join('')}
      ${supportContact('menu-support')}
      <p class="menu-footnote">Dati reali verificati · simulazione dichiarata · ${context.account?.user ? `salvataggi online come ${esc(context.account.user.username)}` : 'salvataggi nel browser, online con un account'}</p>
    </div>
    <section class="menu-panel" aria-live="polite"${popup ? ' inert' : ''}>${home}</section>
    ${popup}
  </div>`;
}

// End-of-week report: what moved, and why.
export function renderWeeklyReport(state) {
  const game = state.game;
  const report = game?.lastReport;
  if (!report) return '';
  const why = game.whyLast?.entries ?? [];
  const metrics = Object.entries(report.deltas ?? {}).filter(([metric]) => STAT_LABELS[metric]);
  const reasons = metric => why.filter(entry => entry.metric === metric).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3);
  const cards = metrics.map(([metric, delta]) => `<article class="report-metric ${delta > 0 ? 'up' : 'down'}"><header><span>${esc(STAT_LABELS[metric])}</span><strong>${signed(delta)}</strong></header>${reasons(metric).map(entry => `<small>${esc(entry.source)} <b>${signed(entry.delta)}</b></small>`).join('') || '<small>Effetto combinato della settimana</small>'}</article>`).join('');
  const urgent = game.inbox.filter(item => ['urgente', 'situazione'].includes(item.kind)).length;
  // the weekly report is a newspaper: front page, the party and the career, the offices the player really holds (src/ui/weekly-paper.js)
  return `<div class="modal-backdrop report-backdrop" data-report-close><section class="report-modal weekly-report weekly-paper" role="dialog" aria-modal="true" aria-labelledby="report-title">
    ${renderWeeklyPaper(state, { metricsHtml: cards })}
    ${state.ui?.advanceNote ? `<p class="weekly-advance-note" data-advance-note>${esc(state.ui.advanceNote)}</p>` : ''}
    <footer class="weekly-foot"><span>${game.inbox.length} decisioni in agenda${urgent ? ` · ${urgent} urgenti` : ''}</span><button class="primary-button" data-report-close>Continua</button></footer>
  </section></div>`;
}
