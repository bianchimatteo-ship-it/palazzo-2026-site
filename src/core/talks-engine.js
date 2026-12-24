// The negotiations of the career, with their phases: a proposal, what the other side asks for, the counter-proposals, a compromise or a concession, a condition, a deadline; then an agreement that both sides have to
// keep, or a break. With a party, a parliamentary group or a politician. The other side decides on interests, relations, position, strength, programme and convenience: the same factors are shown to the player, and
// the same state gives the same answer. An agreement always moves something the engines already read (relations, the vote on a bill, who belongs to a party, the figures of the player) and is judged at its deadline.
// Kept in game.talks = { open: [talk], pacts: [agreement], closed: [summary], seq }.
import { AREA_BY_ID, POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261224-13';
import { groupProfile } from './parliament-engine.js?v=20261224-13';

export const TALK_RULES = Object.freeze({ open: 3, pacts: 6, closed: 24, rounds: 6, moves: 2, expires: 5, accept: 0.6, near: 0.36, gap: 6 });
export const PHASES = Object.freeze([['proposta', 'Proposta'], ['richiesta', 'Richiesta'], ['controproposta', 'Controproposta'], ['compromesso', 'Compromesso'], ['esito', 'Accordo o rottura']]);
// What can be asked, to whom, what it changes when it is agreed and what is checked at the deadline.
export const SUBJECTS = Object.freeze({
  'non-attacco': { kind: 'partito', label: 'Patto di non aggressione', icon: 'shield', weeks: 16, base: 0.52, gives: ['rapporti più stabili', 'meno attacchi pubblici'], detail: 'Per qualche mese le due forze non si attaccano in pubblico.' },
  legge: { kind: 'partito', label: 'Sostegno a una tua legge', icon: 'law', weeks: 14, base: 0.4, needsLaw: true, gives: ['i suoi gruppi votano la legge'], detail: 'I gruppi del partito si impegnano a votare una tua proposta.' },
  tema: { kind: 'partito', label: 'Fronte comune su un tema', icon: 'target', weeks: 20, base: 0.5, needsArea: true, gives: ['influenza', 'rapporti'], detail: 'Le due forze portano avanti lo stesso tema, ognuna con i suoi voti.' },
  voto: { kind: 'gruppo', label: 'Voto favorevole su una legge', icon: 'ballot', weeks: 14, base: 0.44, needsLaw: true, gives: ['il gruppo vota a favore'], detail: 'Il gruppo si impegna sul voto in Aula.' },
  collaborazione: { kind: 'gruppo', label: 'Collaborazione in commissione', icon: 'users', weeks: 18, base: 0.55, gives: ['rapporti con il gruppo', 'influenza'], detail: 'Meno ostruzionismo e testi preparati insieme.' },
  sostegno: { kind: 'politico', label: 'Dichiarazione a tuo favore', icon: 'megaphone', weeks: 10, base: 0.42, gives: ['popolarità', 'reputazione'], detail: 'Una figura di un altro partito parla bene di te in pubblico.' },
  mediazione: { kind: 'politico', label: 'Mediazione con il suo partito', icon: 'link', weeks: 10, base: 0.52, gives: ['rapporti con il suo partito'], detail: 'Porta le tue ragioni dentro il suo partito.' },
  passaggio: { kind: 'politico', label: 'Ingresso nel tuo partito', icon: 'route', weeks: 26, base: 0.12, needsLead: true, gives: ['un nome noto', 'consenso'], detail: 'Lascia il suo partito e aderisce al tuo. Il suo partito non lo dimentica.' }
});
// What can be put on the table. `pays` is taken when the agreement is signed; `owes` is a commitment the game checks at the deadline.
export const CONCESSIONS = Object.freeze({
  capitale: { label: 'Peso politico', icon: 'scales', detail: 'Spendi 3 punti di capitale politico alla firma.', worth: 0.1, pays: { capital: 3 } },
  visibilita: { label: 'Iniziativa insieme', icon: 'mic', detail: 'Un’uscita pubblica comune: un giorno del tuo tempo, notorietà anche per loro.', worth: 0.11, pays: { ap: 1 } },
  tema: { label: 'Un loro tema', icon: 'target', detail: 'Ti impegni a presentare una legge o a pubblicare una proposta su un tema a cui tengono.', worth: 0.2, owes: true },
  coesione: { label: 'Un passo indietro del tuo partito', icon: 'flag', detail: 'Rinunci a una posizione: la coesione del tuo partito scende di 3.', worth: 0.13, pays: { cohesion: 3 }, needsParty: true }
});
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round2 = value => Math.round(value * 100) / 100;
const round1 = value => Math.round(value * 10) / 10;
const clone = value => typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const hash = text => [...String(text)].reduce((n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0, 2166136261);
const chance = text => { let n = hash(text); n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0; return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const areaLabel = id => AREA_BY_ID[id]?.label ?? id;
export const talksOf = game => ({ open: [], pacts: [], closed: [], seq: 0, ...(game?.talks ?? {}) });

// ---------- who can be met ----------
const ownParty = s => s.world?.parties?.find(item => item.isPlayer) ?? null;
const activeParties = s => (s.world?.parties ?? []).filter(item => item.active !== false && !item.isPlayer);
const shareOf = (s, id) => Number(s.world?.polls?.at(-1)?.results?.find(row => row.partyId === id)?.share ?? s.world?.parties?.find(item => item.id === id)?.baseline ?? 0);
export const allGroups = s => Object.entries(s.parliament?.chambers ?? {}).flatMap(([chamber, data]) => (data?.groups ?? []).map(group => ({ ...group, chamber })));
// the subjects a party cares about: those of its groups when it has them, else the ones that suit its position
const LEANINGS = { left: ['welfare', 'lavoro', 'ambiente', 'sanita', 'scuola'], centre: ['europa', 'industria', 'infrastrutture', 'giustizia', 'universita'], right: ['sicurezza', 'fisco', 'industria', 'immigrazione', 'agricoltura'] };
function likesOf(axis, key) {
  const pool = LEANINGS[axis <= -1 ? 'left' : axis >= 1 ? 'right' : 'centre'].filter(id => AREA_BY_ID[id]), all = pool.length ? pool : POLICY_AREAS.slice(0, 5).map(item => item.id), at = hash(key) % all.length;
  return [all[at], all[(at + 1) % all.length], all[(at + 2) % all.length]];
}
export function counterparts(s) {
  const me = ownParty(s), strongest = Math.max(1, ...activeParties(s).map(item => shareOf(s, item.id)));
  const gap = axis => Number.isFinite(me?.axis) && Number.isFinite(axis) ? Math.abs(me.axis - axis) : 2;
  const parties = activeParties(s).filter(item => shareOf(s, item.id) >= 0.8).map(item => ({ kind: 'partito', id: item.id, partyId: item.id, label: item.label, relation: clamp(Math.round(50 + Number(item.playerRelation ?? 0) / 2), 0, 100), distance: gap(item.axis), weight: clamp(shareOf(s, item.id) / strongest, 0, 1), size: `${String(round1(shareOf(s, item.id))).replace('.', ',')}% nei sondaggi`, likes: likesOf(Number(item.axis ?? 0), item.id), grudge: Boolean(me && s.world?.grudges?.[[item.id, me.id].sort().join('|')]) })).sort((a, b) => b.weight - a.weight).slice(0, 14);
  const mine = s.parliament?.player?.groupId ?? null, seats = allGroups(s), most = Math.max(1, ...seats.map(item => item.simulatedSeats ?? 0));
  const groups = mine ? seats.filter(item => item.groupId !== mine && item.chamber === s.parliament.player.chamber && (item.simulatedSeats ?? 0) > 0).map(item => { const party = s.world?.parties?.find(entry => entry.id === item.partyId); return { kind: 'gruppo', id: item.groupId, partyId: item.partyId ?? null, label: item.officialName ?? item.label ?? item.groupId, relation: Math.round(s.parliament.relations?.[item.groupId]?.value ?? 50), distance: gap(item.axis ?? party?.axis), weight: clamp((item.simulatedSeats ?? 0) / most, 0, 1), size: `${item.simulatedSeats} seggi`, likes: groupProfile(item).likes.slice(0, 3), grudge: false }; }).sort((a, b) => b.weight - a.weight) : [];
  const people = (s.people?.figures ?? []).filter(item => item.status === 'attivo' && item.partyId !== me?.id).map(item => { const party = s.world?.parties?.find(entry => entry.id === item.partyId); return { kind: 'politico', id: item.id, partyId: item.partyId, label: item.name, role: item.role, relation: clamp(Math.round(item.bond - item.grievance * 0.4), 0, 100), distance: gap(party?.axis), weight: clamp(item.popularity / 100, 0, 1), size: `${party?.label ?? 'altro partito'}, popolarità ${Math.round(item.popularity)}`, likes: likesOf(Number(party?.axis ?? 0), item.id), grudge: item.grievance >= 40, loyalty: item.loyalty, ambition: item.progress ?? 0 }; });
  return { partito: parties, gruppo: groups, politico: people };
}
export const counterpartOf = (s, kind, id) => counterparts(s)[kind]?.find(item => item.id === id) ?? null;
export const openLaws = s => (s.parliament?.laws ?? []).filter(law => !['approved', 'rejected', 'lapsed', 'withdrawn'].includes(law.stage) && (law.sponsor ? law.sponsor.kind === 'giocatore' : true));

// ---------- how the other side judges what is on the table ----------
export function judgeTalk(s, talk) {
  const other = counterpartOf(s, talk.kind, talk.withId), spec = SUBJECTS[talk.subject];
  if (!other || !spec) return null;
  const factors = [], push = (id, label, delta) => { if (Math.abs(delta) >= 0.01) factors.push({ id, label, delta: round2(delta) }); };
  const mine = shareOf(s, ownParty(s)?.id), theirs = other.kind === 'partito' ? shareOf(s, other.id) : null, law = talk.lawId ? (s.parliament?.laws ?? []).find(item => item.id === talk.lawId) : null, area = talk.area ?? law?.policy?.area ?? law?.category ?? null;
  push('interesse', 'Interesse per quello che chiedi', spec.base - 0.5);
  push('rapporti', `Rapporti con te (${other.relation}/100)`, (other.relation - 50) / 170);
  push('posizione', other.distance <= 1 ? 'Posizioni politiche vicine' : 'Posizioni politiche lontane', other.distance <= 1 ? 0.07 : -0.05 * (other.distance - 1));
  if (area) push('programma', other.likes.includes(area) ? `Tengono a: ${areaLabel(area).toLowerCase()}` : `Non è un loro tema: ${areaLabel(area).toLowerCase()}`, other.likes.includes(area) ? 0.13 : -0.04);
  if (theirs !== null && mine) push('forza', mine >= theirs ? 'Il tuo partito pesa quanto il loro o di più' : 'Il loro partito pesa più del tuo', clamp((mine - theirs) / 60, -0.08, 0.08));
  if (talk.subject === 'passaggio') { push('fedelta', `Fedeltà al suo partito (${Math.round(other.loyalty)}/100)`, (55 - other.loyalty) / 90); push('ambizione', 'Cerca più spazio', other.ambition / 500); if (other.role === 'leader') push('ruolo', 'Guida il suo partito', -0.35); }
  if (other.grudge) push('rancore', 'Non ha dimenticato uno scontro', -0.15);
  const kept = talksOf(s.game).closed.filter(item => item.withId === other.id && item.mine === 'mantenuto').length, broken = talksOf(s.game).closed.filter(item => item.withId === other.id && item.mine === 'tradito').length;
  if (kept || broken) push('precedenti', `Accordi passati con te: ${kept} mantenuti, ${broken} traditi`, Math.min(0.12, kept * 0.05) - broken * 0.14);
  for (const item of talk.offer ?? []) push(`offre-${item.id}${item.area ?? ''}`, `Offri: ${CONCESSIONS[item.id].label.toLowerCase()}${item.area ? ` (${areaLabel(item.area).toLowerCase()})` : ''}`, CONCESSIONS[item.id].worth * (item.area ? (other.likes.includes(item.area) ? 1 : 0.35) : item.id === 'visibilita' ? 1.35 - other.weight * 0.6 : 1));
  if (talk.condition) push('condizione', 'Chiedi una verifica a metà accordo', -0.07);
  if (talk.half) push('ridotto', 'Accordo ridotto: metà durata, metà effetti', 0.13);
  if (talk.pushed) push('insistenza', 'Hai insistito', talk.pushed);
  const mood = round2((chance(`${s.career?.id ?? 'carriera'}|${talk.id}|umore`) - 0.5) * 0.1); push('momento', mood > 0 ? 'Momento favorevole' : 'Momento poco favorevole', mood);
  const score = round2(clamp(0.5 + factors.reduce((sum, item) => sum + item.delta, 0), 0.02, 0.97));
  return { score, stance: score >= TALK_RULES.accept ? 'accetta' : score >= TALK_RULES.near ? 'tratta' : 'rifiuta', factors: factors.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)), other };
}
// What they would like to receive next: the concession still off the table that is worth most to them.
function wantFrom(s, talk, other) {
  const taken = new Set((talk.offer ?? []).map(item => item.id)), list = [];
  if (!taken.has('tema')) list.push({ id: 'tema', area: other.likes[0], value: 0.2 });
  if (!taken.has('coesione') && s.game?.party) list.push({ id: 'coesione', value: 0.13 });
  if (!taken.has('visibilita')) list.push({ id: 'visibilita', value: 0.11 * (1.35 - other.weight * 0.6) });
  if (!taken.has('capitale')) list.push({ id: 'capitale', value: 0.1 });
  return list.sort((a, b) => b.value - a.value);
}
const say = (talk, week, who, phase, text) => { talk.history.push({ week, who, phase, text }); if (talk.history.length > 24) talk.history.splice(0, talk.history.length - 24); };
const wantText = want => want ? `${CONCESSIONS[want.id].label.toLowerCase()}${want.area ? ` su ${areaLabel(want.area).toLowerCase()}` : ''}` : '';
// The answer of the other side to what is on the table now.
function answer(s, talk, week) {
  const judged = judgeTalk(s, talk), other = judged.other;
  talk.score = judged.score;
  if (judged.stance === 'accetta') { talk.phase = 'compromesso'; talk.turn = 'firma'; talk.ask = null; say(talk, week, 'loro', 'compromesso', `${other.label}: su queste basi si può firmare.`); return; }
  if (talk.patience <= 0 || talk.round >= TALK_RULES.rounds) { talk.phase = 'esito'; talk.turn = 'rottura'; return; }
  const wants = wantFrom(s, talk, other), missing = TALK_RULES.accept - judged.score;
  // near: a precise price; far: a request that is larger than one concession, and it says what holds it back
  if (judged.stance === 'tratta' && wants.length) {
    const enough = wants.find(item => item.value >= missing) ?? wants[0];
    talk.phase = 'controproposta'; talk.turn = 'tu'; talk.ask = [{ id: enough.id, ...(enough.area ? { area: enough.area } : {}) }];
    say(talk, week, 'loro', 'controproposta', `${other.label}: accetta se aggiungi ${wantText(enough)}.`);
  } else {
    talk.phase = 'richiesta'; talk.turn = 'tu'; talk.ask = wants.slice(0, 2).map(item => ({ id: item.id, ...(item.area ? { area: item.area } : {}) }));
    const worst = judged.factors.filter(item => item.delta < 0)[0];
    say(talk, week, 'loro', 'richiesta', `${other.label}: così no${worst ? `. Pesa questo: ${worst.label.toLowerCase()}` : ''}.${talk.ask.length ? ` Chiede ${talk.ask.map(wantText).join(' e ')}.` : ''}`);
  }
}

// ---------- the moves of the player (each returns the new game and what the other engines must record) ----------
const start = game => { const next = clone(game); next.talks = clone(talksOf(next)); return next; };
export function talkProblem(s, { kind, withId, subject, lawId = null, area = null, isLeader = false } = {}) {
  const spec = SUBJECTS[subject], other = spec && spec.kind === kind ? counterpartOf(s, kind, withId) : null, talks = talksOf(s.game), week = s.game?.week?.index ?? 0;
  if (!spec || spec.kind !== kind) return 'Scegli che cosa vuoi ottenere.';
  if (!other) return kind === 'gruppo' ? 'Per trattare con i gruppi serve un seggio con un gruppo.' : 'Interlocutore non disponibile.';
  if (talks.open.length >= TALK_RULES.open) return `Hai già ${TALK_RULES.open} trattative aperte: chiudine una.`;
  if (talks.open.some(item => item.withId === withId)) return 'State già trattando.';
  if (talks.pacts.filter(item => item.status === 'attivo').length >= TALK_RULES.pacts) return `Hai già ${TALK_RULES.pacts} accordi da rispettare.`;
  if (talks.pacts.some(item => item.status === 'attivo' && item.withId === withId && item.subject === subject)) return 'Avete già un accordo su questo.';
  const last = talks.closed.find(item => item.withId === withId && item.outcome === 'rottura');
  if (last && week - last.week < TALK_RULES.gap) return `Avete rotto da poco: riprova tra ${TALK_RULES.gap - (week - last.week)} settimane.`;
  if (spec.needsLaw && !openLaws(s).some(item => item.id === lawId)) return openLaws(s).length ? 'Scegli una tua legge ancora in discussione.' : 'Serve una tua legge in discussione in Parlamento.';
  if (spec.needsArea && !AREA_BY_ID[area]) return 'Scegli il tema.';
  if (spec.needsLead && (!isLeader || !s.game?.party)) return 'Serve guidare un partito.';
  if ((s.game.resources?.politicalCapital ?? 0) < 1) return 'Serve un punto di capitale politico.';
  if ((s.game.week?.ap ?? 0) < 1) return 'Serve un giorno libero questa settimana.';
  return null;
}
export function openTalk(s, request) {
  const problem = talkProblem(s, request); if (problem) throw new Error(problem);
  const game = start(s.game), week = game.week.index, spec = SUBJECTS[request.subject], other = counterpartOf(s, request.kind, request.withId), law = openLaws(s).find(item => item.id === request.lawId);
  game.week = { ...game.week, ap: game.week.ap - 1 }; game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital - 1 };
  game.talks.seq += 1;
  const talk = { id: `trattativa-${game.talks.seq}`, kind: request.kind, withId: other.id, partyId: other.partyId, label: other.label, subject: request.subject, lawId: spec.needsLaw ? request.lawId : null, lawTitle: law?.title ?? null, area: spec.needsArea ? request.area : null, openedWeek: week, expiresWeek: week + TALK_RULES.expires, moveWeek: week, moves: 0, round: 1, patience: Math.round(clamp(45 + (other.relation - 50) * 0.5, 20, 80)), pushed: 0, offer: [], ask: [], condition: false, half: false, phase: 'proposta', turn: 'loro', score: 0, history: [] };
  say(talk, week, 'tu', 'proposta', `Proponi: ${spec.label.toLowerCase()}${law ? ` («${law.title}»)` : talk.area ? ` (${areaLabel(talk.area).toLowerCase()})` : ''}.`);
  game.talks.open.push(talk);
  answer({ ...s, game }, talk, week);
  return closeIfOver({ ...s, game }, game, talk);
}
export const MOVES = Object.freeze({
  concedi: { label: 'Aggiungi una concessione', detail: 'Metti sul tavolo qualcosa a cui tengono.' },
  insisti: { label: 'Insisti', detail: 'Difendi la tua richiesta: può convincerli o stancarli.' },
  riduci: { label: 'Proponi un accordo ridotto', detail: 'Metà durata e metà effetti: è più facile che firmino.' },
  condizione: { label: 'Chiedi una verifica', detail: 'A metà accordo si controlla. Chi non rispetta paga di più, ma accettano meno volentieri.' },
  ritira: { label: 'Togli una concessione', detail: 'Ritiri qualcosa: perdono pazienza.' }
});
export function moveTalk(s, talkId, move, { concession = null, area = null, influence = 40 } = {}) {
  const game = start(s.game), week = game.week.index, talk = game.talks.open.find(item => item.id === talkId);
  if (!talk) throw new Error('Questa trattativa è già chiusa.');
  if (!MOVES[move]) throw new Error('Mossa non riconosciuta.');
  const other = counterpartOf(s, talk.kind, talk.withId); if (!other) throw new Error('L’interlocutore non c’è più.');
  if (talk.moveWeek !== week) { talk.moveWeek = week; talk.moves = 0; }
  if (talk.moves >= TALK_RULES.moves) throw new Error('Per questa settimana basta: danno una risposta la prossima.');
  if (move === 'concedi') {
    const spec = CONCESSIONS[concession]; if (!spec) throw new Error('Scegli che cosa concedere.');
    if (talk.offer.some(item => item.id === concession)) throw new Error('È già sul tavolo.');
    if (spec.needsParty && !s.game.party) throw new Error('Serve un partito.');
    if (concession === 'tema' && !AREA_BY_ID[area]) throw new Error('Scegli il tema.');
    talk.offer.push({ id: concession, ...(concession === 'tema' ? { area } : {}) }); talk.patience = Math.min(90, talk.patience + 6);
    say(talk, week, 'tu', 'concessione', `Offri: ${wantText({ id: concession, area: concession === 'tema' ? area : null })}.`);
  } else if (move === 'insisti') {
    const good = chance(`${s.career?.id ?? 'carriera'}|${talk.id}|insisti|${talk.round}`) < clamp(0.3 + influence / 220 + (other.relation - 50) / 250, 0.12, 0.75);
    talk.pushed = round2(clamp(talk.pushed + (good ? 0.07 : -0.03), -0.12, 0.16)); talk.patience -= good ? 14 : 24;
    say(talk, week, 'tu', 'proposta', good ? 'Insisti: qualcuno dall’altra parte ti dà ragione.' : 'Insisti: la pazienza dall’altra parte cala.');
  } else if (move === 'riduci') {
    if (talk.half) throw new Error('È già un accordo ridotto.');
    talk.half = true; say(talk, week, 'tu', 'compromesso', 'Proponi un accordo ridotto: metà durata e metà effetti.');
  } else if (move === 'condizione') {
    if (talk.condition) throw new Error('La verifica è già sul tavolo.');
    talk.condition = true; talk.patience -= 6; say(talk, week, 'tu', 'condizione', 'Chiedi una verifica a metà accordo.');
  } else {
    if (!talk.offer.some(item => item.id === concession)) throw new Error('Non è sul tavolo.');
    talk.offer = talk.offer.filter(item => item.id !== concession); talk.patience -= 18; say(talk, week, 'tu', 'concessione', `Ritiri: ${CONCESSIONS[concession].label.toLowerCase()}.`);
  }
  talk.moves += 1; talk.round += 1; talk.patience = Math.round(clamp(talk.patience - (move === 'concedi' ? 0 : 5), 0, 90));
  answer({ ...s, game }, talk, week);
  return closeIfOver({ ...s, game }, game, talk);
}
function closeIfOver(s, game, talk) {
  if (talk.turn !== 'rottura') return { game, talk, relation: 0, toast: talk.history.at(-1).text };
  return breakTalk(s, talk.id, 'loro');
}
const summary = (talk, week, outcome, extra = {}) => ({ id: talk.id, kind: talk.kind, withId: talk.withId, label: talk.label, subject: talk.subject, week, rounds: talk.round, outcome, mine: null, theirs: null, history: talk.history.slice(-8), ...extra });
const archive = (game, item) => { game.talks.closed = [item, ...game.talks.closed].slice(0, TALK_RULES.closed); };
// The talk ends without an agreement: whoever leaves the table pays with the relation, more if the other side was ready to sign.
export function breakTalk(s, talkId, who = 'tu') {
  const game = start(s.game), week = game.week.index, talk = game.talks.open.find(item => item.id === talkId);
  if (!talk) throw new Error('Questa trattativa è già chiusa.');
  const ready = talk.turn === 'firma', relation = who === 'tu' ? (ready ? -10 : -4) : who === 'tempo' ? -3 : -5;
  say(talk, week, who === 'tu' ? 'tu' : 'loro', 'rottura', who === 'tu' ? 'Lasci il tavolo.' : who === 'tempo' ? 'Il tempo è scaduto senza un accordo.' : `${talk.label} lascia il tavolo.`);
  game.talks.open = game.talks.open.filter(item => item.id !== talkId); archive(game, summary(talk, week, who === 'tempo' ? 'scaduta' : 'rottura'));
  return { game, talk, relation, toast: `Trattativa con ${talk.label}: ${who === 'tempo' ? 'scaduta' : 'rottura'}.`, ended: true };
}
// The signature: what was offered is paid now, what was asked begins now, the commitments are written with their deadline.
export function signTalk(s, talkId) {
  const game = start(s.game), week = game.week.index, talk = game.talks.open.find(item => item.id === talkId);
  if (!talk) throw new Error('Questa trattativa è già chiusa.');
  if (talk.turn !== 'firma') throw new Error('Non sono ancora d’accordo: tratta ancora.');
  const pays = talk.offer.map(item => CONCESSIONS[item.id].pays).filter(Boolean), capital = pays.reduce((sum, item) => sum + (item.capital ?? 0), 0), ap = pays.reduce((sum, item) => sum + (item.ap ?? 0), 0), cohesion = pays.reduce((sum, item) => sum + (item.cohesion ?? 0), 0);
  if (game.resources.politicalCapital < capital) throw new Error(`Per firmare servono ${capital} punti di capitale politico.`);
  if ((game.week.ap ?? 0) < ap) throw new Error('Per firmare serve un giorno libero questa settimana.');
  game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital - capital }; game.week = { ...game.week, ap: game.week.ap - ap };
  if (cohesion && game.party?.org) game.party = { ...game.party, org: { ...game.party.org, cohesion: Math.round(clamp((game.party.org.cohesion ?? 55) - cohesion, 0, 100)) } };
  const spec = SUBJECTS[talk.subject], weeks = Math.max(4, Math.round(spec.weeks * (talk.half ? 0.5 : 1))), owed = talk.offer.find(item => item.id === 'tema');
  const pact = { id: talk.id.replace('trattativa', 'accordo'), kind: talk.kind, withId: talk.withId, partyId: talk.partyId, label: talk.label, subject: talk.subject, lawId: talk.lawId, lawTitle: talk.lawTitle, area: talk.area, since: week, sinceDate: s.clock?.currentDate ?? null, until: week + weeks, half: talk.half, condition: talk.condition ? { week: week + Math.max(2, Math.floor(weeks / 2)), done: false } : null, owes: owed ? { area: owed.area, due: week + weeks, status: 'aperto' } : null, theirs: 'aperto', status: 'attivo', history: [...talk.history.slice(-8), { week, who: 'insieme', phase: 'accordo', text: `Accordo firmato per ${weeks} settimane.` }] };
  game.talks.open = game.talks.open.filter(item => item.id !== talkId); game.talks.pacts = [pact, ...game.talks.pacts];
  return { game, pact, relation: talk.half ? 4 : 7, effects: pactStart(pact), visibility: talk.offer.some(item => item.id === 'visibilita'), toast: `Accordo con ${talk.label}: ${spec.label.toLowerCase()}, fino alla settimana ${pact.until}.` };
}
// What an agreement moves the day it is signed, in the terms of the engines that own it.
export function pactStart(pact) {
  const k = pact.half ? 0.5 : 1;
  if (pact.subject === 'non-attacco') return { party: { id: pact.partyId, delta: 10 * k } };
  if (pact.subject === 'legge') return { law: { id: pact.lawId, partyId: pact.partyId } };
  if (pact.subject === 'voto') return { law: { id: pact.lawId, groupId: pact.withId } };
  if (pact.subject === 'tema') return { stats: { influence: 1.2 * k } };
  if (pact.subject === 'collaborazione') return { stats: { influence: 0.8 * k }, group: { id: pact.withId, delta: 8 * k } };
  if (pact.subject === 'sostegno') return { stats: { popularity: 1 * k, reputation: 0.8 * k } };
  if (pact.subject === 'mediazione') return { party: { id: pact.partyId, delta: 14 * k } };
  if (pact.subject === 'passaggio') return { join: { figureId: pact.withId, from: pact.partyId } };
  return {};
}
export function breakPact(s, pactId) {
  const game = start(s.game), week = game.week.index, pact = game.talks.pacts.find(item => item.id === pactId && item.status === 'attivo');
  if (!pact) throw new Error('Questo accordo non è più in corso.');
  return settle(game, pact, week, { mine: 'tradito', theirs: 'mantenuto' }, 'Hai rotto l’accordo prima della scadenza.');
}
function settle(game, pact, week, { mine, theirs }, text) {
  pact.status = mine === 'tradito' ? 'rotto' : theirs === 'tradito' ? 'tradito' : 'mantenuto';
  game.talks.pacts = game.talks.pacts.filter(item => item.id !== pact.id);
  archive(game, { id: pact.id, kind: pact.kind, withId: pact.withId, label: pact.label, subject: pact.subject, week, outcome: pact.status, mine, theirs, history: [...pact.history, { week, who: 'insieme', phase: 'esito', text }].slice(-9) });
  const harder = pact.condition ? 1.4 : 1;
  return { game, pact, relation: mine === 'tradito' ? Math.round(-18 * harder) : theirs === 'tradito' ? -6 : 8, stats: mine === 'tradito' ? { reputation: round1(-2 * harder) } : theirs === 'tradito' ? { reputation: round1(0.6 * harder) } : { reputation: 0.5 }, grudge: mine === 'tradito' && pact.kind !== 'gruppo' ? pact.partyId : null, toast: text, ended: true };
}
// Did the player do what he owed? A bill he brought, or a published proposal, on that subject after the signature.
export function owedDone(s, pact) {
  if (!pact.owes) return true;
  const since = pact.sinceDate ?? '0000-00-00', bills = [...(s.parliament?.laws ?? []), ...(s.parliament?.lawArchive ?? [])];
  return bills.some(law => (law.policy?.area ?? law.category) === pact.owes.area && (law.introducedAt ?? '') >= since && (!law.sponsor || law.sponsor.kind === 'giocatore' || law.origin === 'governo')) || (s.game?.proposals ?? []).some(item => item.area === pact.owes.area && item.status === 'pubblicata' && (item.history ?? []).some(entry => entry.week >= pact.since));
}
// Do they keep their word? The better the relation, the smaller the temptation; a check at half way makes it rarer.
const theyKeep = (s, pact, other) => chance(`${s.career?.id ?? 'carriera'}|${pact.id}|parola`) < clamp(0.72 + (Number(other?.relation ?? 50) - 50) / 220 + (pact.condition ? 0.12 : 0) - (Number(other?.distance ?? 1) - 1) * 0.04, 0.35, 0.96);
// One week: the talks nobody answers expire, the checks at half way are made, the agreements at their deadline are judged. Returns the steps the store applies in order.
export function talksWeek(s) {
  let game = start(s.game); const week = game.week.index, steps = [];
  if (!game.talks.open.length && !game.talks.pacts.length) return { game: s.game, steps };
  for (const talk of [...game.talks.open]) if (week >= talk.expiresWeek || !counterpartOf(s, talk.kind, talk.withId)) { const out = breakTalk({ ...s, game }, talk.id, 'tempo'); game = out.game; steps.push({ ...out, withId: talk.withId, kind: talk.kind, partyId: talk.partyId, tone: 'neutral' }); }
  for (const id of game.talks.pacts.map(item => item.id)) {
    const pact = game.talks.pacts.find(item => item.id === id), other = counterpartOf(s, pact.kind, pact.withId), gone = !other && pact.subject !== 'passaggio';
    if (pact.owes?.status === 'aperto' && owedDone(s, pact)) { pact.owes.status = 'mantenuto'; pact.history.push({ week, who: 'tu', phase: 'effetti', text: `Hai fatto la tua parte su ${areaLabel(pact.owes.area).toLowerCase()}.` }); }
    if (pact.condition && !pact.condition.done && week >= pact.condition.week) { pact.condition.done = true; pact.history.push({ week, who: 'insieme', phase: 'condizione', text: pact.owes?.status === 'aperto' ? 'Verifica a metà: la tua parte manca ancora.' : 'Verifica a metà: tutto procede.' }); }
    const law = pact.lawId ? [...(s.parliament?.laws ?? []), ...(s.parliament?.lawArchive ?? [])].find(item => item.id === pact.lawId) : null, voted = Boolean(pact.lawId) && (!law || ['approved', 'rejected', 'lapsed', 'withdrawn'].includes(law.stage));
    if (week < pact.until && !(voted && pact.owes?.status !== 'aperto') && !gone) continue;
    const mine = pact.owes?.status === 'aperto' ? 'tradito' : 'mantenuto', theirs = gone ? 'decaduto' : theyKeep(s, pact, other) ? 'mantenuto' : 'tradito';
    const text = mine === 'tradito' ? `Non hai fatto ciò che avevi promesso a ${pact.label}.` : theirs === 'tradito' ? `${pact.label} non ha rispettato l’accordo.` : gone ? `L’accordo con ${pact.label} è decaduto.` : `Accordo con ${pact.label} rispettato da entrambi.`;
    const out = settle(game, pact, week, { mine, theirs }, text);
    steps.push({ ...out, relation: gone ? 0 : out.relation, withId: pact.withId, kind: pact.kind, partyId: pact.partyId, tone: mine === 'tradito' || theirs === 'tradito' ? 'bad' : 'good' });
  }
  return { game, steps };
}
// What the page shows.
export function talksView(s) {
  const talks = talksOf(s.game), week = s.game?.week?.index ?? 0;
  return { week, people: counterparts(s), laws: openLaws(s).map(item => ({ id: item.id, title: item.title })), open: talks.open.map(talk => ({ ...talk, spec: SUBJECTS[talk.subject], judged: judgeTalk(s, talk), movesLeft: talk.moveWeek === week ? Math.max(0, TALK_RULES.moves - talk.moves) : TALK_RULES.moves })), pacts: talks.pacts.map(pact => ({ ...pact, spec: SUBJECTS[pact.subject], done: owedDone(s, pact) })), closed: talks.closed.map(item => ({ ...item, spec: SUBJECTS[item.subject] })) };
}
