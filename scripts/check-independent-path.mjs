// The road without a party, from the first week to the result: a career that starts with no card, prepares a candidacy (alone, with a movement, with a civic list), files it, runs the campaign, gets the
// result, is saved and read again. No party is ever created along the way. Without arguments: the engine. With --browser: the same road with the real buttons (writes no picture unless --shots DIR).
import assert from 'node:assert/strict';
const args = process.argv.slice(2);

const ROUTES = [['sandbox', 'comunale', 'indipendente', 'politiche', 'uninominale'], ['realistica', 'comunale', 'movimento', 'politiche', 'deputato'], ['sandbox', 'regionale', 'lista-civica', 'regionale', 'consigliere'],
  ['sandbox', 'comunale', 'indipendente', 'politiche', 'uninominale', 92], ['realistica', 'comunale', 'movimento', 'politiche', 'deputato', 88]];
if (!args.length) {   // the roads do not depend on each other: one process each, at the same time
  const { spawn } = await import('node:child_process'); const { fileURLToPath } = await import('node:url');
  // How often it can be won. One vote proves nothing: the same road is run on ten careers of well-known people and ten of unknown ones, and what counts is the difference (the engine decides each vote; nobody is made to win).
  const people = async fame => Promise.all(Array.from({ length: 10 }, (_, k) => new Promise(done => { let out = ''; const run = spawn(process.execPath, [fileURLToPath(import.meta.url), '--route', '0', '--fame', String(fame), '--seed', String(k)], { stdio: ['ignore', 'pipe', 'inherit'] }); run.stdout.on('data', data => { out += data; }); run.on('exit', code => done(code ? null : JSON.parse(out.match(/ESITO (.*)/)[1]))); })));
  const codes = await Promise.all(ROUTES.map((_, i) => new Promise(done => spawn(process.execPath, [fileURLToPath(import.meta.url), '--route', String(i)], { stdio: 'inherit' }).on('exit', done))));
  const known = await people(92), unknown = await people(15), won = list => list.filter(item => item?.won).length, mean = list => list.reduce((sum, item) => sum + item.share, 0) / list.length;
  assert.ok([...known, ...unknown].every(Boolean), 'Ogni voto arriva al risultato.');
  assert.ok(won(known) >= 1, `Una persona molto nota può farcela da sola (${won(known)} su ${known.length}).`); assert.ok(won(known) < known.length, `Ma non è una vittoria automatica (${won(known)} su ${known.length}).`);
  assert.ok(won(unknown) < won(known) && mean(known) > mean(unknown) + 5, `La notorietà conta: media ${mean(known).toFixed(1)}% contro ${mean(unknown).toFixed(1)}%.`);
  console.log(`Da soli nel collegio, dieci carriere ciascuno: molto noti ${won(known)} eletti (media ${mean(known).toFixed(1)}%), sconosciuti ${won(unknown)} (media ${mean(unknown).toFixed(1)}%).`);
  process.exit(codes.some(Boolean) ? 1 : 0);
}
if (!args.includes('--browser')) {
  const { startCareer } = await import('./lib/long-run.mjs');
  const { readFile } = await import('node:fs/promises');
  const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
  const { independentPath } = await import(new URL(`../src/core/independent-path.js?v=${build}`, import.meta.url).href);
  const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : null), only = option('--seed');
  for (const [gameMode, level, route, type, role, given] of [ROUTES[Number(option('--route'))]]) {
    const fame = Number(option('--fame')) || given;
    const { store, db } = await startCareer({ seed: `senza-partito-${gameMode}-${route}${only ? `-${only}` : ''}`, level, draft: { gameMode, modeFamily: 'classica', partyMode: 'independent', partyId: '', currentId: '', startingRole: null } });
    const st = () => store.getState(), alone = where => { assert.equal(st().game.party, null, `${where}: nessun partito.`); assert.equal(st().dataset.parties.length, parties, `${where}: nessun partito creato.`); };
    const parties = st().dataset.parties.length;
    let path = independentPath(st());
    assert.ok(path && !path.work && path.roads.length === 3, 'All’inizio tre strade, nessuna scelta.');
    assert.deepEqual(path.goals.map(goal => goal.done), [false, false, false, false], 'Gli obiettivi facoltativi partono da zero.');
    store.openCandidacyRoute(route, type);
    assert.equal(st().game.candidacyPrep.electionId, st().game.elections.find(item => item.type === type && item.status === 'upcoming').id, 'La preparazione è per un voto preciso.');
    assert.throws(() => store.candidacyPrepAction('liste'), /non si possono presentare/, 'Senza requisiti le liste non si presentano.');
    let weeks = 0, spentTime = false;
    while (!st().game.candidacyPrep.filed && weeks < 12) {
      const prep = st().game.candidacyPrep, text = store.candidacyRoutes(type).missing.join(' ');
      const action = !prep.committee ? 'comitato' : /volontari/.test(text) ? 'volontari' : /firme/.test(text) ? 'firme' : /raccolti/.test(text) ? (prep.supporters < 30 ? 'sostenitori' : 'fondi') : 'liste';
      const before = st().game.week.ap;
      try { store.candidacyPrepAction(action); assert.ok(st().game.week.ap < before, 'Ogni passo costa tempo.'); spentTime = true; } catch (error) { assert.match(error.message, /giorn|tempo|Servono/i, error.message); store.advanceTurn(1, { delegate: true }); weeks++; }
    }
    assert.ok(spentTime && st().game.candidacyPrep.filed && weeks <= 8, `${route}: candidatura pronta entro otto settimane (${weeks}).`); alone('Preparazione');
    path = independentPath(st()); assert.equal(path.work.progress, 100); assert.ok(path.goals[0].done && path.goals[2].done, 'Comitato e candidatura segnati.');
    const vote = () => st().game.elections.find(item => item.id === st().game.candidacyPrep?.electionId);
    assert.throws(() => store.startCampaign({ electionType: type, role, objective: 'build', strictRoute: true }, db.parties), /.+/, 'Prima della finestra la campagna non parte.');
    for (let i = 0; i < 260 && vote()?.status === 'upcoming'; i++) store.advance(7);
    assert.equal(vote()?.status, 'open', `${route}: la preparazione arriva fino alla finestra.`); alone('Attesa del voto');
    if (fame) for (const stat of st().dataset.statistics) if (stat.subjectId === st().career.playerId && ['popularity', 'notoriety', 'reputation'].includes(stat.metric)) stat.value = fame;   // a very well-known person: the same road can be won
    const raised = st().game.candidacyPrep.raised;
    const campaign = store.startCampaign({ electionType: type, role, objective: 'build', strictRoute: true }, db.parties, { politicians: db.politicians, groups: db.parliamentaryGroups });
    assert.equal(campaign.candidacyRoute.route, route); assert.equal(st().game.candidacyPrep, null, 'La preparazione è diventata campagna.');
    assert.ok(campaign.candidates.find(item => item.isPlayer).resources.money >= raised, 'I fondi raccolti entrano nella campagna.');
    assert.notEqual(campaign.nomination.status, 'pending', 'Nessun partito deve approvare la candidatura.');
    let acts = 0;
    for (let i = 0; i < 40 && st().campaign?.status === 'active'; i++) {
      for (const event of [...(st().campaign.pendingEvents ?? [])]) { try { store.decideCampaignEvent(event.id, event.choices[0].id); } catch { /* decided */ } }
      for (const act of ['citizen_meeting', 'door_to_door']) { try { store.performCampaignActivity(act, { territoryId: st().campaign.territories?.[0]?.id }); acts++; } catch { /* not today */ } }
      for (let guard = 0; guard < 4 && st().scene; guard++) { try { store.sceneSkip(); } catch { store.sceneAbandon(); } }
      store.advance(7);
    }
    assert.ok(acts > 3, 'La campagna si gioca.'); assert.equal(st().campaign?.status, 'finished', 'La campagna arriva al risultato.'); alone('Risultato');
    const result = st().career.electionHistory.at(-1);
    assert.equal(result.electionType, type); assert.ok(result.playerShare > 0 || result.percent > 0, 'Il voto ha un risultato.');
    assert.equal(Boolean(st().game.flags.wonAlone), Boolean(result.personalMandate), 'Il mandato da soli è segnato solo se vinto.');
    assert.ok((st().game.candidacyBase?.volunteers ?? 0) > 0, 'La rete costruita resta per la prossima volta.');
    if (only) { console.log(`ESITO ${JSON.stringify({ won: Boolean(result.personalMandate), share: result.playerShare ?? result.percent })}`); continue; }
    if (type === 'politiche') {
      if (route === 'indipendente') { assert.equal(campaign.territories.length, 1, 'Da solo si corre in un collegio.'); assert.ok((result.playerShare ?? result.percent) > 5, 'Nel suo collegio una persona conta.'); }
      const rows = st().parliament.chambers.camera.groups, total = rows.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0);
      assert.equal(total, 400, `La Camera resta di 400 seggi (${total}).`);
      if (result.personalMandate) { const own = rows.find(group => group.groupId === st().parliament.player.groupId); assert.ok(own?.independent && own.simulatedSeats >= 1, 'L’eletto siede nel Misto, senza partito.'); }
    }
    store.saveNow?.();
    const copy = JSON.parse(store.exportSave());
    assert.equal(copy.game.party, null); assert.equal(copy.career.electionHistory.at(-1).campaignId, result.campaignId); assert.ok(independentPath(copy), 'La scheda si legge anche dal salvataggio.');
    // a road left half-way: half of the network stays, and joining a party closes the preparation
    store.clearCampaign(); store.openCandidacyRoute('alleanza', 'politiche');
    const start = st().game.candidacyPrep.volunteers; assert.ok(start > 0, 'La rete torna nella nuova preparazione.');
    store.clearCandidacyPrep(); assert.equal(st().game.candidacyBase.volunteers, Math.floor(start / 2));
    console.log(`Senza partito · ${gameMode} · ${route} (${type}): pronta in ${weeks} settimane, ${acts} attività, ${String(result.playerShare ?? result.percent).slice(0, 5)}%, ${result.personalMandate ? 'eletto' : 'non eletto'}, nessun partito creato.`);
  }
  // in the regimes with no free vote the card does not exist
  const { store } = await startCareer({ seed: 'senza-partito-regime', level: 'comunale', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'oppositore', partyMode: 'independent', partyId: '' } });
  assert.equal(independentPath(store.getState()), null, 'Nessuna strada elettorale in una dittatura.');
  process.exit(0);
}

const { withBrowser, createCareerInPage, openCareer, chromeAvailable } = await import('./lib/browser.mjs');
if (!chromeAvailable) { console.log('Senza partito nel browser saltato: Chrome non trovato.'); process.exit(0); }
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
await withBrowser(async b => {
  const { evaluate, viewport, screenshot, waitFor, pause, errors, version, goto } = b;
  await viewport(390, 844, true);
  await createCareerInPage(b, { level: 'comunale', draft: { gameMode: 'sandbox', modeFamily: 'classica', partyMode: 'independent', partyId: '', parliamentaryGroupId: null } });
  await openCareer(b);
  const S = `(await import('/src/core/store.js?v=${version}')).store`;
  const state = expr => evaluate(`(async () => { const s = ${S}.getState(); return ${expr}; })()`);
  const click = async selector => { await waitFor(() => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`)); await evaluate(`document.querySelector(${JSON.stringify(selector)}).click(), true`); await pause(250); };
  const shot = async name => { if (shots) await screenshot(`${shots}/${name}.png`); };
  const parties = await state('s.dataset.parties.length');
  assert.ok(await evaluate('Boolean(document.querySelector("[data-independent-path]"))'), 'La Home mostra le tre strade.');
  await evaluate('document.querySelector("[data-independent-path]").scrollIntoView(), true'); await shot('indipendente-home-390');
  await click('[data-road=persona] [data-campaign-goto]');
  await click('[data-candidacy-routes] [data-cand-open=indipendente]');
  for (let step = 0; step < 60 && !(await state('s.game.candidacyPrep?.filed')); step++) {
    if (process.env.TRACE) console.log(step, await state('JSON.stringify([s.game.week.index,s.game.week.ap,s.game.resources.funds,s.ui.toast,s.game.candidacyPrep.raised,s.game.candidacyPrep.signatures,s.game.candidacyPrep.volunteers])'));
    const next = await state(`await (async () => { const p = s.game.candidacyPrep; if (s.game.week.ap < 1) return 'week'; const need = document.querySelector('[data-route-work]').innerText; const [vh, vn] = need.match(/Volontari (\\d+)\\/(\\d+)/).slice(1).map(Number), f = need.match(/Firme (\\d+)\\/(\\d+)/), [sh, sn] = f ? f.slice(1).map(Number) : [1, 1]; return !p.committee ? 'comitato' : vh < vn ? 'volontari' : sh < sn ? 'firme' : p.supporters < 20 ? 'sostenitori' : ${S}.candidacyRoutes('politiche').missing.length ? 'fondi' : 'liste'; })()`);
    if (next === 'week') { await evaluate(`(async () => { ${S}.advanceTurn(1, { delegate: true }); return true; })()`); await pause(500); await evaluate(`document.querySelector('[data-report-close]')?.click(), true`); await pause(150); } else await click(`[data-cand-action=${next}]`);
  }
  assert.ok(await state('s.game.candidacyPrep?.filed'), 'Candidatura presentata con i pulsanti.'); await evaluate('document.querySelector("[data-route-work]").scrollIntoView({block:"center"}), true'); await shot('indipendente-preparazione-390');
  await evaluate(`(async () => { const store = ${S}; for (let i = 0; i < 200 && store.getState().game.elections.find(e => e.id === store.getState().game.candidacyPrep?.electionId)?.status === 'upcoming'; i++) store.advance(7); return true; })()`);
  await pause(800); await openCareer(b);
  assert.equal(await state('s.game.candidacyPrep?.filed'), true, 'La preparazione resta dopo il ricaricamento.');
  await evaluate(`location.hash = '#panoramica', true`); await pause(900); await click('[data-road=persona] [data-campaign-goto]');
  await evaluate(`(() => { const role = document.querySelector('[data-campaign-setup=role]'); if (role && [...role.options].some(o => o.value === 'uninominale')) { role.value = 'uninominale'; role.dispatchEvent(new Event('change', { bubbles: true })); } return true; })()`); await pause(300);
  await click('[data-action=campaign-start]'); await pause(900);
  assert.equal(await state('s.campaign?.status'), 'active', `La campagna parte dal pulsante (${await state('s.ui.toast')}).`); assert.equal(await state('s.campaign.candidacyRoute.route'), 'indipendente'); await shot('indipendente-campagna-390');
  await evaluate(`(async () => { const store = ${S}; const st = () => store.getState(); for (let i = 0; i < 40 && st().campaign?.status === 'active'; i++) { for (const e of [...(st().campaign.pendingEvents ?? [])]) { try { store.decideCampaignEvent(e.id, e.choices[0].id); } catch {} } try { store.performCampaignActivity('citizen_meeting', { territoryId: st().campaign.territories?.[0]?.id }); } catch {} for (let g = 0; g < 4 && st().scene; g++) { try { store.sceneSkip(); } catch { store.sceneAbandon(); } } store.advance(7); } return true; })()`);
  await pause(800);
  const history = await state('s.career.electionHistory.length'); assert.ok(history >= 1, 'Il risultato è nella carriera.');
  await openCareer(b);
  assert.equal(await state('s.career.electionHistory.length'), history); assert.equal(await state('s.game.party'), null); assert.equal(await state('s.dataset.parties.length'), parties, 'Nessun partito creato.');
  for (const [width, page] of [[320, 'panoramica'], [390, 'partito'], [430, 'carriera'], [1280, 'panoramica'], [1280, 'partito']]) {
    await viewport(width, width > 800 ? 900 : 844, width < 800); await evaluate(`location.hash = '#${page}', true`); await pause(1100);
    assert.ok(await evaluate('document.documentElement.scrollWidth - innerWidth <= 0'), `${page} ${width}: nessuno scorrimento laterale.`);
    if (page !== 'carriera') assert.ok(await evaluate('Boolean(document.querySelector("[data-independent-path]"))'), `${page}: la scheda c’è.`);
    await evaluate('document.querySelector("[data-independent-path]")?.scrollIntoView(), true'); await shot(`indipendente-${page}-${width}`);
  }
  assert.deepEqual(errors, [], 'Nessun errore di pagina.');
  console.log('Senza partito nel browser: scelta, preparazione, campagna, risultato e ricaricamento con i pulsanti veri; nessun partito creato; 320–1280 px.');
});
