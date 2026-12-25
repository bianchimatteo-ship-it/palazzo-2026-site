// THE PARITY GATE: every weekly activity of the catalogue and every page of the career, in a MULTIPLAYER career, on the engine the server runs (core/mp-engine.js). An activity passes when a command of a match really carries it
// out for a player who has the role it asks for; whoever has not the role reads the same reason as in the career. Writes docs/multiplayer-equivalence.md (--check: only verifies that it is up to date).
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url), html = await readFile(new URL('index.html', root), 'utf8'), v = html.match(/main\.js\?v=([^"']+)/)[1], at = '2026-12-24T10:00:00.000Z';
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, x) => mem.set(k, String(x)), removeItem: k => mem.delete(k), clear: () => mem.clear() };
const E = await import(`../src/core/mp-engine.js?v=${v}`), { WEEKLY_ACTIVITIES, ACTIVITY_CATEGORIES } = await import(`../src/data/simulation/career-rules.js?v=${v}`), { cleanDraft } = await import('../worker-mp-career.js'), { matchConfig, SCENARIOS } = await import('../src/data/match-rules.js');
const parliamentEngine = await import(`../src/core/parliament-engine.js?v=${v}`);
await E.openEngine(async file => JSON.parse(await readFile(new URL(`src/data/real/${file}`, root), 'utf8')));
const base = { firstName: 'Anna', lastName: 'Prova', birthDate: '1970-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } };
const born = (more, draft = {}) => { const { config } = matchConfig({ game: 'carriera', weeks: 26, ...more }, { past: true }); return E.createMatchCareer({ draft: cleanDraft({ ...base, ...draft, initialLevel: config.start }, config), id: 'mc-parita', salt: 's', startedAt: at, config }).state; };
const copy = value => JSON.parse(JSON.stringify(value));
const rich = state => { state.game.week.ap = state.game.week.maxAp; state.game.week.activityUses = {}; Object.assign(state.game.resources, { funds: 99999, politicalCapital: 100 }); if (state.game.party) state.game.party.treasury = Math.max(500000, state.game.party.treasury ?? 0); if (state.game.party?.org) state.game.party.org.treasury = Math.max(500000, state.game.party.org.treasury ?? 0); return state; };
const run = (state, name, args) => E.runMatchCommands({ state, commands: [{ name, args, step: 1 }], salt: 's', secret: 'x', startedAt: at, weeks: 1 });
const deputy = born({ start: 'deputato' }, { partyMode: 'existing', parliamentaryGroupId: 'cam-xix-03' });
const premier = state => { const s = copy(state), group = s.parliament.player.groupId, allies = s.parliament.government.coalitionGroupIds.filter(id => id !== group); const p = parliamentEngine.formGovernment({ ...s.parliament, government: null, resources: { ...s.parliament.resources, politicalCapital: 90 } }, [group, ...allies], s.clock.currentDate); s.parliament = { ...p, government: { ...p.government, status: 'active', formedBy: 'player', premierGroupId: group, primeMinister: 'player' } }; return s; };
const minister = state => { const s = copy(state); s.game.flags = { ...s.game.flags, scenarioOffice: s.game.flags?.scenarioOffice ?? 'ministro' }; const g = s.parliament.government; for (const key of ['ministers', 'cabinet']) if (Array.isArray(g?.[key]) && g[key].length) g[key][0] = { ...g[key][0], playerAppointed: true, status: 'active' }; return s; };
const local = (state, how) => { const s = copy(state); for (const inst of s.local?.institutions ?? []) { inst.playerSide = how === 'opposizione' ? 'opposizione' : 'maggioranza'; if (how === 'guida') inst.executive = { ...inst.executive, leader: 'player' }; if (how === 'delega') { const m = inst.executive?.members?.[0]; if (m) { m.holder = 'player'; inst.playerDelega = { portfolio: m.portfolio ?? m.label, areas: [...new Set([...(m.areas ?? []), ...(inst.works?.items ?? inst.works ?? []).map(work => work.area)])] }; } } } return s; };
const secretary = state => { const s = copy(state); if (s.game.party) Object.assign(s.game.party, { affiliation: 'member', rank: 5 }); return s; };
const later = async (state, weeks) => { let s = state; for (let i = 0; i < weeks; i++) s = (await E.runMatchCommands({ state: s, commands: [{ name: 'advanceTurn', args: [1, { mode: 'delega', delegate: true }], step: 10 + i }], salt: 's', secret: 'x', startedAt: at, weeks: 1 })).state; return s; };
// (the works and the proposals of a council need some weeks of life; a proposal of the player is one of the acts in discussion, signed by the player)
const councils = []; for (const start of ['comunale', 'provinciale', 'regionale']) councils.push([start, await later(born({ start }), 14)]);
const proposer = state => { const s = local(state, 'opposizione'); for (const inst of s.local?.institutions ?? []) { const act = (inst.acts ?? []).find(item => !['approvato', 'respinto', 'ritirato'].includes(item.stage)) ?? (inst.acts ??= [], inst.acts.push({ id: 'atto-prova', kind: 'player', title: 'Più autobus la sera', stage: 'commissione', area: 'trasporti' }), inst.acts.at(-1)); if (act) act.sponsor = { ...act.sponsor, kind: 'player' }; } return s; };
const grieved = state => { const s = copy(state); s.game.memory = [...(s.game.memory ?? []), { id: 'memoria-prova', kind: 'promessa-tradita', weight: 2, tone: 'bad', week: s.game.week.index, at: s.clock.currentDate, label: 'Promessa non mantenuta' }]; return s; };
const LOCAL = { comunale: ['Consigliere comunale', 'Sindaco', 'Assessore comunale'], provinciale: ['Consigliere provinciale', 'Presidente della Provincia', 'Delegato provinciale'], regionale: ['Consigliere regionale', 'Presidente della Regione', 'Assessore regionale'] };
const situations = [
  ...councils.flatMap(([start, state]) => [[LOCAL[start][0], state], [LOCAL[start][1], local(state, 'guida')], [LOCAL[start][2], local(state, 'delega')], [`${LOCAL[start][0]} di opposizione`, local(state, 'opposizione')]]),
  ['Consigliere con una proposta in discussione', proposer(councils[0][1])], ['Consigliere sotto accusa', grieved(councils[0][1])], ['Segretario con le candidature aperte', secretary(E.reachElection({ state: born({ start: 'comunale' }), type: 'politiche', salt: 's', secret: 'x', startedAt: at }).state)], ['Presidente della Repubblica', (() => { const s = copy(deputy); s.game.flags = { ...s.game.flags, president: true }; return s; })()],
  ['Deputato', deputy], ['Segretario di partito', secretary(deputy)], ['Presidente del Consiglio', premier(deputy)], ['Ministro', minister(deputy)], ['Eurodeputato', born({ start: 'europeo' })],
  ...['monarchia-costituzionale', 'monarchia-assoluta', 'dittatura', 'regime-autoritario', 'crisi-di-regime'].map(scenario => [SCENARIOS[scenario].label, born({ scenario })])
];
const targets = (activity, state) => ({ current: state.game.party?.currents?.map(x => x.id), character: state.game.relations?.map(x => x.id), group: Object.keys(state.parliament?.relations ?? {}).filter(id => id !== state.parliament?.player?.groupId), region: ['Toscana', 'Umbria'], contact: state.game.contacts?.map(x => x.person.id), 'region-away': ['Umbria'], show: [undefined, null], segment: ['giovani', 'pensionati', 'lavoratori', 'famiglie', 'imprese'] })[activity.target]?.slice(0, 5) ?? [undefined];
const done = new Map(), why = new Map();
for (const activity of WEEKLY_ACTIVITIES) for (const [who, state] of situations) {
  if (done.has(activity.id)) break;
  for (const target of targets(activity, state)) { const { results: [out] } = await run(rich(copy(state)), 'performWeeklyActivity', target === undefined ? [activity.id] : [activity.id, target]); if (out.ok) { done.set(activity.id, who); break; } if (!/Non è un’attività del tuo ruolo/.test(out.message) || !why.has(activity.id)) why.set(activity.id, out.message); }
}
const missing = WEEKLY_ACTIVITIES.filter(item => !done.has(item.id)); for (const item of missing) console.log(`FAIL ${item.id}: ${why.get(item.id)}`);
// ---- the pages: the match uses the very ones of the career (ui/app.js), minus the Test Lab
const app = await readFile(new URL('src/ui/app.js', root), 'utf8'), ui = await readFile(new URL('scripts/check-mp-career-ui.mjs', root), 'utf8'), pages = JSON.parse(`[${ui.match(/const PAGES = \[([^\]]+)\]/)[1].replaceAll("'", '"')}]`);
const NAMES = { panoramica: 'Panoramica', carriera: 'Percorso', calendario: 'Agenda', eventi: 'Eventi', vita: 'Vita personale', multiplayer: 'La sfida (solo in partita)', partito: 'Il tuo partito', persone: 'Persone e rapporti', finanze: 'Finanze', trattative: 'Trattative', social: 'Social', 'partiti-lista': 'Partiti', elezioni: 'Elezioni', risultati: 'Risultati', sondaggi: 'Sondaggi', parlamento: 'Parlamento', governo: 'Governo', quirinale: 'Quirinale', leggi: 'Leggi', attuazione: 'Attuazione', iniziative: 'Iniziative', referendum: 'Referendum', territori: 'Territori', paese: 'Paese', societa: 'Società', diplomazia: 'Diplomazia', notizie: 'Notizie', politici: 'Politici', archivio: 'Archivio', cruscotto: 'Cruscotto', profilo: 'Profilo', impostazioni: 'Impostazioni' };
const unknown = pages.filter(id => !app.includes(`'${id}'`) && !app.includes(`${id}:`)); if (unknown.length) { console.log('FAIL pagine sconosciute', unknown.join()); }
const SYSTEMS = [['Dibattito', 'Cinque fasi con risposte coperte, fino a due per partita; nella carriera è la scena del confronto', 'Adattato per due giocatori'], ['Accordi e attacchi', 'Arrivano nella carriera dell’altro alla chiusura della sua settimana', 'Solo nella partita'], ['Salvataggi', 'La carriera vive sul server: si riapre da ogni dispositivo, non si caricano file', 'Adattato'], ['Notte elettorale, scene, dirette', 'Le stesse, su ogni dispositivo', 'Uguale'], ['Leggi', 'Proposta, valutazione, emendamenti, voto e attuazione con il motore della carriera', 'Uguale'], ['Pubblicità, video per i premi, acquisti', 'Spenti durante la partita', 'Assente per scelta'], ['Test Lab', 'Modificherebbe la carriera a mano', 'Assente per scelta'], ['Difficoltà', 'Uguale per tutti, decisa dalla partita', 'Adattata']];
// the same page in a match and in a career played alone, measured by check-mp-page-parity.mjs on one state
const measured = new Map(JSON.parse(await readFile(new URL('docs/qa/parita-pagine.json', root), 'utf8')).map(row => [row.page, row]));
const cells = id => { const row = measured.get(id); return row ? `${row.componenti} | ${row.volti} | ${row.disegni} | ${row.cifre} | ${row.azioni} | ${row.chiuse} | ${row.movimento} | Uguale` : '— | — | — | — | — | — | — | Solo in partita'; };
const doc = `<!-- GENERATED by scripts/check-mp-parity.mjs: do not edit by hand. -->
# Equivalenza fra carriera e Multiplayer

Nella carriera Multiplayer ogni giocatore ha una carriera intera, calcolata sul server con lo stesso motore della carriera singola (\`src/core/store.js\`, aperto da \`src/core/mp-engine.js\`). Le pagine sono le stesse, sullo stesso stato; il browser manda solo comandi e il server li ripete e li verifica.

- Attività della settimana: **${done.size} su ${WEEKLY_ACTIVITIES.length}** eseguite davvero in una partita di prova, con il ruolo che ciascuna richiede.
- Pagine: **${pages.length}**, tutte aperte in un browser dentro una partita (\`scripts/check-mp-career-ui.mjs\`).
- Chi non ha il ruolo vede l’attività e la pagina come nella carriera, con il requisito e il modo di arrivarci.
- I duelli rapidi (Partito contro partito e Corsa a Palazzo Chigi, motore \`duel/\`) restano com’erano, con 56 attività: sono partite brevi su una sola plancia, non un sostituto della carriera.

## Attività

| Attività | Area | Eseguita da | Requisito |
|---|---|---|---|
${WEEKLY_ACTIVITIES.map(item => `| ${item.label} (\`${item.id}\`) | ${ACTIVITY_CATEGORIES[item.category] ?? item.category} | ${done.get(item.id) ?? 'NON ESEGUITA'} | ${(item.requiresLabel ?? (item.requires ? 'Ruolo indicato nella scheda' : 'Nessuno')).replaceAll('|', '/')} |`).join('\n')}

## Pagine

Ogni pagina è stata aperta due volte sullo stesso stato, dentro una partita e in una carriera da soli, e letta (\`scripts/check-mp-page-parity.mjs\`): stessi componenti, stessi caratteri, stesso sfondo, stessi volti, disegni, cifre, azioni, azioni chiuse e movimento. I numeri sono quelli della partita, alla prima settimana di un consigliere comunale.

| Pagina | Indirizzo | Componenti | Volti | Disegni | Cifre | Azioni | Chiuse | In movimento | Rispetto alla carriera |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
${pages.map(id => `| ${NAMES[id] ?? id} | \`#${id}\` | ${cells(id)} |`).join('\n')}

## Differenze volute

| Sistema | Come funziona in partita | Stato |
|---|---|---|
${SYSTEMS.map(row => `| ${row.join(' | ')} |`).join('\n')}

## Scenari

${Object.values(SCENARIOS).map(item => `- **${item.label}**: ${item.win}`).join('\n')}
`;
const file = new URL('docs/multiplayer-equivalence.md', root), old = await readFile(file, 'utf8').catch(() => '');
let stale = false; if (process.argv.includes('--check')) { stale = old !== doc; if (stale) console.log('FAIL docs/multiplayer-equivalence.md non è aggiornato'); } else if (!missing.length) await writeFile(file, doc);
console.log(`check-mp-parity: ${done.size}/${WEEKLY_ACTIVITIES.length} attività, ${pages.length} pagine`); process.exit(missing.length || unknown.length || stale ? 1 : 0);
