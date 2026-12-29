// The complete guide «Come giocare»: the manual has an entry for every function of the game (list of the checklist 15.1) with how it works, how it is used, requirements, costs, consequences and an
// example; six guided scenarios with steps that link to real pages; every link points to a page that exists; the search finds a topic by its words and by its keywords; the links close the menu and open the
// page; the page fits a phone (390 px) and a tablet (820 px) without sideways scroll; the Italian texts have an English counterpart. Chrome part skipped without Chrome. QA_SHOT_DIR keeps screenshots.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { GUIDE_FUNCTIONS, GUIDE_SCENARIOS } from '../src/data/guide-manual.js';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

const PAGES = new Set(['panoramica', 'carriera', 'calendario', 'eventi', 'ricompense', 'partito', 'finanze', 'partiti-lista', 'elezioni', 'sondaggi', 'parlamento', 'governo', 'diplomazia', 'quirinale', 'leggi', 'iniziative', 'referendum', 'risultati', 'territori', 'paese', 'notizie', 'archivio', 'politici', 'profilo', 'impostazioni']);
const PARTS = ['where', 'how', 'use', 'needs', 'costs', 'effects', 'risks', 'mistakes', 'example'];
// ---------- 1. the data ----------
const ids = GUIDE_FUNCTIONS.map(item => item.id);
assert.equal(new Set(ids).size, ids.length, 'Identificativi unici.');
for (const item of GUIDE_FUNCTIONS) {
  assert.ok(item.title && item.icon && PAGES.has(item.page), `${item.id}: titolo, icona e pagina esistente.`);
  for (const part of PARTS) assert.ok(typeof item[part] === 'string' && item[part].length >= 6, `${item.id}: «${part}» scritto.`);
}
for (const needed of ['carriera', 'partito', 'risorse', 'tempo', 'sondaggi', 'candidature', 'voto', 'alleanze', 'assemblee', 'leggi', 'iniziative', 'referendum', 'risultati', 'governo', 'quirinale', 'richieste', 'attivita', 'campagna', 'dimissioni', 'salvataggi', 'territori', 'notizie']) assert.ok(ids.includes(needed), `Il manuale tratta: ${needed}.`);
// depth: where it is, how it is used, what it costs, the risks and the common mistakes, each a real sentence (the first chapters were one line each)
for (const item of GUIDE_FUNCTIONS) {
  for (const [part, min] of [['where', 25], ['use', 70], ['risks', 70], ['mistakes', 60]]) assert.ok(item[part]?.length >= min, `${item.id}: «${part}» approfondito (${item[part]?.length ?? 0} caratteri, minimo ${min}).`);
  assert.ok(PARTS.every(part => item[part].trim().endsWith('.') || item[part].trim().endsWith('»')), `${item.id}: ogni parte è una frase compiuta.`);
}
// the numbers of the manual are the ones of the rules (never invented): each statement below is read from the engines
{
  const text = id => Object.values(GUIDE_FUNCTIONS.find(item => item.id === id)).join(' ');
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const [career, fin, org, party, reward, staff, ops, opsCost, merge] = await Promise.all(['src/data/simulation/career-rules.js', 'src/data/simulation/finance-rules.js', 'src/data/simulation/organization-rules.js', 'src/data/simulation/party-life-rules.js', 'src/data/simulation/reward-rules.js', 'src/data/simulation/staff-rules.js'].map(path => import(new URL(`../${path}`, import.meta.url).href)).concat([import('../src/core/party-ops-engine.js'), import('../src/core/party-ops-engine.js'), import('../src/core/merger-dissolution.js')]));
  const act = id => career.WEEKLY_ACTIVITIES.find(item => item.id === id).cost;
  const must = (id, needle, why) => assert.ok(text(id).includes(needle), `Manuale «${id}»: ${why} («${needle}»).`);
  must('tempo', `${career.WEEKLY_ACTION_POINTS} giorni di lavoro`, 'giorni a settimana');
  must('tempo', `${act('ascolto').ap} giorno e ${act('ascolto').funds} €`, 'giro di ascolto'); must('tempo', `${act('comizio-piazza').ap} giorni e ${act('comizio-piazza').funds} €`, 'comizio'); must('tempo', `${act('tour-regione').ap} giorni, ${act('tour-regione').funds} € e ${act('tour-regione').capital} 1 di capitale`.replace(`${act('tour-regione').capital} 1`, `${act('tour-regione').capital}`), 'tour');
  // the price as the game writes it (days, euros, capital: the parts the activity really has), after the cost review of December 2026
  const priceWords = cost => { const parts = [cost.ap ? `${cost.ap} ${cost.ap === 1 ? 'giorno' : 'giorni'}` : '', cost.funds ? `${cost.funds} €` : '', cost.capital ? `${cost.capital} di capitale` : ''].filter(Boolean); return parts.length > 2 ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}` : parts.join(' e '); };
  must('attivita', `talk show ${priceWords(act('talk'))}`, 'talk show'); must('attivita', `${act('sezione').ap} giorni, ${act('sezione').funds} € e ${act('sezione').capital} di capitale`, 'sezione');
  must('candidature', `${act('preparazione').ap} giorni e ${act('preparazione').funds} €`, 'preparazione'); must('candidature', `${act('squadra').ap} giorni e ${act('squadra').funds} €`, 'squadra'); must('candidature', `${career.ELECTION_SCHEDULE.politiche.windowDays} giorni`, 'finestra');
  must('organizzazione', `${org.SECTION_WEEKLY_COST} € a settimana`, 'costo sezione'); must('organizzazione', `${org.MEMBERSHIP_FEE} € l’anno`, 'quota'); must('organizzazione', `da ${org.MEMBERSHIP.min} a ${org.MEMBERSHIP.max} € l’anno, a passi di ${org.MEMBERSHIP.step}`, 'intervallo quota'); must('organizzazione', `ogni ${org.MEMBERSHIP.cooldownWeeks} settimane`, 'cambio quota'); must('organizzazione', `il ${Math.round(org.ELECTED_CONTRIBUTION * 100)}% della loro indennità`, 'contributo eletti');
  must('finanze', `${Math.round(fin.DEBT_WEEKLY_INTEREST * 100)}% a settimana`, 'interessi'); must('finanze', fmt(fin.DEBT_CRISIS_THRESHOLD), 'soglia di crisi'); for (const deposit of fin.RESERVE.deposits) assert.ok(text('finanze').includes(fmt(deposit)), `Manuale finanze: deposito ${deposit}.`); must('finanze', fmt(fin.RESERVE.cap), 'tetto della riserva'); must('finanze', `${fin.TRANSFERS.cooldownWeeks} settimane`, 'attesa tra le richieste'); must('finanze', fmt(fin.TRANSFERS.floor), 'minimo del partito'); must('finanze', fmt(fin.TRANSFERS.ranks[5].cap), 'tetto del segretario'); must('finanze', fmt(fin.TRANSFERS.ranks[4].cap), 'tetto del quarto grado'); must('finanze', fmt(fin.TRANSFERS.ranks[1].cap), 'tetto del primo grado');
  must('risorse', `${fin.BUDGET_LINES.find(line => line.id === 'personale').levels[1].cost} €`, 'collaboratore'); must('risorse', `${fin.BUDGET_LINES.find(line => line.id === 'personale').levels[2].cost} €`, 'segreteria');
  must('fondazione', `${opsCost.OP_COSTS.found.capital} di capitale politico e ${fmt(opsCost.OP_COSTS.found.funds)} €`, 'costo fondazione'); must('fondazione', `${opsCost.OP_COOLDOWNS.found} settimane`, 'attesa tra fondazioni'); must('fondazione', `${opsCost.OP_COSTS.rename.capital} di capitale (di nuovo dopo ${opsCost.OP_COOLDOWNS.rename} settimane)`, 'cambio nome');
  must('fusioni', `${opsCost.OP_COSTS.merge.capital} di capitale politico (di nuovo dopo ${opsCost.OP_COOLDOWNS.merge} settimane)`, 'costo fusione'); must('fusioni', `sciogliere una fusione costa ${merge.DISSOLVE_COST.capital} di capitale`, 'costo scioglimento');
  must('ricompense', `${reward.DAILY_REWARD.amount} € una volta al giorno dopo ${reward.DAILY_REWARD.minutes} minuti`, 'premio giornaliero'); must('ricompense', `+${reward.PLAY_REWARDS.capital.amount} di capitale ogni ${reward.PLAY_REWARDS.capital.everyMinutes} minuti`, 'capitale a tempo'); must('ricompense', `+${reward.PLAY_REWARDS.preparation.amount} di preparazione elettorale ogni ${reward.PLAY_REWARDS.preparation.everyMinutes} minuti`, 'preparazione a tempo'); must('ricompense', `+${String(reward.AD_REWARD.points).replace('.', ',')} punti`, 'video sondaggi');
  must('avanzamento', `fino a ${staff.STAFF_MAX_MANDATES}`, 'mandati'); must('avanzamento', `da ${staff.STAFF_DURATIONS[0][0]} a ${staff.STAFF_DURATIONS.at(-1)[0]} settimane`, 'durata dei mandati');
  must('leggi', `${career.AMENDMENT_CAPITAL_COST} di capitale`, 'emendamento');
}
assert.ok(GUIDE_SCENARIOS.length >= 6, 'Almeno sei scenari guidati.');
for (const needed of ['fondare', 'sindaco', 'parlamento', 'coalizione', 'ministro', 'premier']) assert.ok(GUIDE_SCENARIOS.some(item => item.id === needed), `Scenario: ${needed}.`);
for (const scenario of GUIDE_SCENARIOS) { assert.ok(scenario.title && scenario.goal && scenario.steps.length >= 4, `${scenario.id}: obiettivo e passi.`); for (const [text, page] of scenario.steps) assert.ok(text.length > 10 && PAGES.has(page), `${scenario.id}: «${text}» porta a una pagina esistente.`); }
// the numbers the manual states are the ones of the engines
const { INITIATIVE_KINDS, SETUP_COST } = await import('../src/core/initiative-engine.js');
const { REQUEST_RULES, ACTIONS } = await import('../src/core/citizen-requests-engine.js');
const { OP_COSTS } = await import('../src/core/party-ops-engine.js');
const { WEEKLY_ACTION_POINTS } = await import('../src/data/simulation/career-rules.js');
const { REFUSAL_DAYS } = await import('../src/core/alliance-rules.js');
const text = id => PARTS.map(part => GUIDE_FUNCTIONS.find(item => item.id === id)[part]).join(' ');
assert.ok(text('iniziative').includes('50.000') && INITIATIVE_KINDS.popolare.required === 50000 && text('iniziative').includes('500.000') && INITIATIVE_KINDS.referendum.required === 500000, 'Soglie delle firme.');
assert.ok(text('iniziative').includes(String(SETUP_COST.popolare)) && text('iniziative').includes('4.000') && SETUP_COST.referendum === 4000, 'Costi di apertura delle iniziative.');
assert.ok(text('richieste').includes(`${REQUEST_RULES.lifeWeeks} settimane`) && text('richieste').includes('tre richieste') && REQUEST_RULES.maxOpen === 3, 'Durata e numero delle richieste.');
assert.ok(text('richieste').includes('1.500') && ACTIONS.diretto.cost.funds === 1500 && ACTIONS.diretto.cost.capital === 2 && ACTIONS.mozione.cost.capital === 1, 'Costi delle risposte alle richieste.');
assert.ok(text('risorse').includes('6 di capitale') && OP_COSTS.found.capital === 6 && OP_COSTS.found.funds === 1500, 'Costo del partito.');
assert.ok(text('tempo').includes(`${WEEKLY_ACTION_POINTS} giorni`) && WEEKLY_ACTION_POINTS === 6, 'Giorni a settimana.');
assert.ok(text('alleanze').includes(`${REFUSAL_DAYS} giorni`) && REFUSAL_DAYS === 7, 'Giorni del rifiuto.');

// ---------- 2. the phrase-book ----------
const pairs = (await import('../src/data/release-pairs.js')).ALL_PAIRS;
const round = (await import('../src/data/i18n/en-ui-round.js')).PHRASES;   // the phrase book of the round of 3/12/2026 (powers, commitments, the two pages of Territori)
const guideBook = (await import('../src/data/i18n/en-ui-guide.js')).PHRASES;   // the 14 chapters and the entries added with them (Fase 2.9)
const known = new Set([...(Array.isArray(pairs) ? pairs : []), ...round, ...guideBook].map(pair => pair[0]));
// the translator looks a phrase up with its numbers abstracted to «#» (src/core/i18n.js): a pair written with «#» covers every number
const abstracted = text => String(text).replace(/\d+(?:[.,]\d+)*/g, '#');
if (known.size) for (const item of GUIDE_FUNCTIONS) for (const part of [...PARTS, 'title']) assert.ok(known.has(item[part]) || known.has(abstracted(item[part])), `${item.id}/${part}: frase inglese presente.`);

// ---------- 2b. the 14 chapters (Fase 2.9) ----------
{
  const { GUIDE_CHAPTERS } = await import('../src/data/guide-manual.js');
  assert.equal(GUIDE_CHAPTERS.length, 14, 'Quattordici capitoli.');
  const placed = GUIDE_CHAPTERS.flatMap(chapter => chapter.topics);
  assert.equal(new Set(placed).size, placed.length, 'Ogni funzione in un solo capitolo.');
  assert.deepEqual([...placed].sort(), [...ids].sort(), 'Ogni funzione del manuale appartiene a un capitolo, nessun capitolo cita funzioni inesistenti.');
  for (const chapter of GUIDE_CHAPTERS) { assert.ok(chapter.topics.length >= 1, `${chapter.id}: almeno un argomento.`); assert.ok(known.has(chapter.title), `${chapter.id}: titolo inglese presente.`); }
  for (const needed of ['primarie', 'congressi', 'trattative', 'cruscotti', 'diplomazia', 'modalita-alternative', 'multiplayer', 'negozio']) assert.ok(ids.includes(needed), `Argomento del manuale: ${needed}.`);
  const { PRIMARIES_RULES } = await import('../src/core/primaries-engine.js');
  const prim = PARTS.map(part => GUIDE_FUNCTIONS.find(item => item.id === 'primarie')[part]).join(' ');
  for (const [key, action] of Object.entries(PRIMARIES_RULES.actions)) { const c = action.cost; const words = c.funds ? `${c.funds} €` : `${c.politicalCapital} di capitale`; assert.ok(prim.includes(words), `Primarie: costo di «${key}» uguale alle regole (${words}).`); }
  const { NEGOTIATION_RULES } = await import('../src/core/negotiation-engine.js');
  const neg = PARTS.map(part => GUIDE_FUNCTIONS.find(item => item.id === 'trattative')[part]).join(' ');
  assert.ok(neg.includes(`accetta da ${Math.round(NEGOTIATION_RULES.acceptAt * 100)}`) && neg.includes(`controproposta da ${Math.round(NEGOTIATION_RULES.counterAt * 100)}`) && neg.includes(`entro ${NEGOTIATION_RULES.counterDays} giorni`), 'Trattative: soglie e scadenze uguali alle regole.');
  const { CONGRESS_PHASES } = await import('../src/data/simulation/party-life-rules.js');
  const cong = GUIDE_FUNCTIONS.find(item => item.id === 'congressi').how;
  assert.ok(CONGRESS_PHASES.length === 7 && CONGRESS_PHASES.filter(phase => phase.weeks).every(phase => cong.includes(`(${phase.weeks}`) || cong.includes(`${phase.weeks} settimane`)), 'Congressi: sette fasi con le durate delle regole.');
  const menuSrc = readFileSync(new URL('../src/ui/menu.js', import.meta.url), 'utf8');
  const manualSrc = readFileSync(new URL('../src/data/guide-manual.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/ui/guide-view.js', import.meta.url), 'utf8');
  assert.ok(/renderChapters/.test(manualSrc) && /renderGuideView/.test(menuSrc) && /data-guide-chapters/.test(manualSrc) && /data-guide-chapter="/.test(manualSrc), 'La guida disegna l’indice dei capitoli e le sezioni (con il manuale, caricato su richiesta).');
  const tutorial = await import('../src/ui/tutorial.js');
  assert.equal(tutorial.TUTORIAL_STEPS.length, 22, 'Il tutorial è di 22 passi (ZIP49: percorso completo).');
}

// ---------- 3. the page ----------
if (!chromeAvailable) { console.log('Guida verificata (dati, numeri e frasi); parte nel browser saltata: Chrome non trovato.'); process.exit(0); }
const shotDir = process.env.QA_SHOT_DIR; if (shotDir) mkdirSync(shotDir, { recursive: true });
await withBrowser(async browser => {
  const { evaluate, waitFor: wait, pause, viewport, errors } = browser;
  const shot = async name => { if (shotDir) await browser.screenshot(`${shotDir}/${name}.png`); };
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const click = async selector => { await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click(), true`); await pause(400); };
  const search = async value => { await evaluate(`(() => { const box = document.querySelector('[data-guide-search]'); box.value = ${JSON.stringify(value)}; box.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); await pause(150); };
  const shown = () => evaluate(`[...document.querySelectorAll('[data-guide-card]')].filter(el => !el.hidden).map(el => el.dataset.guideTopic ?? el.id)`);
  await createCareerInPage(browser, { weeks: 2 });
  await openCareer(browser);
  await click('[data-action=menu]'); await click('[data-menu=guida]');
  await wait(() => has('[data-guide-search]'), 8000);
  await wait(() => evaluate(`document.querySelectorAll('[data-guide-card]').length >= ${21 + GUIDE_FUNCTIONS.length + GUIDE_SCENARIOS.length}`), 12000).catch(() => null);   // the functions and the scenarios arrive with their own module
  const total = await evaluate(`document.querySelectorAll('[data-guide-card]').length`);
  assert.ok(total >= 21 + GUIDE_FUNCTIONS.length + GUIDE_SCENARIOS.length, `Tutte le sezioni sono nella guida (${total}).`);
  assert.equal(await evaluate(`document.querySelectorAll('[data-guide-kind="funzione"]').length`), GUIDE_FUNCTIONS.length, 'Una scheda per ogni funzione.');
  assert.equal(await evaluate(`document.querySelectorAll('[data-guide-kind="scenario"]').length`), GUIDE_SCENARIOS.length, 'Una scheda per ogni scenario.');
  // the 14 chapters in the page: index, sections, every function card inside one chapter; a search hides the chapters with nothing found
  assert.equal(await evaluate(`document.querySelectorAll('[data-guide-chapter]').length`), 14, 'Quattordici capitoli nella pagina.');
  assert.equal(await evaluate(`document.querySelectorAll('[data-guide-chapter-link]').length`), 14, 'Indice dei capitoli.');
  assert.equal(await evaluate(`document.querySelectorAll('[data-guide-chapter] [data-guide-kind="funzione"]').length`), GUIDE_FUNCTIONS.length, 'Ogni funzione dentro il suo capitolo.');
  await search('controproposta');
  assert.ok(await evaluate(`(() => { const visible = [...document.querySelectorAll('[data-guide-chapter]')].filter(el => !el.hidden).map(el => el.dataset.guideChapter); return visible.includes('alleanze') && visible.length < 14; })()`), 'La ricerca mostra solo i capitoli con risultati.');
  await search('');
  assert.equal(await evaluate(`[...document.querySelectorAll('[data-guide-chapter]')].filter(el => !el.hidden).length`), 14, 'Svuotata la ricerca, tornano tutti i capitoli.');
  for (const label of ['Come funziona', 'Come si usa', 'Requisiti', 'Costi', 'Conseguenze', 'Esempio']) assert.ok(await evaluate(`[...document.querySelectorAll('.guide-parts dt')].some(el => el.textContent === ${JSON.stringify(label)})`), `Ogni scheda ha «${label}».`);
  // search: by words and by keywords
  await search('dimissioni'); assert.ok((await shown()).includes('dimissioni'), 'La ricerca trova le dimissioni.');
  await search('firme'); assert.ok((await shown()).includes('iniziative'), 'La ricerca trova le iniziative per «firme».');
  await search('semestre bianco'); assert.ok((await shown()).includes('quirinale'), 'La ricerca legge anche il testo delle schede.');
  await search('veto'); assert.ok((await shown()).includes('alleanze'), 'La ricerca trova per parola chiave (veto).');
  await search('zzzxxx'); assert.equal((await shown()).length, 0); assert.ok(await evaluate(`!document.querySelector('[data-guide-empty]').hidden`), 'Nessun risultato: messaggio.');
  await search('');
  // a link leaves the guide for the page
  await evaluate(`document.querySelector('[data-guide-topic="iniziative"] [data-nav]').scrollIntoView({ block: 'center' }); true`);
  await shot('guida-funzione-desktop');
  await click('[data-guide-topic="iniziative"] [data-nav]');
  await wait(() => evaluate(`!document.querySelector('[data-guide-search]')`), 8000);
  assert.ok(await evaluate(`location.hash === '#iniziative' || /Iniziative/.test(document.querySelector('h1, .page-title, .page-head')?.textContent ?? '')`), 'Il collegamento apre la pagina delle iniziative.');
  // every «Vai» of every scenario and every «Apri la pagina» of every function really goes to its page and leaves the guide
  {
    if (!(await has('[data-guide-search]'))) { await click('[data-action=menu]'); await click('[data-menu=guida]'); await wait(() => has('[data-guide-search]'), 8000); }
    const links = await evaluate(`[...document.querySelectorAll('.guide-card [data-nav]')].map(el => el.dataset.nav)`);
    assert.equal(links.length, GUIDE_SCENARIOS.reduce((n, item) => n + item.steps.length, 0) + GUIDE_FUNCTIONS.length, 'Un collegamento per ogni passo e per ogni funzione.');
    // the guide is open again after each jump
    for (let index = 0; index < links.length; index++) {
      if (!(await has('[data-guide-search]'))) { await click('[data-action=menu]'); await click('[data-menu=guida]'); await wait(() => has('[data-guide-search]'), 8000); }
      await evaluate(`document.querySelectorAll('.guide-card [data-nav]')[${index}].click(); true`); await pause(350);
      const here = await evaluate(`({ hash: location.hash, guide: Boolean(document.querySelector('[data-guide-search]')) })`);
      assert.ok(!here.guide, `Il collegamento ${index + 1} (${links[index]}) chiude la guida.`);
      assert.ok(here.hash === `#${links[index]}` || here.hash.startsWith(`#${links[index]}`), `Il collegamento ${index + 1} apre #${links[index]} (trovato ${here.hash}).`);
    }
    if (!(await has('[data-guide-search]'))) { await click('[data-action=menu]'); await click('[data-menu=guida]'); await wait(() => has('[data-guide-search]'), 8000); }
  }
  // the buttons are one pill with an arrow, thumb-sized
  assert.ok(await evaluate(`[...document.querySelectorAll('.guide-card .go-button')].every(el => el.querySelector('.go-arrow') && el.getBoundingClientRect().height >= 36)`), 'I pulsanti «Vai» hanno la freccia e si toccano bene.');
  // phone and tablet
  for (const [name, w, h, mobile] of [['smartphone', 390, 800, true], ['tablet', 820, 1100, true]]) {
    await viewport(w, h, mobile); await pause(300);
    if (!(await has('[data-guide-search]'))) { await click('[data-action=menu]'); await click('[data-menu=guida]'); }
    await wait(() => has('[data-guide-search]'), 8000);
    const over = await evaluate(`Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, document.querySelector('[data-guide-search]').closest('.menu-popup, .menu-side, body').scrollWidth - document.querySelector('[data-guide-search]').closest('.menu-popup, .menu-side, body').clientWidth)`);
    assert.ok(over <= 1, `${name}: nessuno scroll orizzontale (${over}).`);
    await evaluate(`document.querySelector('[data-guide-scenario], [data-guide-kind="scenario"]').scrollIntoView({ block: 'start' }); true`); await pause(200);
    await shot(`guida-scenari-${name}`);
    const small = await evaluate(`[...document.querySelectorAll('[data-guide-kind="funzione"] [data-nav], [data-guide-kind="scenario"] [data-nav]')].filter(el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.height < 28; }).length`);
    assert.equal(small, 0, `${name}: i collegamenti si toccano bene.`);
    await click('[data-menu-close]');
  }
  assert.deepEqual(errors.filter(item => !/favicon|ERR_|Failed to load resource/.test(String(item))), [], 'Nessun errore in console.');
});
console.log('Guida verificata: 20 funzioni e 6 scenari con collegamenti alle pagine, numeri uguali a quelli dei motori, ricerca per testo e parole chiave, link che chiudono il menu, smartphone e tablet senza scroll orizzontale.');
