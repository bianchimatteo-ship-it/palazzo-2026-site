// The negotiation inside an alliance (negotiation-engine.js + world-engine.js): proposal, separate judgement of every partner, acceptance, refusal with its reason, counter-proposal, concession,
// several approvals, costs, expiry, persistence, effects on the vote and on the campaign, the register and the check of every commitment at its own election. Deterministic: no draw decides.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const build = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const W = await import(`../src/core/world-engine.js${v}`);
const L = await import(`../src/core/legislature-engine.js${v}`);
const N = await import(`../src/core/negotiation-engine.js${v}`);
const { checkInvariants } = await import(`../src/core/invariants.js${v}`);

const forces = [
  { id: 'fdi', label: 'Destra A', share: 26.6, position: 'destra', governing: true },
  { id: 'pd', label: 'Centrosinistra A', share: 21.1, position: 'centro-sinistra' },
  { id: 'm5s', label: 'Centrosinistra B', share: 12.5, position: 'centro-sinistra' },
  { id: 'fn', label: 'Destra B', share: 7.7, position: 'destra' },
  { id: 'fi', label: 'Centrodestra A', share: 7.4, position: 'centro-destra', governing: true },
  { id: 'avs', label: 'Sinistra A', share: 6.4, position: 'sinistra' },
  { id: 'lega', label: 'Destra C', share: 5.6, position: 'destra', governing: true },
  { id: 'az', label: 'Centro A', share: 3.3, position: 'centro' }
];
const realPoll = { id: 'test', label: 'Media reale di prova', publishedAt: '2026-09-17', sourceUrl: 'https://example.org/sondaggio', sourceName: 'Fonte di prova', results: forces.map(item => ({ partyId: item.id, share: item.share })) };
const DATE = '2026-09-24';
const day = (date, offset) => new Date(Date.parse(`${date}T12:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
const politiche = { id: 'politiche-2027', type: 'politiche', label: 'Elezioni politiche', electionDate: '2027-09-26', windowOpensAt: '2026-11-02', windowClosesAt: '2027-08-22', status: 'open' };
const regionale = { id: 'regionale-2027', type: 'regionale', label: 'Regionali Lazio', electionDate: '2027-04-18', windowOpensAt: '2027-01-05', windowClosesAt: '2027-03-12', status: 'open' };
const comunale = { id: 'comunale-2027', type: 'comunale', label: 'Comunali Roma', electionDate: '2027-05-30', windowOpensAt: '2027-02-01', windowClosesAt: '2027-04-20', status: 'open' };
const reseed = (world, n) => { const copy = structuredClone(world); copy.rngState = 1000 + n * 7919; return copy; };
const until = (fn, tries = 80) => { for (let n = 0; n < tries; n++) { const out = fn(n); if (out) return out; } throw new Error('Nessun esito utile nelle prove.'); };
const three = until(n => { const w = reseed(W.createWorld({ seedText: 'regole', date: DATE, place: { region: 'Lazio' }, playerParty: { id: 'io', label: 'Il mio partito', position: 'centro-destra', founder: true }, forces, realPoll }), n); const out = W.proposeAlliance(w, 'fdi', { date: DATE, partySupport: 80, influence: 80 }); if (!out.success) return null; const out2 = W.inviteToAlliance(reseed(out.world, n + 5), 'lega', { date: DATE, partySupport: 80, influence: 80 }); return out2.success ? out2.world : null; });
const A = W.playerAlliance(three).id;
// with one counter-proposal per partner (P2-ALL-2) the player accepts each one: the accord is written only when every partner has agreed
const acceptAll = (world, allianceId, negotiationId, date, opts) => { let out = { world }; for (;;) { const entry = world.alliances.find(a => a.id === allianceId).negotiations.find(n => n.id === negotiationId); const next = (entry.counters ?? [entry.counter]).find(c => (c.status ?? 'in-attesa') === 'in-attesa'); if (!next || entry.status !== 'controproposta') return out; out = W.answerCounter(world, allianceId, negotiationId, true, date, { ...opts, by: next.by }); world = out.world; } };
const propose = (world, proposal, election = politiche, date = DATE) => W.proposeTerm(world, A, { ...proposal, electionId: election.id }, date, { election });
const preview = (world, proposal, election = politiche, date = DATE) => W.previewTerm(world, A, { ...proposal, electionId: election.id }, date, { election });
const groups = [];
let checks = 0;
const ok = (cond, message) => { assert.ok(cond, message); checks++; };

// 1. determinism: the same state gives the same answers whatever the random state of the world, and the preview is the answer the request meets
{
  const p = { kind: 'collegi', partyId: 'io', extra: 6 };
  const a = propose(three, p), b = propose(reseed(three, 41), p), c = preview(three, p);
  ok(a.outcome === b.outcome && JSON.stringify(a.answers) === JSON.stringify(b.answers), '1. Lo stesso stato dà le stesse risposte, a prescindere dal seme casuale.');
  ok(c.outcome === a.outcome && JSON.stringify(c.answers.map(x => [x.partyId, x.score, x.stance])) === JSON.stringify(a.answers.map(x => [x.partyId, x.score, x.stance])), '1. L’anteprima coincide con la risposta reale.');
  ok(W.playerAlliance(three).negotiations === undefined || W.playerAlliance(three).negotiations.length === 0, '1. L’anteprima non cambia il mondo.');
  groups.push('determinismo e anteprima');
}
// 2. every partner judges separately, with factors and a specific reason; several approvals; who approves depends on the kind
{
  const out = preview(three, { kind: 'guida', partyId: 'io' });
  ok(out.approvers.map(x => x.id).sort().join() === 'fdi,lega', '2. La guida per il tuo partito la approvano gli altri due partner.');
  ok(out.answers.every(x => x.factors.length >= 3 && x.factors.every(f => typeof f.label === 'string' && Number.isFinite(f.delta))), '2. Ogni risposta ha i suoi fattori.');
  const fdi = out.answers.find(x => x.partyId === 'fdi');
  ok(fdi.stance === 'rifiuta' && /rivendica la guida/.test(fdi.why), '2. Il partito più forte rifiuta la guida a un partito piccolo, con il motivo.');
  ok(out.outcome === 'respinta', '2. Un solo rifiuto basta: la richiesta è respinta.');
  const forFdi = preview(three, { kind: 'guida', partyId: 'fdi' });
  ok(forFdi.approvers.length === 1 && forFdi.approvers[0].id === 'lega' && forFdi.outcome === 'accettata', '2. La guida al partito più forte: approva solo l’altro partner, e accetta.');
  const prog = preview(three, { kind: 'coordinamento' });
  ok(prog.approvers.length === 2, '2. Il coordinamento lo approvano tutti i partner.');
  ok(new Set(preview(three, { kind: 'collegi', partyId: 'io', extra: 10 }).answers.map(x => x.why)).size === 2, '2. Partner diversi danno motivi diversi.');
  groups.push('valutazione separata e approvazioni plurime');
}
// 3. refusal: ties and cohesion pay, the refusal is recorded and blocks the same request for seven days; the register keeps it
{
  const out = propose(three, { kind: 'guida', partyId: 'io' });
  ok(!out.accepted && out.outcome === 'respinta' && out.retryAfter, '3. Respinta, con la data da cui si può ripetere.');
  const al = W.playerAlliance(out.world);
  ok(al.cohesion === W.playerAlliance(three).cohesion - 2, '3. La coesione scende di 2.');
  ok(al.negotiations[0].status === 'respinta' && al.negotiations[0].log.length === 2, '3. Il registro tiene la trattativa respinta con la sua cronologia.');
  assert.throws(() => propose(out.world, { kind: 'guida', partyId: 'io' }), /già respinta/); checks++;
  groups.push('rifiuto motivato, costi e blocco');
}
// 4. counter-proposal → concession accepted: the terms of the counter are written, the request is concluded, nothing of the original slips in
{
  const out = propose(three, { kind: 'collegi', partyId: 'io', extra: 10 });
  ok(out.countered && out.counter.terms[0].extra === 6, '4. A +10 punti il partner risponde con una controproposta di +6.');
  const al = W.playerAlliance(out.world);
  ok(!al.terms.some(t => t.kind === 'collegi' && t.electionId === politiche.id), '4. Finché non rispondi, nessun impegno è scritto.');
  ok(al.negotiations[0].status === 'controproposta' && al.negotiations[0].expires === day(DATE, 7), '4. La controproposta resta sul tavolo sette giorni.');
  assert.throws(() => propose(out.world, { kind: 'collegi', partyId: 'io', extra: 10 }), /controproposta in attesa/); checks++;
  const yes = acceptAll(out.world, A, al.negotiations[0].id, day(DATE, 2), { election: politiche });
  const after = W.playerAlliance(yes.world);
  const term = after.terms.find(t => t.kind === 'collegi' && t.electionId === politiche.id);
  ok(term && term.extra === 6 && term.status === 'aperto' && term.electionId === politiche.id && term.due === politiche.electionDate, '4. Accettata: l’impegno è di +6, con elezione e scadenza.');
  ok(after.negotiations[0].status === 'conclusa' && after.negotiations[0].termIds.includes(term.id), '4. La trattativa è conclusa e rimanda al suo impegno.');
  const view = W.negotiationsOf(yes.world, A);
  ok(view[0].terms[0].text === term.text, '4. Il registro mostra l’impegno prodotto.');
  // the candidacies agreed weigh on the quota at the vote of THAT election only
  const registered = W.registerCoalition(yes.world, A, politiche, day(DATE, 30));
  ok(registered.approved && L.buildCoalitions(registered.world, { election: politiche }).some(c => c.quotaBoost?.io > 1), '4. Le candidature negoziate pesano sulla quota dei collegi alle politiche.');
  // a second counter refused: the partner remembers, the request is blocked
  const office = propose(three, { kind: 'incarico', partyId: 'io', office: 'economia' });
  ok(office.countered && office.counter.terms[0].office === 'lavoro', '4. Per l’Economia la controproposta è un incarico di peso minore (Lavoro).');
  const no = W.answerCounter(office.world, A, W.playerAlliance(office.world).negotiations[0].id, false, day(DATE, 1), { election: politiche });
  ok(W.playerAlliance(no.world).negotiations[0].status === 'respinta' && !W.playerAlliance(no.world).terms.some(t => t.kind === 'incarico' && t.electionId === politiche.id), '4. Respinta la controproposta: nessun incarico.');
  ok((no.world.ties[['io', 'fdi'].sort().join('|')] ?? 0) < (office.world.ties[['io', 'fdi'].sort().join('|')] ?? 0), '4. Il partner che aveva controproposto si raffredda.');
  assert.throws(() => propose(no.world, { kind: 'incarico', partyId: 'io', office: 'economia' }), /già respinta/); checks++;
  groups.push('controproposta, concessione, rifiuto della controproposta');
}
// 5. expiry: a counter-proposal not answered in time expires; answering later is refused
{
  const out = propose(three, { kind: 'collegi', partyId: 'io', extra: 6 });
  const id = W.playerAlliance(out.world).negotiations[0].id;
  ok(W.expireNegotiations(out.world, day(DATE, 7), [politiche]) === out.world, '5. Entro il termine non scade.');
  const expired = W.expireNegotiations(out.world, day(DATE, 8), [politiche]);
  ok(W.playerAlliance(expired).negotiations[0].status === 'scaduta', '5. Dopo il termine la controproposta scade.');
  assert.throws(() => acceptAll(out.world, A, id, day(DATE, 9), { election: politiche }), /scaduta/); checks++;
  groups.push('scadenza');
}
// 6. a programme point negotiated on the median: accepting moves the position of the player's party and costs a little in the polls
{
  const tense = structuredClone(three);
  tense.programPositions = { ...(tense.programPositions ?? {}), io: { ambiente: -2 }, fdi: { ambiente: 1 }, lega: { ambiente: 1 } };
  const row = W.commonProgramOf(tense, W.playerAlliance(tense)).find(r => r.id === 'ambiente');
  ok(row.state === 'da negoziare' && row.gap === 3, '6. Ambiente: posizioni distanti 3 punti, da negoziare.');
  const out = propose(tense, { kind: 'punto-comune', theme: 'ambiente' });
  ok(out.countered && out.counter.move?.themeId === 'ambiente' && out.counter.move.value === 1, '6. La controproposta chiede la posizione mediana dei membri.');
  const yes = acceptAll(out.world, A, W.playerAlliance(out.world).negotiations[0].id, DATE, { election: politiche });
  ok(yes.world.programPositions.io.ambiente === 1, '6. Accettata: la posizione del tuo partito si sposta davvero.');
  ok(yes.world.effects.some(e => e.cause === 'compromesso' && e.partyId === 'io'), '6. Una parte degli elettori non segue: effetto sui sondaggi.');
  ok(W.commonProgramOf(yes.world, W.playerAlliance(yes.world)).find(r => r.id === 'ambiente').state === 'concordato', '6. Il tema diventa concordato nel programma comune.');
  groups.push('compromesso sul programma con concessione');
}
// 7. the factors weigh as they should: better ties, a worse record, the stakes of the vote
{
  const base = preview(three, { kind: 'collegi', partyId: 'io', extra: 6 }).answers.find(x => x.partyId === 'fdi').score;
  const warm = structuredClone(three); warm.ties[['io', 'fdi'].sort().join('|')] = 60;
  ok(preview(warm, { kind: 'collegi', partyId: 'io', extra: 6 }).answers.find(x => x.partyId === 'fdi').score > base, '7. Rapporti migliori, disposizione migliore.');
  const burnt = structuredClone(three); W.playerAlliance(burnt).terms = [{ id: 'x', kind: 'incarico', partyId: 'io', status: 'tradito', text: 'vecchio impegno' }];
  const record = W.accordRecord(burnt, 'fdi', 'io');
  ok(record.betrayed === 1 && preview(burnt, { kind: 'collegi', partyId: 'io', extra: 6 }).answers.find(x => x.partyId === 'fdi').score < base, '7. Un accordo tradito pesa sulle risposte successive.');
  const local = preview(three, { kind: 'collegi', partyId: 'io', extra: 6 }, comunale).answers.find(x => x.partyId === 'fdi').score;
  ok(local > base, '7. Alle comunali la posta è più bassa: si concede più facilmente che alle politiche.');
  const scores = [3, 6, 10].map(extra => preview(three, { kind: 'collegi', partyId: 'io', extra }).answers.find(x => x.partyId === 'fdi').score);
  ok(scores[0] > scores[1] && scores[1] > scores[2], '7. Più candidature si chiedono, meno il partner è disposto.');
  groups.push('fattori: rapporti, precedenti, importanza dell’elezione, entità della richiesta');
}
// 8. coordination: a real effect on the opening of the campaign, verified at the vote
{
  const out = propose(three, { kind: 'coordinamento' }, regionale);
  ok(out.accepted && W.playerAlliance(out.world).terms.some(t => t.kind === 'coordinamento' && t.electionType === 'regionale'), '8. Coordinamento accettato per le regionali.');
  const before = W.campaignPollBonus(three, 'regionale', {}, []), after = W.campaignPollBonus(out.world, 'regionale', {}, []);
  ok(after.coordinated && after.alliesTerm > before.alliesTerm, `8. In campagna i voti degli alleati pesano di più (${before.alliesTerm} → ${after.alliesTerm}).`);
  ok(!W.campaignPollBonus(out.world, 'comunale', {}, []).coordinated, '8. Solo per quel tipo di elezione.');
  assert.throws(() => propose(out.world, { kind: 'coordinamento' }, regionale), /già concordato/); checks++;
  groups.push('coordinamento elettorale con effetto sulla campagna');
}
// 9. every commitment is checked at its own election: the general election leaves the others open; a passed local vote settles them against the registered coalition
{
  const local = propose(three, { kind: 'incarico', partyId: 'io', office: 'cultura' }, regionale);
  ok(local.accepted, '9. Incarico regionale concordato.');
  const national = W.settleElectoralTerms(local.world, { coalitions: [{ id: 'c', partyIds: ['io', 'fdi', 'lega'], leaderId: 'fdi' }], quotas: {}, date: politiche.electionDate, election: politiche });
  ok(W.playerAlliance(national.world).terms.find(t => t.electionId === regionale.id).status === 'aperto', '9. Il voto politico non chiude gli impegni delle regionali.');
  ok(!L.buildCoalitions(propose(three, { kind: 'collegi', partyId: 'io', extra: 3 }, regionale).world, { election: politiche }).some(c => c.quotaBoost?.io), '9. Le candidature concordate per le regionali non spostano i collegi delle politiche.');
  const held = { ...regionale, status: 'held' };
  const lapsed = W.settleDueTerms(local.world, { elections: [held], date: day(regionale.electionDate, 3) });
  ok(lapsed.settled[0].outcome === 'decaduto', '9. Senza coalizione registrata l’impegno decade.');
  const reg = W.registerCoalition(local.world, A, regionale, '2027-02-10');
  ok(reg.approved, '9. Coalizione registrata per le regionali.');
  const kept = W.settleDueTerms(reg.world, { elections: [held], date: day(regionale.electionDate, 3) });
  // P2-ALL-3: an office is not kept by the coalition alone; the regional giunta does not record the party of each assessore, so it waits for the appointment and then lapses, with the reason
  const waiting = W.playerAlliance(kept.world).terms.find(t => t.electionId === regionale.id);
  ok(!kept.settled.length && waiting.status === 'nomina-attesa' && waiting.evidence.scope === 'locale', '9. Con la coalizione registrata l’incarico non è dichiarato mantenuto: attende la nomina.');
  const lapsedOffice = W.settleOfficeTerms(kept.world, { date: day(regionale.electionDate, 7 * 9), government: null });
  ok(lapsedOffice.settled[0]?.outcome === 'decaduto' && /non è verificabile/.test(lapsedOffice.settled[0].term.evidence.reason), '9. Senza una nomina verificabile l’incarico locale decade con il motivo (mai «mantenuto»).');
  const pulled = W.withdrawCoalition(reg.world, A, regionale, '2027-02-20');
  const betrayed = W.settleDueTerms(pulled.world, { elections: [held], date: day(regionale.electionDate, 3) });
  ok(betrayed.settled[0].outcome === 'tradito' && W.playerAlliance(betrayed.world).cohesion < W.playerAlliance(pulled.world).cohesion, '9. Coalizione ritirata: l’impegno è tradito, la coesione scende.');
  ok(W.settleDueTerms(reg.world, { elections: [regionale], date: '2027-03-01' }).world === reg.world, '9. Prima del voto nulla si chiude.');
  assert.deepEqual(checkInvariants({ world: kept.world }, { scope: 'world' })?.errors ?? [], []); checks++;
  groups.push('verifica degli impegni alla loro elezione (mantenuto, decaduto, tradito)');
}
// 10. persistence and the deadline of the lists
{
  const out = propose(three, { kind: 'collegi', partyId: 'io', extra: 10 });
  const saved = JSON.parse(JSON.stringify(out.world));
  ok(W.negotiationsOf(saved, A)[0].status === 'controproposta' && W.negotiationsOf(saved, A)[0].answers.length === 2, '10. Il registro sopravvive al salvataggio.');
  const yes = acceptAll(saved, A, saved.alliances.find(a => a.id === A).negotiations[0].id, DATE, { election: politiche });
  ok(W.playerAlliance(yes.world).terms.some(t => t.kind === 'collegi' && t.electionId === politiche.id), '10. E si risponde anche dopo il caricamento.');
  assert.throws(() => propose(three, { kind: 'guida', partyId: 'fdi' }, politiche, day('2027-08-22', 1)), /si sono chiuse/); checks++;
  const late = propose(three, { kind: 'collegi', partyId: 'io', extra: 10 }, politiche, '2027-08-20');
  ok(late.negotiation.expires === '2027-08-22', '10. Vicino al deposito la controproposta scade con le liste.');
  ok(Object.keys(N.TALK_KINDS).length === 5 && Object.values(N.TALK_KINDS).every(k => k.effect && k.approvers), '10. Ogni tipo di trattativa dichiara l’effetto e chi approva.');
  groups.push('persistenza e termine delle liste');
}
// 11. ZIP47 defects (audit P2-ALL-1…5)
{
  const P = await import(`../src/ui/alliance-panels.js${v}`);
  // P2-ALL-1: the leadership agreed for the regional vote is checked on the regional coalition, even after a later accord moved the alliance's banner for the municipal vote
  const w1 = structuredClone(three);
  const al1 = W.playerAlliance(w1);
  al1.terms = [...(al1.terms ?? []), { id: 't-guida-reg', kind: 'guida', partyId: 'io', electionId: regionale.id, status: 'aperto', text: 'Il mio partito guida la coalizione delle regionali', date: DATE, due: regionale.electionDate }];
  al1.leaders = { [regionale.id]: 'io' };
  const reg1 = W.registerCoalition(w1, A, regionale, '2027-02-10');
  ok(reg1.approved && W.playerAlliance(reg1.world).coalitions.find(c => c.electionId === regionale.id).leaderId === 'io', 'P2-ALL-1. La coalizione delle regionali registra il proprio capofila.');
  const moved = structuredClone(reg1.world);
  const al1b = W.playerAlliance(moved);
  al1b.leaderId = 'fdi'; al1b.leaders = { ...al1b.leaders, [comunale.id]: 'fdi' };
  const due1 = W.settleDueTerms(moved, { elections: [{ ...regionale, status: 'held' }], date: day(regionale.electionDate, 3) });
  const guida = due1.settled.find(item => item.term.id === 't-guida-reg');
  ok(guida?.outcome === 'mantenuto' && guida.term.evidence.leaderId === 'io', 'P2-ALL-1. Un accordo di guida per le comunali non fa risultare tradito quello delle regionali.');
  const lost = structuredClone(reg1.world);
  W.playerAlliance(lost).coalitions.find(c => c.electionId === regionale.id).leaderId = 'fdi';
  ok(W.settleDueTerms(lost, { elections: [{ ...regionale, status: 'held' }], date: day(regionale.electionDate, 3) }).settled.find(item => item.term.id === 't-guida-reg')?.outcome === 'tradito', 'P2-ALL-1. Se la coalizione di quella elezione ha un altro capofila, l’impegno è tradito.');
  // P2-ALL-2: one counter-proposal per partner, each answered; nothing accepted implicitly; a contradiction is refused
  const twoCounters = () => {
    const w = structuredClone(three);
    const al = W.playerAlliance(w);
    al.negotiations = [{ id: 'neg-2', key: 'k-2', kind: 'incarico', electionId: politiche.id, electionLabel: politiche.label, proposerId: 'io', beneficiaryId: 'io', request: { kind: 'incarico', partyId: 'io', office: 'economia', text: 'Il mio partito ottiene: Ministero dell’Economia' }, date: DATE, expires: day(DATE, 7), status: 'controproposta', answers: [{ partyId: 'fdi', label: 'Destra A', stance: 'controproposta', score: 0.4 }, { partyId: 'lega', label: 'Destra C', stance: 'controproposta', score: 0.45 }],
      counter: null, counters: [
        { by: 'fdi', byLabel: 'Destra A', terms: [{ kind: 'incarico', partyId: 'io', office: 'lavoro', text: 'Il mio partito ottiene: Ministero del Lavoro' }], text: 'Destra A accetta il Lavoro.', concession: 'Rinunci all’Economia.', status: 'in-attesa' },
        { by: 'lega', byLabel: 'Destra C', terms: [{ kind: 'incarico', partyId: 'lega', office: 'cultura', text: 'Destra C ottiene: Ministero della Cultura' }], text: 'Destra C chiede la Cultura.', concession: 'Cedi la Cultura.', status: 'in-attesa' }
      ], termIds: [], log: [] }];
    al.negotiations[0].counter = al.negotiations[0].counters[0];
    return w;
  };
  const w2 = twoCounters();
  assert.throws(() => W.answerCounter(w2, A, 'neg-2', true, day(DATE, 1), { election: politiche }), /rispondi a ciascuno/); checks++;
  const first = W.answerCounter(w2, A, 'neg-2', true, day(DATE, 1), { election: politiche, by: 'fdi' });
  const mid = W.playerAlliance(first.world).negotiations[0];
  ok(!first.concluded && mid.status === 'controproposta' && mid.termIds.length === 0 && mid.counters[1].recheck === true, 'P2-ALL-2. Accettata una controproposta, l’accordo attende il consenso dell’altro partner (nessun impegno scritto).');
  const second = W.answerCounter(first.world, A, 'neg-2', true, day(DATE, 2), { election: politiche, by: 'lega' });
  const done = W.playerAlliance(second.world);
  ok(second.concluded && done.negotiations[0].status === 'conclusa' && ['lavoro', 'cultura'].every(office => done.terms.some(t => t.kind === 'incarico' && t.office === office && t.counterOf === 'neg-2')), 'P2-ALL-2. Con il consenso di tutti si scrivono le condizioni di ciascun partner.');
  const refused = W.answerCounter(twoCounters(), A, 'neg-2', false, day(DATE, 1), { election: politiche, by: 'lega' });
  const rn = W.playerAlliance(refused.world).negotiations[0];
  ok(rn.status === 'respinta' && rn.counters.find(c => c.by === 'lega').status === 'respinta' && rn.counters.find(c => c.by === 'fdi').status === 'decaduta', 'P2-ALL-2. Respingerne una chiude la trattativa: le altre decadono, ciascuna con il suo stato.');
  const clashing = twoCounters();
  W.playerAlliance(clashing).negotiations[0].counters[1].terms = [{ kind: 'incarico', partyId: 'lega', office: 'lavoro', text: 'Destra C ottiene: Ministero del Lavoro' }];
  const c1 = W.answerCounter(clashing, A, 'neg-2', true, day(DATE, 1), { election: politiche, by: 'fdi' });
  assert.throws(() => W.answerCounter(c1.world, A, 'neg-2', true, day(DATE, 2), { election: politiche, by: 'lega' }), /contraddice/); checks++;
  const real = propose(three, { kind: 'collegi', partyId: 'io', extra: 10 });
  ok(real.negotiation.counters.length === real.answers.filter(a => a.stance === 'controproposta').length && real.negotiation.counters.every(c => c.status === 'in-attesa' && c.by && c.concession), 'P2-ALL-2. Nel motore ogni partner che esita lascia la sua controproposta nel registro.');
  // P2-ALL-4: an accepted accord is an active commitment, not an open negotiation
  ok(P.coalitionStateOf({ id: politiche.id }, { secretary: true, negotiations: [], terms: [{ electionId: politiche.id, status: 'aperto' }] }) === 'accordo-attivo', 'P2-ALL-4. Un accordo accettato non è «Trattativa aperta».');
  ok(P.coalitionStateOf({ id: politiche.id }, { secretary: true, negotiations: [{ electionId: politiche.id, status: 'controproposta' }], terms: [] }) === 'controproposta-da-valutare', 'P2-ALL-4. Una controproposta in attesa è «da valutare».');
  const states = [
    [{ status: 'controproposta' }, [], 'controproposta-da-valutare'], [{ status: 'respinta' }, [], 'respinto'], [{ status: 'scaduta' }, [], 'scaduto'],
    [{ status: 'accettata', termIds: ['a'] }, [{ id: 'a', status: 'aperto' }], 'accordo-attivo'], [{ status: 'conclusa', termIds: ['a'] }, [{ id: 'a', status: 'nomina-attesa' }], 'accordo-attivo'],
    [{ status: 'accettata', termIds: ['a'] }, [{ id: 'a', status: 'mantenuto' }], 'mantenuto'], [{ status: 'accettata', termIds: ['a'] }, [{ id: 'a', status: 'tradito' }], 'tradito'], [{ status: 'accettata', termIds: ['a'] }, [{ id: 'a', status: 'decaduto' }], 'decaduto']
  ];
  ok(states.every(([entry, terms, want]) => P.accordStateOf(entry, terms) === want) && Object.keys(P.ACCORD_STATES).length === 8, 'P2-ALL-4. Otto stati distinti: in attesa, da valutare, attivo, respinto, scaduto, mantenuto, tradito, decaduto.');
  // P2-ALL-5: the coalition label of the scenario chart is never cut to «…guidata da…» and is translated whole
  const pollsSource = fs.readFileSync(new URL('../src/ui/polls-mode.js', import.meta.url), 'utf8');
  ok(/e alleati/.test(pollsSource) && /LED_LABEL/.test(pollsSource), 'P2-ALL-5. Le coalizioni «guidate da» hanno un’etichetta breve completa.');
  const prompt5 = (await import(`../src/data/i18n/en-ui-prompt5.js${v}`)).PHRASES;
  ok(prompt5.some(([it, en]) => it === '{} e alleati' && en === '{1} and allies'), 'P2-ALL-5. L’etichetta breve ha la sua traduzione inglese.');
  groups.push('difetti ZIP47: capofila per elezione, controproposte per partner, nomine reali, stati distinti, etichetta EN');
}
console.log(`Trattative verificate: ${checks} controlli in ${groups.length} gruppi · ${groups.join(' · ')}.`);
