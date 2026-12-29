// Primarie interne del partito (simulazione di gioco, NON la riproduzione della normativa vigente): una vera competizione con candidati, campagna interna, affluenza, voto, ballottaggio e proclamazione.
// Il motore è puro e deterministico: a parità di stato e di seed produce lo stesso esito. Nessun numero è estratto «a caso»: contano consenso interno, preparazione, qualità del candidato, attività
// recenti, rapporti con le aree e mobilitazione degli iscritti; un piccolo scarto di seed (±4 punti di forza) rappresenta soltanto l'imprevisto della giornata.
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const hash = value => [...String(value)].reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 2166136261) || 1;
// Scarto di giornata riproducibile, in [-1, 1], dallo stato (seed + elezione + candidato).
const jitter = key => ((hash(key) % 2001) - 1000) / 1000;

export const PRIMARIES_RULES = Object.freeze({
  runoffThreshold: 50,      // senza il 50% + 1 dei voti validi si va al ballottaggio tra i primi due
  maxRivals: 3,             // sfidanti: le aree interne più forti
  minTurnout: 4,            // % minima degli iscritti che vota, anche con una campagna debole
  maxTurnout: 38,
  jitterPoints: 4,
  campaignWeeks: 2,
  // Sostegni alla candidatura (requisito per CORRERE, distinto dalla vittoria): 1 ogni 200 iscritti, tra 5 e 60; firmano solo gli iscritti con la tessera da almeno una settimana,
  // ciascuno per un solo candidato. La raccolta è simulata (il gioco non ha un registro nominativo degli iscritti) ma deterministica e tracciata: firme raccolte, annullate, valide.
  signatures: Object.freeze({ perMembers: 200, min: 5, max: 60, minTenureWeeks: 1, baseReach: 0.04, reachPerConsensus: 0.22, invalidMin: 0.03, invalidSpread: 0.05 }),
  // Il costo per CHIEDERE le primarie è quello della scelta «Chiedi le primarie» (career-rules.js, selezione-candidati); qui gli effetti del risultato, letti anche dalla guida.
  effects: Object.freeze({ winBase: 5, winMarginMax: 3, lossRunoffClose: -1, lossRunoffCloseShare: 45, loss: -2, renounce: 1 }),
  actions: Object.freeze({
    incontri: { label: 'Incontri con gli iscritti', cost: { politicalCapital: 0, funds: 120 }, prep: 5, turnout: 2, hint: 'Girare le sezioni: preparazione e partecipazione.' },
    dibattito: { label: 'Dibattito tra i candidati', cost: { politicalCapital: 2, funds: 0 }, prep: 6, turnout: 3, hint: 'Un confronto pubblico: pesa la qualità del candidato.' },
    endorsement: { label: 'Cerca un endorsement', cost: { politicalCapital: 3, funds: 0 }, prep: 4, turnout: 0, hint: 'L’appoggio di un’area rivale (la più forte se non ne scegli una): vale quanto il rapporto con quell’area, servono almeno 45.' },
    mobilitazione: { label: 'Mobilita i tuoi iscritti', cost: { politicalCapital: 0, funds: 250 }, prep: 2, turnout: 5, hint: 'Porta più gente ai gazebo: aumenta l’affluenza.' }
  })
});

const num = (value, fallback) => Number.isFinite(value) ? value : fallback;

// Profilo di un candidato: forza = consenso interno + preparazione + qualità + attività, tutto in 0–100.
function strengthOf(candidate) {
  const f = candidate.factors;
  return clamp(f.consensus * 0.34 + f.preparation * 0.2 + f.quality * 0.2 + f.activity * 0.14 + f.relations * 0.12);
}

// Apre le primarie per una specifica elezione. `context` raccoglie i dati reali dello stato (nessun valore inventato):
// { seed, week, electionId, election, level, party:{support,currents,alignedCurrentId,leaderCurrentId}, org:{members,cohesion}, player:{name, popularity, reputation, influence}, relation(id), recentActivities }
export function openPrimaries(context) {
  const { seed = 1, week = 1, electionId, election = 'elezione', level = 'comunale', party = {}, org = {}, player = {} } = context;
  const currents = [...(party.currents ?? [])].sort((a, b) => num(b.strength, 0) - num(a.strength, 0));
  const aligned = party.alignedCurrentId ?? null;
  const relation = context.relation ?? (() => 50);
  const rivals = currents.filter(current => current.id !== aligned).slice(0, PRIMARIES_RULES.maxRivals);
  const members = Math.max(0, num(org.members, 0));
  // Requisiti di partecipazione nel modello di gioco: tessera da almeno una settimana e sostegni raccolti tra gli iscritti (1 ogni 200, tra 5 e 60).
  const S = PRIMARIES_RULES.signatures;
  const signatures = Math.round(clamp(members / S.perMembers, S.min, S.max));
  const eligibleMembers = Math.max(0, Math.round(members - Math.max(0, num(context.recentMembers, 0))));
  const mine = currents.find(current => current.id === aligned) ?? null;
  const supportOf = Math.round(num(party.support, 50));
  const base = {
    id: 'tu', name: player.name ?? 'Tu', currentId: aligned, label: mine ? mine.label : 'Senza area', isPlayer: true,
    profile: { strengths: [], weaknesses: [] },
    factors: {
      consensus: clamp(supportOf * 0.6 + num(mine?.strength, 15) * 1.2 + (aligned && aligned === party.leaderCurrentId ? 8 : 0)),
      preparation: clamp(num(context.prep, 20)),
      quality: clamp((num(player.popularity, 40) + num(player.reputation, 50) + num(player.influence, 30)) / 3),
      activity: clamp(num(context.recentActivities, 0) * 12),
      relations: clamp(mine ? relation(mine.id) : 45)
    }
  };
  const candidates = [base, ...rivals.map(current => {
    const lead = current.id === party.leaderCurrentId;
    const factors = {
      consensus: clamp(num(current.strength, 20) * 1.6 + (lead ? 12 : 0) + (supportOf - 50) * 0.2),
      preparation: clamp(28 + num(current.profile?.initiative, 0.5) * 30 + (lead ? 8 : 0)),
      quality: clamp(40 + num(current.profile?.loyalty, 0.6) * 25 + num(current.profile?.negotiation, 0.5) * 15),
      activity: clamp(18 + num(current.profile?.initiative, 0.5) * 40),
      relations: clamp(relation(current.id))
    };
    return { id: current.id, name: `Candidato di ${current.label}`, currentId: current.id, label: current.label, isPlayer: false, simulated: true, profile: { strengths: [], weaknesses: [] }, factors };
  })];
  // La raccolta dei sostegni: ogni candidato raggiunge una quota degli iscritti eleggibili che cresce con il consenso interno; una firma per iscritto (se la somma supera
  // gli eleggibili le raccolte sono ridotte in proporzione); una piccola quota è annullata alla verifica (tessera troppo recente, firma doppia). Chi non raggiunge la soglia non corre.
  const gross = candidates.map(candidate => Math.min(eligibleMembers, Math.round(eligibleMembers * clamp(S.baseReach + candidate.factors.consensus / 100 * S.reachPerConsensus, 0, 1))));
  const total = gross.reduce((sum, value) => sum + value, 0);
  const scale = total > eligibleMembers && total > 0 ? eligibleMembers / total : 1;
  candidates.forEach((candidate, index) => {
    const collected = Math.floor(gross[index] * scale);
    const rate = S.invalidMin + (hash(`${seed}|${electionId}|${candidate.id}|firme`) % 1000) / 1000 * S.invalidSpread;
    const invalid = Math.round(collected * rate);
    candidate.signatures = { required: signatures, collected, invalid, valid: collected - invalid, ok: collected - invalid >= signatures };
  });
  const excluded = candidates.filter(candidate => !candidate.isPlayer && !candidate.signatures.ok).map(candidate => ({ id: candidate.id, name: candidate.name, label: candidate.label, valid: candidate.signatures.valid, reason: `${candidate.signatures.valid} sostegni validi su ${signatures} richiesti` }));
  const running = candidates.filter(candidate => candidate.isPlayer || candidate.signatures.ok);
  const names = { consensus: 'consenso interno', preparation: 'preparazione', quality: 'qualità del candidato', activity: 'attività recenti', relations: 'rapporti con le aree' };
  for (const candidate of running) {
    const ranked = Object.entries(candidate.factors).sort((a, b) => b[1] - a[1]);
    candidate.profile.strengths = ranked.slice(0, 2).map(([key]) => names[key]);
    candidate.profile.weaknesses = ranked.slice(-1).map(([key]) => names[key]);
  }
  return {
    version: 1, source: 'simulazione', id: electionId, election, level, status: 'campagna',
    openedWeek: week, voteWeek: week + PRIMARIES_RULES.campaignWeeks, seed,
    rules: { signatures, runoff: true, runoffThreshold: PRIMARIES_RULES.runoffThreshold, campaignWeeks: PRIMARIES_RULES.campaignWeeks, minTenureWeeks: S.minTenureWeeks, eligibility: 'Iscritto al partito da almeno una settimana, con i sostegni validi richiesti tra gli iscritti (una firma per iscritto).' },
    eligible: { ok: running.some(candidate => candidate.isPlayer && candidate.signatures.ok), signatures, members, eligibleMembers, collected: base.signatures.collected, invalid: base.signatures.invalid, valid: base.signatures.valid, simulated: true, checkedWeek: week },
    candidates: running, excluded, actions: [], prep: num(context.prep, 20), turnoutBoost: 0, spent: { funds: 0, politicalCapital: 0 }, result: null
  };
}

// Un'azione di campagna interna: costi veri (fondi, capitale politico) ed effetti dichiarati. Restituisce { ok, reason?, cost }.
export function primariesAction(primaries, kind, { funds = 0, politicalCapital = 0, week = primaries.openedWeek, targetId = null } = {}) {
  const action = PRIMARIES_RULES.actions[kind];
  if (!action) return { ok: false, reason: 'Azione sconosciuta.' };
  if (primaries.status !== 'campagna') return { ok: false, reason: 'La campagna interna è chiusa.' };
  if (week >= primaries.voteWeek) return { ok: false, reason: 'È il giorno del voto: la campagna è finita.' };
  if (primaries.actions.some(entry => entry.kind === kind && entry.week === week)) return { ok: false, reason: 'Questa azione è già stata fatta questa settimana.' };
  if (funds < action.cost.funds) return { ok: false, reason: `Servono ${action.cost.funds} € dalla cassa del partito.` };
  if (politicalCapital < action.cost.politicalCapital) return { ok: false, reason: `Servono ${action.cost.politicalCapital} di capitale politico.` };
  const me = primaries.candidates.find(candidate => candidate.isPlayer);
  let gain = action.prep;
  let target = null;
  if (kind === 'endorsement') {
    const rivals = primaries.candidates.filter(c => !c.isPlayer);
    // l'area scelta dal giocatore (targetId) se è in gara; altrimenti la più forte
    target = rivals.find(c => c.id === targetId) ?? [...rivals].sort((a, b) => b.factors.consensus - a.factors.consensus)[0] ?? null;
    if (!target) return { ok: false, reason: 'Non ci sono aree rivali in gara a cui chiedere un appoggio.' };
    // Un appoggio vale quanto i rapporti con QUELL'area: senza buoni rapporti l'endorsement non arriva.
    const bond = Number.isFinite(target.factors.relations) ? target.factors.relations : 50;
    if (bond < 45) return { ok: false, reason: `I rapporti con ${target.label} non bastano per un appoggio (${Math.round(bond)}, servono almeno 45).`, cost: { funds: 0, politicalCapital: 0 } };
    gain = Math.round(action.prep + (bond - 45) / 8);
    target.factors.consensus = clamp(target.factors.consensus - 3);
  }
  me.factors.preparation = clamp(me.factors.preparation + gain);
  me.factors.activity = clamp(me.factors.activity + 6);
  primaries.prep = me.factors.preparation;
  primaries.turnoutBoost += action.turnout;
  primaries.actions.push({ kind, week, gain, target: target?.id ?? null, targetLabel: target?.label ?? null, cost: { ...action.cost } });
  primaries.spent = { funds: (primaries.spent?.funds ?? 0) + action.cost.funds, politicalCapital: (primaries.spent?.politicalCapital ?? 0) + action.cost.politicalCapital };
  return { ok: true, cost: { ...action.cost }, gain, label: action.label, target: target?.label ?? null };
}

// Il voto: affluenza, voti per candidato, eventuale ballottaggio, proclamazione. Deterministico.
export function resolvePrimaries(primaries, { members = 0, cohesion = 50, mobilization = 0 } = {}) {
  if (primaries.result) return primaries.result;
  const rules = PRIMARIES_RULES;
  const strength = new Map(primaries.candidates.map(candidate => [candidate.id, strengthOf(candidate) + jitter(`${primaries.seed}|${primaries.id}|${candidate.id}`) * rules.jitterPoints]));
  // Affluenza: una base legata alla coesione del partito, più campagna e mobilitazione. Nessun candidato la decide da solo.
  const turnoutPct = round1(clamp(8 + (cohesion - 50) / 6 + mobilization / 10 + primaries.turnoutBoost + primaries.candidates.length * 1.5, rules.minTurnout, rules.maxTurnout));
  const voters = Math.round(Math.max(0, members) * turnoutPct / 100);
  const split = pool => {
    const total = pool.reduce((sum, candidate) => sum + Math.max(1, strength.get(candidate.id)) ** 2, 0);
    return pool.map(candidate => ({ id: candidate.id, name: candidate.name, label: candidate.label, isPlayer: candidate.isPlayer, share: round1(Math.max(1, strength.get(candidate.id)) ** 2 / total * 100) }));
  };
  const first = split(primaries.candidates).sort((a, b) => b.share - a.share);
  first.forEach(entry => { entry.votes = Math.round(voters * entry.share / 100); });
  const rounds = [{ round: 1, voters, turnoutPct, results: first }];
  let winner = first[0], runoff = false;
  if (first.length > 1 && first[0].share <= rules.runoffThreshold) {
    runoff = true;
    // Al secondo turno i voti degli esclusi passano ai due finalisti in proporzione alla vicinanza (differenza di consenso interno): nessun trasferimento è casuale.
    const byId = new Map(primaries.candidates.map(candidate => [candidate.id, candidate]));
    const finalists = first.slice(0, 2).map(entry => ({ ...entry }));
    for (const out of first.slice(2)) {
      const affinity = finalists.map(finalist => 100 - Math.abs(byId.get(out.id).factors.consensus - byId.get(finalist.id).factors.consensus));
      const total = affinity[0] + affinity[1] || 1;
      finalists.forEach((finalist, index) => { finalist.share = round1(finalist.share + out.share * affinity[index] / total); });
    }
    const secondVoters = Math.round(voters * 0.9);
    const leaning = finalists.sort((a, b) => b.share - a.share);
    leaning.forEach(entry => { entry.votes = Math.round(secondVoters * entry.share / 100); });
    rounds.push({ round: 2, voters: secondVoters, turnoutPct: round1(turnoutPct * 0.9), results: leaning });
    winner = leaning[0];
  }
  const me = primaries.candidates.find(candidate => candidate.isPlayer);
  const mine = rounds[rounds.length - 1].results.find(entry => entry.isPlayer);
  const playerWon = winner.isPlayer;
  const reasons = [];
  if (me) {
    const ranked = Object.entries(me.factors).sort((a, b) => b[1] - a[1]);
    reasons.push(`Punto forte: ${{ consensus: 'consenso interno', preparation: 'preparazione', quality: 'qualità del candidato', activity: 'attività recenti', relations: 'rapporti con le aree' }[ranked[0][0]]} (${Math.round(ranked[0][1])}).`);
    const weakest = ranked[ranked.length - 1];
    reasons.push(`Punto debole: ${{ consensus: 'consenso interno', preparation: 'preparazione', quality: 'qualità del candidato', activity: 'attività recenti', relations: 'rapporti con le aree' }[weakest[0]]} (${Math.round(weakest[1])}).`);
  }
  reasons.push(`Affluenza ${String(turnoutPct).replace('.', ',')}% degli iscritti (${voters.toLocaleString('it-IT')} votanti).`);
  if (runoff) reasons.push('Nessuno ha superato il 50%: ballottaggio tra i primi due.');
  primaries.status = 'chiuse';
  primaries.result = { rounds, runoff, winnerId: winner.id, winnerName: winner.name, winnerLabel: winner.label, playerWon, playerShare: mine?.share ?? 0, reasons, closedWeek: primaries.voteWeek };
  return primaries.result;
}

// Effetto sul partito, dichiarato e limitato (stessa scala del metodo «primarie» di prima: +5 / −2 sulla candidatura).
export function primariesEffects(result) {
  const E = PRIMARIES_RULES.effects;
  const margin = result.playerWon ? Math.min(E.winMarginMax, Math.max(0, (result.playerShare - 50) / 10)) : 0;
  return {
    bonus: result.playerWon ? Math.round(E.winBase + margin) : result.runoff && result.playerShare >= E.lossRunoffCloseShare ? E.lossRunoffClose : E.loss,
    cohesion: result.playerWon ? 1 : result.runoff ? -2 : -1,
    members: result.runoff ? 1 : 0,
    relationWinner: result.playerWon ? 0 : 3
  };
}

