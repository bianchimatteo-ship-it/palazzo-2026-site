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
  actions: Object.freeze({
    incontri: { label: 'Incontri con gli iscritti', cost: { politicalCapital: 0, funds: 120 }, prep: 5, turnout: 2, hint: 'Girare le sezioni: preparazione e partecipazione.' },
    dibattito: { label: 'Dibattito tra i candidati', cost: { politicalCapital: 2, funds: 0 }, prep: 6, turnout: 3, hint: 'Un confronto pubblico: pesa la qualità del candidato.' },
    endorsement: { label: 'Cerca un endorsement', cost: { politicalCapital: 3, funds: 0 }, prep: 4, turnout: 0, hint: 'Un appoggio dell’area più forte: vale quanto il rapporto con quell’area.' },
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
  const signatures = Math.round(clamp(members / 200, 5, 60));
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
  const names = { consensus: 'consenso interno', preparation: 'preparazione', quality: 'qualità del candidato', activity: 'attività recenti', relations: 'rapporti con le aree' };
  for (const candidate of candidates) {
    const ranked = Object.entries(candidate.factors).sort((a, b) => b[1] - a[1]);
    candidate.profile.strengths = ranked.slice(0, 2).map(([key]) => names[key]);
    candidate.profile.weaknesses = ranked.slice(-1).map(([key]) => names[key]);
  }
  return {
    version: 1, source: 'simulazione', id: electionId, election, level, status: 'campagna',
    openedWeek: week, voteWeek: week + PRIMARIES_RULES.campaignWeeks, seed,
    rules: { signatures, runoff: true, runoffThreshold: PRIMARIES_RULES.runoffThreshold, eligibility: 'Iscritto al partito, con i sostegni richiesti tra gli iscritti.' },
    eligible: { ok: members >= signatures, signatures, members },
    candidates, actions: [], prep: num(context.prep, 20), turnoutBoost: 0, result: null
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
  if (kind === 'endorsement') {
    const strongest = [...primaries.candidates].filter(c => !c.isPlayer).sort((a, b) => b.factors.consensus - a.factors.consensus)[0];
    // Un appoggio vale quanto i rapporti: senza buoni rapporti con l'area più forte l'endorsement non arriva.
    if (!strongest || me.factors.relations < 45) return { ok: false, reason: 'I rapporti con l’area più forte non bastano per un appoggio (servono almeno 45).', cost: { funds: 0, politicalCapital: 0 } };
    gain = Math.round(action.prep + (me.factors.relations - 45) / 8);
    if (strongest) strongest.factors.consensus = clamp(strongest.factors.consensus - 3);
  }
  me.factors.preparation = clamp(me.factors.preparation + gain);
  me.factors.activity = clamp(me.factors.activity + 6);
  primaries.prep = me.factors.preparation;
  primaries.turnoutBoost += action.turnout;
  primaries.actions.push({ kind, week, gain, target: targetId });
  return { ok: true, cost: { ...action.cost }, gain, label: action.label };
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
  const margin = result.playerWon ? Math.min(3, Math.max(0, (result.playerShare - 50) / 10)) : 0;
  return {
    bonus: result.playerWon ? Math.round(5 + margin) : result.runoff && result.playerShare >= 45 ? -1 : -2,
    cohesion: result.playerWon ? 1 : result.runoff ? -2 : -1,
    members: result.runoff ? 1 : 0,
    relationWinner: result.playerWon ? 0 : 3
  };
}
