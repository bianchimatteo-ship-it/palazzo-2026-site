// The one matrix Mode → Form → Role → Powers → Institutions → Organisations → Pages (core/mode-matrix.js) and the organisations of a regime (core/regime-people.js).
// Engine: the matrix is consistent with the forms and the roles; the organisations are deterministic per career, follow the form, and obey the powers of the role.
// Browser (Chrome, 1280): a dictatorship shows organisations, not parties, elections, polls or Parliament; a page that does not exist says so and points to its replacement; the classic career is untouched.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const module = path => import(new URL(`../${path}${build ? `?v=${build}` : ''}`, import.meta.url).href);
const G = await module('src/core/game-modes.js');
const M = await module('src/core/mode-matrix.js');
const R = await module('src/core/regime-people.js');
const lines = [];

// ---------- 1. the matrix ----------
const all = M.allMatrices();
assert.equal(all.length, Object.keys(G.SCENARIOS).length, 'Una riga per ogni scenario.');
for (const row of all) {
  assert.ok(row.roles.length >= 3, `${row.scenario}: almeno tre ruoli.`);
  for (const role of row.roles) assert.ok(role.caps.length, `${row.scenario}/${role.id}: ogni ruolo ha poteri.`);
  const inst = G.FORM_INSTITUTIONS[row.form];
  for (const page of row.pagesMissing) assert.ok(!M.pageAvailability(row.form, page).ok && M.pageAvailability(row.form, page).instead, `${row.scenario}/${page}: dice dove andare.`);
  for (const [page, need] of Object.entries(M.PAGE_REQUIRES)) assert.equal(row.pagesKept.includes(page), Boolean(inst[need]), `${row.scenario}/${page}: la pagina c’è solo se c’è l’istituzione (${need}).`);
  // no free parties, no roster of a party: the people are the organisations of the regime; free parties plus a form that adds organisations: both
  assert.equal(row.people, !inst.parties && row.organisations.length ? 'regime' : inst.parties && row.organisations.length ? 'both' : 'party', `${row.scenario}: chi sono le persone.`);
  if (!inst.parties) assert.ok(row.organisations.length >= 3, `${row.scenario}: senza partiti liberi ci sono almeno tre organizzazioni vere.`);
}
assert.equal(M.peopleMode(null), 'party'); assert.equal(M.peopleMode('repubblica'), 'party'); assert.equal(M.pageAvailability('repubblica', 'partito').ok, true); assert.equal(M.pageAvailability(null, 'elezioni').ok, true);
assert.equal(M.peopleMode('dittatura'), 'regime'); assert.equal(M.peopleMode('monarchia-costituzionale'), 'both'); assert.equal(M.peopleMode('giunta-militare'), 'regime');
assert.equal(M.pageAvailability('regime-autoritario', 'elezioni').ok, true, 'Il regime autoritario tiene elezioni controllate.');
assert.equal(M.pageAvailability('dittatura', 'elezioni').ok, false);
lines.push(`matrice di ${all.length} scenari coerente con forme, ruoli e istituzioni`);

// ---------- 2. the organisations ----------
const regime = { form: 'dittatura', meters: { loyalty: 60, stability: 60, resentment: 10, repression: 30, opposition: 20 }, week: 1 };
const a = R.ensureOrgs(regime, { seed: 'carriera-1' }), b = R.ensureOrgs(regime, { seed: 'carriera-1' }), c = R.ensureOrgs(regime, { seed: 'carriera-2' });
assert.deepEqual(a.orgs.list.map(org => org.members.map(m => m.name)), b.orgs.list.map(org => org.members.map(m => m.name)), 'Stessa carriera, stessa corte.');
assert.notDeepEqual(a.orgs.list.map(org => org.members.map(m => m.name)), c.orgs.list.map(org => org.members.map(m => m.name)), 'Un’altra carriera ha altre persone.');
assert.deepEqual(a.orgs.list.map(org => org.id), ['apparato', 'sicurezza', 'fedelissimi', 'clandestina']);
for (const org of a.orgs.list) for (const member of org.members) assert.ok(member.name && member.title && member.ambition && Number.isFinite(member.bond) && Number.isFinite(member.grievance) && Number.isFinite(member.influence), 'Ogni persona ha identità, ambizione, legame, rancore e influenza.');
// powers by role
const head = ['regime-head'], opp = ['regime-opposition'], heir = ['regime-heir', 'regime-court'];
const viewHead = R.orgsView(a, { caps: head, capital: 9 }), viewOpp = R.orgsView(a, { caps: opp, capital: 9 });
const ids = view => new Set(view.orgs[0].members[0].actions.map(action => action.id));
assert.ok(ids(viewHead).has('promuovi') && ids(viewHead).has('allontana') && ids(viewHead).has('sorveglia'), 'Il vertice promuove, allontana e fa sorvegliare.');
assert.deepEqual([...ids(viewOpp)].sort(), ['ascolta', 'recluta'], 'L’oppositore può solo ascoltare e reclutare.');
assert.ok(ids(R.orgsView(a, { caps: heir, capital: 9 })).has('recluta') && !ids(R.orgsView(a, { caps: heir, capital: 9 })).has('allontana'), 'L’erede recluta ma non allontana.');
assert.throws(() => R.actOnMember(a, a.orgs.list[0].members[0].id, 'allontana', { week: 5, capital: 9, caps: opp }), /ruolo/, 'L’oppositore non può allontanare.');
const acted = R.actOnMember(a, a.orgs.list[0].members[0].id, 'promuovi', { week: 5, capital: 9, caps: head });
assert.equal(acted.cost, 2); assert.ok(acted.person.bond > a.orgs.list[0].members[0].bond && acted.person.memory.length === 1, 'Promuovere cambia il legame e resta nella memoria.');
assert.throws(() => R.actOnMember(acted.regime, a.orgs.list[0].members[0].id, 'promuovi', { week: 6, capital: 9, caps: head }), /tra \d+ settimane/, 'C’è una pausa tra due azioni.');
assert.throws(() => R.actOnMember(a, a.orgs.list[0].members[0].id, 'ricompensa', { week: 5, capital: 0, caps: head }), /Capitale/, 'Serve capitale politico.');
// the weeks: people rise, plot, leave and are replaced; the size stays
let reg = a;
for (let week = 2; week < 400; week++) reg = R.advanceOrgs(reg, { week, rand: (() => { let n = week * 7919; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; })() }).regime;
assert.ok(reg.orgs.list.every(org => org.members.filter(m => m.status === 'attivo').length === 4), 'Dopo 400 settimane ogni organizzazione ha ancora le sue quattro persone.');
assert.ok(reg.orgs.list.some(org => org.members.some(m => m.status === 'ritirato')), 'Chi invecchia lascia la scena.');
assert.ok(Object.values(reg.meters).every(value => value >= 0 && value <= 100), 'Gli indicatori restano tra 0 e 100.');
lines.push('organizzazioni deterministiche, poteri per ruolo, memoria, pausa, 400 settimane senza perdere persone');

// ---------- 3. the form changes: the organisations follow, the people stay in the memory ----------
const monarchy = R.ensureOrgs({ form: 'monarchia-assoluta', meters: regime.meters, week: 1 }, { seed: 'k' });
assert.deepEqual(monarchy.orgs.list.map(org => org.id), ['dinastia', 'corte', 'nobilta', 'guardia']);
const conceded = R.ensureOrgs({ ...monarchy, form: 'monarchia-costituzionale' }, { week: 30 });
assert.deepEqual(R.orgsView(conceded, { caps: [] }).orgs.map(org => org.id), ['consiglio-corona', 'dinastia'], 'Con la Costituzione restano la dinastia e il Consiglio della Corona, con competenze definite.');
assert.deepEqual(conceded.orgs.list.filter(org => org.status === 'sciolta').map(org => org.id).sort(), ['corte', 'guardia', 'nobilta'], 'Gli organismi della forma precedente sono sciolti, non cancellati.');
assert.deepEqual(conceded.orgs.list.find(org => org.id === 'dinastia').members.map(item => item.name), monarchy.orgs.list.find(org => org.id === 'dinastia').members.map(item => item.name), 'La dinastia continua con le stesse persone sotto la nuova forma.');
assert.equal(R.ensureOrgs({ form: 'repubblica', meters: {} }, { seed: 'k' }).orgs.list.length, 0, 'Una repubblica non ha organizzazioni di regime.');
const back = R.ensureOrgs({ ...conceded, form: 'monarchia-assoluta' }, { week: 60 });
assert.equal(R.orgsView(back, { caps: [] }).orgs.length, 4, 'Se la forma torna indietro le organizzazioni tornano (nuove, senza duplicati).');
lines.push('transizione tra forme: organismi sciolti, nuovi creati, nessun duplicato');

// ---------- 3b. tutorial and guide follow the mode and the role ----------
const T = await module('src/ui/tutorial.js');
const regimeState = form => ({ career: { modeFamily: 'alternativa' }, regime: { form, ended: false } });
const ditt = T.tutorialStepsOf(regimeState('dittatura')).map(step => step.id), classic = T.tutorialStepsOf({ career: { modeFamily: 'classica' } }).map(step => step.id);
assert.equal(ditt.length, classic.length, 'Stesso numero di passi (i progressi salvati restano validi).');
assert.ok(ditt.includes('organizzazioni') && ditt.includes('poteri-ruolo') && ditt.includes('vertice') && !ditt.includes('partito') && !ditt.includes('sondaggi'), 'Dittatura: niente passi su partito e sondaggi, ci sono organizzazioni, poteri del ruolo e vertice.');
assert.ok(T.tutorialStepsOf(regimeState('monarchia-costituzionale')).some(step => step.id === 'partito'), 'Monarchia costituzionale: i partiti ci sono, il passo resta.');
for (const id of ditt) assert.ok(T.tutorialTaskFor(id) || !T.TUTORIAL_TASKS[id], `Passo ${id}: ha la sua pratica.`);
const guide = M.modeGuideOf('dittatura', 'vertice');
assert.ok(guide && guide.powers.length && guide.lacks.includes('partiti liberi') && guide.organisations.length === 4 && guide.win && guide.lose, 'La guida della dittatura dice poteri, istituzioni mancanti, organizzazioni, vittoria e sconfitta.');
assert.ok(M.modeGuideOf('monarchia-assoluta', 'sovrano').has.length === 0 || !M.modeGuideOf('monarchia-assoluta', 'sovrano').has.includes('Parlamento'), 'Monarchia assoluta: nessun Parlamento nella guida.');
assert.equal(M.modeGuideOf('repubblica', 'x'), null);
lines.push('tutorial e guida adattati a forma e ruolo');

// ---------- 4. the screens ----------
if (!chromeAvailable) { console.log(`Matrice di modalità verificata (senza Chrome): ${lines.join('; ')}.`); process.exit(0); }
const NAV = `[...document.querySelectorAll('.main-nav .nav-item')].map(item => item.getAttribute('aria-label')).join('|')`;
await withBrowser(async browser => {
  const { evaluate, viewport, waitFor, errors } = browser;
  const go = async page => { await evaluate(`(async () => { location.hash = '#${page}'; await new Promise(resolve => setTimeout(resolve, 1400)); })()`); };
  const text = () => evaluate(`document.querySelector('.page-wrap')?.innerText ?? ''`);
  await createCareerInPage(browser, { level: 'deputato', weeks: 3, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'vertice', partyMode: 'independent', partyId: '' } });
  await openCareer(browser); await viewport(1280, 900, false);
  const nav = await evaluate(NAV);
  assert.ok(!/Partito|Elezioni|Sondaggi/.test(nav) && /Organizzazioni/.test(nav), `Dittatura: il menu non ha Partito, Elezioni, Sondaggi ma ha Organizzazioni (${nav}).`);
  await go('persone'); let page = await text();
  assert.ok(/Apparato e fedelissimi/.test(page) && /L’apparato politico/.test(page) && /L’opposizione clandestina/.test(page) && !/Componi le liste|LISTE ELETTORALI/.test(page), 'Persone: le organizzazioni del regime, non le liste di un partito.');
  assert.ok(await evaluate(`document.querySelectorAll('[data-regime-org-act]').length > 8`), 'Ci sono azioni sulle persone.');
  await evaluate(`document.querySelector('[data-regime-org-act$="|ricompensa"]:not([disabled])')?.click(); true`); await new Promise(resolve => setTimeout(resolve, 600));
  assert.ok(await evaluate(`/Lo hai ricompensato|Ricorda|ricompensat/i.test(document.body.innerText)`), 'Un’azione sulla persona dà esito e memoria.');
  for (const hidden of ['partito', 'elezioni', 'sondaggi', 'leggi', 'referendum']) {
    await go(hidden); page = await text();
    assert.ok(/non esiste sotto questo ordinamento/.test(page) && await evaluate(`Boolean(document.querySelector('[data-page-unavailable="${hidden}"] [data-nav]'))`), `${hidden}: dice che non esiste e dove andare.`);
  }
  for (const real of ['quirinale', 'governo', 'parlamento']) { await go(real); page = await text(); assert.ok(!/Presidente della Repubblica|Camera dei deputati|elezione del Presidente|Legge di bilancio/.test(page), `${real}: nessuna istituzione repubblicana sotto la dittatura.`); }
  await go('finanze'); assert.ok(/Risorse e tesoreria/.test(await text()), 'Finanze: la tesoreria, non quella di un partito.');
  await go('diplomazia'); page = await text();
  assert.ok(/Sei il vertice del regime/.test(page) && /Cosa puoi fare|COSA PUOI FARE/.test(page) && !/Non hai alcun potere/.test(page), 'Diplomazia: il vertice del regime conduce la politica estera.');
  await viewport(390, 844, true); await new Promise(resolve => setTimeout(resolve, 500));
  assert.ok(await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`), 'Telefono: nessuno scorrimento orizzontale.');
  assert.ok(await evaluate(`[...document.querySelectorAll('.mobile-tabbar .mobile-tab')].every(tab => tab.textContent.trim())`) && !/Sondaggi|Elezioni/.test(await evaluate(`document.querySelector('.mobile-tabbar')?.innerText ?? ''`)), 'Telefono: la barra rapida non ha schede che non esistono.');
  assert.deepEqual(errors.slice(0, 3), [], 'Nessun errore di pagina.');
  lines.push('dittatura in Chrome: menu, organizzazioni con azioni, pagine inesistenti spiegate, istituzioni di regime, telefono');
}, { language: 'it' });
await withBrowser(async browser => {
  const { evaluate, viewport } = browser;
  await createCareerInPage(browser, { level: 'deputato', weeks: 3, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'oppositore', partyMode: 'independent', partyId: '' } });
  await openCareer(browser); await viewport(1280, 900, false);
  await evaluate(`(async () => { location.hash = '#diplomazia'; await new Promise(resolve => setTimeout(resolve, 1400)); })()`);
  const opp = await evaluate(`document.querySelector('.page-wrap')?.innerText ?? ''`);
  assert.ok(/Non hai alcun potere in politica estera/.test(opp) && !/Apri un negoziato/.test(opp), 'Diplomazia: l’oppositore osserva soltanto.');
  lines.push('diplomazia per ruolo: vertice conduce, oppositore osserva');
}, { language: 'it' });
await withBrowser(async browser => {
  const { evaluate, viewport } = browser;
  await createCareerInPage(browser, { level: 'deputato', weeks: 3 });
  await openCareer(browser); await viewport(1280, 900, false);
  const nav = await evaluate(`[...document.querySelectorAll('.main-nav .nav-item')].map(item => item.getAttribute('aria-label')).join('|')`);
  assert.ok(/Partito/.test(nav) && /Elezioni/.test(nav) && /Sondaggi/.test(nav) && !/Organizzazioni/.test(nav), `Carriera classica intatta (${nav}).`);
  await evaluate(`(async () => { location.hash = '#persone'; await new Promise(resolve => setTimeout(resolve, 1400)); })()`);
  assert.ok(await evaluate(`/Le persone attorno a te/.test(document.body.innerText) && /Liste elettorali/.test(document.body.innerText) && !document.querySelector('[data-regime-org]')`), 'La carriera classica ha ancora le persone e le liste del partito.');
  lines.push('carriera classica intatta');
}, { language: 'it' });
console.log(`Matrice di modalità verificata: ${lines.join('; ')}.`);
