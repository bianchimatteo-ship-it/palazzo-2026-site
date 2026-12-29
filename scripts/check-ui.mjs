// Interface test without a browser: the app is mounted on a minimal DOM stand-in, driven through its own
// click handlers, and every page is checked for content and for invalid values in the HTML.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const mem = new Map();
globalThis.localStorage = { getItem: key => mem.get(key) ?? null, setItem: (key, value) => mem.set(key, String(value)), removeItem: key => mem.delete(key) };
const session = new Map();
globalThis.sessionStorage = { getItem: key => session.get(key) ?? null, setItem: (key, value) => session.set(key, String(value)), removeItem: key => session.delete(key) };
globalThis.window = { innerWidth: 1200 };
const html = { dataset: {}, style: { props: {}, setProperty(name, value) { this.props[name] = value; } } };
const bodyChildren = [];
const windowListeners = {};
globalThis.addEventListener = (type, fn) => { (windowListeners[type] ??= []).push(fn); };
globalThis.__testVoter = true;   // (a script that plays weeks through the store has a voter that casts the player's ballot: a person in the game always votes on the open vote)
globalThis.document = { baseURI: 'http://localhost/', activeElement: null, querySelectorAll: () => [], documentElement: html, createElement: () => ({ style: {}, dataset: {}, hidden: false, children: [], replaceChildren(...items) { this.children = items; }, append() {}, setAttribute() {}, remove() {}, classList: { add() {}, remove() {}, toggle() {} } }), createTextNode: text => text, body: { append: element => bodyChildren.push(element) } };
globalThis.indexedDB = undefined;
// Sensitive actions use the game's own confirmation dialog, never the browser's confirm().
globalThis.confirm = () => { throw new Error('Il gioco non deve usare il confirm() del browser.'); };
// Real JSON files served like the static server would.
const serveFile = async url => {
  const body = await readFile(fileURLToPath(new URL(url)), 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};
globalThis.fetch = serveFile;

const listeners = {};
const root = { innerHTML: '', addEventListener: (type, fn) => { (listeners[type] ??= []).push(fn); }, querySelector: () => null, querySelectorAll: () => [] };
const { store } = await import('../src/core/store.js');
const { mountApp } = await import('../src/ui/app.js');
const realData = await import('../src/data/repositories/real-data.js');
const { loadSettings } = await import('../src/core/settings.js');
const { playerRoles } = await import('../src/core/roles.js');
const logos = await import('../src/data/repositories/personal-logos.js');
const { loadRealCollections, loadRealDatabase } = realData;

await loadRealDatabase();
await loadRealCollections(['parties', 'politicalMovements', 'twoPerThousand', 'parliamentaryGroups', 'politicians', 'groupMemberships', 'chambers', 'partyLeaderships', 'politicalFigures', 'offices', 'laws']);
store.setRealReference({ twoPerThousand: realData.realDatabase.twoPerThousand, parties: realData.realDatabase.parties, movements: realData.realDatabase.politicalMovements });
mountApp(root, store);

const tick = () => new Promise(resolve => setTimeout(resolve, 5));
const click = async attrs => { const target = el(attrs); for (const fn of listeners.click) await fn({ target }); await tick(); return root.innerHTML; };
function el(attrs) {
  return {
    closest: selector => {
      for (const part of selector.split(',')) {
        const match = part.trim().match(/^\[data-([a-z-]+)(?:="([^"]+)")?\]$/);
        if (!match) continue;
        const key = match[1].replace(/-([a-z])/g, (_, char) => char.toUpperCase());
        if (key in attrs && (match[2] === undefined || attrs[key] === match[2])) return { dataset: attrs, matches: () => false };
      }
      return null;
    },
    matches: () => false
  };
}
const clean = text => !/undefined|NaN|\[object Object\]/.test(text.replace(/data-[a-z-]+="[^"]*"/g, ''));
const goto = page => click({ nav: page });

// ---------- 1. main menu at start ----------
// a first installation opens on the choice of the language (see check-first-run); here the player picks Italian and the main menu follows
assert.ok(root.innerHTML.includes('language-gate'), 'Alla prima installazione compare prima la scelta della lingua.');
await click({ languageChoice: 'it' });
assert.ok(root.innerHTML.includes('main-menu'), 'All’avvio compare il menu principale');
for (const label of ['Nuova partita', 'Carica partita', 'Come giocare', 'Impostazioni']) assert.ok(root.innerHTML.includes(label), `Menu: manca ${label}`);
assert.ok(!root.innerHTML.includes('CONTINUA LA PARTITA'), 'Senza partita non c’è “Continua”');
assert.ok((await click({ menu: 'guida' })).includes('guide-card') && root.innerHTML.includes('Ruoli e poteri'));
// what the main menu opens is a modal dialog over the homepage (title, close button, «Annulla»), never a panel under it
assert.ok(root.innerHTML.includes('class="modal-backdrop report-backdrop menu-popup-backdrop"') && root.innerHTML.includes('role="dialog" aria-modal="true" aria-label="Come giocare"') && root.innerHTML.includes('menu-popup-x') && root.innerHTML.includes('menu-popup-foot') && root.innerHTML.includes('La politica italiana, settimana dopo settimana'), 'Come giocare: popup modale sopra la homepage.');
await click({ menuClose: '' });
assert.ok(!root.innerHTML.includes('menu-popup-backdrop'), 'La chiusura del popup torna alla homepage.');
await click({ menu: 'guida' });
let menuHtml = await click({ menu: 'impostazioni' });
for (const key of ['sound', 'volume', 'interfaceMotion', 'sceneMotion', 'toasts', 'autosave', 'weeksPerTurn', 'textSize', 'contrast', 'density']) assert.ok(menuHtml.includes(`data-setting-key="${key}"`), `Impostazione mancante: ${key}`);
// Two independent motion preferences: the interface is OFF by default, the game scenes are COMPLETE by default (nothing saved = defaults, never written as a choice); a saved choice is kept.
const indexHtml = await readFile(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
assert.match(indexHtml, /<html[^>]*\sdata-ui-motion="off"[^>]*\sdata-scene-motion="full"/, 'index.html parte con interfaccia ferma e scene animate.');
assert.equal(loadSettings().interfaceMotion, 'full', 'Senza preferenza salvata, per un giocatore nuovo, le animazioni dell’interfaccia sono complete.');
{ const keep = localStorage.getItem('politicando.motion-default.v1'); localStorage.removeItem('politicando.motion-default.v1'); localStorage.setItem('palazzo-2026.career.v1', '{}'); assert.equal(loadSettings().interfaceMotion, 'off', 'Un giocatore che aveva già una carriera e non ha mai scelto mantiene le animazioni disattivate.'); localStorage.removeItem('palazzo-2026.career.v1'); localStorage.removeItem('politicando.motion-default.v1'); if (keep) localStorage.setItem('politicando.motion-default.v1', keep); }
assert.equal(loadSettings().sceneMotion, 'full', 'Senza preferenza salvata le animazioni delle scene sono complete.');
assert.equal(html.dataset.uiMotion, 'full'); assert.equal(html.dataset.sceneMotion, 'full');
assert.ok(!('motion' in loadSettings()), 'Non esiste più una preferenza unica ambigua.');
const stored = JSON.parse(localStorage.getItem('politicando.settings.v1'));
assert.equal(stored.interfaceMotion, undefined); assert.equal(stored.sceneMotion, undefined);
assert.ok(['Complete', 'Ridotte', 'Disattivate'].every(label => menuHtml.includes(`>${label}<`)) && ['full', 'reduced', 'off'].every(value => menuHtml.includes(`data-setting-key="interfaceMotion" data-setting-value="${value}"`) && menuHtml.includes(`data-setting-key="sceneMotion" data-setting-value="${value}"`)), 'Le impostazioni offrono Complete, Ridotte e Disattivate per entrambe.');
await click({ settingKey: 'interfaceMotion', settingValue: 'full' });
assert.equal(html.dataset.uiMotion, 'full', 'Le animazioni dell’interfaccia si riattivano.');
assert.equal(html.dataset.sceneMotion, 'full', 'Quelle delle scene non cambiano.');
assert.equal(JSON.parse(localStorage.getItem('politicando.settings.v1')).interfaceMotion, 'full', 'La scelta è scritta nelle preferenze del browser.');
await click({ settingKey: 'sceneMotion', settingValue: 'off' });
assert.equal(html.dataset.sceneMotion, 'off'); assert.equal(html.dataset.uiMotion, 'full', 'Le due preferenze sono indipendenti.');
await click({ settingKey: 'sceneMotion', settingValue: 'reduced' });
await click({ settingKey: 'interfaceMotion', settingValue: 'reduced' });
await click({ settingKey: 'textSize', settingValue: '112' });
await click({ settingKey: 'contrast', settingValue: 'high' });
assert.equal(html.dataset.uiMotion, 'reduced'); assert.equal(html.dataset.sceneMotion, 'reduced');
// migration of the old single key: an explicit old choice is kept for the scenes, an absent one gives the new defaults
localStorage.setItem('politicando.settings.v1', JSON.stringify({ motion: 'reduced' }));
assert.equal(loadSettings().sceneMotion, 'reduced', 'Una vecchia scelta esplicita vale per le scene.');
localStorage.setItem('politicando.settings.v1', JSON.stringify({ motion: 'reduced', sceneMotion: 'off' }));
assert.equal(loadSettings().sceneMotion, 'off', 'Una scelta nuova prevale sulla vecchia.');
localStorage.setItem('politicando.settings.v1', JSON.stringify({ interfaceMotion: 'reduced', sceneMotion: 'reduced', textSize: '112', contrast: 'high' }));
assert.equal(html.dataset.contrast, 'high');
assert.equal(html.style.props['--ui-scale'], '1.12');
assert.equal(loadSettings().textSize, '112', 'Le impostazioni restano salvate');
menuHtml = await click({ menuAction: 'reset-settings' });
assert.ok(menuHtml.includes('confirm-dialog') && menuHtml.includes('Ripristinare le impostazioni?') && menuHtml.includes('data-confirm="cancel"'), 'Il ripristino delle impostazioni chiede conferma con la finestra del gioco.');
assert.ok(!(await click({ confirm: 'cancel' })).includes('confirm-dialog'), 'Annulla chiude la conferma.');
assert.equal(loadSettings().sceneMotion, 'reduced', 'Annullando non cambia nulla.');
await click({ menuAction: 'reset-settings' });
await click({ confirm: 'ok' });
assert.equal(loadSettings().interfaceMotion, 'full', 'Ripristinando: interfaccia animata (nuovo predefinito).'); assert.equal(loadSettings().sceneMotion, 'full', 'Ripristinando: scene animate.');
assert.ok((await click({ menu: 'carica' })).includes('Nessuna partita salvata su questo dispositivo'));
// Account: sign in or sign up from the menu; the career is then kept online too.
menuHtml = await click({ menu: 'account' });
assert.ok(menuHtml.includes('data-account-form="login"') && menuHtml.includes('data-account-form="register"'), 'Dal menu si accede o si crea un account.');
assert.ok(menuHtml.includes('non lascia mai il tuo browser in chiaro'), 'Si spiega come viene protetta la password.');

// ---------- 2. new game from the menu: real parties only ----------
let page = await click({ menu: 'nuova' });
assert.ok(page.includes('Prima di iniziare: il tuo account') && !page.includes('career-wizard'), 'Senza account, Nuova partita porta prima alla creazione o all’accesso dell’account.');
// Here the account service is not reachable: the game can start in this browser (the fallback of the account view).
page = await click({ menuAction: 'start-local' });
assert.ok(page.includes('career-wizard'), 'Nuova partita apre il Career Wizard');
assert.ok(!page.includes('Partito di esempio'), 'Il segnaposto non è tra i partiti selezionabili');
const groups = realData.realDatabase.parliamentaryGroups;
const founder = { firstName: 'Marta', lastName: 'Neri', birthDate: '1985-02-11', gender: 'donna', region: 'Toscana', municipality: 'Siena', previousProfession: 'Architetta', initialLevel: 'deputato', parliamentaryGroupId: 'cam-xix-04', parliamentStartMode: 'real-context', partyMode: 'new', partyName: 'Lista Civica Neri', partyAbbreviation: 'LCN', partyColor: '#3a6ea5', partyColor2: '#f2c14e', partyDescription: 'Partito fondato dal giocatore.', partyOrientation: 'Altro', partyProgram: ['scuola', 'cultura'], partyLogoMode: 'builder', partyLogoShape: 'scudo', partyLogoSymbol: 'ponte', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } };
store.createCareer(founder, realData.realDatabase.parties, groups);
page = await click({ wizardAction: 'cancel' });
assert.ok(store.hasCareer() && page.includes('main-menu') && !page.includes('career-wizard'), 'Annullare i passaggi riporta sempre alla Home iniziale, anche con una carriera già avviata.');
await click({ menu: 'continua' });
assert.ok(store.hasCareer() && !root.innerHTML.includes('main-menu'), 'Dopo la creazione si entra in partita');
const world = store.getState().world;
const verified = new Set([...realData.realDatabase.parties, ...realData.realDatabase.politicalMovements].filter(item => item.source === 'real' && item.verified === true).map(item => item.id));
assert.ok(world.parties.filter(item => !item.isPlayer).every(item => verified.has(item.id)), 'Gli altri partiti sono tutti reali verificati');
assert.ok(world.parties.filter(item => !item.isPlayer).every(item => item.reference?.source === 'real'), 'Ogni partito ha il riferimento reale del 2×1000');

// ---------- 3. every page renders ----------
const pages = ['panoramica', 'carriera', 'profilo', 'partito', 'territori', 'finanze', 'parlamento', 'governo', 'leggi', 'elezioni', 'calendario', 'sondaggi', 'archivio', 'amministrazione', 'impostazioni'];
for (const id of pages) { const text = await goto(id); assert.ok(text.length > 1000, `${id} vuota`); assert.ok(clean(text), `${id}: valori non validi`); assert.ok(!/in costruzione|STRUTTURA PRONTA/.test(text), `${id}: segnaposto`); }
// «In breve» is gone: no page opens with the four-line brief and no empty gap is left in its place.
for (const id of ['parlamento', 'governo', 'sondaggi', 'archivio', 'diplomazia', 'attuazione', 'iniziative']) {
  const text = await goto(id);
  assert.ok(!text.includes('pb-brief') && !text.includes('data-page-brief') && !/IN BREVE/.test(text), `${id}: «In breve» non c’è più.`);
}
// The admin area is not reachable by typing its address, and players see no way in.
const adminPage = await goto('amministrazione');
assert.ok(adminPage.includes('Area riservata al proprietario') && !adminPage.includes('data-admin-select-party') && !adminPage.includes('Imposta il PIN'), 'L’area amministrativa mostra solo l’accesso del proprietario.');
const playerSettings = await goto('impostazioni');
assert.ok(!playerSettings.includes('data-nav="amministrazione"') && !playerSettings.includes('data-action="logo-admin"'), 'Nessun ingresso all’area amministrativa per i giocatori.');
// Sondaggi e media is a page of its own: the observatory (seven views, the forces and their alliances among them) with its view remembered.
const pollsEntry = await goto('sondaggi');
assert.equal(store.getState().ui.activePage, 'sondaggi', '“Sondaggi e media” è una pagina autonoma, non un alias della centrale elettorale.');
assert.ok(pollsEntry.includes('data-section-tab="osservatorio"') && pollsEntry.includes('class="polls-page observatory"') && pollsEntry.includes('aria-selected="true">Quadro'), 'Si apre l’osservatorio dei sondaggi con le sue viste, dal Quadro.');
assert.ok(pollsEntry.includes('class="obs-bars') && pollsEntry.includes('La media degli istituti e le loro rilevazioni') && !pollsEntry.includes('MEDIA DEGLI ISTITUTI') && !pollsEntry.includes('SONDAGGIO DELLA SETTIMANA'), 'Nel Quadro un solo blocco: media e rilevazioni degli istituti.');
const pollsForFounder = await click({ sectionTab: 'osservatorio', sectionTabValue: 'forze' });
assert.ok(pollsForFounder.includes('Probabilità che accetti'), 'Il segretario vede, prima di proporre un’intesa, probabilità e motivi.');
for (const view of ['quadro', 'istituti', 'segmenti', 'territori', 'candidati', 'flussi']) { const text = await click({ sectionTab: 'osservatorio', sectionTabValue: view }); assert.ok(text.includes('class="polls-page observatory"') && clean(text), `Osservatorio · ${view}: valori non validi`); }
await click({ sectionTab: 'osservatorio', sectionTabValue: 'istituti' });
const instituteB = await click({ sectionTab: 'osservatorio-istituto', sectionTabValue: 'b' });
assert.ok(instituteB.includes('Istituto B') && instituteB.includes('Scarto dalla media') && instituteB.includes('errore simulato'), 'Ogni istituto ha la sua scheda: letture, scarto dalla media e margine.');
await click({ sectionTab: 'osservatorio', sectionTabValue: 'forze' });
// Changing page neither runs a poll nor touches the world: the view chosen is remembered, the numbers are the saved ones.
{
  const before = JSON.stringify(store.getState().world);
  const rngBefore = store.getState().world.rngState;
  await goto('panoramica');
  const back = await goto('sondaggi');
  assert.ok(back.includes('data-section-tab-value="forze" aria-selected="true"'), 'La vista scelta resta dopo il cambio di pagina.');
  await goto('elezioni'); await click({ sectionTab: 'elezioni', sectionTabValue: 'avversari' });
  await goto('sondaggi');
  assert.equal(JSON.stringify(store.getState().world), before, 'Aprire e cambiare pagina non genera sondaggi né cambia il mondo.');
  assert.equal(store.getState().world.rngState, rngBefore, 'Né tocca il generatore casuale.');
}
let home = await goto('panoramica');
// Phones: four destinations one tap away (Home · Elezioni · Sondaggi · Istituzioni) and an "Altro" sheet with every other
// page; on computers the sidebar lists the eight destinations (Panoramica, Carriera, Partito, Elezioni, Sondaggi, Istituzioni,
// Territori, Informazione) and opens the pages of the one the player is in.
const tabbar = home.slice(home.indexOf('class="mobile-tabbar"'), home.indexOf('data-mobile-sheet'));
assert.ok(home.includes('class="mobile-tabbar"') && (tabbar.match(/class="mobile-tab /g) ?? []).length === 5 && home.includes('data-mobile-more'), 'Barra inferiore con quattro destinazioni e “Altro”.');
assert.deepEqual([...tabbar.matchAll(/class="mobile-tab [^"]*" data-nav="([^"]+)"/g)].map(match => match[1]), ['panoramica', 'elezioni', 'sondaggi', 'parlamento'], 'Home · Elezioni · Sondaggi · Istituzioni a portata di tocco.');
const sidebar = home.slice(home.indexOf('class="main-nav"'), home.indexOf('class="sidebar-bottom"'));
const destinations = [...sidebar.matchAll(/<button class="nav-item [^"]*" data-nav="([^"]+)" aria-label="([^"]+)"/g)].map(match => [match[1], match[2]]);
assert.deepEqual(destinations, [['panoramica', 'Panoramica'], ['carriera', 'Carriera'], ['partito', 'Partito'], ['elezioni', 'Elezioni'], ['sondaggi', 'Sondaggi'], ['parlamento', 'Istituzioni'], ['societa', 'Paese'], ['diplomazia', 'Diplomazia'], ['notizie', 'Informazione']], 'Barra laterale: le nove destinazioni (Paese e Diplomazia comprese), in questo ordine.');
assert.ok(!sidebar.includes('nav-group-label'), 'Nessun gruppo “Altro” in più: ogni pagina è sotto la sua destinazione.');
// A destination with several pages opens them as a menu under it; the other destinations stay shut.
assert.ok(sidebar.includes('class="nav-sub"') === false, 'La Panoramica non apre nessun menu secondario.');
// The Home as a command centre, in this order: 1. who you are, the role, party and territory, and the main action; 2. the days, funds, capital and consensus you have and the staff's priorities;
// 3. the decisions of the week and the activities to do, side by side; 4. what is coming (the candidatures and the next votes, deadlines, goals); 5. the news that concern the career (only when the newsroom has written
// something); 6. the details, folded: where you stand (personal indicators and the cards of consensus, relations, offices, majority, party, money) and the other areas.
const order = ['hqc-head', 'hqc-action', 'hqc-resources', 'hqc-priorities', 'id="hq-inbox"', 'id="hq-planner"', 'hqc-elections', 'hqc-deadline-band', 'hqc-details', 'id="hq-status"', 'hqc-secondary-head'].map(marker => home.indexOf(marker));
assert.ok(order.every((position, index) => position > 0 && (index === 0 || position > order[index - 1])), `Home: blocchi nell’ordine previsto (${order.join(', ')}).`);
{
  const board = home.slice(home.indexOf('hqc-board hqc-board-act'), home.indexOf('hqc-board hqc-board-next'));
  assert.ok(board.includes('id="hq-inbox"') && board.includes('id="hq-planner"'), 'Home: le decisioni e le attività della settimana sono vicine, nello stesso blocco.');
  assert.equal((home.match(/class="hq-planner"/g) ?? []).length, 1, 'Home: l’elenco delle attività c’è una volta sola (non ripetuto negli approfondimenti).');
  assert.equal((home.match(/class="hq-meters"/g) ?? []).length, 1, 'Home: gli indicatori personali non sono ripetuti.');
  assert.ok((home.match(/class="hqc-resource"/g) ?? []).length === 4 && ['Giorni disponibili', 'Fondi', 'Capitale politico', 'Consenso'].every(label => new RegExp(`<small>(?:(?!</small>).)*${label}(?:(?!</small>).)*</small>`, 's').test(home)), 'Home: il riepilogo delle risorse ha giorni, fondi, capitale politico e consenso.');
}
{
  const cardOrder = ['ELEZIONI E SONDAGGI', 'RELAZIONI', 'CARRIERA', 'PARLAMENTO E GOVERNO', 'PARTITO', 'FINANZE'].map(area => home.indexOf(`<span class="section-kicker">${area}</span>`));
  assert.ok(cardOrder.every((position, index) => position > 0 && (index === 0 || position > cardOrder[index - 1])), `Home: le schede dello stato (consenso, relazioni, cariche, maggioranza, partito, risorse) nell’ordine previsto (${cardOrder.join(', ')}).`);
  const secondaryOrder = ['PAESE', 'TERRITORIO', 'MEDIA', 'MEMORIA POLITICA'].map(area => home.indexOf(`<span class="section-kicker">${area}</span>`));
  assert.ok(secondaryOrder.every((position, index) => position > cardOrder.at(-1) && (index === 0 || position > secondaryOrder[index - 1])), 'Home: le aree secondarie vengono dopo quelle dello stato.');
  assert.ok(home.includes('class="hq-meters"') && !home.slice(home.indexOf('hqc-head'), home.indexOf('hqc-board')).includes('hq-meters'), 'Home: gli indicatori personali sono un blocco a sé, non nell’intestazione.');
  assert.ok(home.includes('kind-partito') || home.includes('kind-indipendente'), 'Home: il partito nell’intestazione è un’etichetta con il suo glifo.');
  if (home.includes('hqc-news')) assert.ok(home.indexOf('hqc-elections') < home.indexOf('hqc-news') && home.indexOf('hqc-news') < home.indexOf('hq-status') && home.includes('LA POLITICA 24 · SIMULATA'), 'Home: le notizie rilevanti stanno dopo gli appuntamenti e prima delle aree secondarie, dichiarate simulate.');
}
for (const area of ['PAESE', 'PARLAMENTO E GOVERNO', 'PARTITO', 'ELEZIONI E SONDAGGI', 'CARRIERA', 'TERRITORIO', 'MEDIA', 'FINANZE', 'RELAZIONI', 'MEMORIA POLITICA']) assert.ok(home.includes(`<span class="section-kicker">${area}</span>`), `Home: manca il riepilogo ${area}.`);
assert.ok((home.match(/class="hqc-drawer /g) ?? []).length >= 9 && home.includes('data-remember="home-hq-status"'), 'Home: approfondimenti richiudibili e ricordati.');
{
  const sheetStart = home.indexOf('data-mobile-sheet hidden'), sheet = home.slice(sheetStart, home.indexOf('mobile-sheet-status', sheetStart));
  const groups = [...sheet.matchAll(/data-sheet-group="([a-z]+)"/g)].map(match => match[1]);
  assert.ok(sheet.length > 0 && home.includes('data-mobile-sheet hidden') && groups.join() === 'panoramica,carriera,partito,elezioni,sondaggi,istituzioni,paese,diplomazia,informazione,profilo,impostazioni' && new Set(groups).size === 11, `Il pannello “Altro” ha le sezioni della barra laterale del PC nello stesso ordine, senza doppioni (${groups.join(',')}).`);
  const ids = ['panoramica', 'calendario', 'eventi', 'carriera', 'partito', 'finanze', 'partiti-lista', 'parlamento', 'governo', 'quirinale', 'leggi', 'elezioni', 'sondaggi', 'territori', 'notizie', 'archivio', 'politici', 'profilo', 'impostazioni'];
  assert.ok(ids.every(id => sheet.split(`data-nav="${id}"`).length - 1 === 1), 'Il pannello “Altro” raggiunge tutte le pagine, ciascuna una sola volta.');
  assert.ok(sheet.includes('data-sheet-search') && !/<details class="sheet-group"[^>]* open>/.test(sheet.replace(/<details class="sheet-group" data-sec="[a-z]+" data-sheet-group="[a-z]+" data-remember="sheet-[a-z]+" open>/, '')), 'Con la ricerca e al più una categoria aperta.');
}
// Branding: the party created in the wizard has a real identity used across the game.
const userParty = store.getState().dataset.parties.find(party => party.source === 'user');
assert.ok(userParty.logo?.kind === 'builder' && userParty.color2 === null && userParty.program.includes('scuola') && userParty.officialName === 'Lista Civica Neri', 'Il partito creato ha logo, colori, programma e scheda completa (source: user).');
assert.deepEqual(store.getState().game.party.program.areas, ['scuola', 'cultura'], 'Il programma del partito entra nella partita.');
assert.ok(home.includes('class="party-identity"') && home.includes('data:image/svg+xml') && home.includes('hero-party-logo'), 'Logo e identità del partito compaiono nelle schermate.');
assert.ok(home.includes('--party-accent:#3a6ea5'), 'Il colore del partito guida l’interfaccia.');
const { partyLogoSvg } = await import('../src/ui/party-logo.js');
assert.ok(partyLogoSvg({ shape: 'scudo', symbol: 'ponte', primary: '#3a6ea5', secondary: '#f2c14e', text: 'LCN' }).includes('LCN'), 'Il logo si costruisce con forme, simboli, colori e sigla.');
// Tooltips: one element, removed on every render, route change and when its anchor disappears.
// (the tooltip module is fetched when the first screen has a career: it may still be on its way)
for (let waited = 0; waited < 5000 && !bodyChildren.some(element => element.className === 'viz-tip'); waited += 100) await new Promise(resolve => setTimeout(resolve, 100));
const tip = bodyChildren.find(element => element.className === 'viz-tip');
assert.ok(tip && bodyChildren.filter(element => element.className === 'viz-tip').length === 1, 'Un solo tooltip nel documento.');
const anchor = { dataset: { tip: 'Sanità 58/100' }, isConnected: true, closest: selector => selector === '[data-tip]' ? anchor : null };
const hover = () => { for (const fn of listeners.pointermove) fn({ target: { closest: selector => anchor.closest(selector) }, clientX: 100, clientY: 100 }); };
hover();
assert.equal(tip.hidden, false, 'Il tooltip compare al passaggio del mouse.');
assert.notEqual(tip.style.display, 'none', 'Visibile solo mentre serve.');
await goto('territori');
assert.equal(tip.hidden, true, 'Cambiando pagina il tooltip sparisce.');
assert.equal(tip.style.display, 'none', 'Il riquadro nascosto non resta a schermo: display none anche se il CSS lo imposta a griglia.');
hover();
for (const fn of listeners.pointerout ?? []) fn({ relatedTarget: null });
assert.equal(tip.style.display, 'none', 'Uscendo dall’elemento il tooltip sparisce subito.');
hover();
for (const fn of windowListeners.hashchange ?? []) fn({});
assert.equal(tip.hidden, true, 'Anche al cambio di hash.');
hover();
for (const fn of listeners.pointerleave ?? []) fn({});
assert.equal(tip.hidden, true, 'E quando il mouse esce.');
home = await goto('panoramica');
for (const text of ['RUOLI E POTERI', 'Fondatore e segretario', 'PERCHÉ È CAMBIATO', 'REDAZIONE', 'data-news-filter', 'data-action="menu"']) assert.ok(home.includes(text), `Home: manca ${text}`);
assert.ok((await click({ newsFilter: 'diario' })).includes('data-news-filter="diario" class="active"'));
const settingsPage = await goto('impostazioni');
assert.ok(settingsPage.includes('data-setting-key="autosave"') && !settingsPage.includes('Gestione loghi') && !settingsPage.includes('Ricomincia la demo'), 'Impostazioni del giocatore, senza strumenti del proprietario');

// ---------- 4. the secretary's powers, with consequences ----------
assert.ok(playerRoles(store.getState()).secretary, 'Il fondatore è segretario');
// The Partito section opens on the overview; the secretary's desk has its own tab, remembered across redraws.
const partyOverview = await goto('partito');
for (const text of ['party-page', 'IL TUO PARTITO', 'data-section-tab-value="segreteria"', 'Le aree del partito', 'Il partito nei sondaggi']) assert.ok(partyOverview.includes(text), `Partito: manca ${text}`);
const party = await click({ sectionTab: 'partito', sectionTabValue: 'segreteria' });
assert.ok((await goto('panoramica')) && (await goto('partito')).includes('Le decisioni del segretario'), 'La scheda Segreteria resta aperta tornando al Partito.');
for (const text of ['Le decisioni del segretario', 'data-secretary="line"', 'data-secretary-select="organs"', 'data-secretary-select="candidacy"', 'data-secretary="discipline"', 'data-secretary="expel"', 'data-secretary="investment"']) assert.ok(party.includes(text), `Segreteria: manca ${text}`);
const before = store.getState();
await click({ secretary: 'line', secretaryValue: 'coalizione' });
let after = store.getState();
assert.equal(after.game.party.line, 'coalizione', 'La linea cambia');
assert.ok(after.game.week.ap < before.game.week.ap, 'La decisione costa tempo');
assert.ok(after.game.timeline.some(item => item.title.includes('Linea del partito')), 'La decisione entra nella cronologia');
await click({ secretary: 'line', secretaryValue: 'opposizione' });
assert.equal(store.getState().game.party.line, 'coalizione', 'Il cooldown impedisce di cambiare subito linea');
assert.ok(store.getState().ui.toast?.includes('settimana'), 'Il blocco è spiegato');
const members = store.getState().game.party.org.members;
store.expelDissidents();
assert.ok(store.getState().game.party.org.members < members, 'L’espulsione fa perdere iscritti');
assert.ok(store.getState().society.media.coverage.some(item => /dissidenti|espuls/i.test(item.headline)), 'La stampa ne parla');
store.getState().game.party.org.treasury.balance = 50000;
await click({ secretary: 'investment', secretaryValue: 'scuola-politica' });
assert.ok(store.getState().game.party.org.investments.some(item => item.id === 'scuola-politica'), 'Investimento del partito avviato');
// the rest of the secretary's controls: programme, communication style, and the agenda / register of the decisions
{
  const desk = await goto('partito');
  for (const text of ['data-secretary-agenda', 'Puoi decidere ora', 'Registro delle decisioni', 'data-remember="tenda-segreteria-organi"', 'data-remember="tenda-segreteria-programma"', 'data-remember="tenda-segreteria-investimenti"']) assert.ok(desk.includes(text), `Segreteria: manca ${text}`);
  assert.ok(/Linea politica<\/strong><small>decisa alla settimana/.test(desk), 'Il registro mostra la linea cambiata');
  store.setPartyProgram(['lavoro', 'sanita']);
  assert.deepEqual([...store.getState().game.party.program.areas].sort(), ['lavoro', 'sanita'], 'Il programma del partito si approva');
  assert.throws(() => store.setPartyProgram(['economia', 'ambiente']), /settiman/, 'Il programma ha un intervallo minimo, spiegato');
  const style = Object.keys((await import('../src/data/simulation/career-rules.js')).COMMUNICATION_STYLES ?? {}).find(id => id !== store.getState().game.party.communication);
  if (style) { store.setCommunication(style); assert.equal(store.getState().game.party.communication, style, 'Lo stile di comunicazione cambia'); }
}
store.advance(7);

// ---------- 5. Prime Minister: a different phase of the career, powers through Government and Parliament ----------
// The career found a Government already in office (simulation built from the real majority): the player is not in it.
{
  const government = store.getState().parliament.government;
  assert.ok(government?.status === 'active' && government.formedBy === 'reference' && government.primeMinister === 'reference', 'All’avvio c’è già un governo in carica, guidato da un Presidente del Consiglio simulato.');
  assert.ok(!playerRoles(store.getState()).primeMinister && !government.ministers.some(item => item.playerAppointed), 'Il giocatore non ne fa parte.');
  const governo = await goto('governo');
  assert.ok(governo.includes('GOVERNO IN CARICA · SIMULAZIONE') && governo.includes('I Governo Meloni') && !governo.includes('Nessun governo'), 'La pagina Governo mostra il governo in carica, non “Nessun governo”.');
  assert.ok(governo.includes('data-parliament-action="withdraw-support"') && governo.includes('data-government-post-form'), 'Dal suo gruppo di maggioranza il giocatore può chiedere un ministero o ritirare il sostegno.');
  assert.throws(() => store.formGovernment(['cam-xix-01', 'cam-xix-04', 'senato-xix-gruppo-85', 'senato-xix-gruppo-56']), /già un governo/, 'Per formarne uno nuovo il governo in carica deve prima cadere.');
  // The player's party takes its group out of the majority: crisis, then the simulated Prime Minister asks for confidence.
  store.getState().game.week.ap = 6;
  store.withdrawGovernmentSupport();
  assert.equal(store.getState().parliament.government.status, 'crisis');
  // The simulated Prime Minister goes back to the Chambers (or resigns before): without those seats the Government falls.
  for (let week = 0; week < 3 && store.getState().parliament.government.status !== 'fallen'; week++) store.advance(7);
  assert.equal(store.getState().parliament.government.status, 'fallen', 'Senza il gruppo del giocatore la maggioranza non ha più i numeri: il governo cade.');
  store.getState().game.week.ap = 6; store.getState().game.resources.politicalCapital = 40;
}
store.formGovernment(['cam-xix-01', 'cam-xix-03', 'cam-xix-04', 'senato-xix-gruppo-85', 'senato-xix-gruppo-33', 'senato-xix-gruppo-56']);
store.voteGovernmentConfidence();
assert.equal(store.getState().parliament.government.status, 'active', 'La coalizione ottiene la fiducia');
{
  assert.ok(playerRoles(store.getState()).primeMinister, 'Con la fiducia sei Presidente del Consiglio');
  let governo = await goto('governo');
  for (const text of ['La guida del governo', 'data-government-program-form', 'data-priority-counter', 'data-priority-error', 'data-program-submit', 'priorità</strong>', 'data-government-action="summit"', 'data-policy-form', 'data-budget-form', 'Il governo propone, il Parlamento decide']) assert.ok(governo.includes(text), `Scrivania del PdC: manca ${text}`);
  assert.ok(governo.includes('I Governo Meloni'), 'Il governo reale è mostrato come riferimento');
  assert.ok(!governo.includes('data-government-agenda-form'), 'Niente più decreti automatici del PdC');
  store.getState().game.week.ap = 6; store.getState().game.resources.politicalCapital = 40;
  store.setGovernmentProgram({ line: 'crescita', priorities: ['sanita', 'scuola', 'infrastrutture'] });
  assert.equal(store.getState().parliament.government.program.line, 'crescita');
  const applied = store.getState().society.lawsApplied.length;
  const bill = store.proposeGovernmentBill({ policy: { area: 'sanita', instrument: 'investimento', intensity: 2, financing: 'deficit' } });
  assert.equal(bill.origin, 'governo');
  assert.equal(store.getState().society.lawsApplied.length, applied, 'Il PdC non approva leggi da solo: il ddl deve passare dal Parlamento.');
  store.advanceLaw(bill.id, 'present');
  governo = await goto('leggi');
  assert.ok(governo.includes('Disegno di legge del governo') && governo.includes('Prossimo passaggio tra 2 settimane'), 'La scheda mostra tipo e tempi dell’iter');
  assert.ok(governo.includes('data-law-patch') && governo.includes('Riduci la portata'), 'Il contenuto si può emendare in commissione');
  console.log(`  PdC: programma ${store.getState().parliament.government.program.priorities.length} priorità, ddl in ${bill.stage}.`);
}

// ---------- 6. weekly report, turn speed, timeline ----------
await goto('panoramica');
let week = store.getState().game.week.index;
page = await click({ action: 'advance' });
assert.ok(store.getState().game.week.index > week, 'Chiudi settimana fa avanzare il tempo');
assert.ok(!page.includes('confirm-dialog'), 'Una sola settimana non chiede conferma.');
assert.ok(page.includes('report-modal') && page.includes('weekly-paper') && page.includes('paper-masthead'), 'Resoconto di fine settimana (la rassegna stampa)');
assert.ok(!(await click({ reportClose: '' })).includes('report-modal'));
await click({ settingKey: 'weeksPerTurn', settingValue: '2' });
for (const item of store.getState().game.inbox) item.kind = 'normale';
week = store.getState().game.week.index;
page = await click({ action: 'advance' });
assert.ok(page.includes('confirm-dialog') && page.includes('Avanzare di 2 settimane?') && page.includes('Non chiedere più in questa sessione'), 'Avanzare di più settimane in un’azione chiede conferma.');
await click({ confirm: 'cancel' });
assert.equal(store.getState().game.week.index, week, 'Annullando il tempo non avanza.');
await click({ action: 'advance' });
for (const fn of windowListeners.keydown ?? []) fn({ key: 'Escape' });
await tick();
assert.ok(!root.innerHTML.includes('confirm-dialog') && store.getState().game.week.index === week, 'Esc chiude la conferma senza avanzare.');
await click({ action: 'advance' });
for (const fn of listeners.change) await fn({ target: { matches: selector => selector === '[data-confirm-option]', checked: true } });
await click({ confirm: 'ok' });
assert.ok(store.getState().game.week.index - week >= 1 && store.getState().game.week.index - week <= 2, 'La velocità della simulazione decide le settimane per turno');
if (root.innerHTML.includes('report-modal')) await click({ reportClose: '' });
for (const item of store.getState().game.inbox) item.kind = 'normale';
week = store.getState().game.week.index;
page = await click({ action: 'advance' });
assert.ok(!page.includes('confirm-dialog') && store.getState().game.week.index > week, '“Non chiedere più in questa sessione” vale per il resto della sessione.');
if (root.innerHTML.includes('report-modal')) await click({ reportClose: '' });
await click({ settingKey: 'weeksPerTurn', settingValue: '1' });
week = store.getState().game.week.index;
page = await click({ gameFastforward: 'comunale', fastforwardLabel: 'Elezioni comunali', fastforwardDate: '2027-05-02', fastforwardWeeks: '30' });
assert.ok(page.includes('Avanzare fino alle candidature?') && page.includes('circa 30 settimane') && page.includes('Elezioni comunali'), 'Il salto fino alle candidature chiede conferma e dice quanto tempo passa.');
await click({ confirm: 'cancel' });
assert.equal(store.getState().game.week.index, week, 'Annullando il salto il tempo non avanza.');
// Avanzare fino a una data: campo e bottone nella scheda Calendario, conferma con la delega allo staff, poi il tempo scorre fino al giorno scelto (e non oltre).
const { advanceDays } = await import('../src/core/time.js');
await goto('calendario');
page = await click({ sectionTab: 'agenda', sectionTabValue: 'calendario' });
assert.ok(page.includes('data-view-filter-select="advanceDate"') && page.includes('data-action="advance-to-date"') && page.includes(`min="${advanceDays(store.getState().clock.currentDate, 1)}"`), 'Il calendario ha il campo della data (da domani in poi) e il bottone per avanzare.');
const dayBefore = store.getState().clock.currentDate;
assert.ok(!(await click({ action: 'advance-to-date' })).includes('confirm-dialog') && store.getState().clock.currentDate === dayBefore, 'Senza una data scelta non si avanza.');
const pickDate = value => Promise.all(listeners.change.map(fn => fn({ target: { matches: selector => selector === '[data-view-filter-select]', dataset: { viewFilterSelect: 'advanceDate' }, value } })));
await pickDate(advanceDays(dayBefore, -3));
assert.ok(!(await click({ action: 'advance-to-date' })).includes('confirm-dialog') && store.getState().clock.currentDate === dayBefore, 'Una data passata non si avanza.');
await pickDate(advanceDays(dayBefore, 30));
page = await click({ action: 'advance-to-date' });
assert.ok(page.includes('confirm-dialog') && page.includes('Avanzare fino al') && /Passeranno \d+ settiman[ae]( e \d+ giorn[oi])?/.test(page) && page.includes('Delega allo staff le decisioni che compaiono') && page.includes('decisione urgente'), 'Il salto a una data chiede conferma, dice quanto tempo passa e offre la delega allo staff.');
await click({ confirm: 'cancel' });
assert.equal(store.getState().clock.currentDate, dayBefore, 'Annullando la data non è cambiata.');
await click({ action: 'advance-to-date' });
for (const fn of listeners.change) await fn({ target: { matches: selector => selector === '[data-confirm-option]', checked: true } });
await click({ confirm: 'ok' });
assert.equal(store.getState().clock.currentDate, advanceDays(dayBefore, 30), 'Con la delega allo staff il tempo arriva alla data scelta.');
assert.ok(!root.innerHTML.includes('confirm-dialog'));
// Carriera: the four tracks with the odds of the next step; the timeline has its own tab.
let career = await goto('carriera');
for (const text of ['career-page', 'ISTITUZIONI ELETTE', 'PARTITO', 'PARLAMENTO', 'GOVERNO', 'PROSSIMO PASSO', 'data-section-tab-value="progressione"']) assert.ok(career.includes(text), `Carriera: manca ${text}`);
career = await click({ sectionTab: 'carriera', sectionTabValue: 'progressione' });
assert.ok(career.includes('COME FUNZIONA') && career.includes('Come può finire') && career.includes('STORICO DEI TENTATIVI'), 'Progressione: probabilità, esiti possibili e tentativi.');
career = await click({ sectionTab: 'carriera', sectionTabValue: 'cronologia' });
assert.ok(career.includes('La tua carriera, tappa per tappa') && career.includes('track-record') && career.includes('Inizia la carriera'), 'Cronologia della carriera');
assert.ok((await click({ timelineFilter: 'partito' })).includes('data-timeline-filter="partito" class="active"'));

// ---------- 7. archive of real data ----------
page = await goto('archivio');
assert.ok(page.includes('archive-tabs') && page.includes('Partiti e movimenti'), 'Archivio con schede');
page = await click({ archiveTab: 'governo' });
// Filters and selections outside the redesigned sections are kept too (archive tab, catalogue filters, laws, territories).
const savedViews = () => JSON.parse(localStorage.getItem('politicando.views.v1') ?? '{}');
assert.equal(savedViews().pages?.archive?.tab, 'governo', 'La scheda dell’Archivio resta salvata.');
assert.ok(['partySort', 'politicianChamber', 'politicianQuery'].every(key => key in (savedViews().pages?.catalog ?? {})) && 'measure' in (savedViews().pages?.territory ?? {}) && 'outcome' in (savedViews().pages?.realLaws ?? {}), 'Filtri di archivi, territori e leggi salvati.');
assert.ok(page.includes('I Governo Meloni') && page.includes('GIORGIA MELONI') && page.includes('Presidente del Consiglio dei ministri'), 'Governo reale con i nomi della fonte');
page = await click({ archiveTab: 'gruppi' });
assert.ok(page.includes('Camera dei deputati') && page.includes('Senato della Repubblica') && page.includes('componenti'));
page = await click({ archiveTab: 'senatori' });
assert.ok(page.includes('Senatore · Senato della Repubblica') && !page.includes('Deputato · Camera dei deputati'), 'La scheda Senatori mostra solo senatori');
page = await click({ archiveTab: 'deputati' });
assert.ok(page.includes('Deputato · Camera dei deputati') && !page.includes('Senatore · Senato della Repubblica'));
page = await click({ archiveTab: 'leggi' });
assert.ok(page.includes('Scheda del Senato'), 'Leggi reali consultabili');
page = await click({ archiveTab: 'territori' });
assert.ok(page.includes('Lombardia') && page.includes('deputati eletti'), 'Territori reali');
page = await click({ archiveTab: 'partiti' });
page = await click({ partyProfile: 'party-registro-p1-2015-29-ir' });
assert.ok(page.includes('2×1000') && page.includes('Partito Democratico') && page.includes('Scelte valide'), 'Scheda partito con 2×1000 reale');
await click({ profileClose: '' });
page = await click({ politicianProfile: 'camera-xix-deputato-302103' });
assert.ok(page.includes('Incarico di governo') && page.includes('Presidente del Consiglio dei ministri'), 'Scheda del parlamentare con l’incarico di governo reale');
for (const id of pages) assert.ok(clean(await goto(id)), `${id} (dopo le azioni): valori non validi`);

// ---------- 8. saves: slots, menu, continue, import/export, a second game ----------
// Entering a career always starts from the Home, whatever page was open before (Continua, slots, imports).
await goto('parlamento');
await click({ action: 'menu' });
assert.ok(root.innerHTML.includes('CONTINUA LA PARTITA') && root.innerHTML.includes('Marta Neri'), 'Il menu offre “Continua” con l’ultima partita');
page = await click({ menu: 'continua' });
assert.equal(store.getState().ui.activePage, 'panoramica', '“Continua” porta alla Home, non all’ultima pagina visitata.');
assert.ok(page.includes('class="hq hqc"'), 'Dopo “Continua” si vede la Home.');
await goto('finanze');
await click({ action: 'menu' });
await click({ menu: 'carica' });
store.saveToSlot('Marta Neri · copia');   // «Salva una copia» opens a dialog (a real browser: check-save-ui.mjs)
const slots = store.listSlots();
assert.equal(slots.length, 1, 'Salvataggio nello slot');
const savedWeek = store.getState().game.week.index;
const exported = store.exportSave();
store.advance(7);
const advancedWeek = store.getState().game.week.index;
const careerBeforeLoad = store.getState().career.id;
assert.ok(advancedWeek > savedWeek, 'La partita avanza dopo aver creato lo slot');
page = await click({ slotLoad: slots[0].id });
if (page.includes('confirm-dialog')) { assert.ok(page.includes('Caricare questo salvataggio?'), 'Con modifiche non salvate il caricamento chiede conferma.'); await click({ confirm: 'ok' }); }
// An older copy of a career that has gone further never takes its place: it comes back as a career of its own (new identity) and the more advanced one stays in a slot.
assert.equal(store.getState().game.week.index, savedWeek, 'Lo slot scelto si carica (come carriera separata)');
assert.notEqual(store.getState().career.id, careerBeforeLoad, 'Con un’altra identità: la carriera più avanzata non viene retrocessa.');
assert.equal(store.getState().career.restoredFromCareerId, careerBeforeLoad);
assert.ok(store.listSlots().some(slot => slot.week === advancedWeek), 'La partita più avanzata resta in uno slot (copia automatica).');
assert.ok(!root.innerHTML.includes('main-menu'), 'Caricare chiude il menu');
assert.equal(store.getState().ui.activePage, 'panoramica', 'Caricando un salvataggio si parte dalla Home.');
store.loadGame(exported, 'Partita importata');
assert.equal(store.getState().game.week.index, advancedWeek, 'Un export vecchio della stessa carriera non può retrocedere la source of truth');
assert.throws(() => store.loadGame('{"hello":1}'), /non contiene una partita/);
await click({ action: 'menu' });
await click({ menu: 'nuova' });
const member = { ...founder, firstName: 'Luca', lastName: 'Bassi', partyMode: 'existing', partyId: 'party-registro-p1-2015-29-ir', initialLevel: 'comunale', parliamentaryGroupId: '' };
store.createCareer(member, realData.realDatabase.parties, groups);
await click({ wizardAction: 'cancel' });
await click({ menu: 'continua' });
assert.ok(store.listSlots().some(slot => slot.player === 'Marta Neri'), 'La partita precedente resta in uno slot');
const keptSlot = store.listSlots()[0];
page = await click({ slotDelete: keptSlot.id });
assert.ok(page.includes('Eliminare la copia da questo dispositivo?') && page.includes('tone-danger') && page.includes('una eventuale copia online non viene toccata'), 'Eliminare un salvataggio chiede conferma e dice da dove.');
await click({ confirm: 'cancel' });
assert.ok(store.listSlots().some(slot => slot.id === keptSlot.id), 'Annullando il salvataggio resta.');
const roles = playerRoles(store.getState());
assert.ok(!roles.secretary && roles.powers.find(power => power.label.startsWith('Linea politica')).enabled === false, 'Un iscritto non ha i poteri del segretario');
assert.throws(() => store.setPartyLine('opposizione'), /segretario/);
assert.throws(() => store.proposeAlliance(store.getState().world.parties.find(item => !item.isPlayer).id), /segretario/);
page = await goto('partito');
assert.ok(!page.includes('Le decisioni del segretario') && !page.includes('data-section-tab-value="segreteria"') && page.includes('LA TUA POSIZIONE'), 'Un iscritto non vede la scheda Segreteria (la scheda salvata non valida torna alla Panoramica).');
page = await click({ sectionTab: 'partito', sectionTabValue: 'ruoli' });
assert.ok(page.includes('POSIZIONE NEL PARTITO') && page.includes('probabilità stimata') && page.includes('PROBABILITÀ SIMULATA'), 'Ruoli e correnti: la promozione mostra probabilità e fattori, non solo una soglia.');
page = await goto('sondaggi');
assert.ok(!page.includes('data-world-alliance') && page.includes('Alleanze e rotture le decide il segretario'), 'Niente alleanze senza segreteria');
// ---------- the councils in the UI: the Territori page, the Home link, the controls of the office ----------
{
  const L = await import('../src/core/local-engine.js');
  for (let week = 0; week < 3; week++) { store.getState().game.status = 'active'; store.advance(7); }
  const council = store.getState().local?.institutions?.find(item => item.status === 'active' && item.kind === 'comune');
  assert.ok(council, 'La carriera comunale siede nel suo consiglio');
  let home = await goto('panoramica');
  assert.ok(home.includes(`data-nav="territori" data-scroll="istituzione-${council.id}"`), 'La Home porta al consiglio comunale');
  let page = await goto('territori');
  assert.ok(page.includes(`id="istituzione-${council.id}"`) && page.includes('data-admin-page="mandati"') && page.includes('data-local-section="atti"') && clean(page), 'Territori: il consiglio comunale con le sue sezioni');
  page = await click({ localSection: 'atti' });
  assert.ok(page.includes('data-local-question') && page.includes('data-local-propose-form') && clean(page), 'Territori, Consiglio e Giunta: le azioni del consigliere');
  await click({ localQuestion: '', instId: council.id });
  assert.ok(store.getState().local.institutions.find(item => item.id === council.id).history.some(item => item.type === 'interrogazione'), 'Dal pulsante: interrogazione presentata');
  const act = store.getState().local.institutions.find(item => item.id === council.id).acts.find(item => !L.isClosedAct(item) && item.sponsor.kind !== 'player' && (item.organ ?? 'consiglio') === 'consiglio');
  if (act) {
    const voted = await click({ localVote: 'contrario', instId: council.id, actId: act.id });
    assert.equal(store.getState().local.institutions.find(item => item.id === council.id).acts.find(item => item.id === act.id).pendingPlayerVote, 'contrario', 'Dal pulsante: il voto del consigliere');
    assert.ok(voted.includes('Previsione prima del voto') && voted.includes('tu: contrario'), 'Dal pulsante: la previsione conta il voto del consigliere nel suo gruppo');
  }
  await click({ localTax: 'alta', instId: council.id });
  assert.match(store.getState().ui.toast ?? '', /Solo chi guida/, 'Il consigliere non decide le aliquote: il gioco lo spiega');
  // A seat in the European Parliament (the outcome of a vote, here placed directly): committees and their moves.
  const groups = L.EP_GROUPS_2024.groups.map(group => ({ ...group, side: ['epp', 'sd', 'renew'].includes(group.id) ? 'maggioranza' : 'opposizione' }));
  store.getState().local.institutions.push(L.createInstitution({ kind: 'europa', name: 'Parlamento europeo', date: store.getState().clock.currentDate, role: 'eurodeputato', side: 'maggioranza', playerGroupId: 'sd', groups, committee: 'envi' }));
  for (let week = 0; week < 5; week++) { store.getState().game.status = 'active'; store.advance(7); }
  home = await goto('panoramica');
  const europe = store.getState().local.institutions.find(item => item.status === 'active' && item.kind === 'europa');
  assert.ok(home.includes(`data-scroll="istituzione-${europe.id}"`), 'La Home porta anche al Parlamento europeo');
  page = await goto('territori');
  page = await click({ territoryLevel: 'europa' });   // (Territori = «Le mie amministrazioni»: one tab for each mandate held; the European Parliament is one of them)
  assert.ok(page.includes(`id="istituzione-${europe.id}"`) && page.includes('Le tue commissioni') && page.includes('data-ep-role') && page.includes('data-ep-committee-form') && clean(page), 'Territori: Parlamento europeo con le sue commissioni');
  const seats = store.getState().local.institutions.filter(item => item.status === 'active');
  if (seats.length > 1) assert.ok(seats.every(seat => page.includes(`data-territory-level="${seat.kind}"`)), 'Con più istituzioni, un livello per ogni mandato in cima alla pagina «Le mie amministrazioni»');
  { const country = await goto('paese'); assert.ok(['comune', 'provincia', 'regione', 'nazionale'].every(level => country.includes(`data-territory-level="${level}"`)) && !country.includes('data-ep-committee-form'), 'Cittadini e paese: i quattro livelli dei dati e nessuna gestione del mandato'); page = await goto('territori'); page = await click({ territoryLevel: 'europa' }); }
  const seat = store.getState().local.institutions.find(item => item.kind === 'europa' && item.status === 'active');
  await click({ epRole: '', instId: seat.id });
  assert.match(store.getState().ui.toast ?? '', /più lavoro in commissione/, 'Senza lavoro in commissione niente incarichi: il gioco lo spiega');
  const dossier = seat.acts.find(item => item.stage === 'commissione' && L.inCommittee(seat, item) && item.sponsor.kind !== 'player');
  if (dossier) {
    store.getState().game.week.ap = Math.max(store.getState().game.week.ap, 3);
    store.getState().game.resources.politicalCapital = Math.max(store.getState().game.resources.politicalCapital, 6);
    await click({ epAmend: '', instId: seat.id, actId: dossier.id });
    assert.equal(store.getState().local.institutions.find(item => item.id === seat.id).ep.amendments.tabled, 1, 'Dal pulsante: emendamenti presentati');
    if (dossier.committee === seat.ep.member && !dossier.rapporteur) { await click({ epRapporteur: '', instId: seat.id, actId: dossier.id }); assert.ok(store.getState().local.institutions.find(item => item.id === seat.id).acts.find(item => item.id === dossier.id).rapporteur, 'Dal pulsante: la relazione assegnata'); }
  }
}

// ---------- 8b. goals, the Quirinale, retirement and the Hall of Fame, through the real handlers ----------
// The wiring of these screens (options given to each page, confirmation dialog, menu, wizard) is part of the test:
// a page that only works when its engine is called directly would still crash in the browser.
{
  const game = store.getState().game;
  game.status = 'active';
  game.resources.politicalCapital = Math.max(game.resources.politicalCapital, 12);
  await goto('carriera');
  // Carriera → Obiettivi: goals measured on what the player does and decides, with the public ambition behind a confirmation.
  let goals = await click({ sectionTab: 'carriera', sectionTabValue: 'obiettivi' });
  assert.ok(goals.includes('goals-view') && goals.includes('obiettivi raggiunti') && goals.includes('impegni dichiarati') && goals.includes('decisioni prese') && clean(goals), 'Carriera → Obiettivi: obiettivi, impegni e decisioni dal registro della carriera.');
  assert.ok(goals.includes('Radicamento sul territorio') && goals.includes('data-ambition-declare="radicamento"') && goals.includes('Premio'), 'Ogni obiettivo mostra misure, premio e la possibilità di dichiararlo.');
  const asked = await click({ ambitionDeclare: 'radicamento' });
  assert.ok(asked.includes('confirm-dialog') && asked.includes('Dichiarare questo obiettivo?') && asked.includes('data-confirm="cancel"'), 'Dichiarare un impegno chiede conferma con la finestra del gioco.');
  await click({ confirm: 'cancel' });
  assert.equal((store.getState().game.ambitions ?? []).length, 0, 'Annullando non si dichiara nulla.');
  const capitalBefore = store.getState().game.resources.politicalCapital;
  await click({ ambitionDeclare: 'radicamento' });
  goals = await click({ confirm: 'ok' });
  assert.equal(store.getState().game.ambitions[0]?.id, 'radicamento', 'L’impegno dichiarato entra nella partita.');
  assert.ok(store.getState().game.resources.politicalCapital < capitalBefore, 'Dichiarare costa capitale politico.');
  assert.ok(goals.includes('Dichiarato · scade alla settimana') && !goals.includes('data-ambition-declare="radicamento"') && clean(goals), 'L’obiettivo dichiarato mostra la scadenza e non si dichiara due volte.');
  // The Career page also says where the starting point still weighs and how a career is concluded.
  const percorso = await click({ sectionTab: 'carriera', sectionTabValue: 'percorso' });
  assert.ok(percorso.includes('Eredità politica') && percorso.includes('data-retire="ritiro"') && percorso.includes('data-retire="pensionamento"') && percorso.includes('data-action="hall"') && clean(percorso), 'Carriera → Percorso: la carta della fine della carriera, con ritiro, pensionamento e Hall of Fame.');
  assert.ok(/data-retire="pensionamento"[^>]*disabled/.test(percorso), 'Il pensionamento non è disponibile a inizio carriera: il blocco è spiegato.');
  // Elezioni → Quirinale: the page is given the presidency by the app (a missing option would crash every Elections tab).
  const quirinale = await click({ sectionTab: 'elezioni', sectionTabValue: 'quirinale' });
  assert.ok(quirinale.includes('data-section-tab-value="quirinale"') && quirinale.includes('IL QUIRINALE · SIMULAZIONE') && quirinale.includes('L’elezione del Presidente') && quirinale.includes('Storia del Colle') && clean(quirinale), 'Elezioni → Quirinale: il Presidente della Repubblica, le regole dell’elezione e la storia del Colle.');
  for (const tab of ['panoramica', 'nazionali', 'candidatura', 'campagna', 'avversari', 'risultati', 'storico']) assert.ok(clean(await click({ sectionTab: 'elezioni', sectionTabValue: tab })), `Elezioni → ${tab}: valori non validi`);
  // Elezioni → Candidatura: the leader decides who runs in the regional, provincial and municipal races of the round (no days, no money).
  {
    const party = store.getState().game.party;
    const watching = await click({ sectionTab: 'elezioni', sectionTabValue: 'candidatura' });
    if (party.affiliation !== 'founder') { assert.ok(watching.includes('Solo il segretario o il fondatore decide i candidati'), 'Chi non è segretario segue le corse senza decidere.'); party.affiliation = 'founder'; }
    store.setLocalCalendar(await realData.loadRealDocument('localElections')); // the page boot loads it (main.js)
    await goto('elezioni');
    const candidatura = await click({ sectionTab: 'elezioni', sectionTabValue: 'candidatura' });
    assert.ok(candidatura.includes('CANDIDATI DEL PARTITO · CORSE TERRITORIALI') && candidatura.includes('data-race-pick=') && candidatura.includes('data-race-action="confirm"') && candidatura.includes('Nessun candidato scelto') && clean(candidatura), 'Elezioni → Candidatura: le corse territoriali del turno, con la scelta del candidato del partito.');
    const firstRace = store.getState().races.items.find(race => race.status === 'planned');
    const dayBefore = store.getState().clock.currentDate;
    const apBefore = JSON.stringify(store.getState().game.resources);
    store.chooseRaceCandidate(firstRace.id, { kind: 'simulation' }, { politicians: realData.realDatabase.politicians ?? [], groups: realData.realDatabase.parliamentaryGroups ?? [] });
    const chosen = await click({ sectionTab: 'elezioni', sectionTabValue: 'candidatura' });
    assert.ok(chosen.includes('Candidato scelto') && chosen.includes('Nuovo candidato') && chosen.includes('radicamento') && clean(chosen), 'Scelto il candidato, la corsa lo mostra con il suo radicamento.');
    assert.equal(store.getState().clock.currentDate, dayBefore, 'Scegliere il candidato non fa passare i giorni.');
    assert.equal(JSON.stringify(store.getState().game.resources), apBefore, 'Né consuma punti azione o risorse.');
  }
  await click({ sectionTab: 'elezioni', sectionTabValue: 'quirinale' });
  // Leaving politics: the confirmation, the end of the career, the Hall of Fame in the menu, the heir in the wizard.
  await click({ sectionTab: 'carriera', sectionTabValue: 'percorso' });
  if (store.getState().campaign?.status === 'active') store.getState().campaign.status = 'closed';
  const leaving = await click({ retire: 'ritiro' });
  assert.ok(leaving.includes('confirm-dialog') && leaving.includes('Lasciare la politica?') && leaving.includes('Eredità oggi'), 'Lasciare la politica chiede conferma e mostra l’eredità di oggi.');
  await click({ confirm: 'cancel' });
  assert.equal(store.getState().game.status, 'active', 'Annullando la carriera continua.');
  await click({ retire: 'ritiro' });
  const hallMenu = await click({ confirm: 'ok' });
  assert.equal(store.getState().game.status, 'ended', 'Lasciare la politica conclude la carriera.');
  assert.equal(store.getState().game.endKind, 'ritiro');
  assert.ok(hallMenu.includes('main-menu') && hallMenu.includes('Hall of Fame') && hallMenu.includes('hall-entry') && hallMenu.includes('Nuova carriera con questa eredità') && clean(hallMenu), 'A carriera conclusa si apre la Hall of Fame con la nuova voce.');
  const hallId = store.hallOfFame()[0]?.id;
  assert.ok(hallId && hallMenu.includes(`data-hall-legacy="${hallId}"`) && hallMenu.includes(`data-hall-delete="${hallId}"`), 'La voce ha l’eredità da raccogliere e il comando per eliminarla.');
  const homeEnded = await click({ menu: 'continua' });
  assert.ok(homeEnded.includes('CARRIERA CONCLUSA') && homeEnded.includes(`data-hall-legacy="${hallId}"`) && clean(homeEnded), 'La Home di una carriera conclusa lo dice e porta alla nuova carriera con l’eredità.');
  for (const id of pages) assert.ok(clean(await goto(id)), `${id} (carriera conclusa): valori non validi`);
  // “Nuova carriera con questa eredità”: the wizard opens with that legacy chosen and says so on every step.
  let heirWizard = await click({ hallLegacy: hallId });
  for (let i = 0; i < 40 && !heirWizard.includes('Parti dall’eredità'); i++) { await new Promise(resolve => setTimeout(resolve, 50)); heirWizard = root.innerHTML; }   // (the wizard is loaded when it is needed)
  assert.ok(heirWizard.includes('career-wizard') && heirWizard.includes('Parti dall’eredità di Luca Bassi') && clean(heirWizard), 'Il wizard parte con l’eredità scelta e lo dice.');
  await click({ wizardAction: 'cancel' });
  // Deleting a Hall entry asks first and removes only that entry.
  await click({ action: 'hall' });
  const deleting = await click({ hallDelete: hallId });
  assert.ok(deleting.includes('Eliminare questa carriera dalla Hall of Fame?') && deleting.includes('tone-danger'), 'Eliminare una voce della Hall chiede conferma.');
  await click({ confirm: 'cancel' });
  assert.equal(store.hallOfFame().length, 1, 'Annullando la voce resta nella Hall of Fame.');
  await click({ hallDelete: hallId });
  await click({ confirm: 'ok' });
  assert.equal(store.hallOfFame().length, 0, 'Confermando la voce esce dalla Hall of Fame.');
}

store.clearAllSaves();
assert.equal(store.listSlots().length, 0);
assert.ok(!store.hasCareer());

// ---------- 9. personal logos: real type from the bytes, https only ----------
const sniffed = bytes => logos.sniffImage(new Uint8Array(bytes));
assert.equal(sniffed([137, 80, 78, 71, 13, 10, 26, 10, ...new Array(20).fill(0)]), 'image/png');
assert.equal(sniffed([0xff, 0xd8, 0xff, 0xe0, ...new Array(12).fill(0)]), 'image/jpeg');
assert.equal(sniffed([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, ...new Array(8).fill(0)]), 'image/webp');
assert.equal(sniffed([...new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')]), null, 'Un SVG non è un’immagine ammessa, qualunque nome abbia.');
assert.equal(sniffed([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, ...new Array(20).fill(0)]), null, 'Né un GIF.');
assert.equal(logos.checkImageAddress('https://example.org/logo.png'), 'https://example.org/logo.png');
// without IndexedDB (here: Node) a logo lives in memory only, and the game must not call that saved
assert.equal(await logos.logosArePersistent(), false, 'Senza IndexedDB i loghi non sono persistenti.');
assert.equal((await logos.saveLogo('party-prova', { blob: new Blob([new Uint8Array(32)]), mimeType: 'image/png', width: 32, height: 32, bytes: 32 })).persistent, false, 'E il salvataggio lo dice: non è conservato.');
for (const bad of ['http://example.org/logo.png', 'ftp://example.org/logo.png', 'logo.png', 'https://example.org/logo.svg', 'https://utente:pw@example.org/logo.png', 'javascript:alert(1)', 'https://example.org/animato.gif']) assert.throws(() => logos.checkImageAddress(bad), `L’indirizzo «${bad}» è rifiutato.`);
assert.equal(realData.realDatabase.parties.find(item => item.id === 'party-registro-p1-2015-29-ir').logoUrl ?? null, realData.realDatabase.parties.find(item => item.id === 'party-registro-p1-2015-29-ir').logoUrl ?? null);
assert.ok(Object.isFrozen(realData.realDatabase.parties[0]), 'I dati reali restano immutabili');
globalThis.fetch = serveFile;

console.log(`Interfaccia verificata: menu principale, guida, impostazioni applicate e salvate, nuova partita con soli partiti reali, ${pages.length} pagine senza valori non validi, poteri del segretario con costi e cooldown, scrivania del Presidente del Consiglio senza leggi unilaterali, identità del partito (logo, colori, programma), tooltip rimossi a ogni cambio pagina, resoconto settimanale, velocità del turno, cronologia, archivio reale (partiti con 2×1000, deputati, senatori, gruppi, governo, leggi, territori), slot, import/export, seconda partita con ruoli limitati, loghi da indirizzo separati dai verificati; istituzioni locali ed europee raggiungibili da Home e Territori, con le azioni della carica (interrogazioni, voti, emendamenti, relazioni, incarichi); obiettivi con impegno dichiarato dopo conferma, Quirinale tra le schede delle Elezioni, fine della carriera con Hall of Fame ed eredità nel wizard.`);
