// The careers of the ALTERNATIVA family on the real engine (the store, with the real data): the 19 offices of the 5 scenarios.
//   1. every office, 12 weeks: the career says who the player is (name, history, roles), holds only the offices it should, does what its role can do and is refused the rest;
//   2. the calendar of the votes follows the form of State (free, controlled, suspended) from one place, with a history of what was annulled;
//   3. every transition, forced and played: role, seats, party, presidency, votes; the votes come back once, all in the future;
//   4. the save goes out and comes back the same; the old alternative saves («Semplice iscritto») get the office they really held;
//   5. a long game for each form (4 years): no dead end, reproducible, invariants clean.
// node scripts/check-alt-careers.mjs [part] — without a part the parts run in parallel processes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startCareer } from './lib/long-run.mjs';

const PARTS = ['monarchia-costituzionale', 'monarchia-assoluta', 'dittatura', 'regime-autoritario', 'crisi-di-regime', 'transizioni', 'lunghe'];
const part = process.argv[2];
if (!part) {
  const started = Date.now(); const queue = [...PARTS]; let bad = 0;
  const run = name => new Promise(done => { const child = spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; }); child.on('close', code => { if (code) { bad++; console.error(`FAIL ${name}\n${out.split("\n").filter(l => !l.trim().startsWith("at ")).join("\n").slice(-900)}`); } else process.stdout.write(out); done(); }); });
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await run(queue.shift()); }));
  console.log(bad ? `Carriere alternative: ${bad} parti non superate.` : `Carriere alternative verificate in ${Math.round((Date.now() - started) / 1000)} s.`);
  process.exit(bad ? 1 : 0);
}
const stamp = (await (await import('node:fs/promises')).readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)[1];
const load = path => import(new URL(`../${path}?v=${stamp}`, import.meta.url).href);
const M = await load('src/core/game-modes.js'); const { playerRoles } = await load('src/core/roles.js'); const { checkInvariants } = await load('src/core/invariants.js'); const { ACTIONS } = await load('src/core/regime-engine.js');
const { renderHeadquarters } = await load('src/ui/game-mode.js');
let n = 0; const ok = (value, message) => { assert.ok(value, message); n++; }; const eq = (a, b, message) => { assert.deepEqual(a, b, message); n++; };
const start = (scenario, regimeRole, seed = `alt-${scenario}-${regimeRole}`) => startCareer({ seed, level: 'deputato', fast: true, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole, altParty: ['dirigente', 'parlamentare'].includes(regimeRole) ? 'party-registro-p1-2017-41-ir' : '' } });
// what must hold in every week, whatever happened
function coherent(state, where) {
  const form = M.formOf(state), mode = M.electoralModeOf(form), today = state.clock.currentDate;
  const open = [...state.game.elections, ...(state.game.rounds ?? [])].filter(item => item.status !== 'held');
  // the first page is drawn in every state the career can be in
  ok(renderHeadquarters(state, { identity: { kind: 'partito', name: '', logo: null }, expanded: {} }).includes('hqc'), `${where}: la Home si apre`);
  if (mode === 'libere') {
    ok(['politiche', 'europee', 'comunale', 'regionale'].every(type => state.game.elections.some(item => item.type === type)), `${where}: calendario ordinario completo`);
    const ahead = state.game.elections.filter(item => item.status === 'upcoming');
    ok(ahead.every(item => item.electionDate >= today), `${where}: nessun voto in programma nel passato (${ahead.map(item => `${item.type} ${item.electionDate}`)} · oggi ${today})`);
    eq(new Set(ahead.map(item => item.type)).size, ahead.length, `${where}: un solo voto in programma per tipo`);
  } else {
    eq(open.length, 0, `${where}: nessun voto ordinario in calendario (${mode})`);
    ok(state.campaign?.status !== 'active', `${where}: nessuna campagna`); eq(state.game.flags.electoralMode, mode, `${where}: stato del voto`);
    ok(!(state.races?.items ?? []).length, `${where}: nessuna corsa locale`);
  }
  eq(Boolean(state.regime.ballot), mode === 'controllate', `${where}: consultazioni solo nel regime autoritario`);
  if (!M.formAllows(form, 'parliament')) { ok(!state.career.parliamentContext && !state.parliament?.player?.groupId, `${where}: nessun seggio`); ok(!(state.local?.institutions ?? []).some(item => item.status === 'active'), `${where}: nessun consiglio`); }
  if (!M.formAllows(form, 'parties')) ok(!state.game.party, `${where}: nessun partito libero`);
  if (!M.formHasPresident(form)) ok(!state.game.flags.president, `${where}: nessuna Presidenza della Repubblica`);
  if (!state.regime.ended) { eq(state.career.regimeRole, state.regime.playerRole, `${where}: carica della carriera e del regime`); const spec = M.REGIME_ROLES[state.regime.playerRole]; if (spec.head) ok(state.regime.head.player, `${where}: il vertice è il giocatore`); else ok(!state.regime.head?.player, `${where}: il vertice è un altro`); }
}
const answer = store => { const s = store.getState(); for (const item of [...s.game.inbox]) { if (item.kind === 'urgente' || item.kind === 'situazione') { try { store.resolveEvent?.(item.id, item.choices?.[0]?.id); } catch { /* the default outcome of the week */ } } } };

if (M.SCENARIO_ROLES[part]) {
  for (const role of M.SCENARIO_ROLES[part]) {
    const { store, context } = await start(part, role); let s = store.getState(); const tag = `${part}/${role}`;
    const title = M.startTitleOf(part, role);
    ok(s.career.name.endsWith(`— ${title}`), `${tag}: nome della carriera «${s.career.name}»`);
    const text = JSON.stringify([s.career.name, s.game.timeline[0]]);
    ok(!/semplice iscritto|indipendente|Roma|Lazio|nessun incarico|scenario alternativo/i.test(text), `${tag}: nessuna etichetta della carriera classica (${text})`);
    ok(s.game.timeline[0].title.includes(title), `${tag}: prima voce della cronologia`);
    const roles = playerRoles(s).roles; ok(roles.some(item => item[1] === title), `${tag}: ruolo mostrato (${roles.map(item => item[1])})`); ok(!roles.some(item => item[0] === 'indipendente'), `${tag}: nessun «Indipendente»`);
    eq(Boolean(s.parliament?.player?.groupId), role === 'parlamentare', `${tag}: seggio`); eq(Boolean(s.game.flags.president), role === 'capo-stato', `${tag}: Quirinale`); eq(Boolean(s.game.party), ['dirigente', 'parlamentare'].includes(role), `${tag}: partito`);
    ok(!s.career.currentLevel || ['deputato', 'presidente'].includes(s.career.currentLevel), `${tag}: nessun livello locale (${s.career.currentLevel})`);
    coherent(s, `${tag} · inizio`);
    // the actions: every action shown can be done by this role; every other one is refused by the engine
    const shown = store.regimeView().actions; ok(shown.length >= 2, `${tag}: almeno due azioni del regime (${shown.map(item => item.id)})`);
    for (const item of ACTIONS.filter(entry => entry.forms.includes(s.regime.form) && !shown.some(view => view.id === entry.id))) { assert.throws(() => store.regimeAct(item.id), /carica|disponibile/, `${tag}: ${item.id} rifiutata`); n++; }
    if (role !== 'capo-stato' && role !== 'parlamentare' && !M.formAllows(s.regime.form, 'elections')) { assert.throws(() => store.startCampaign?.({ electionType: 'politiche' }), `${tag}: candidatura rifiutata`); n++; }
    // twelve weeks of play: one regime action a week when it can be paid, a decision (or a push) when one is open
    let acts = 0, decisions = 0, pushes = 0; const used = new Set();
    for (let week = 0; week < 12; week++) {
      const view = store.regimeView();
      if (view.decision) { const pick = view.decision.options.find(item => item.affordable) ?? null; if (view.decision.canDecide) { if (pick) { store.regimeDecide(pick.id); decisions++; } } else { assert.throws(() => store.regimeDecide(view.decision.options[0].id), /vertice/, `${tag}: decisione rifiutata a chi non è al vertice`); n++; if (view.decision.canPush) { store.regimePush(view.decision.options[0].id); pushes++; assert.throws(() => store.regimePush(view.decision.options[0].id), /già/); n++; } } }
      const act = (store.regimeView()?.actions ?? []).filter(item => item.available && item.id !== 'mossa-palazzo' && item.id !== 'sostieni-congiura').sort((a, b) => Number(used.has(a.id)) - Number(used.has(b.id)))[0];
      if (act) { const before = store.getState(); store.regimeAct(act.id); used.add(act.id); acts++; const after = store.getState(); if (act.price.ap) eq(before.game.week.ap - after.game.week.ap, act.price.ap, `${tag}: ${act.id} costa ${act.price.ap} giorni`); if (act.price.capital) eq(Math.round(before.game.resources.politicalCapital - after.game.resources.politicalCapital), act.price.capital, `${tag}: ${act.id} costa capitale`); }
      answer(store); store.advanceTurn(1, { delegate: true }); coherent(store.getState(), `${tag} · settimana ${week + 1}`);
    }
    s = store.getState(); ok(s.game.week.index >= 13, `${tag}: dodici settimane (${s.game.week.index})`); ok(acts >= 6, `${tag}: il ruolo ha da fare ogni settimana (${acts} azioni in 12 settimane)`);
    const issues = checkInvariants(s, context).issues; eq(issues.map(item => `${item.code} ${item.path} ${item.message}`), [], `${tag}: invarianti`);
    const text2 = store.exportSave(); const kept = JSON.stringify([s.regime, s.game.elections, s.game.flags.electoralMode ?? null, s.career.name]); store.loadGame(text2, 'prova'); const again = store.getState(); eq(JSON.stringify([again.regime, again.game.elections, again.game.flags.electoralMode ?? null, again.career.name]), kept, `${tag}: salva e ricarica`);
    console.log(`  ${tag.padEnd(42)} ${title.padEnd(34)} azioni ${String(acts).padStart(2)} · decisioni ${decisions} · spinte ${pushes} · ${s.regime.form}${s.regime.ended ? ' (concluso)' : ''} · capitale ${Math.round(s.game.resources.politicalCapital)} · fondi ${Math.round(s.game.resources.funds)}`);
  }
}
if (part === 'transizioni') {
  globalThis.__politicandoLab = { allowed: true };
  const force = async (scenario, role, patch, option, expect) => {
    const { store, context } = await start(scenario, role, `tr-${scenario}-${role}-${patch.kind ?? patch.act}`); for (let i = 0; i < 3; i++) store.advanceTurn(1, { delegate: true });
    const saved = JSON.parse(store.exportSave()); const raw = saved.state ?? saved; const week = raw.game.week.index;
    raw.regime = { ...raw.regime, ...(patch.regime ?? {}), meters: { ...raw.regime.meters, ...(patch.meters ?? {}) }, flags: { ...raw.regime.flags, ...(patch.flags ?? {}) }, pending: patch.kind ? { kind: patch.kind, week: week - (option ? 0 : 9) } : null, ...(patch.coup ? { coup: { ...patch.coup, week: week - 20 } } : {}) };
    raw.game.resources.politicalCapital = 60; store.loadGame(JSON.stringify(saved), 'prova');
    const where = `${scenario}/${role} → ${expect.form}`; let done = false;
    for (let tries = 0; tries < 24 && !done; tries++) { if (patch.act) { try { store.regimeAct(patch.act); } catch { /* cooldown */ } } else if (option && store.getState().regime.pending) store.regimeDecide(option); else if (!option) store.advanceTurn(1, { delegate: true }); done = expect.test ? expect.test(store.getState()) : store.getState().regime.form === expect.form; if (!done) store.advanceTurn(1, { delegate: true }); }
    const s = store.getState(); ok(done, `${where}: la transizione avviene (${s.regime.form}, ${s.regime.playerRole})`); if (expect.role) eq(s.regime.playerRole, expect.role, `${where}: carica`); if (expect.ended != null) eq(s.regime.ended, expect.ended, `${where}: regime concluso`);
    if (expect.outcome) ok((s.regime.outcomes ?? []).some(item => item.id === expect.outcome), `${where}: esito «${expect.outcome}» (${JSON.stringify(s.regime.outcomes)})`);
    coherent(s, where); if (expect.votes) { ok((s.game.suspendedElections ?? []).length > 0, `${where}: storia dei voti annullati`); ok(s.game.elections.some(item => item.type === 'politiche' && item.label.includes('transizione')), `${where}: politiche della transizione`); }
    for (let i = 0; i < 8; i++) { store.advanceTurn(1, { delegate: true }); coherent(store.getState(), `${where} +${i + 1}`); }
    eq(checkInvariants(store.getState(), context).issues.map(item => `${item.code} ${item.path}`), [], `${where}: invarianti`);
    const life = store.getState().game.timeline.map(item => item.title); const kinds = life.filter(title => /elezioni/i.test(title)); eq(kinds.length, new Set(kinds).size === kinds.length ? kinds.length : -1, `${where}: nessun avviso ripetuto (${kinds})`);
    console.log(`  ${where.padEnd(66)} ${s.regime.playerRole}`); return store;
  };
  const plot = support => ({ stage: 'plotting', support, leader: 'Generale Prova' });
  await force('crisi-di-regime', 'capo-stato', { coup: plot(100), meters: { loyalty: 0, stability: 0 } }, null, { form: 'giunta-militare', role: 'oppositore', outcome: 'deposto' });
  await force('crisi-di-regime', 'parlamentare', { coup: plot(100), meters: { loyalty: 0, stability: 0 } }, null, { form: 'giunta-militare', role: 'oppositore', outcome: 'istituzioni' });
  await force('crisi-di-regime', 'ufficiale', { coup: plot(100), meters: { loyalty: 0, stability: 0 }, flags: { backedCoup: true } }, null, { form: 'giunta-militare', role: 'gerarca', outcome: 'giunta' });
  await force('crisi-di-regime', 'capo-stato', { coup: plot(1), meters: { loyalty: 100, stability: 90 } }, null, { form: 'ordine-ripristinato', role: 'capo-stato', outcome: 'ordine' });
  await force('dittatura', 'vertice', { kind: 'riordino' }, 'aprire', { form: 'transizione-democratica', ended: true, outcome: 'apertura', votes: true });
  await force('dittatura', 'vertice', { kind: 'riordino' }, 'controllata', { form: 'regime-autoritario', role: 'vertice' });
  await force('dittatura', 'gerarca', { act: 'mossa-palazzo', flags: { faction: 6 }, meters: { loyalty: 5 } }, null, { form: 'dittatura', role: 'vertice', outcome: 'vertice', test: s => s.regime.playerRole === 'vertice' });
  await force('regime-autoritario', 'vertice', { kind: 'sconfitta-urne' }, 'annullare', { form: 'dittatura', role: 'vertice' });
  await force('regime-autoritario', 'vertice', { kind: 'sconfitta-urne' }, 'riconoscere', { form: 'transizione-democratica', ended: true, votes: true });
  await force('monarchia-assoluta', 'sovrano', { kind: 'costituzione' }, 'concedere', { form: 'monarchia-costituzionale', role: 'sovrano', votes: true });
  await force('monarchia-costituzionale', 'erede', { act: 'chiedi-abdicazione', regime: { heir: { name: 'Provatr Lunga', age: 44, approval: 100, player: true } } }, null, { form: 'monarchia-costituzionale', role: 'sovrano', outcome: 'trono', test: s => s.regime.playerRole === 'sovrano' });
  await force('monarchia-assoluta', 'corte', { coup: plot(100), meters: { loyalty: 0 } }, null, { form: 'giunta-militare', role: 'oppositore' });
  // the save of before the explicit start
  const { store } = await start('dittatura', 'vertice', 'vecchio'); const old = JSON.parse(store.exportSave()); const raw = old.state ?? old;
  raw.career.startingOffice = 'iscritto'; delete raw.career.alternativeStart; raw.career.name = 'Prova Lunga — Semplice iscritto — nessun incarico'; raw.game.timeline[0] = { ...raw.game.timeline[0], title: 'Inizia la carriera: Semplice iscritto — nessun incarico', detail: 'Nessuna posizione di partito · Roma, Lazio · indipendente' };
  store.loadGame(JSON.stringify(old), 'vecchio'); const s = store.getState(); eq(s.career.name, 'Prova Lunga — Capo del regime', 'vecchio salvataggio: nome'); ok(s.game.timeline[0].title.endsWith('Capo del regime') && !/Roma|indipendente/.test(s.game.timeline[0].detail), 'vecchio salvataggio: cronologia'); coherent(s, 'vecchio salvataggio');
}
if (part === 'lunghe') {
  for (const [scenario, role] of [['monarchia-costituzionale', 'dirigente'], ['monarchia-assoluta', 'sovrano'], ['dittatura', 'oppositore'], ['regime-autoritario', 'oppositore'], ['crisi-di-regime', 'capo-stato']]) {
    const { store, context } = await start(scenario, role, `lunga-${scenario}`); const forms = [];
    for (let week = 0; week < 208; week++) {
      const view = store.regimeView();
      if (view && !view.ended) { const pick = view.decision?.options.filter(item => item.affordable)[week % 3] ?? null; if (view.decision?.canDecide && pick) store.regimeDecide(pick.id); const act = store.regimeView().actions.filter(item => item.available)[week % 2]; if (act) store.regimeAct(act.id); }
      const before = store.getState().game.week.index; store.advanceTurn(1, { delegate: true }); const s = store.getState(); ok(s.game.week.index > before || s.campaign, `${scenario}: la settimana ${before} si chiude`); if (forms.at(-1) !== s.regime.form) forms.push(s.regime.form);
      if (week % 4 === 0) coherent(s, `${scenario} · lunga ${week}`);
    }
    const s = store.getState(); eq(checkInvariants(s, context).issues.map(item => `${item.code} ${item.path} ${item.message}`), [], `${scenario}: invarianti dopo quattro anni`);
    console.log(`  lunga ${scenario.padEnd(28)} ${forms.join(' → ')} · carica ${s.regime.playerRole} · esiti ${(s.regime.outcomes ?? []).map(item => item.id).join(', ') || 'nessuno'} · consultazioni ${(s.regime.ballots ?? []).length}`);
  }
}
console.log(`${part}: ${n} controlli superati`);
