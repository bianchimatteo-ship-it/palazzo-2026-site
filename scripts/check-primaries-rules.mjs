// Primarie: le lacune dell'audit ZIP47 (P2-PRI-1…7). Motore puro + pagina renderizzata da uno stato del motore.
//  - firme: raccolte davvero nel modello (iscritti eleggibili = tessera da almeno una settimana, una firma per iscritto, annullate, valide), soglia distinta dalla vittoria,
//    sfidanti esclusi se non raggiungono i sostegni, pochi iscritti;
//  - guida = regole del motore (costo della scelta, settimane di campagna, costi delle mosse, effetti), niente «2 giorni · 400 €» scollegato;
//  - rinuncia: l'effetto dichiarato (+1 sostegno nel partito) è quello della scelta;
//  - settimana del voto e dopo la chiusura: pulsanti disabilitati con lo stesso motivo del motore;
//  - endorsement verso l'area scelta (targetId rispettato);
//  - determinismo e casi limite (partito piccolo/grande, corrente dominante, forze simili, candidato popolare ma poco preparato);
//  - pagina: schede candidato, timeline, KPI, risultati con percentuali e vincitore; nessuna metrica nascosta su mobile (CSS).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { openPrimaries, primariesAction, resolvePrimaries, primariesEffects, PRIMARIES_RULES } from '../src/core/primaries-engine.js';
import { primariesActionBlock, primariesPhase, selectionGuideRows } from '../src/core/primaries-view.js';
import { SITUATION_EVENTS } from '../src/data/simulation/career-rules.js';
import { primariesPanel } from '../src/ui/primaries-panel.js';

let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed++; };
const currents = [
  { id: 'a', label: 'Area A', strength: 40, profile: { initiative: 0.7, loyalty: 0.8, negotiation: 0.6 } },
  { id: 'b', label: 'Area B', strength: 30, profile: { initiative: 0.5, loyalty: 0.6, negotiation: 0.5 } },
  { id: 'c', label: 'Area C', strength: 20, profile: { initiative: 0.4, loyalty: 0.5, negotiation: 0.4 } },
  { id: 'd', label: 'Area D', strength: 10, profile: { initiative: 0.3, loyalty: 0.5, negotiation: 0.4 } }
];
const base = (extra = {}) => ({ seed: 11, week: 10, electionId: 'e1', election: 'Comunali di prova', party: { support: 50, currents, alignedCurrentId: 'b', leaderCurrentId: 'a' }, org: { members: 20000, cohesion: 55 }, player: { name: 'Tu', popularity: 50, reputation: 55, influence: 40 }, prep: 22, recentActivities: 2, relation: () => 55, ...extra });

// ---------- 1. firme ----------
const p = openPrimaries(base());
const S = PRIMARIES_RULES.signatures;
ok(p.eligible.signatures === Math.round(Math.min(S.max, Math.max(S.min, 20000 / S.perMembers))), 'Soglia: 1 ogni 200 iscritti, tra 5 e 60.');
ok(p.eligible.collected > 0 && p.eligible.valid === p.eligible.collected - p.eligible.invalid && p.eligible.invalid > 0, 'Firme raccolte, annullate e valide sono distinte (non coincidono con gli iscritti).');
ok(p.eligible.collected < 20000, 'Le firme raccolte non sono più il numero degli iscritti.');
const all = p.candidates.reduce((sum, c) => sum + c.signatures.collected, 0) + p.excluded.reduce((sum, c) => sum + c.valid, 0);
ok(all <= p.eligible.eligibleMembers, 'Una firma per iscritto: la somma delle firme non supera gli iscritti eleggibili.');
const recent = openPrimaries(base({ recentMembers: 5000 }));
ok(recent.eligible.eligibleMembers === 15000 && recent.eligible.collected < p.eligible.collected, 'Gli iscritti da meno di una settimana non firmano.');
ok(p.candidates.every(c => c.signatures && c.signatures.required === p.eligible.signatures), 'Ogni candidato ha la propria raccolta di sostegni.');
ok(p.rules.eligibility.includes('una firma per iscritto') && p.eligible.simulated === true, 'La regola è dichiarata e la raccolta è dichiarata simulata.');
// pochi iscritti: requisito non raggiunto dal giocatore, nonostante iscritti > soglia
const small = openPrimaries(base({ org: { members: 30, cohesion: 55 }, party: { support: 10, currents, alignedCurrentId: null, leaderCurrentId: 'a' } }));
ok(small.eligible.signatures === 5 && !small.eligible.ok && small.eligible.valid < 5, `Partito piccolo e candidato senza area: 30 iscritti, ${small.eligible.valid} firme valide su 5 → non si corre.`);
// sfidanti esclusi se non raggiungono la soglia (corrente minuscola, partito medio)
const tiny = openPrimaries(base({ org: { members: 3000, cohesion: 55 }, party: { support: 50, currents: [...currents.slice(0, 3), { id: 'z', label: 'Area Z', strength: 1, profile: { initiative: 0.1, loyalty: 0.2, negotiation: 0.1 } }], alignedCurrentId: 'b', leaderCurrentId: 'a' } }));
ok(tiny.excluded.every(item => /sostegni validi su/.test(item.reason)) && tiny.candidates.every(c => c.isPlayer || c.signatures.ok), 'Uno sfidante senza sostegni sufficienti non è in gara, con il motivo.');
// determinismo delle firme
ok(JSON.stringify(openPrimaries(base()).candidates.map(c => c.signatures)) === JSON.stringify(p.candidates.map(c => c.signatures)), 'La raccolta è deterministica.');

// ---------- 2. guida = regole del motore ----------
const choices = SITUATION_EVENTS['selezione-candidati'].choices;
const guide = selectionGuideRows(choices);
const askCost = choices.find(c => c.id === 'primarie').cost;
ok(guide.primarie[0].includes(`${askCost.funds} €`) && guide.primarie[0].includes(`${askCost.ap} giorni`) && guide.primarie[0].includes(`${PRIMARIES_RULES.campaignWeeks} settimane`), 'Guida: costo per chiederle e settimane di campagna dalle regole.');
ok(Object.values(PRIMARIES_RULES.actions).every(action => guide.primarie[1].includes(action.label.toLowerCase()) && (!action.cost.funds || guide.primarie[1].includes(`${action.cost.funds} €`))), 'Guida: tutte le mosse con i loro costi.');
ok(!/2 giorni · 400 €'/.test(guide.primarie[0]) && !/2 giorni ·/.test(guide.primarie[0].replace(/d’agenda/, '')), 'Il vecchio testo «2 giorni · 400 €» scollegato non c’è più.');
const campaignSource = await readFile(new URL('../src/ui/campaign-mode.js', import.meta.url), 'utf8');
ok(!campaignSource.includes("'2 giorni · 400 €'") && campaignSource.includes('selectionGuideRows('), 'La guida della campagna è costruita dalle regole, non scritta a mano.');
ok(guide.primarie[1].includes(`+${PRIMARIES_RULES.effects.winBase}`) && primariesEffects({ playerWon: true, playerShare: 51, runoff: false }).bonus === PRIMARIES_RULES.effects.winBase, 'Gli effetti dichiarati sono quelli applicati.');

// ---------- 3. rinuncia ----------
const renounce = choices.find(c => c.id === 'rinuncia');
ok(renounce.effects?.party?.support === PRIMARIES_RULES.effects.renounce && guide.rinuncia[1].includes(`+${renounce.effects.party.support}`), 'Rinuncia: la guida dichiara l’effetto realmente applicato dalla scelta (+1 sostegno nel partito).');
const engineSource = await readFile(new URL('../src/core/career-engine.js', import.meta.url), 'utf8');
ok(/effects\.party\?\.support && game\.party\) \{ game\.party\.support = /.test(engineSource), 'L’effetto «party.support» delle scelte viene applicato dal motore.');

// ---------- 4. settimana del voto e chiusura ----------
const live = openPrimaries(base());
ok(primariesPhase(live, 10) === 'campagna' && primariesPhase(live, live.voteWeek) === 'voto', 'Fasi: campagna, poi voto alla settimana del voto.');
ok(primariesActionBlock(live, 'incontri', { funds: 9999, politicalCapital: 99, week: 10 }) === '', 'In campagna, con le risorse, l’azione è disponibile.');
const voteWhy = primariesActionBlock(live, 'incontri', { funds: 9999, politicalCapital: 99, week: live.voteWeek });
ok(/Si vota questa settimana/.test(voteWhy) && !primariesAction(live, 'incontri', { funds: 9999, politicalCapital: 99, week: live.voteWeek }).ok, 'Settimana del voto: bloccata con motivo, e il motore la rifiuta.');
const state = week => ({ game: { week: { index: week }, resources: { funds: 9999, politicalCapital: 99 } } });
const htmlVote = primariesPanel(state(live.voteWeek), live);
ok((htmlVote.match(/data-primaries-action="[^"]+" disabled/g) ?? []).length === Object.keys(PRIMARIES_RULES.actions).length && /data-primaries-why>Si vota questa settimana/.test(htmlVote), 'Pagina, settimana del voto: tutti i pulsanti disabilitati con la spiegazione.');
const htmlLive = primariesPanel(state(10), live);
ok(!/data-primaries-action="[^"]+" disabled/.test(htmlLive), 'Pagina, in campagna con risorse: nessun pulsante falsamente bloccato.');
const poor = primariesPanel({ game: { week: { index: 10 }, resources: { funds: 0, politicalCapital: 0 } } }, live);
ok(/Servono 120 €/.test(poor) && /Servono 2 di capitale politico/.test(poor), 'Senza risorse il motivo è quello del motore.');
resolvePrimaries(live, { members: 20000, cohesion: 55 });
ok(primariesPhase(live, 99) === 'chiuse' && /Primarie concluse/.test(primariesActionBlock(live, 'incontri', { funds: 9999, politicalCapital: 99, week: 99 })), 'Dopo la chiusura: nessuna azione, con il motivo.');

// ---------- 5. endorsement verso l'area scelta ----------
const e1 = openPrimaries(base({ relation: id => (id === 'c' ? 80 : 40) }));
const cBefore = e1.candidates.find(c => c.id === 'c').factors.consensus;
const res = primariesAction(e1, 'endorsement', { funds: 0, politicalCapital: 10, week: 10, targetId: 'c' });
ok(res.ok && e1.actions[0].target === 'c' && e1.candidates.find(c => c.id === 'c').factors.consensus === cBefore - 3, 'L’endorsement va all’area scelta (targetId rispettato).');
ok(!primariesAction(openPrimaries(base({ relation: id => (id === 'c' ? 80 : 40) })), 'endorsement', { funds: 0, politicalCapital: 10, week: 10, targetId: 'a' }).ok, 'Con un’area fredda l’endorsement scelto non arriva (vale il rapporto con QUELL’area).');

// ---------- 6. determinismo e casi limite ----------
const vote = extra => { const x = openPrimaries(base(extra)); return resolvePrimaries(x, { members: x.eligible.members, cohesion: 55, mobilization: 10 }); };
ok(JSON.stringify(vote()) === JSON.stringify(vote()), 'Stesso stato, stesso esito.');
const dominant = vote({ party: { support: 50, currents: [{ ...currents[0], strength: 70 }, ...currents.slice(1, 3).map(c => ({ ...c, strength: 8 }))], alignedCurrentId: 'b', leaderCurrentId: 'a' } });
ok(dominant.winnerId === 'a', 'Corrente dominante e alla guida: vince il suo candidato.');
const similar = vote({ party: { support: 50, currents: currents.map(c => ({ ...c, strength: 25, profile: { initiative: 0.5, loyalty: 0.6, negotiation: 0.5 } })), alignedCurrentId: 'b', leaderCurrentId: null } });
ok(similar.runoff, 'Forze simili: nessuno supera il 50%, si va al ballottaggio.');
const popularUnprepared = vote({ prep: 0, recentActivities: 0, player: { popularity: 95, reputation: 90, influence: 85 } });
const preparedUnknown = vote({ prep: 90, recentActivities: 4, player: { popularity: 15, reputation: 40, influence: 20 } });
ok(popularUnprepared.playerShare > 0 && preparedUnknown.playerShare > 0 && Math.abs(popularUnprepared.playerShare - preparedUnknown.playerShare) < 40, `Popolarità senza preparazione e preparazione senza popolarità pesano entrambe (${popularUnprepared.playerShare}% e ${preparedUnknown.playerShare}%).`);
const bigParty = openPrimaries(base({ org: { members: 400000, cohesion: 55 } }));
ok(bigParty.eligible.signatures === S.max, 'Grande partito: la soglia non supera il massimo di 60.');
const noArea = openPrimaries(base({ party: { support: 50, currents, alignedCurrentId: null, leaderCurrentId: 'a' } }));
ok(noArea.candidates[0].label === 'Senza area' && noArea.candidates.length === 1 + PRIMARIES_RULES.maxRivals, 'Senza area: il giocatore corre da solo, sfidano le tre aree più forti.');

// ---------- 7. pagina: componenti della competizione ----------
const done = openPrimaries(base({ party: { support: 50, currents: currents.map(c => ({ ...c, strength: 25 })), alignedCurrentId: 'b', leaderCurrentId: null } }));
resolvePrimaries(done, { members: 20000, cohesion: 55 });
const htmlDone = primariesPanel(state(99), done);
ok(/data-primaries-timeline/.test(htmlDone) && /data-step="proclamazione"/.test(htmlDone), 'Timeline delle fasi fino alla proclamazione.');
ok((htmlDone.match(/data-primaries-candidate=/g) ?? []).length === done.candidates.length && /class="pr-card is-player/.test(htmlDone), 'Una scheda per candidato; la tua è riconoscibile.');
ok(/data-primaries-kpis/.test(htmlDone) && /Sostegni validi/.test(htmlDone) && /Spesa di campagna/.test(htmlDone) && /Affluenza/.test(htmlDone), 'KPI: sostegni, spesa, affluenza.');
ok(done.result.runoff ? /data-primaries-round="2"/.test(htmlDone) && /Ballottaggio/.test(htmlDone) : /data-primaries-round="1"/.test(htmlDone), 'Risultati per turno (ballottaggio quando c’è).');
ok(/is-winner/.test(htmlDone) && /%<\/b>/.test(htmlDone), 'Percentuali e vincitore evidenziato.');
const css = await readFile(new URL('../src/evolution.css', import.meta.url), 'utf8');
const mobile = css.slice(css.indexOf('/* Primarie: pagina di competizione'));
ok(!/\.pr-[a-z-]+[^{]*\{[^}]*display:\s*none/.test(mobile), 'Su mobile nessuna metrica delle primarie è nascosta.');

console.log(`check-primaries-rules: PASS (${passed} verifiche)`);
