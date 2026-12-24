// THE EUROPEAN UNION as a managed area (it lives inside state.diplomacy.eu, next to the standing and the conditionality the diplomacy already had). Simulation: the institutions and the programmes
// are real names, every number is the game's own. What it adds, week after week:
//   · the relations with the three institutions (Commission, European Parliament, Council), which the standing averages;
//   · the member states grouped in coalitions with a position on the dossier of the moment (an alliance in the Council moves votes and money);
//   · the European programmes (recovery plan, cohesion, agriculture): money allocated, paid in tranches against milestones, slowed by the conditionality;
//   · the directives, with a deadline to transpose them into Italian law; a missed deadline opens an INFRINGEMENT procedure that climbs (formal notice → reasoned opinion
//     → Court → fine) and costs the budget when it reaches the fine;
//   · the conditionality and the agreements: what Brussels asks in exchange for the money.
// What it changes in the rest of the game: deficit, growth, spread (society), stability of the Government, trust; and the standing changes the next negotiations.
// Who can act: the Prime Minister (player at the head of the Government) does everything; a member of Parliament or of the Government can push a transposition through the European
// delegation law; anyone else follows. Under a form without a free Parliament (absolute monarchy, dictatorship, junta) the Union suspends the programmes and the dialogue is frozen.
// Pure: the store passes the state and gets back the new one with its effects.
import { COUNTRIES } from './diplomacy-engine.js?v=20261224-11';

const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value));
const r1 = value => Math.round(value * 10) / 10;
const hashOf = text => { let h = 2166136261 >>> 0; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const unit = text => hashOf(String(text)) / 4294967296;

export const EU_INSTITUTIONS = Object.freeze([
  { id: 'commissione', label: 'Commissione europea', role: 'propone le direttive, controlla i conti, apre le infrazioni, paga i programmi' },
  { id: 'parlamento-ue', label: 'Parlamento europeo', role: 'vota le direttive e il bilancio dell’Unione' },
  { id: 'consiglio', label: 'Consiglio dell’Unione', role: 'i governi degli Stati: decidono con maggioranze e alleanze' }
]);
// the coalitions of member states in the Council (the countries of the diplomacy with bloc «ue», plus the stance of each group)
export const EU_COALITIONS = Object.freeze({
  mediterranei: { label: 'Paesi mediterranei', members: ['francia', 'spagna', 'grecia'], line: 'flessibilità sui conti, solidarietà sulle migrazioni' },
  frugali: { label: 'Paesi frugali', members: ['paesi-bassi', 'svezia', 'germania'], line: 'rigore sui conti, condizioni sui fondi' },
  orientali: { label: 'Paesi dell’Est', members: ['polonia'], line: 'difesa ed energia prima di tutto' }
});
export const EU_PROGRAMMES = Object.freeze({
  ripresa: { label: 'Piano di ripresa e resilienza', total: 24, tranches: 6, every: 26, effect: { growth: 0.05 }, milestone: 'riforme e cantieri nei tempi' },
  coesione: { label: 'Fondi di coesione', total: 9, tranches: 6, every: 26, effect: { growth: 0.02, satisfaction: 0.02 }, milestone: 'progetti nei territori del Mezzogiorno' },
  agricoltura: { label: 'Politica agricola comune', total: 6, tranches: 4, every: 52, effect: { satisfaction: 0.03 }, milestone: 'domande e controlli delle aziende agricole' }
});
export const DIRECTIVE_TOPICS = Object.freeze([
  { id: 'energia', label: 'Direttiva sull’efficienza energetica degli edifici', area: 'energia' },
  { id: 'lavoro', label: 'Direttiva sul salario minimo adeguato', area: 'lavoro' },
  { id: 'digitale', label: 'Direttiva sulla sicurezza delle reti digitali', area: 'innovazione' },
  { id: 'ambiente', label: 'Direttiva sulla qualità dell’aria', area: 'ambiente' },
  { id: 'consumatori', label: 'Direttiva sui diritti dei consumatori', area: 'economia' },
  { id: 'appalti', label: 'Direttiva sugli appalti pubblici', area: 'giustizia' },
  { id: 'acqua', label: 'Direttiva sulle acque reflue urbane', area: 'ambiente' },
  { id: 'trasporti', label: 'Direttiva sul trasporto sostenibile', area: 'infrastrutture' }
]);
export const INFRINGEMENT_STAGES = Object.freeze([['messa-in-mora', 'Lettera di messa in mora'], ['parere-motivato', 'Parere motivato'], ['corte', 'Ricorso alla Corte di giustizia'], ['sanzione', 'Sanzione pecuniaria']]);
export const EU_RULES = Object.freeze({ directiveEvery: 9, transposeWeeks: 30, stageWeeks: 14, fineDeficit: 0.006, capital: { recepisci: 2, sollecita: 1, conformati: 2, rendiconta: 1, negozia: 2, alleanza: 2 } });

const freshEu = (seed, base = {}) => ({
  standing: base.standing ?? 55, conditionality: base.conditionality ?? 0,
  institutions: Object.fromEntries(EU_INSTITUTIONS.map(item => [item.id, clamp(52 + Math.round((unit(`${seed}|${item.id}`) - 0.5) * 10))])),
  alliance: null, programmes: Object.fromEntries(Object.entries(EU_PROGRAMMES).map(([id, spec]) => [id, { paid: 0, tranche: 0, nextWeek: Math.round(spec.every * (0.4 + unit(`${seed}|${id}`) * 0.5)), milestone: 60, suspended: false }])),
  directives: [], infringements: [], agreements: [], seq: 0, v: 2
});
// a diplomacy from before the managed Union: the new parts are added, standing and conditionality stay
export function normalizeEu(diplomacy, seed = '') {
  if (!diplomacy) return diplomacy;
  const eu = diplomacy.eu ?? {};
  if (eu.v === 2) return diplomacy;
  return { ...diplomacy, eu: { ...freshEu(seed || diplomacy.createdAt || 'ue', eu), ...eu, v: 2, institutions: eu.institutions ?? freshEu(seed).institutions, programmes: eu.programmes ?? freshEu(seed).programmes, directives: eu.directives ?? [], infringements: eu.infringements ?? [], agreements: eu.agreements ?? [], seq: eu.seq ?? 0 } };
}
const institutionsAverage = eu => r1(Object.values(eu.institutions).reduce((sum, value) => sum + value, 0) / Math.max(1, Object.keys(eu.institutions).length));
const coalitionMood = (diplomacy, id) => { const members = EU_COALITIONS[id].members.map(m => diplomacy.countries?.[m]?.relation ?? 50); return r1(members.reduce((a, b) => a + b, 0) / members.length); };

// ---------- the weekly life ----------
// ctx: { date, week, rand, democratic (the form has a free Parliament), premier (player leads the Government), lawsApproved (laws approved this week, by area) }
export function advanceEu(diplomacyIn, { date, week = 0, rand = Math.random, democratic = true, seed = '', premier = false } = {}) {
  const lines = []; const effects = { growth: 0, deficit: 0, satisfaction: 0, stability: 0, spread: 0 }; const chains = [];
  let d = normalizeEu(diplomacyIn, seed);
  if (!d?.eu) return { diplomacy: diplomacyIn, lines, effects, chains };
  const eu = structuredClone(d.eu);
  // 1. the programmes: a tranche is paid when its week comes and the milestones are met; the conditionality cuts it; under a form without a free Parliament the Union suspends them
  for (const [id, spec] of Object.entries(EU_PROGRAMMES)) {
    const p = eu.programmes[id];
    if (!democratic) { if (!p.suspended) { p.suspended = true; lines.push(`L’Unione sospende ${spec.label.toLowerCase()}: senza un Parlamento libero non si paga.`); chains.push({ source: 'diplomazia', target: 'bilancio', text: `Ordinamento non democratico → ${spec.label} sospeso: niente tranche.`, tone: 'bad' }); } continue; }
    if (p.suspended) { p.suspended = false; lines.push(`L’Unione riattiva ${spec.label.toLowerCase()}.`); }
    // the ministries work towards the milestones every week (a simulated Government at its own pace; when the Government is the player's, the reports are up to them)
    if (p.tranche >= spec.tranches || week < p.nextWeek) { p.milestone = clamp(p.milestone + (premier ? 0.4 : 1.6 * (0.6 + rand() * 0.8)) + (eu.standing - 50) / 400); continue; }
    const ready = p.milestone >= 50;
    const cut = Math.min(0.6, eu.conditionality / 160);
    if (ready) {
      const amount = r1(spec.total / spec.tranches * (1 - cut));
      p.paid = r1(p.paid + amount); p.tranche += 1; p.nextWeek = week + spec.every; p.milestone = clamp(p.milestone - 18);
      for (const [key, value] of Object.entries(spec.effect)) effects[key] = (effects[key] ?? 0) + value * (1 - cut);
      effects.deficit -= 0.01 * (1 - cut);
      lines.push(`${spec.label}: pagata la tranche ${p.tranche} di ${spec.tranches} (${amount} miliardi${cut ? `, ridotta del ${Math.round(cut * 100)}% dalle condizioni` : ''}).`);
      chains.push({ source: 'diplomazia', target: 'bilancio', text: `Tranche europea (${spec.label}) → crescita e conti pubblici migliorano${cut ? `, meno del previsto per la condizionalità al ${Math.round(eu.conditionality)}` : ''}.`, tone: 'good' });
    } else {
      p.nextWeek = week + 8;
      eu.institutions.commissione = clamp(eu.institutions.commissione - 2);
      lines.push(`${spec.label}: tranche rinviata, obiettivi non raggiunti (${spec.milestone}).`);
      chains.push({ source: 'diplomazia', target: 'governo', text: `Obiettivi europei mancati (${spec.label}) → tranche rinviata, rapporti con la Commissione in calo.`, tone: 'bad' });
      effects.stability -= 0.5;
    }
  }
  // 2. the directives: a new one every few weeks, with a deadline; a missed deadline opens an infringement
  if (democratic && week > 0 && week % EU_RULES.directiveEvery === 0) {
    const topic = DIRECTIVE_TOPICS[Math.floor(rand() * DIRECTIVE_TOPICS.length)];
    if (!eu.directives.some(item => item.topic === topic.id && item.status === 'da-recepire')) {
      eu.seq += 1;
      eu.directives.push({ id: `direttiva-${week}-${eu.seq}`, topic: topic.id, label: topic.label, area: topic.area, adoptedWeek: week, deadline: week + EU_RULES.transposeWeeks, status: 'da-recepire', progress: 0 });
      lines.push(`Adottata a Bruxelles: ${topic.label.toLowerCase()} (da recepire entro ${EU_RULES.transposeWeeks} settimane).`);
    }
  }
  for (const directive of eu.directives.filter(item => item.status === 'da-recepire')) {
    directive.progress = clamp(directive.progress + (premier ? 1.6 : 2.6 + rand() * 1.6) + (eu.standing - 50) / 40);
    if (directive.progress >= 100) { directive.status = 'recepita'; directive.doneWeek = week; lines.push(`Recepita nei tempi: ${directive.label.toLowerCase()}.`); eu.institutions.commissione = clamp(eu.institutions.commissione + 2); continue; }
    if (week >= directive.deadline) {
      directive.status = 'in-ritardo'; eu.seq += 1;
      eu.infringements.push({ id: `infrazione-${week}-${eu.seq}`, directiveId: directive.id, label: directive.label, stage: 0, openedWeek: week, stageWeek: week, status: 'aperta' });
      eu.institutions.commissione = clamp(eu.institutions.commissione - 4); eu.standing = clamp(eu.standing - 2);
      lines.push(`Procedura d’infrazione: ${directive.label.toLowerCase()} non recepita nei tempi.`);
      chains.push({ source: 'diplomazia', target: 'governo', text: `Direttiva non recepita → procedura d’infrazione aperta, credibilità in Europa −2.`, tone: 'bad' });
    }
  }
  // 3. the infringements climb the stages; at the fine the budget pays every week until Italy complies
  for (const procedure of eu.infringements.filter(item => item.status === 'aperta')) {
    if (procedure.stage < INFRINGEMENT_STAGES.length - 1 && week - procedure.stageWeek >= EU_RULES.stageWeeks) {
      procedure.stage += 1; procedure.stageWeek = week;
      lines.push(`Infrazione (${procedure.label.toLowerCase()}): ${INFRINGEMENT_STAGES[procedure.stage][1].toLowerCase()}.`);
      eu.standing = clamp(eu.standing - 1.5);
    }
    if (procedure.stage === INFRINGEMENT_STAGES.length - 1) { effects.deficit += EU_RULES.fineDeficit; effects.spread += 0.05; if ((week - procedure.stageWeek) % 13 === 0) chains.push({ source: 'diplomazia', target: 'bilancio', text: `Sanzione europea in corso (${procedure.label}) → deficit in crescita ogni settimana finché l’Italia non si adegua.`, tone: 'bad' }); }
  }
  // 4. the institutions drift back; the standing follows them; the alliance in the Council ages
  for (const id of Object.keys(eu.institutions)) eu.institutions[id] = r1(eu.institutions[id] + (52 - eu.institutions[id]) * 0.01);
  eu.standing = r1(clamp(eu.standing + (institutionsAverage(eu) - eu.standing) * 0.04));
  eu.conditionality = r1(clamp(eu.conditionality - 0.15 + (eu.infringements.filter(item => item.status === 'aperta').length * 0.1)));
  if (eu.alliance && week - eu.alliance.week >= 26) { lines.push(`L’intesa con i ${EU_COALITIONS[eu.alliance.id].label.toLowerCase()} si esaurisce.`); eu.alliance = null; }
  if (!democratic) { eu.standing = clamp(eu.standing - 0.3); eu.conditionality = clamp(eu.conditionality + 0.3); }
  return { diplomacy: { ...d, eu }, lines, effects, chains };
}

// ---------- the actions ----------
// who may act: 'premier' (the Government is the player's), 'parlamento' (member of Parliament or of the Government), null (follows)
export function euAction(diplomacyIn, kind, target, { week = 0, date = null, who = null, rand = Math.random, democratic = true, seed = '' } = {}) {
  let d = normalizeEu(diplomacyIn, seed);
  const eu = structuredClone(d.eu);
  const effects = { growth: 0, deficit: 0, satisfaction: 0, stability: 0, spread: 0 };
  if (!democratic) throw new Error('Con l’Unione il dialogo è congelato: l’ordinamento in vigore non ha un Parlamento libero.');
  const needPremier = () => { if (who !== 'premier') throw new Error('Solo il Presidente del Consiglio tratta con Bruxelles.'); };
  let line;
  if (kind === 'recepisci') {
    needPremier();
    const directive = eu.directives.find(item => item.id === target && ['da-recepire', 'in-ritardo'].includes(item.status));
    if (!directive) throw new Error('Direttiva non trovata o già recepita.');
    directive.status = 'recepita'; directive.doneWeek = week; eu.institutions.commissione = clamp(eu.institutions.commissione + 3);
    const procedure = eu.infringements.find(item => item.directiveId === directive.id && item.status === 'aperta');
    if (procedure) { procedure.status = 'chiusa'; procedure.closedWeek = week; eu.standing = clamp(eu.standing + 2); }
    effects.stability -= 0.4;
    line = `Recepita per decreto legislativo: ${directive.label.toLowerCase()}${procedure ? ' (infrazione chiusa)' : ''}. Qualche malumore in maggioranza.`;
  } else if (kind === 'sollecita') {
    if (!who) throw new Error('Serve un seggio in Parlamento o un posto nel Governo per sollecitare il recepimento.');
    const directive = eu.directives.find(item => item.id === target && item.status === 'da-recepire');
    if (!directive) throw new Error('Direttiva non trovata o già recepita.');
    directive.progress = clamp(directive.progress + 25);
    line = `Hai inserito ${directive.label.toLowerCase()} nella legge di delegazione europea: il recepimento accelera.`;
  } else if (kind === 'conformati') {
    needPremier();
    const procedure = eu.infringements.find(item => item.id === target && item.status === 'aperta');
    if (!procedure) throw new Error('Procedura non trovata.');
    procedure.status = 'chiusa'; procedure.closedWeek = week;
    const directive = eu.directives.find(item => item.id === procedure.directiveId); if (directive) directive.status = 'recepita';
    eu.standing = clamp(eu.standing + 2); eu.institutions.commissione = clamp(eu.institutions.commissione + 4);
    effects.deficit += 0.02;
    line = `L’Italia si adegua: chiusa la procedura (${procedure.label.toLowerCase()}), con un costo per il bilancio.`;
  } else if (kind === 'rendiconta') {
    needPremier();
    const p = eu.programmes[target]; if (!p) throw new Error('Programma sconosciuto.');
    p.milestone = clamp(p.milestone + 22); eu.institutions.commissione = clamp(eu.institutions.commissione + 1);
    line = `${EU_PROGRAMMES[target].label}: rendicontati gli obiettivi, la prossima tranche è più vicina.`;
  } else if (kind === 'negozia') {
    needPremier();
    const ok = rand() < 0.35 + eu.standing / 200 + (eu.alliance ? 0.15 : 0);
    if (ok) { eu.conditionality = clamp(eu.conditionality - 12); eu.agreements.push({ week, kind: 'condizioni', text: 'Condizioni dei fondi alleggerite in cambio di un calendario di riforme.' }); line = 'Accordo con la Commissione: condizioni sui fondi alleggerite, in cambio di riforme a calendario.'; }
    else { eu.institutions.commissione = clamp(eu.institutions.commissione - 2); line = 'La Commissione non concede: le condizioni restano.'; }
  } else if (kind === 'alleanza') {
    needPremier();
    if (!EU_COALITIONS[target]) throw new Error('Coalizione sconosciuta.');
    eu.alliance = { id: target, week };
    eu.institutions.consiglio = clamp(eu.institutions.consiglio + 4);
    for (const other of Object.keys(EU_COALITIONS).filter(id => id !== target)) for (const member of EU_COALITIONS[other].members) if (d.countries?.[member]) d = { ...d, countries: { ...d.countries, [member]: { ...d.countries[member], relation: clamp(d.countries[member].relation - 2) } } };
    for (const member of EU_COALITIONS[target].members) if (d.countries?.[member]) d = { ...d, countries: { ...d.countries, [member]: { ...d.countries[member], relation: clamp(d.countries[member].relation + 4) } } };
    line = `Intesa nel Consiglio con i ${EU_COALITIONS[target].label.toLowerCase()} (${EU_COALITIONS[target].line}): più peso nei voti, qualche freddezza con gli altri.`;
  } else throw new Error('Azione europea non riconosciuta.');
  return { diplomacy: { ...d, eu }, effects, line, cost: EU_RULES.capital[kind] ?? 1 };
}

export function euView(diplomacyIn, { who = null, democratic = true, week = 0, capital = 0 } = {}) {
  const d = normalizeEu(diplomacyIn);
  if (!d?.eu) return null;
  const eu = d.eu;
  const can = kind => { const cost = EU_RULES.capital[kind] ?? 1; if (!democratic) return 'Dialogo congelato: l’ordinamento in vigore non ha un Parlamento libero.'; if (kind === 'sollecita' ? !who : who !== 'premier') return kind === 'sollecita' ? 'Serve un seggio in Parlamento o un posto nel Governo.' : 'Solo il Presidente del Consiglio.'; return capital < cost ? `Servono ${cost} punti di capitale politico.` : null; };
  return {
    standing: Math.round(eu.standing), conditionality: Math.round(eu.conditionality), democratic, who,
    institutions: EU_INSTITUTIONS.map(item => ({ ...item, value: Math.round(eu.institutions[item.id] ?? 50) })),
    coalitions: Object.entries(EU_COALITIONS).map(([id, spec]) => ({ id, ...spec, mood: Math.round(coalitionMood(d, id)), allied: eu.alliance?.id === id, members: spec.members.map(m => COUNTRIES.find(c => c.id === m)?.label ?? m), reason: can('alleanza') })),
    programmes: Object.entries(EU_PROGRAMMES).map(([id, spec]) => { const p = eu.programmes[id]; return { id, label: spec.label, total: spec.total, paid: p.paid, tranche: p.tranche, tranches: spec.tranches, inWeeks: Math.max(0, p.nextWeek - week), milestone: Math.round(p.milestone), milestoneText: spec.milestone, suspended: p.suspended, reason: p.suspended ? 'Sospeso dall’Unione.' : can('rendiconta') }; }),
    directives: eu.directives.filter(item => item.status !== 'recepita').slice(-6).map(item => ({ ...item, weeksLeft: item.deadline - week, reason: can('recepisci'), pushReason: item.status === 'da-recepire' ? can('sollecita') : 'Già in ritardo: serve il recepimento del Governo.' })),
    done: eu.directives.filter(item => item.status === 'recepita').length,
    infringements: eu.infringements.filter(item => item.status === 'aperta').map(item => ({ ...item, stageLabel: INFRINGEMENT_STAGES[item.stage][1], fine: item.stage === INFRINGEMENT_STAGES.length - 1, reason: can('conformati') })),
    closedInfringements: eu.infringements.filter(item => item.status === 'chiusa').length,
    negotiateReason: can('negozia'), agreements: (eu.agreements ?? []).slice(-3), rules: EU_RULES
  };
}
