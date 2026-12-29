// Main menu, how-to-play, settings, save slots and the end-of-week report.
import { activeSeason } from '../core/season.js?v=20261228-2';
import { SETTINGS_SCHEMA, isLanguageAvailable } from '../core/settings.js?v=20261228-2';
import { hallView, renderGuideView, renderLogoCatalog } from './lazy-views.js?v=20261228-2';
import { STAT_LABELS } from '../data/simulation/career-rules.js?v=20261228-2';
import { formatDate } from '../core/time.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { avatarSvg } from './avatar-svg.js?v=20261228-2';
import { identityMark, identityVars } from './party-identity.js?v=20261228-2';
import { CAREER_LEVELS } from '../data/regions.js?v=20261228-2';
import { esc, signed } from './chart-base.js?v=20261228-2';
import { renderWeeklyPaper } from './lazy-views.js?v=20261228-2';
import { publicSiteBase } from '../data/repositories/account-sync.js?v=20261228-2';

const when = iso => { try { return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch { return ''; } };
// The actions of the opening screen, in order of importance: starting a career and resuming one are the two main ones (drawn apart, below); then what concerns the
// careers already made, then the help. Every entry is a real function of the game.
const MENU_GROUPS = [
  ['Il tuo account', [
    ['profilo', 'user', 'Profilo e premi', 'Nome pubblico, avatar, Pass, premi e traguardi']
  ]],
  ['Le tue carriere', [
    ['carica', 'book', 'Carica partita', 'Sul dispositivo, online o da un file'],
    ['hall', 'crown', 'Hall of Fame', 'Le carriere concluse e la loro eredità'],
    ['loghi', 'flag', 'Loghi dei partiti', 'Il tuo catalogo personale, sul dispositivo'],
    ['account', 'users', 'Account e salvataggi online', 'Sincronizzazione, recupero e accesso']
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

// Multiplayer is a destination of its own, beside «Nuova partita» and «Continua»: a card on the opening screen; when it is opened the page draws its own frame (ui/mp-shell.js).
// `news`: the one thing of the mode that waits for the player (ui/mp-notice.js), in the place of the description.
function multiplayerCard(news = null) {
  return `<button type="button" class="menu-multiplayer" data-menu="multiplayer"><span class="menu-mp-icon">${glyph('users', 24)}</span><span class="menu-mp-body"><span class="menu-mp-kicker">MODALITÀ COMPETITIVA</span><strong>Multiplayer</strong><small${news ? ` class="menu-mp-news tone-${news.tone}" role="status"` : ''}>${news ? `<b>${esc(news.title)}.</b> ${esc(news.text)}` : 'Un’intera carriera contro altri giocatori.'}</small></span><span class="menu-new-go" aria-hidden="true">${glyph('steady', 22)}</span></button>`;
}
// The shop, under «Nuova partita» and «Continua»: compact and quieter than both (no price, no offer: only what the shop holds). It opens the shop at its first section.
function shopCard() {
  return `<button type="button" class="menu-shop" data-menu="negozio"><span class="menu-shop-icon">${glyph('bag', 20)}</span><span class="menu-shop-body"><strong>Negozio Politicando</strong><small>Pass, casse, completi per l’avatar, fondi e nuove modalità.</small></span><span class="menu-shop-preview" aria-hidden="true">${avatarSvg({ face: 'maschile', skin: 'chiara', hair: 'castano', hairstyle: 'corto', beard: 'nessuna', glasses: 'nessuno', jacket: 'blu', eyes: 'marroni', expression: 'serena', moustache: 'nessuno', outfit: 'presidenziale', accessory: 'spilla-tricolore' }, { size: 44, label: '', focus: true, preview: true, crop: '12 34 96 90' })}</span><span class="menu-shop-go" aria-hidden="true">${glyph('steady', 20)}</span></button>`;
}

// «Ruota e ricompense»: what waits today, in one card under the shop — the free spin, the Premium day, the prize of the day and the deposit, as the services give them (`state`: { daily, wheel }, ui/app.js). The card opens the page of the
// prizes, its last line the deposit. A guest is told what an account adds.
function rewardsCard(state = null, signedIn = false) {
  const { daily = null, wheel = null } = state ?? {}, minutes = daily?.minutes ?? 5, taken = ['claimed', 'claimed-elsewhere'].includes(daily?.state), free = wheel?.free.left ?? 0, premium = wheel?.premium.left ?? 0, tokens = wheel?.premium.tokens ?? 0, extra = wheel?.bonus?.left ?? 0, gift = signedIn ? wheel?.campaign?.state : null, ready = free + extra + premium, waiting = wheel?.waiting ?? 0;
  const line = (on, name, text) => `<span class="menu-rw-line${on ? ' is-on' : ''}"><i aria-hidden="true"></i><b>${name}</b><span>${text}</span></span>`;
  // the thank-you of the update: to claim until midnight, then claimed; the next day it is not here any more
  const card = gift === 'aperta' || gift === 'nuova' ? ['2 giri extra per te', 'Riscattali entro mezzanotte', true] : gift === 'riscattata' ? ['Giri extra riscattati', extra ? (extra === 1 ? 'Te ne resta uno, fino a mezzanotte' : `Te ne restano ${extra}, fino a mezzanotte`) : 'Li hai usati tutti e due', false] : null;
  const present = card ? `<button type="button" class="menu-rw-gift${card[2] ? ' is-new' : ''}" data-menu="giri-extra">${glyph(card[2] ? 'star' : 'steady', 20)}<span><b>${card[0]}</b><small>${card[1]}</small></span>${card[2] ? '<em>Riscatta</em>' : ''}</button>` : '';
  const rows = [wheel ? line(free > 0, 'Giro gratuito', free ? 'pronto' : 'torna domani') : '', wheel ? line(premium > 0 || tokens > 0, 'Ruota Premium', premium ? (premium === 1 ? '1 giro rimasto' : `${premium} giri rimasti`) : wheel.premium.active ? 'giri di oggi finiti' : tokens ? 'hai un gettone' : 'non attiva') : '',
    line(!taken, 'Premio del giorno', daily?.state === 'ready' ? 'pronto da riscattare' : taken ? 'già tuo' : daily?.ms ? `${Math.floor(daily.ms / 60000)} di ${minutes} minuti giocati` : `dopo ${minutes} minuti di gioco`)].join('');
  const art = `<span class="menu-rw-wheel" aria-hidden="true"><img src="${new URL('../art/gettone-ruota.webp?v=20261228-2', import.meta.url).href}" width="72" height="72" alt="" decoding="async"></span>`;
  return `<section class="menu-rewards" aria-label="Ruota e ricompense"><button type="button" class="menu-rw-main" data-menu="ricompense">${art}<span class="menu-rw-body"><strong>Ruota e ricompense</strong>${signedIn ? rows : '<span class="menu-rw-line"><span>Un premio e un giro di ruota al giorno, con un account gratuito.</span></span><span class="menu-rw-line"><span>Per questo aggiornamento anche 2 giri extra: accedi o registrati.</span></span>'}</span>${ready ? `<em class="menu-rw-n" aria-label="Giri della ruota pronti">${ready}</em>` : ''}<span class="menu-shop-go" aria-hidden="true">${glyph('steady', 20)}</span></button>${present}${signedIn && wheel ? `<button type="button" class="menu-rw-bag" data-menu="deposito">${glyph('bag', 18)}<span>${waiting ? (waiting === 1 ? 'Un premio nel deposito' : `${waiting} premi nel deposito`) : 'Deposito premi'}</span></button>` : ''}</section>`;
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
// ---------- «Carica partita»: which save do I open? Two places (this device, the account), a card for each save, the most recent first. Loading never deletes a copy: the running game is put aside before. ----------
const CLOUD_CHIP = { synced: ['Sincronizzata', 'ok'], pending: ['In attesa di sincronizzazione', 'wait'], conflict: ['In conflitto', 'bad'], error: ['Errore di sincronizzazione', 'bad'], local: ['Solo su questo dispositivo', ''], offline: ['Copia online non verificata', 'wait'], same: ['Come la copia online', 'ok'], behind: ['Più indietro della copia online', 'wait'], ahead: ['Più avanti della copia online', 'wait'], 'online-only': ['Solo online', ''], newer: ['Più recente di questo dispositivo', 'wait'] };
const saveChip = kind => { const [text, tone] = CLOUD_CHIP[kind] ?? CLOUD_CHIP.local; return `<span class="sv-chip${tone ? ` is-${tone}` : ''}" data-save-cloud="${esc(kind)}">${glyph(tone === 'ok' ? 'shield' : tone === 'bad' ? 'alert' : tone === 'wait' ? 'clock' : 'pin', 13)}${text}</span>`; };
const RUNNING_KIND = { synced: 'synced', pending: 'pending', conflict: 'conflict', error: 'error', local: 'local', unlinked: 'local', foreign: 'local', unsaved: 'local' };
// the face of the career when the save tells it, with the mark of its party; the mark alone for a save made before
const saveFace = (meta, identity) => `<span class="sv-face" aria-hidden="true">${meta?.avatar ? `${avatarSvg(meta.avatar, { size: 58, label: '' })}${identity ? identityMark(identity, 'sm') : ''}` : identity ? identityMark(identity, 'sm') : glyph('user', 26)}</span>`;
const saveFacts = meta => `<span class="sv-who"><span data-no-translate>${esc(meta.player ?? '')}</span>${meta.player ? ' · ' : ''}<span>${esc(meta.role ?? 'Senza incarico')}</span>${meta.territory ? ` · <span>${esc(meta.territory)}</span>` : ''}</span><span class="sv-when">Settimana ${esc(meta.week ?? '—')}${meta.gameDate ? ` · ${esc(formatDate(meta.gameDate))}` : ''}</span>`;
const saveNote = note => (note ? `<q class="sv-note" data-no-translate>${esc(note)}</q>` : '');
// Where the careers are, at a glance: this device, the account online, the copies kept aside — with the real counts and how the first two stand to each other. The same drawing opens «Carica partita» and the account.
const PATH_TONE = { ok: ['Allineati', 'shield'], wait: ['In attesa', 'clock'], bad: ['Da controllare', 'alert'], none: ['Non collegati', 'pin'] };
function savePath({ device = null, online = null, backups = null, tone = 'none', signedIn = false }) {
  const [label, icon] = PATH_TONE[tone] ?? PATH_TONE.none, stop = (kind, mark, title, count, text) => `<li class="sp-stop is-${kind}"><span class="sp-mark" aria-hidden="true">${glyph(mark, 24)}</span><div><b>${title}</b><strong>${count == null ? '—' : esc(count)}</strong><small>${text}</small></div></li>`;
  return `<ol class="save-path is-${tone}" aria-label="Dove sono le tue carriere">${stop('device', 'pin', 'Questo dispositivo', device, 'Sempre disponibili, anche senza rete')}<li class="sp-link" data-path-tone="${tone}"><span>${glyph(icon, 16)}<b>${label}</b></span></li>${stop('online', 'globe', 'Account online', signedIn ? online : null, signedIn ? 'Si aprono da ogni tuo dispositivo' : 'Accedi per tenerle anche online')}${backups == null ? '' : stop('backup', 'shield', 'Copie di sicurezza', backups, 'Messe da parte dal gioco')}</ol>`;
}
function loadView({ hasCareer, meta, account = null, gate = null, protectedCount = 0, slots, slotCloud = () => 'local', cloudSaves = [], versions = [], saving, lastSaved, unsaved, error, identity, identityOf }) {
  const user = account?.user, ended = item => item.status && item.status !== 'active';
  const own = slots.filter(slot => !slot.autoPreserve), automatic = slots.filter(slot => slot.autoPreserve);
  const newest = [...own.map(item => [item.savedAt, `s:${item.id}`]), ...cloudSaves.map(item => [item.updatedAt, `c:${item.slot}`])].sort((a, b) => String(b[0]).localeCompare(String(a[0])))[0]?.[1];
  const latest = key => (key === newest ? '<span class="sv-latest">Ultimo salvataggio</span>' : '');
  const rowOf = slot => `<article class="slot-row sv-card${`s:${slot.id}` === newest ? ' is-latest' : ''}" data-slot-row="${esc(slot.id)}">${saveFace(slot, identityOf?.(slot))}<div class="sv-body">${latest(`s:${slot.id}`)}<strong${slot.named ? ' data-no-translate' : ''}>${esc(slot.name)}</strong>${saveFacts(slot)}${saveNote(slot.note)}<small>salvato il ${esc(savedOn(slot.savedAt))}${ended(slot) ? ' · carriera conclusa' : ''}</small>${slotWhere(slot.info)}${saveChip(slotCloud(slot))}</div><div class="slot-actions"><button class="primary-button" data-slot-load="${esc(slot.id)}">Carica</button><button class="secondary-button" data-slot-export="${esc(slot.id)}" aria-label="Esporta ${esc(slot.name)} su file">Esporta</button><button class="icon-text-button" data-slot-delete="${esc(slot.id)}" aria-label="Elimina ${esc(slot.name)} da questo dispositivo">${glyph('alert', 15)} Elimina</button></div></article>`;
  const cloudRow = save => { const m = save.meta ?? {}; return `<article class="slot-row sv-card${`c:${save.slot}` === newest ? ' is-latest' : ''}" data-cloud-row="${esc(save.slot)}">${saveFace(m, identityOf?.(m))}<div class="sv-body">${latest(`c:${save.slot}`)}<strong${m.title ? ' data-no-translate' : ''}>${esc(save.name || m.player || 'Carriera')}</strong>${saveFacts(m)}${saveNote(m.note)}<small>online dal ${esc(savedOn(save.updatedAt))}${ended(m) ? ' · carriera conclusa' : ''}</small>${saveChip(save.state)}${save.state === 'conflict' ? `<small class="sv-conflict">${save.newer === 'remote' ? 'Quella online è più avanti di quella di questo dispositivo.' : save.newer === 'local' ? 'Quella di questo dispositivo è più avanti.' : 'Le due copie sono allo stesso punto o non si possono confrontare.'} Restano entrambe finché non scegli. <button type="button" class="text-link" data-menu="account">Scegli quale tenere</button></small>` : ''}</div><div class="slot-actions"><button class="primary-button" data-cloud-load="${esc(save.slot)}">Carica</button></div></article>`; };
  const copies = versions.map(item => `<li data-version-row="${esc(item.id)}"><span><b>${esc(versionReason(item.reason))}</b> · <span data-no-translate>${esc(item.player)}</span> · settimana ${esc(item.week)} · ${esc(formatDate(item.gameDate))}<small>salvata il ${esc(savedOn(item.savedAt))}</small></span><span class="slot-actions"><button class="secondary-button" data-version-restore="${esc(item.id)}">${item.older ? 'Ripristina come nuova carriera' : 'Ripristina'}</button><button class="secondary-button" data-version-export="${esc(item.id)}">Esporta</button></span></li>`).join('');
  const hidden = protectedCount + (gate ? 1 : 0), locked = !hidden ? '' : !user ? '<p class="quiet-copy" data-protected-saves>Le carriere di questo dispositivo compaiono dopo l’accesso con il loro account. Nulla è stato eliminato.</p>' : `<p class="quiet-copy" data-protected-saves>${hidden === 1 ? 'Una partita è collegata' : `${hidden} partite sono collegate`} a un altro account e non ${hidden === 1 ? 'è mostrata' : 'sono mostrate'}: accedi con l’account a cui appartengono. Nulla è stato eliminato.</p>`;
  const running = hasCareer && !gate ? `<article class="slot-row sv-card is-current">${saveFace(meta, identity)}<div class="sv-body"><span class="sv-latest">Partita in corso</span><strong${meta.title ? ' data-no-translate' : ''}>${esc(meta.title ?? meta.player)}</strong>${saveFacts(meta)}${saveNote(meta.note)}${currentStatus(saving, lastSaved, unsaved)}${saveChip(RUNNING_KIND[account?.sync?.kind] ?? 'local')}</div><div class="slot-actions"><button class="primary-button" data-menu="continua">Continua</button><button class="secondary-button" data-menu-action="save-slot">Salva una copia</button><button class="secondary-button" data-menu-action="export">Esporta</button><button class="secondary-button" data-menu-action="export-archive" title="Partita, loghi dei suoi partiti e foto dell’avatar in un solo file .zip con controllo di integrità">Archivio .zip</button></div></article>` : '';
  const online = !user ? `<p class="sv-empty">Accedi per vedere le carriere del tuo account. <button type="button" class="text-link" data-menu="account" data-account-mode="login">Accedi</button></p>`
    : account.cloudDown && !cloudSaves.length ? `<div class="sv-empty" role="status" data-cloud-state="offline"><p>Il tuo account non risponde: le copie online non si possono leggere adesso. Quelle su questo dispositivo restano utilizzabili.</p><button type="button" class="secondary-button" data-account-action="refresh">Riprova</button></div>`
    : !account.cloudAt && !cloudSaves.length ? '<p class="sv-empty" role="status">Lettura delle copie online…</p>'
    : cloudSaves.length ? `${account.cloudDown ? '<p class="sv-empty" role="status" data-cloud-state="offline">Sei senza rete: l’elenco è quello dell’ultima lettura.</p>' : ''}<div class="slot-list">${cloudSaves.map(cloudRow).join('')}</div>` : '<p class="sv-empty">Nessuna carriera online su questo account.</p>';
  const kinds = [RUNNING_KIND[account?.sync?.kind], ...cloudSaves.map(save => save.state), ...own.map(slot => slotCloud(slot))], tone = !user ? 'none' : kinds.some(kind => ['conflict', 'error'].includes(kind)) ? 'bad' : account.cloudDown || kinds.some(kind => ['pending', 'offline'].includes(kind)) ? 'wait' : cloudSaves.length ? 'ok' : 'none';
  return `<h2>Carica partita</h2><p class="section-subtitle">Scegli da dove riprendere. Prima di aprire un’altra carriera, quella in corso viene messa da parte.</p>
    ${savePath({ device: own.length + (running ? 1 : 0), online: account?.cloudAt || cloudSaves.length ? cloudSaves.length : null, backups: versions.length, tone, signedIn: Boolean(user) })}
    ${error ? `<p class="menu-error" role="alert">${esc(error)}</p>` : ''}${account?.message ? `<p class="account-message" role="status">${esc(account.message)}</p>` : ''}
    <div class="load-places"><section class="load-section is-device" data-load-section="slots"><h3>${glyph('pin', 16)} Sul dispositivo <span class="load-count">${own.length + (running ? 1 : 0)}</span></h3>
      ${running}<div class="slot-list">${own.map(rowOf).join('')}</div>${own.length || running ? '' : '<p class="sv-empty">Nessuna partita salvata su questo dispositivo.</p>'}${locked}
      ${automatic.length ? `<details class="sv-more" data-remember="load-auto"><summary>Copie automatiche prima di un cambio di partita <span class="load-count">${automatic.length}</span></summary><div class="slot-list">${automatic.map(rowOf).join('')}</div></details>` : ''}</section>
    <section class="load-section is-online" data-load-section="cloud"><h3>${glyph('globe', 16)} Online <span class="load-count">${cloudSaves.length}</span></h3>${online}${user ? '<p class="sv-foot"><button type="button" class="text-link" data-menu="account">Account e salvataggi online</button></p>' : ''}</section></div>
    <details class="sv-more load-section is-backup" data-load-section="backups" data-remember="load-backups"><summary>${glyph('shield', 16)} Copie di sicurezza <span class="load-count">${versions.length}</span></summary>${copies ? `<p class="quiet-copy">Il gioco le tiene da parte quando un salvataggio viene sostituito o recuperato. Ripristinandone una, la partita in corso viene prima messa da parte.</p><ul class="history-list" aria-label="Copie di sicurezza">${copies}</ul>` : '<p class="quiet-copy">Nessuna copia di sicurezza: compaiono quando un salvataggio viene sostituito o recuperato.</p>'}</details>
    <section class="load-section sv-import" data-load-section="files"><h3>${glyph('route', 16)} Da un file</h3><label class="menu-import"><input type="file" accept="application/json,.json,application/zip,.zip" data-menu-import />${glyph('book', 16)} Importa una partita da file</label><p class="quiet-copy">Accetta il salvataggio (.json) e l’archivio completo (.zip): vedi l’anteprima prima di sostituire qualcosa.</p></section>`;
}

// Account: sign up or sign in, then every career is also kept online and can be resumed on another device.
// The public pages (also reachable without the game): privacy notice, terms and the page to ask for the deletion of the account.
// Bugs and proposals: the address of the legal pages, one line, the mail opens already addressed with its subject. The game sends nothing by itself: no data of the player goes in the message.
export const SUPPORT_EMAIL = 'politicando2026simulazione@gmail.com';
export const SUPPORT_SUBJECT = 'Politicando 2026 - Segnalazione o proposta';
export const supportContact = (extraClass = '') => `<p class="support-contact${extraClass ? ` ${extraClass}` : ''}" data-support-contact><span>Bug o suggerimenti? Scrivici a</span> <a href="mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(SUPPORT_SUBJECT)}" data-support-mail>${SUPPORT_EMAIL}</a></p>`;
export const legalLinks = () => { const base = publicSiteBase(); return `${supportContact()}<nav class="legal-links" aria-label="Informazioni legali"><a href="${base}privacy.html" target="_blank" rel="noopener">Informativa sulla privacy</a><a href="${base}termini.html" target="_blank" rel="noopener">Termini di utilizzo</a><a href="${base}elimina-account.html" target="_blank" rel="noopener">Elimina l’account</a></nav>`; };
const SYNC_KIND_LABEL = { local: 'Salvata in questo browser', unsaved: 'Modifiche non salvate', pending: 'Sincronizzazione in attesa', synced: 'Sincronizzata', conflict: 'Conflitto', error: 'Errore', foreign: 'Di un altro account', unlinked: 'Solo su questo dispositivo' };
// On the opening screen only what asks for the player; the ordinary state is in «Account e salvataggi online».
const SYNC_ALERTS = new Set(['conflict', 'error', 'foreign']);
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
  const newer = item.newer === 'remote' ? 'La copia online è più avanti nel gioco. ' : item.newer === 'local' ? 'La copia di questo dispositivo è più avanti nel gioco. ' : '';
  const remote = item.remote ? `Online: ${item.remote.week ? `settimana ${esc(item.remote.week)}, ` : ''}aggiornata il ${esc(when(item.remote.updatedAt))}. ${newer}` : '';
  const ref = `data-conflict-career="${esc(item.careerId)}"`;
  return `<div class="account-conflict" role="alert" data-conflict-kind="${esc(item.kind)}"><strong>${esc(title)}</strong>${item.name ? `<span class="ac-conflict-name" data-no-translate>${esc(item.name)}</span>` : ''}<small>${remote}${esc(hint)}</small><div class="setting-actions">${item.remote ? `<button class="primary-button" data-conflict="download" ${ref}>Usa la versione online</button>` : ''}<button class="secondary-button" data-conflict="keep" ${ref}>${item.remote ? 'Sostituisci online con questa' : 'Rimetti online questa copia'}</button><button class="secondary-button" data-conflict="apart" ${ref}>Tieni solo qui</button></div></div>`;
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
// Security of the account: shown only when the service offers it. The code is on screen only until something else is done.
function securitySection(account) {
  // a session already open when the game started has not asked for the features: the account page's own answer says it too
  if (!account.service?.security && account.info?.recoveryCode === undefined) return '';
  const busy = account.busy ? 'disabled' : '', password = (name, label, auto = 'current-password') => `<label>${label}<input name="${name}" type="password" autocomplete="${auto}" required minlength="8" /></label>`;
  const code = account.recoveryCode ? `<div class="account-code" role="status"><strong data-no-translate>${esc(account.recoveryCode)}</strong><small>Scrivilo e conservalo: si vede una sola volta. Con il nome utente ti permette di scegliere una nuova password.</small></div>` : '';
  const has = account.info?.recoveryCode ? '<p class="parliament-note">Hai già un codice di recupero: creandone uno nuovo, il precedente non vale più.</p>' : '<p class="parliament-note">Serve a recuperare l’account se dimentichi la password, anche senza email. Si usa una volta sola.</p>';
  return `<section class="acct-section" data-acct="security"><h3 class="acct-h">${glyph('shield', 16)} Sicurezza dell’account</h3>
    <details class="account-email" data-remember="account-recovery-code" ${account.recoveryCode ? 'open' : ''}><summary>Codice di recupero</summary>${has}${code}<form class="account-form" data-account-form="recovery-code">${password('password', 'Password dell’account')}<button class="secondary-button" type="submit" ${busy}>Crea un codice</button></form></details>
    <details class="account-email" data-remember="account-password"><summary>Cambia password</summary><p class="parliament-note">Gli altri dispositivi vengono scollegati e il codice di recupero precedente non vale più.</p><form class="account-form" data-account-form="password">${password('current', 'Password attuale')}${password('password', 'Nuova password', 'new-password')}${password('confirm', 'Ripeti la nuova password', 'new-password')}<button class="secondary-button" type="submit" ${busy}>Cambia password</button></form></details>
    <details class="account-email" data-remember="account-sessions"><summary>Esci dagli altri dispositivi</summary><p class="parliament-note">Se hai perso un telefono o hai usato un computer non tuo. Questo dispositivo resta collegato.</p><form class="account-form" data-account-form="sessions">${password('password', 'Password dell’account')}<button class="secondary-button" type="submit" ${busy}>Scollega gli altri</button></form></details>
  </section>`;
}
function accountView(account = {}) {
  const note = account.error ? `<p class="menu-error" role="alert">${esc(account.error)}</p>` : account.message ? `<p class="account-message" role="status">${esc(account.message)}</p>` : '';
  if (account.status === 'none' || (!account.status && !account.available)) return `<h2>Account e salvataggi online</h2><p class="section-subtitle">Gli account funzionano sul sito pubblicato. Da qui la partita resta salvata in questo browser: puoi esportarla su file dal menu Carica partita.</p>${note}`;
  // The service did not answer: said at once, with a new attempt and the local start (never a dead end).
  const down = !account.user && account.status === 'unreachable' ? `<div class="account-unreachable" role="status"><strong>Il servizio account non risponde in questo momento</strong><small>Puoi iniziare subito senza account: la partita resta salvata in questo browser e potrai collegarla al tuo account quando il servizio torna raggiungibile.</small><div class="setting-actions"><button class="primary-button" data-menu-action="start-local">Inizia senza account</button><button class="secondary-button" data-account-action="probe">Riprova</button></div></div>` : '';
  const checking = !account.user && account.status === 'checking' ? '<p class="parliament-note" role="status">Verifica del servizio account in corso…</p>' : '';
  const service = account.service ?? {};
  if (!account.user && account.mode === 'reset') return `<h2>Scegli una nuova password</h2>${account.reset ? `<p class="section-subtitle">Per l’account <strong>${esc(account.reset.username)}</strong>. La password non lascia il tuo browser in chiaro.</p><form class="account-form" data-account-form="reset"><label>Nuova password<input name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="Almeno 8 caratteri" /></label><label>Ripeti la nuova password<input name="confirm" type="password" autocomplete="new-password" required minlength="8" /></label><button class="primary-button" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'reset' ? 'Salvataggio…' : 'Cambia la password'}</button></form>` : '<p class="section-subtitle">Il collegamento non è valido o è scaduto.</p>'}${note}<div class="setting-actions"><button class="secondary-button" data-menu="account" data-account-mode="recover">Chiedi un nuovo collegamento</button><button class="secondary-button" data-menu="account" data-account-mode="login">Torna all’accesso</button></div>${legalLinks()}`;
  if (!account.user && account.mode === 'recover') return `<h2>Recupero della password</h2><p class="section-subtitle">Scrivi l’indirizzo email collegato all’account: se è verificato ti arriva un messaggio con il collegamento per scegliere una nuova password.</p>${service.email ? '' : '<p class="parliament-note" role="status">Al momento il servizio non riesce a spedire e-mail: il collegamento di recupero non può partire. Riprova più tardi; le partite salvate su questo dispositivo restano disponibili.</p>'}<form class="account-form" data-account-form="recover"><label>Indirizzo email<input name="email" type="email" autocomplete="email" required maxlength="254" /></label><button class="primary-button" type="submit" ${account.busy || !service.email ? 'disabled' : ''}>${account.busy === 'recover' ? 'Invio…' : 'Invia il collegamento'}</button></form>${note}<p class="parliament-note">Gli account creati senza email non possono usare il recupero: la password non può essere ricostruita da nessuno.</p><div class="setting-actions"><button class="secondary-button" data-menu="account" data-account-mode="login">Torna all’accesso</button></div>${legalLinks()}${service.security ? `<details class="account-email" data-remember="account-code-recovery" ${service.email ? '' : 'open'}><summary>Ho un codice di recupero</summary><form class="account-form" data-account-form="recover-code"><label>Nome utente<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="24" /></label><label>Codice di recupero<input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required maxlength="24" /></label><label>Nuova password<input name="password" type="password" autocomplete="new-password" required minlength="8" /></label><label>Ripeti la nuova password<input name="confirm" type="password" autocomplete="new-password" required minlength="8" /></label><button class="secondary-button" type="submit" ${account.busy ? 'disabled' : ''}>Cambia password</button></form></details>` : ''}`;
  if (!account.user) return `<h2>Account e salvataggi online</h2><p class="section-subtitle">Con un account le tue carriere si salvano online e le ritrovi su qualsiasi dispositivo. Il browser ne conserva comunque una copia per giocare anche senza connessione.</p>${note}${down}${checking}
    <div class="acct-tabs" role="group" aria-label="Che cosa vuoi fare">${[['login', 'Accedi'], ['register', 'Crea un account'], ['recover', 'Password dimenticata']].map(([id, label]) => `<button type="button" class="${(account.mode ?? 'login') === id ? 'active' : ''}" data-menu="account" data-account-mode="${id}" aria-pressed="${(account.mode ?? 'login') === id}">${label}</button>`).join('')}</div>
    <div class="account-forms focus-${esc(account.mode ?? 'login')}">
      <form class="account-form" data-account-form="login"><h3>Accedi</h3><label>Nome utente<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="24" /></label><label>Password<input name="password" type="password" autocomplete="current-password" required minlength="8" /></label><button class="${account.mode === 'register' ? 'secondary-button' : 'primary-button'}" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'login' ? 'Accesso in corso…' : 'Accedi'}</button><button type="button" class="text-link" data-menu="account" data-account-mode="recover">Password dimenticata?</button></form>
      <form class="account-form" data-account-form="register"><h3>Crea un account</h3><label>Nome utente<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="24" placeholder="3–24 caratteri: a-z, 0-9, . _ -" /></label><label>Email ${service.emailRequired ? '' : '(facoltativa)'}<input name="email" type="email" autocomplete="email" maxlength="254" ${service.emailRequired ? 'required' : ''} placeholder="Per recuperare la password" /></label><label>Password<input name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="Almeno 8 caratteri" /></label><label>La tua età (non viene salvata né inviata)<select name="ageBand" required><option value="">Scegli…</option><option value="under14">Ho meno di 14 anni</option><option value="adult14">Ho 14 anni o più</option></select></label><label>Ripeti la password<input name="confirm" type="password" autocomplete="new-password" required minlength="8" /></label><button class="${account.mode === 'register' ? 'primary-button' : 'secondary-button'}" type="submit" ${account.busy ? 'disabled' : ''}>${account.busy === 'register' ? 'Creazione in corso…' : 'Crea l’account'}</button><small>L’email serve soltanto a recuperare la password e va confermata con un collegamento. Senza email la password non può essere recuperata. La password non lascia mai il tuo browser in chiaro: conservala con cura.</small></form>
    </div>${legalLinks()}`;
  // The signed-in page: the account, the state of the online copies, what waits and what needs a choice, the recovery. The careers are opened from «Carica partita».
  const list = account.saves ?? [], ops = account.queue ?? [], conflicts = (account.conflicts ?? (account.conflict ? [account.conflict] : [])).map(conflictCard).join('');
  const size = list.reduce((sum, save) => sum + (Number(save.size) || 0), 0), waiting = ops.filter(op => ['pending', 'retry', 'paused'].includes(op.status)).length, failed = ops.filter(op => ['error', 'session'].includes(op.status)).length;
  const reach = account.cloudDown ? ['Non raggiungibile adesso', 'bad'] : account.cloudAt ? ['Raggiungibile', 'ok'] : ['Verifica in corso…', 'wait'];
  const lastSync = account.lastSync ?? list.map(save => save.updatedAt).sort().at(-1) ?? null;
  // one sentence first: how the copies are, the most urgent thing before the others; the numbers under it explain
  const [stateTone, stateIcon, stateTitle, stateText] = conflicts ? ['bad', 'alert', 'Devi scegliere una copia', 'Esistono due versioni della stessa carriera. Nessuna viene toccata finché non decidi.']
    : failed ? ['bad', 'alert', 'Un salvataggio non è andato online', 'La partita è al sicuro su questo dispositivo: riprova quando vuoi.']
      : account.cloudDown ? ['wait', 'globe', 'Il servizio online non risponde', 'Continui a giocare: i salvataggi restano qui e partono da soli quando torna.']
        : waiting ? ['wait', 'clock', waiting === 1 ? 'Un salvataggio in attesa' : `${waiting} salvataggi in attesa`, 'È già su questo dispositivo e va online appena possibile.']
          : list.length ? ['ok', 'shield', 'Tutto salvato online', 'Le tue carriere sono qui e nel tuo account.'] : ['none', 'globe', account.cloudAt ? 'Ancora nulla online' : 'Controllo delle copie online', 'Qui compaiono le carriere salvate nel tuo account.'];
  const state = `<div class="ac-state is-${stateTone}" role="status" data-acct-state="${stateTone}"><span aria-hidden="true">${glyph(stateIcon, 20)}</span><div><strong>${stateTitle}</strong><small>${stateText}</small></div></div>`;
  const fact = (label, value, tone = '') => `<div class="ac-fact${tone ? ` is-${tone}` : ''}"><dt>${label}</dt><dd>${value}</dd></div>`;
  const manage = list.map(save => `<li><div><strong${save.meta?.title ? ' data-no-translate' : ''}>${esc(save.name || save.meta?.player || 'Carriera')}</strong><small>Settimana ${esc(save.meta?.week ?? '—')} · aggiornata il ${esc(when(save.updatedAt))}</small></div><span class="slot-actions"><button class="secondary-button" data-history-open="${esc(save.slot)}" aria-expanded="${account.history?.slot === save.slot}">Versioni precedenti</button><button class="icon-text-button" data-cloud-delete="${esc(save.slot)}" aria-label="Elimina la copia online di ${esc(save.name || 'carriera')}">${glyph('alert', 15)} Elimina online</button></span>${historyList(account, save.slot)}</li>`).join('');
  const places = account.places ?? {};
  return `<h2>Account e salvataggi online</h2>${note}
    ${savePath({ device: places.device ?? null, online: account.cloudAt || list.length ? list.length : null, backups: places.backups ?? null, tone: { ok: 'ok', wait: 'wait', bad: 'bad' }[stateTone] ?? 'none', signedIn: true })}
    <section class="acct-section ac-card" data-acct="account"><span class="ac-badge" aria-hidden="true">${glyph('user', 26)}</span><div><span class="ac-kicker">Connesso come</span><strong data-no-translate>${esc(account.user.username)}</strong><small>Sessione attiva su questo dispositivo${account.info?.email?.verified ? ' · email verificata' : ''}</small></div><button class="secondary-button" data-account-action="logout">Esci</button></section>
    <section class="acct-section" data-acct="sync"><h3 class="acct-h">${glyph('globe', 16)} Salvataggi online</h3>${state}
      <dl class="ac-facts">${fact('Servizio', reach[0], reach[1])}${fact('Ultima sincronizzazione', lastSync ? esc(when(lastSync)) : 'Mai')}${fact('Carriere online', account.cloudAt || list.length ? String(list.length) : '—')}${size ? fact('Spazio usato', size >= 1e6 ? `${(size / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(size / 1e3))} kB`) : ''}${fact('In attesa', String(waiting), waiting ? 'wait' : '')}${failed ? fact('Con errori', String(failed), 'bad') : ''}${conflicts ? fact('Da decidere', String(ops.filter(op => op.status === 'conflict').length || 1), 'bad') : ''}</dl>
      ${account.sync ? `<p class="ac-label">Partita in corso</p>${syncStatusLine(account.sync)}` : ''}${conflicts}${conflicts ? '' : isolationCard(account.sync)}
      <div class="setting-actions"><button class="primary-button" data-account-action="sync" ${account.busy || !account.sync ? 'disabled' : ''}>${account.busy === 'sync' ? 'Sincronizzazione…' : failed || waiting ? 'Riprova la sincronizzazione' : 'Salva ora online'}</button><button class="secondary-button" data-account-action="refresh">Aggiorna</button><button class="secondary-button" data-menu="carica">Apri «Carica partita»</button></div>${account.sync ? '' : '<p class="ac-why">Nessuna partita aperta: apri una carriera per salvarla online.</p>'}</section>
    <details class="acct-section sv-more" data-acct="saves" data-remember="account-manage" ${account.history ? 'open' : ''}><summary>${glyph('book', 16)} Recupero e gestione delle copie online <span class="load-count">${list.length}</span></summary>${manage ? `<ul class="ac-manage">${manage}</ul>` : '<p class="quiet-copy">Nessuna carriera online su questo account. Una carriera creata dopo l’accesso ci va da sola; una già presente qui si porta online con «Salva ora online».</p>'}</details>
    <section class="acct-section ac-explain" data-acct="explain"><div><h3 class="acct-h">Se esci</h3><p>Le carriere restano online e su questo dispositivo, ma qui compaiono di nuovo solo dopo l’accesso con questo account.</p></div><div><h3 class="acct-h">Senza rete</h3><p>Continui a giocare: ogni salvataggio resta qui e va online da solo quando torna la connessione.</p></div></section>
    <section class="acct-section" data-acct="email"><h3 class="acct-h">${glyph('users', 16)} Email e recupero della password</h3>${emailSection(account)}</section>
    ${securitySection(account)}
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
  const intro = `<p class="parliament-note">${esc(PUSH_INTRO)}</p><p class="parliament-note">I «messaggi nel gioco» del gruppo Messaggi e popup qui sopra sono un’altra cosa: compaiono solo mentre giochi e non usano il telefono.</p>`;
  if (!push || !push.supported) return `${head}${intro}<p class="setting-hint" role="status" data-push-state="unsupported">Le notifiche push sono disponibili nell’app installata su Android e iPhone. Sul sito vedi soltanto i messaggi nel gioco.</p></section>`;
  const message = push.message ? `<p class="setting-hint" role="status" data-push-message>${esc(push.message)}</p>` : '';
  const busy = push.busy ? ' disabled aria-busy="true"' : '';
  if (!push.signedIn) return `${head}${intro}<p class="setting-hint" role="status" data-push-state="signed-out">Accedi con il tuo account per attivare le notifiche: servono a collegare il telefono ai tuoi amici e alle tue partite.</p><div class="setting-actions"><button class="secondary-button" data-menu="account" data-account-mode="login">Accedi</button></div></section>`;
  if (push.loaded && !push.available) return `${head}${intro}<p class="setting-hint" role="status" data-push-state="unavailable">Il servizio delle notifiche non è ancora attivo su questo sito: appena lo sarà potrai accenderle da qui.</p>${message}</section>`;
  if (push.permission === 'denied') return `${head}${intro}<p class="setting-hint" role="status" data-push-state="denied">Le notifiche sono bloccate nelle impostazioni del telefono. Per riceverle apri le impostazioni di sistema, scegli Politicando, poi Notifiche, e consentile; infine torna qui.</p><div class="setting-actions"><button class="secondary-button" data-push-action="refresh"${busy}>Ho cambiato le impostazioni: ricontrolla</button></div>${message}</section>`;
  if (!push.enabled || push.permission !== 'granted') return `${head}${intro}<p class="setting-hint" role="status" data-push-state="off">Spente su questo telefono. Quando le attivi, il telefono ti chiede il permesso (solo ora, mai prima).</p><div class="setting-actions"><button class="primary-button" data-push-action="enable"${busy}>Attiva le notifiche</button></div>${message}</section>`;
  const rows = (push.list ?? []).map(item => `<label class="confirm-option" data-push-category="${esc(item.id)}"><input type="checkbox" data-push-category-set="${esc(item.id)}" ${push.categories?.[item.id] === false ? '' : 'checked'}${busy} /> <span><strong>${esc(item.label)}</strong> <small>${esc(item.hint)}</small></span></label>`).join('');
  const q = push.quiet, hours = (name, value, label) => `<label><span>${label}</span><select data-push-quiet="${name}" aria-label="Ore di silenzio, ${label.toLowerCase()}"${busy}>${Array.from({ length: 24 }, (_, h) => `<option value="${h}"${h === value ? ' selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></label>`;
  const quiet = `<div class="push-quiet"><label class="confirm-option"><input type="checkbox" data-push-quiet="on" ${q ? 'checked' : ''}${busy} /> <span><strong>Ore di silenzio</strong> <small>In queste ore il telefono non suona: gli avvisi arrivano alla fine.</small></span></label>${q ? `<div class="push-quiet-hours">${hours('from', q.from, 'Dalle')}${hours('to', q.to, 'Alle')}</div>` : ''}</div>`;
  return `${head}${intro}<p class="setting-hint" role="status" data-push-state="on">Accese su questo telefono. Scegli quali vuoi ricevere:</p>${push.devices > 1 ? `<p class="setting-hint">${push.devices} dispositivi collegati al tuo account.</p>` : ''}<div class="push-categories">${rows}</div>${quiet}
    <div class="setting-actions"><button class="secondary-button" data-push-action="test"${busy}>Invia una notifica di prova</button><button class="secondary-button danger" data-push-action="disable"${busy}>Disattiva su questo telefono</button></div>${message}</section>`;
}
// The settings, by what they change. Every control says what it is set to now, in a sentence, and what that means; the keys and the values are the ones of core/settings.js (nothing a player chose is moved or lost).
const SETTINGS_GROUPS = [
  { id: 'Lingua', icon: 'globe', keys: ['language'], intro: 'La lingua di menu, pagine e scene. Partite, nomi e numeri non cambiano.' },
  { id: 'Accessibilità e movimento', icon: 'user', keys: ['textSize', 'contrast', 'density', 'interfaceMotion', 'xmasSnow'], intro: 'Quanto è grande, chiaro e mosso ciò che leggi.' },
  { id: 'Scene', icon: 'mic', keys: ['sceneMotion', 'electionNight'], intro: 'I momenti con luoghi e personaggi. Le scelte e gli effetti sono gli stessi con ogni opzione.' },
  { id: 'Audio e vibrazione', icon: 'megaphone', keys: ['sound', 'volume', 'haptics'] },
  { id: 'Notifiche', title: 'Messaggi e popup', icon: 'alert', keys: ['toasts', 'toastLength', 'weeklyReport', 'newsPopup', 'promotions'], intro: 'Messaggi che compaiono dentro il gioco mentre giochi. Le notifiche push del telefono si regolano più sotto.' },
  { id: 'Notifiche push' },
  { id: 'Simulazione', title: 'Velocità della simulazione', icon: 'clock', keys: ['weeksPerTurn', 'advanceMode', 'staffVotes'], intro: 'Quanto tempo passa a ogni turno e chi decide quando non ti fermi.' },
  { id: 'Dati', title: 'Salvataggi e dati', icon: 'book', keys: ['autosave'] }
];
const optionLabel = (key, value) => SETTINGS_SCHEMA[key].options.find(([option]) => option === value)?.[1] ?? '';
function settingRow(key, settings, account) {
  const spec = SETTINGS_SCHEMA[key], value = settings[key], silent = key === 'volume' && settings.sound === 'off', idle = key === 'toastLength' && settings.toasts === 'off';
  const hint = silent ? 'Gli effetti sonori sono spenti: il volume vale quando li riaccendi.' : idle ? 'I messaggi sono nascosti: la durata vale quando li mostri di nuovo.' : spec.hint?.[value] ?? '';
  const scope = spec.scoped ? account?.user ? ` Vale per l’account «${esc(account.user.username)}».` : ' Vale per questo browser.' : '';
  const control = key === 'language' ? langCards(currentLanguage(settings)) : `<div class="segmented" role="group" aria-label="${esc(spec.label)}">${spec.options.map(([option, label]) => `<button data-setting-key="${key}" data-setting-value="${esc(option)}" class="${value === option ? 'active' : ''}" aria-pressed="${value === option}">${esc(label)}</button>`).join('')}</div>`;
  const state = key === 'language' ? languageState(settings) : `<small class="setting-hint" role="status" data-setting-state="${key}"><b>${esc(optionLabel(key, value))}.</b> ${esc(hint)}${scope}</small>`;
  return `<div class="setting-row has-hint" data-setting-row="${key}"><span>${esc(spec.label)}</span>${control}${state}</div>`;
}
// What the language in use covers, and — when something is still in Italian — why (core/i18n.js; the reasons come from the translation service)
const LANGUAGE_NOTE = {
  it: 'La lingua originale del gioco, completa.', en: 'Completa: menu, pagine, notizie e scene.',
  partial: 'Menu e pagine principali sono tradotti e controllati. I testi più lunghi si traducono quando li apri e restano su questo dispositivo.'
};
let translationState = () => null;
export const setTranslationState = provider => { translationState = typeof provider === 'function' ? provider : () => null; };
function languageState(settings) {
  const id = currentLanguage(settings), partial = id !== 'it' && id !== 'en', state = partial ? translationState() : null;
  return `<small class="setting-hint" role="status" data-setting-state="language"><b>${LANGS.find(([lang]) => lang === id)?.[2]}.</b> ${esc(partial ? LANGUAGE_NOTE.partial : LANGUAGE_NOTE[id])}</small>${state?.text ? `<small class="setting-hint setting-warn" role="status" data-language-gap="${esc(state.id)}">${glyph('alert', 14)} <span>${esc(state.text)}</span></small>` : ''}`;
}
// On a phone every group is a line that opens with a touch (the whole page was nine screens long); on a computer the groups stay open. What the player opens stays open (app.js restoreDetails).
const foldGroups = html => {
  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches;
  return html.replace(/(<section class="settings-group[^>]* data-settings-group="([^"]+)">)(<h3>.*?<\/h3>)([\s\S]*?)<\/section>/g, (_, open, id, title, body) => `${open}<details class="settings-fold" data-remember="impostazioni|${id}" data-fold-responsive data-fold-start="closed"${phone ? '' : ' open'}><summary>${title}</summary><div class="settings-fold-body">${body}</div></details></section>`);
};
export function settingsView(settings, { error = '', account = null, adsPrivacy = false, season = activeSeason() } = {}) {
  const shown = key => (key !== 'xmasSnow' || season) && (key !== 'haptics' || typeof globalThis.navigator?.vibrate === 'function');
  const data = `<div class="setting-actions"><button class="secondary-button" data-menu-action="export">Esporta la partita in corso</button><button class="secondary-button" data-menu-action="export-archive">Esporta l’archivio completo (.zip)</button><label class="secondary-button menu-import-inline"><input type="file" accept="application/json,.json,application/zip,.zip" data-menu-import />Importa una partita o un archivio</label></div>
    <details class="settings-more" data-settings-more><summary>Strumenti di assistenza</summary><p class="parliament-note">Il registro diagnostico descrive gli ultimi errori del gioco: copialo se l’assistenza te lo chiede.</p><div class="setting-actions"><button class="secondary-button" data-menu-action="diag-copy">Copia il registro diagnostico</button><button class="secondary-button" data-menu-action="diag-clear">Svuota il registro diagnostico</button></div></details>
    <div class="setting-actions"><button class="secondary-button" data-menu-action="reset-settings">Ripristina le impostazioni</button></div><p class="parliament-note">Riporta ogni scelta di questa pagina al valore iniziale. Partite, archivio dell’amministratore e loghi personali non vengono toccati.</p>`;
  const group = item => item.id === 'Notifiche push' ? pushSettings() : `<section class="settings-group" data-settings-group="${esc(item.id)}"><h3>${glyph(item.icon, 16)} ${esc(item.title ?? item.id)}</h3>${item.intro ? `<p class="parliament-note">${esc(item.intro)}</p>` : ''}${item.keys.filter(shown).map(key => settingRow(key, settings, account)).join('')}${item.id === 'Dati' ? data : item.id === 'Scene' ? '<div class="setting-actions"><button type="button" class="secondary-button" data-confetti-again data-idle="Prova i coriandoli" aria-pressed="false">Prova i coriandoli</button></div>' : ''}</section>`;
  const jumps = [...SETTINGS_GROUPS.map(item => [item.id, item.id === 'Notifiche push' ? 'Notifiche del telefono' : item.title ?? item.id])];
  return foldGroups(`<h2>Impostazioni</h2><p class="section-subtitle">Valgono per tutte le partite in questo browser e si applicano subito; il popup delle notizie settimanali segue l’account con cui hai effettuato l’accesso.</p>
    <nav class="settings-index" aria-label="Sezioni delle impostazioni">${jumps.map(([id, label]) => `<button type="button" data-settings-jump="${esc(id)}">${esc(label)}</button>`).join('')}</nav>
    ${SETTINGS_GROUPS.map(group).join('')}
    ${adsPrivacy ? `<section class="settings-group" data-settings-group="Pubblicità"><h3>${glyph('shield', 16)} Pubblicità e privacy</h3><p class="parliament-note">Puoi rivedere o cambiare la scelta sui consensi per gli annunci in qualsiasi momento. Non inviamo posizione, data di nascita, genere né dati delle tue partite.</p><div class="setting-actions"><button class="secondary-button" data-menu-action="ads-privacy">Opzioni privacy della pubblicità</button></div></section>` : ''}
    <section class="settings-group" data-settings-group="Supporto"><h3>${glyph('users', 16)} Supporto</h3>${supportContact()}</section>
    <section class="settings-group settings-danger" data-settings-group="Pericolo"><h3>${glyph('alert', 16)} Zona pericolosa</h3><p class="parliament-note">Queste azioni sono definitive e chiedono una conferma.</p><div class="setting-actions"><button class="secondary-button danger" data-menu-action="clear-saves">Elimina tutti i salvataggi</button></div></section>
    ${error ? `<p class="menu-error" role="alert">${esc(error)}</p>` : ''}`);
}

// Everything the main menu opens (saves, Hall of Fame, account, guide, settings, the first-run steps) is a dialog over the homepage, never a panel added under it. It closes with the
// close button, «Annulla», Escape or a click on the backdrop (app.js); nothing behind it can be reached while it is open.
const POPUP_TITLES = { carica: 'Carica partita', hall: 'Hall of Fame', multiplayer: 'Multiplayer', loghi: 'Loghi dei partiti', account: 'Account e salvataggi online', guida: 'Come giocare', impostazioni: 'Impostazioni', benvenuto: 'Benvenuto', tour: 'Primo avvio' };
// the title of these pages is already written in the page: above it, only where one is
const POPUP_KICKERS = { carica: 'LE TUE CARRIERE', account: 'IL TUO ACCOUNT' };
function menuPopup(view, content) {
  const title = POPUP_TITLES[view] ?? 'POLITICANDO 2026';
  return `<div class="modal-backdrop report-backdrop menu-popup-backdrop" data-menu-close data-menu-popup="${esc(view)}"><section class="report-modal menu-popup" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="menu-popup-head"><span class="section-kicker">${esc(POPUP_KICKERS[view] ?? title.toUpperCase())}</span><button type="button" class="icon-button menu-popup-x" data-menu-close aria-label="Chiudi: ${esc(title)}">×</button></header>
    <div class="menu-popup-body" tabindex="-1">${content}</div>
    <footer class="menu-popup-foot"><button type="button" class="secondary-button" data-menu-close>Chiudi</button></footer>
  </section></div>`;
}

// The very first screen of a first installation: the language, in both languages so that everybody understands it, before any account screen. One button for each language, named in that language; nothing is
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
        ${LANGS.filter(([id]) => isLanguageAvailable(id)).map(([id, flag, name]) => gateButton(id, flag, name, current)).join('')}
      </div>
      <p class="language-gate-hint">Seleziona una lingua per continuare<span> / </span><em>Select a language to continue</em></p>
    </div>
  </div>`;
}
// The hemicycle of the logo, seat by seat: the 400 of the Chamber in the three colours of the flag. Three paths (a seat is a point with a round end), drawn once.
let benches = '';
function hemicycle() {
  if (benches) return benches;
  const rows = Array.from({ length: 11 }, (_, k) => 150 + k * 22), total = rows.reduce((sum, r) => sum + r, 0), parts = ['', '', '']; let left = 400;
  rows.forEach((r, k) => { const n = k === rows.length - 1 ? left : Math.round(400 * r / total); left -= n; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.PI * (1 - t); parts[Math.min(2, Math.floor(t * 3))] += `M${(400 + r * Math.cos(a)).toFixed(1)} ${(392 - r * Math.sin(a)).toFixed(1)}h.01`; } });
  return benches = `<svg viewBox="0 0 800 400" focusable="false"><g fill="none" stroke-width="12.500" stroke-linecap="round"><path class="is-g" d="${parts[0]}"/><path class="is-w" d="${parts[1]}"/><path class="is-r" d="${parts[2]}"/></g><path class="is-desk" d="M352 392v-26q48-22 96 0v26z"/></svg>`;
}
export function renderMainMenu(menu, context) {
  if (menu.view === 'lingua') return languageGate(context.settings);
  const { hasCareer, meta, lastSaved, unsaved, stats, settings, identity } = context;
  const facts = (stats ?? []).filter(([value]) => Number(value) > 0);
  const home = `<div class="menu-hemi" aria-hidden="true">${hemicycle()}</div><span class="section-kicker">POLITICANDO 2026</span><h2>La politica italiana, settimana dopo settimana</h2><p class="section-subtitle">Un gestionale di carriera in un mondo politico vivo: partiti, parlamentari, governo e leggi reali; tutto ciò che accade in partita è simulazione dichiarata.</p>
    ${facts.length ? `<div class="menu-facts">${facts.map(([value, label]) => `<div><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`).join('')}</div>` : ''}
    <ul class="menu-points"><li>${glyph('clock', 18)}<span><strong>Una settimana alla volta</strong> sei giorni da spendere, poi il mondo va avanti.</span></li><li>${glyph('route', 18)}<span><strong>Sei percorsi</strong> ${esc(Object.values(CAREER_LEVELS).map(level => level.shortLabel).join(', '))}.</span></li><li>${glyph('flag', 18)}<span><strong>Il tuo partito</strong> uno reale, uno fondato da te o nessuno: il gioco ne prende logo e colori.</span></li><li>${glyph('shield', 18)}<span><strong>Reale e simulato, sempre distinti</strong> i dati istituzionali sono verificati, il resto è dichiarato simulazione.</span></li></ul>`;
  const side = menu.view === 'benvenuto' ? welcomeView(context.account, menu) : menu.view === 'tour' ? tourView(menu.tourStep) : menu.view === 'carica' ? loadView(context) : menu.view === 'account' ? accountView(context.account ? { ...context.account, places: { device: (context.slots ?? []).filter(slot => !slot.autoPreserve).length + (hasCareer && !context.gate ? 1 : 0), backups: context.versions?.length ?? null } } : undefined) : menu.view === 'guida' ? renderGuideView(menu, context) : menu.view === 'hall' ? hallView(context.hall, { identityOf: context.hallIdentity }) : menu.view === 'loghi' ? renderLogoCatalog(context.logos ?? {}) : menu.view === 'impostazioni' ? settingsView(settings, context) : home;
  const popup = menu.view !== 'home' ? menuPopup(menu.view, side) : '';
  const group = ([title, items]) => `<nav class="menu-group" aria-label="${esc(title)}"><h2 class="menu-group-title">${esc(title)}</h2><div class="menu-list">${items.map(([id, icon, label, detail]) => `<button class="menu-item ${menu.view === id ? 'active' : ''}" data-menu="${id}">${glyph(icon, 18)}<span><strong>${esc(label)}</strong><small>${esc(detail)}</small></span></button>`).join('')}</div></nav>`;
  return `<div class="main-menu ${hasCareer ? 'has-career' : ''}">
    <div class="menu-column"${popup ? ' inert' : ''}>
      ${languageSwitch(settings)}
      <h1 class="menu-brand"><img class="brand-logo menu-logo" src="icons/logo-politicando-640.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="(max-width:700px) 120px, 200px" width="200" height="200" alt="POLITICANDO 2026" decoding="async" /></h1>
      <p class="menu-tagline">Una carriera nella politica italiana</p>
      ${newCareerCard(context.loading)}
      ${!hasCareer && context.protectedCount && !context.account?.user ? `<button class="menu-item menu-protected" type="button" data-menu="account" data-protected-home>${glyph('shield', 18)}<span><strong>Le tue carriere sono al sicuro</strong><small>Accedi con il tuo account per ritrovarle. Nulla è stato eliminato.</small></span></button>` : ''}${hasCareer ? continueCard(meta, lastSaved, unsaved, identity, context.gate) : ''}${hasCareer && !context.gate && SYNC_ALERTS.has(context.account?.sync?.kind) ? syncStatusLine(context.account.sync) : ''}
      ${multiplayerCard(context.mpNews)}
      ${context.passCard ?? ''}${shopCard()}${rewardsCard(context.rewards, Boolean(context.account?.user))}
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
    ${renderWeeklyPaper(state, { metricsHtml: cards }) || `<header class="weekly-head" data-report-plain><h2 id="report-title">Settimana ${report.week}</h2></header><div class="weekly-body"><div class="report-metrics">${cards}</div></div>`}
    ${state.ui?.advanceNote ? `<p class="weekly-advance-note" data-advance-note>${esc(state.ui.advanceNote)}</p>` : ''}
    <footer class="weekly-foot"><span>${game.inbox.length} decisioni in agenda${urgent ? ` · ${urgent} urgenti` : ''}</span><button class="primary-button" data-report-close>Continua</button></footer>
  </section></div>`;
}
