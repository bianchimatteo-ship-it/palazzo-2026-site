// Nominations with real costs and effects (core/appointment-economics.js), the ladder of the party roles (core/party-roles.js) and the territorial officials, played through the real store. What is checked: the cost (money from
// the treasury for who leads the party, from the personal funds otherwise; political capital by level) is shown before and booked after; the effect follows the compatibility (good fit improves, bad fit worsens); the term limit,
// the vacancy and the history; the authority of every action (a plain member cannot name officials: refused by the STORE); both procedures (direct nomination, vote of the section) and the vote being reproducible.
import assert from 'node:assert/strict';
const { startCareer } = await import('./lib/long-run.mjs');
const E = await import('../src/core/appointment-economics.js');
const R = await import('../src/core/party-roles.js');
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; }; const eq = (a, b, l) => { assert.equal(a, b, l); checks++; };

// ---- pure
{ const base = { positionId: 'comunicazione', leader: true, hasOrg: true, resources: { funds: 1000, politicalCapital: 5 }, treasury: 2000 };
  const good = E.appointmentPreview({ ...base, fit: 90 }), bad = E.appointmentPreview({ ...base, fit: 10 }), mid = E.appointmentPreview({ ...base, fit: 50 });
  ok(good.effects.every(e => e.amount >= 0) && good.effects.some(e => e.amount > 0), 'Buona compatibilità: effetti positivi.');
  ok(bad.effects.some(e => e.amount < 0), 'Cattiva compatibilità: effetti negativi.'); ok(mid.effects.every(e => e.amount === 0), 'Compatibilità media: nessun effetto.');
  eq(good.cost.source, 'tesoreria del partito', 'Chi guida il partito paga dalla tesoreria.');
  const personal = E.appointmentPreview({ ...base, leader: false, fit: 70 }); eq(personal.cost.source, 'fondi personali', 'Chi non guida paga dai fondi personali.'); ok(personal.cost.money < good.cost.money, 'Una squadra personale costa meno di una struttura di partito.');
  const swap = E.appointmentPreview({ ...base, fit: 70, replacing: true }); eq(swap.cost.capital, good.cost.capital + 1, 'Sostituire un titolare costa un punto di capitale in più.');
  const poor = E.appointmentPreview({ ...base, fit: 70, treasury: 10 }); ok(/tesoreria/.test(poor.blocked), 'Tesoreria insufficiente: bloccato.');
  const log = [{ positionId: 'comunicazione', personId: 'p1' }, { positionId: 'comunicazione', personId: 'p1' }];
  ok(/mandati consecutivi/.test(E.appointmentPreview({ ...base, fit: 70, personId: 'p1', log }).blocked), 'Terzo mandato consecutivo: bloccato.');
  ok(!E.appointmentPreview({ ...base, fit: 70, personId: 'p2', log }).blocked, 'Un’altra persona può essere nominata.');
}
{ const party = r => ({ affiliation: 'member', rank: r, support: 40 });
  eq(R.partyRoleOf(party(0)).id, 'iscritto', 'Rango 0: iscritto.'); eq(R.partyRoleOf({ ...party(0), support: 60 }).id, 'militante', 'Con sostegno interno: militante.');
  eq(R.partyRoleOf(party(1)).id, 'dirigente-locale', 'Rango 1: dirigente locale.'); eq(R.partyRoleOf({ ...party(1), support: 65 }).id, 'coordinatore-provinciale', 'Rango 1 con sostegno: coordinatore provinciale.');
  eq(R.partyRoleOf(party(2)).id, 'coordinatore-regionale', 'Rango 2: coordinatore regionale.'); eq(R.partyRoleOf(party(3)).id, 'direzione', 'Rango 3: direzione.'); eq(R.partyRoleOf({ affiliation: 'founder', rank: 5 }).id, 'segretario', 'Fondatore: segretario.');
  ok(!R.canPartyAct(party(0), 'nomina-regionale').ok && !R.canPartyAct(party(2), 'nomina-regionale').ok && R.canPartyAct(party(3), 'nomina-regionale').ok, 'Solo la direzione nomina i regionali.');
  ok(R.canPartyAct(party(2), 'nomina-provinciale').ok && !R.canPartyAct({ ...party(1), support: 65 }, 'nomina-provinciale').ok, 'Il provinciale lo nomina il regionale, non un provinciale.');
}
// ---- the store
const { store } = await startCareer({ seed: 'ruoli-partito', level: 'deputato', partyId: 'party-registro-p1-2017-41-ir' });
const g = () => store.getState().game; store.advance(12);
// a plain member: officials are refused by the store, whatever the page shows
{ let err = null; const view = store.officialsView(); ok(view && view.tiers.every(t => !t.power.ok), 'Un iscritto non ha alcun potere di nomina (vista).');
  try { store.designateOfficial({ tier: 'locale', sectionId: view.sections[0].id, personId: view.tiers[2].candidates[0].personId }); } catch (e) { err = e; } ok(err && /coordinatore provinciale/.test(err.message), 'Lo store rifiuta la nomina di un iscritto.'); }
// nomination with a personal cost
{ const view = store.appointmentsView(); const pos = view.positions.find(p => p.id === 'comunicazione'); const cand = pos.candidates[0];
  ok(cand.preview && cand.preview.cost.capital >= 1 && cand.preview.lines.length, 'La vista mostra costo ed effetti prima di confermare.');
  const funds0 = g().resources.funds, cap0 = g().resources.politicalCapital, cohesion0 = g().party.org.cohesion, carry0 = g().party.org.effectCarry?.cohesion ?? 0, boost0 = g().party.org.membership?.boost ?? 0, comm0 = g().party.org.lastCommunicationWeek ?? null;
  const out = store.appoint('comunicazione', cand.personId);
  eq(g().resources.funds, funds0 - out.preview.cost.money, 'Costo in fondi personali (non è il leader del partito).'); ok(Math.abs(g().resources.politicalCapital - (cap0 - out.preview.cost.capital)) < 0.01, 'Costo in capitale politico.');
  eq(g().appointmentLog[0].positionId, 'comunicazione', 'Cronologia delle nomine.');
  // the effects announced by the preview are the ones booked: before/after of the organization, not a decoration (a sub-point effect is carried, not rounded away)
  { const org = g().party.org, want = out.preview.effects, amount = key => want.find(e => e.key === key)?.amount ?? 0;
    ok(Math.abs((org.cohesion + (org.effectCarry?.cohesion ?? 0)) - (cohesion0 + carry0) - amount('cohesion')) < 0.02, `Coesione: prima ${cohesion0} (+${carry0}), dopo ${org.cohesion} (+${org.effectCarry?.cohesion ?? 0}), annunciato ${amount('cohesion')}.`);
    ok(Math.abs(((org.membership?.boost ?? 0) - boost0) - amount('members')) < 0.0002, `Adesioni: la spinta settimanale cresce come annunciato (${amount('members')}).`);
    if (amount('communication') > 0) ok(org.lastCommunicationWeek === g().week.index, 'Comunicazione: la settimana dell’ultima comunicazione è aggiornata.');
    ok(want.some(e => e.amount !== 0), 'L’anteprima annuncia almeno un effetto non nullo (compatibilità scelta tra i candidati migliori).');
    ok(g().appointmentLog[0].effects.length >= 1, 'La cronologia conserva le righe degli effetti.'); void comm0; }
  const second = pos.candidates[1]; const out2 = store.appoint('comunicazione', second.personId); ok(out2.preview.cost.capital > out.preview.cost.capital, 'Sostituire costa di più.');
  eq(g().appointmentLog[0].replaced !== null, true, 'La cronologia ricorda chi è stato sostituito.');
  store.appoint('comunicazione', null); ok(!g().appointments.comunicazione, 'Posto vacante dopo la rimozione.');
}
// funds too low
{ const view = store.appointmentsView(); const cand = view.positions.find(p => p.id === 'tesoriere').candidates[0]; const keep = g().resources.funds; store.getState().game.resources.funds = 5;
  let err = null; try { store.appoint('tesoriere', cand.personId); } catch (e) { err = e; } ok(err && /fondi personali/.test(err.message), 'Senza fondi la nomina non passa.'); store.getState().game.resources.funds = keep; }
// the leadership: officials
store.getState().game.party.rank = 3; store.getState().game.resources.politicalCapital = 12; store.getState().game.party.org.treasury.balance = 5000;
{ const view = store.officialsView(); ok(view.tiers.every(t => t.power.ok || t.tier === 'x'), 'La direzione può nominare ogni livello.'); const section = view.sections[0];
  const prev = store.officialPreview({ tier: 'regionale', sectionId: section.id, procedure: 'nomina', personId: view.tiers[0].candidates[0].personId }); ok(prev.ok && prev.cost.treasury > 0 && prev.cost.capital >= 3, 'Anteprima della nomina: costo e capitale.');
  const direct = store.designateOfficial({ tier: 'regionale', sectionId: section.id, procedure: 'nomina', personId: view.tiers[0].candidates[0].personId });
  eq(store.officialsView().sections[0].posts[0].holder.personId, direct.winner.personId, 'Il coordinatore regionale è in carica.');
  const vote = store.designateOfficial({ tier: 'provinciale', sectionId: section.id, index: 0, procedure: 'voto' }); ok(vote.vote && vote.vote.field.length >= 1 && vote.vote.shares.length === vote.vote.field.length, 'Voto della sezione: candidati e quote.');
  const cheaper = store.officialPreview({ tier: 'locale', sectionId: section.id, index: 0, procedure: 'voto' }), dearer = store.officialPreview({ tier: 'locale', sectionId: section.id, index: 0, procedure: 'nomina' }); ok(cheaper.cost.capital < dearer.cost.capital && cheaper.cost.treasury < dearer.cost.treasury, 'Il voto costa meno della nomina diretta.');
  let again = null; try { store.designateOfficial({ tier: 'regionale', sectionId: section.id, procedure: 'nomina', personId: direct.winner.personId }); } catch (e) { again = e; } ok(again, 'La stessa persona non ricopre due posti del partito.');
  const money0 = g().party.org.treasury.balance; store.revokeOfficial(R.slotId(section.id, 'regionale', 0)); ok(!store.officialsView().sections[0].posts[0].holder, 'Il posto torna vacante.'); eq(g().party.org.treasury.balance, money0, 'Rimuovere non costa.');
  // reproducible vote
  const rand = () => { let x = 0.37; return () => x; };
  const a = R.runSectionVote(view.tiers[2].candidates.slice(0, 3), { rand: rand() }), b = R.runSectionVote(view.tiers[2].candidates.slice(0, 3), { rand: rand() }); eq(a.winner.personId, b.winner.personId, 'Lo stesso sorteggio dà lo stesso eletto.');
}
// the regional coordinator cannot name a regional one
{ store.getState().game.party.rank = 2; const view = store.officialsView(); ok(!view.tiers.find(t => t.tier === 'regionale').power.ok && view.tiers.find(t => t.tier === 'provinciale').power.ok, 'Il responsabile regionale nomina i provinciali, non i regionali.');
  let err = null; try { store.designateOfficial({ tier: 'regionale', sectionId: view.sections[0].id, personId: view.tiers[0].candidates[0].personId }); } catch (e) { err = e; } ok(err && /direzione/.test(err.message), 'Lo store rifiuta il livello non consentito.'); }
// the term of a territorial official: two years, one renewal, half a year of grace; a small life for the section every week, never above the promise; a closed section takes its posts away
{ store.getState().game.party.rank = 3; store.getState().game.resources.politicalCapital = 12; store.getState().game.party.org.treasury.balance = 5000; const view = store.officialsView(), section = view.sections[0], cand = view.tiers[1].candidates[0];
  store.designateOfficial({ tier: 'provinciale', sectionId: section.id, index: 0, procedure: 'nomina', personId: cand.personId }); const slot = R.slotId(section.id, 'provinciale', 0), t0 = g().week.index, people = { people: g().people?.people ?? [] }, org0 = g().party.org; ok(R.officialsOf(org0)[slot], 'Il dirigente è in carica.');
  const early = R.officialRenewal(org0, slot, { week: t0 + 10, resources: { politicalCapital: 20 }, party: g().party }); ok(!early.ok && /ultimi due mesi/.test(early.blocked), 'La conferma non si può anticipare.');
  ok(R.officialRenewal(org0, slot, { week: t0 + R.OFFICIAL_TERM - 4, resources: { politicalCapital: 20 }, party: g().party }).ok, 'Negli ultimi due mesi la conferma è possibile.');
  const twice = JSON.parse(JSON.stringify(org0)); R.renewOfficial(twice, slot, t0 + R.OFFICIAL_TERM - 4); const third = R.officialRenewal(twice, slot, { week: t0 + 2 * R.OFFICIAL_TERM - 6, resources: { politicalCapital: 20 }, party: g().party }); ok(!third.ok && /due mandati di fila/.test(third.blocked), 'Un terzo mandato di fila è rifiutato.');
  const living = people.people.length ? people : { people: [{ id: R.officialsOf(org0)[slot].personId, name: cand.name, status: 'attivo' }] };
  const grace = R.refreshOfficials(org0, living, { week: t0 + R.OFFICIAL_TERM }); ok(grace.org.officials[slot] && grace.lines.some(line => /resta in proroga/.test(line)), 'A mandato finito resta in proroga e la cronaca lo dice.');
  const over = R.refreshOfficials(grace.org, living, { week: t0 + R.OFFICIAL_TERM + R.TERM_GRACE }); ok(!over.org.officials[slot] && over.lines.some(line => /vacante/.test(line)), 'Finita la proroga il posto è vacante.');
  let org = org0; const before = org.sections.find(item => item.id === section.id).vitality; for (let k = 1; k <= 20; k++) org = R.refreshOfficials(org, living, { week: t0 + k }).org; const moved = Math.abs(org.sections.find(item => item.id === section.id).vitality - before), most = 20 * Object.values(R.OFFICIAL_TIERS).reduce((sum, spec) => sum + spec.weekly, 0) + 1; ok(moved <= most, `L’effetto settimanale resta piccolo (${moved} in 20 settimane, al massimo ${most.toFixed(1)}).`);
  const closed = JSON.parse(JSON.stringify(org0)); closed.sections = closed.sections.filter(item => item.id !== section.id); const gone = R.refreshOfficials(closed, living, { week: t0 + 1 }); ok(!gone.org.officials[slot] && gone.lines.some(line => /ha chiuso/.test(line)), 'Una sezione chiusa porta via i suoi posti.');
}
console.log(`Nomine e ruoli di partito verificati: ${checks} controlli superati.`);
