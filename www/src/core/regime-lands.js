// The regions under a regime. An alternative career is lived in a State, but the power has a geography: every region holds more or less to who commands, someone governs it in the name of the power, and the player
// comes from one of them (the comune chosen in the creator): there every move counts more. Lands follow the same week as the regime; nothing here is a measure of the real regions: they are figures of the game.
import { identityOf } from './identity.js?v=20261226-1';
import { ITALIAN_REGIONS } from '../data/regions.js?v=20261226-1';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round = value => Math.round(value * 10) / 10;
const hash = text => { let h = 2166136261; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const unit = text => (hash(text) % 10007) / 10007;

// The governor of a region: who holds it in the name of the power, under each form (masculine and feminine: the title follows the person)
const GOVERNORS = Object.freeze({
  'monarchia-costituzionale': ['Rappresentante della Corona', 'Rappresentante della Corona'], 'monarchia-assoluta': ['Governatore reale', 'Governatrice reale'], dittatura: ['Prefetto del regime', 'Prefetta del regime'],
  'regime-autoritario': ['Commissario regionale', 'Commissaria regionale'], 'repubblica-in-crisi': ['Prefetto', 'Prefetta'], 'giunta-militare': ['Comandante di zona', 'Comandante di zona']
});
export const hasLands = regime => Boolean(regime && !regime.ended && GOVERNORS[regime.form]);
const governor = (seed, region, form, n) => { const who = identityOf(`${seed}|governo|${region}|${n}`, { region }), f = who.gender === 'donna'; return { id: `gov-${hash(`${region}|${n}`).toString(36)}`, name: who.displayName, gender: f ? 'femminile' : 'maschile', title: GOVERNORS[form][f ? 1 : 0], loyal: 45 + Math.floor(unit(`${seed}|${region}|${n}|fede`) * 40) }; };

// `home` = { region, municipality } of the player. Created once; under a new form of State the regions stay and those who govern them change.
export function ensureLands(regime, { seed = 'regime', home = null } = {}) {
  if (!hasLands(regime)) return regime;
  const now = regime.lands;
  if (now?.form === regime.form) return regime;
  const n = (now?.turn ?? -1) + 1, base = regime.meters.legitimacy * 0.5 + (100 - regime.meters.dissent) * 0.35 + 8;
  const list = ITALIAN_REGIONS.map(name => { const old = now?.list.find(item => item.name === name), bias = old?.bias ?? Math.round((unit(`${seed}|${name}|indole`) - 0.5) * 28); return { name, bias, hold: old ? round(clamp(old.hold * 0.7 + base * 0.3)) : round(clamp(base + bias)), governor: governor(seed, name, regime.form, n), acts: old?.acts ?? {}, revolt: old?.revolt ?? false }; });
  return { ...regime, lands: { form: regime.form, turn: n, seed, home: now?.home ?? home, list } };
}

const HEADS = ['regime-head', 'regime-heir', 'regime-court', 'regime-apparatus'];
// The moves on a region. `against` = the move of who is against the power. A day of work, sometimes capital; each one rests three weeks in that region.
export const LAND_MOVES = Object.freeze({
  visita: { label: 'Vai a farti vedere', detail: 'Una giornata tra la gente: la regione si avvicina e tu ti fai conoscere.', caps: [...HEADS, 'regime-party', 'regime-institutions', 'regime-officer'], ap: 1, cost: 0, hold: 5, pause: 3, meters: { legitimacy: 0.4 }, fx: { trust: 0.2 }, line: 'Una giornata sul posto: la regione si avvicina ({}).' },
  opere: { label: 'Finanzia un’opera attesa', detail: 'Una strada, un ospedale, un acquedotto: costa, ma resta.', caps: ['regime-head', 'regime-party'], ap: 1, cost: 2, hold: 11, pause: 8, meters: { dissent: -0.8, stability: 0.4 }, fx: { satisfaction: 0.5 }, line: 'Parte un’opera attesa da anni ({}).' },
  sostituisci: { label: 'Sostituisci chi la governa', detail: 'Una persona nuova e fedele. Chi perde il posto se lo ricorda.', caps: ['regime-head'], ap: 0, cost: 2, hold: -2, pause: 10, meters: { loyalty: 0.8, resentment: 0.6 }, fx: {}, line: 'Cambia chi governa la regione ({}).', replace: true },
  presidio: { label: 'Manda i reparti', detail: 'L’ordine torna in fretta. L’affetto no.', caps: ['regime-head', 'regime-apparatus', 'regime-officer'], ap: 1, cost: 1, hold: 7, pause: 6, meters: { repression: 1.4, resentment: 1.2 }, fx: { trust: -0.4 }, line: 'I reparti presidiano le città ({}).', only: land => land.hold < 45, why: 'La regione è tranquilla.' },
  radica: { label: 'Costruisci una rete', detail: 'Case sicure, sindacati, parrocchie: la regione comincia a contare per chi si oppone.', caps: ['regime-opposition'], ap: 1, cost: 0, hold: -6, pause: 3, meters: { opposition: 1.3 }, fx: {}, line: 'La rete dell’opposizione mette radici ({}).', against: true },
  sciopero: { label: 'Prepara uno sciopero', detail: 'Una regione ferma per un giorno si vede da tutto il Paese.', caps: ['regime-opposition'], ap: 2, cost: 1, hold: -11, pause: 8, meters: { dissent: 1.8, stability: -0.8 }, fx: { satisfaction: -0.4 }, line: 'Una giornata di sciopero ferma la regione ({}).', against: true, only: land => land.hold < 60, why: 'Troppo vicina al potere: prima serve una rete.' }
});
const HOME_BONUS = 1.5;
export function landMoves(regime, land, { week = regime.week ?? 0, caps = [], capital = 0, ap = 0 } = {}) {
  return Object.entries(LAND_MOVES).filter(([, move]) => move.caps.some(cap => caps.includes(cap))).map(([id, move]) => {
    const last = land.acts?.[id], wait = last == null ? 0 : Math.max(0, move.pause - (week - last));
    const reason = move.only && !move.only(land) ? move.why : wait ? `Di nuovo tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.` : ap < move.ap ? 'Non ti restano giorni liberi questa settimana.' : capital < move.cost ? 'Capitale politico insufficiente.' : null;
    const gain = Math.round(move.hold * (land.name === regime.lands.home?.region ? HOME_BONUS : 1));
    return { id, label: move.label, detail: move.detail, ap: move.ap, cost: move.cost, gain, reason, available: !reason };
  });
}
export function actOnLand(regime, name, moveId, { week = 0, caps = [], capital = 0, ap = 0 } = {}) {
  const base = ensureLands(regime), land = base.lands?.list.find(item => item.name === name), move = LAND_MOVES[moveId];
  if (!land || !move) throw new Error('Regione o iniziativa non valida.');
  const view = landMoves(base, land, { week, caps, capital, ap }).find(item => item.id === moveId);
  if (!view) throw new Error('La tua carica non ti dà questo potere.');
  if (!view.available) throw new Error(view.reason);
  const turn = (base.lands.turn ?? 0) + week + 1, next = { ...land, hold: round(clamp(land.hold + view.gain)), acts: { ...land.acts, [moveId]: week }, ...(move.replace ? { governor: { ...governor(base.lands.seed, name, base.form, turn), loyal: 78 } } : {}) };
  const meters = Object.fromEntries(Object.entries(base.meters).map(([key, value]) => [key, round(clamp(value + (move.meters[key] ?? 0)))]));
  const line = move.line.replace('{}', name);
  return { regime: { ...base, meters, lands: { ...base.lands, list: base.lands.list.map(item => item === land ? next : item) } }, line, fx: move.fx, price: { ap: move.ap, capital: move.cost, funds: 0 }, home: name === base.lands.home?.region };
}
// One week: every region goes slowly towards what the country thinks of the power, corrected by its own temper and by who governs it. A region that slips away stops obeying until it is won back.
export function landsWeek(regime, { week = 0 } = {}) {
  if (!hasLands(regime) || !regime.lands) return { regime, delta: {}, lines: [] };
  const m = regime.meters, target = m.legitimacy * 0.5 + (100 - m.dissent) * 0.35 + 8, lines = [];
  const list = regime.lands.list.map(land => {
    const hold = round(clamp(land.hold + clamp((target + land.bias + (land.governor.loyal - 60) * 0.12 - land.hold) * 0.05, -1.4, 1.4) + (unit(`${regime.lands.seed}|${land.name}|${week}`) - 0.5) * 1.2));
    const revolt = land.revolt ? hold < 34 : hold < 20;
    if (revolt !== land.revolt) lines.push(revolt ? `${land.name} non obbedisce più: chi la governa ha perso il controllo.` : `${land.name} torna a obbedire.`);
    return { ...land, hold, revolt };
  });
  const average = list.reduce((sum, land) => sum + land.hold, 0) / list.length, lost = list.filter(land => land.revolt).length;
  return { regime: { ...regime, lands: { ...regime.lands, list } }, delta: { stability: round(clamp((average - 50) * 0.008, -0.4, 0.3) - lost * 0.12), dissent: round(lost * 0.1) }, lines: lines.slice(0, 2) };
}
export function landsView(regime, { week = regime?.week ?? 0, caps = [], capital = 0, ap = 0 } = {}) {
  if (!hasLands(regime)) return null;
  const full = ensureLands(regime), { list, home } = full.lands;
  const rows = list.map(land => ({ ...land, hold: Math.round(land.hold), home: land.name === home?.region, moves: landMoves(full, land, { week, caps, capital, ap }) }));
  return { home, rows, average: Math.round(list.reduce((sum, land) => sum + land.hold, 0) / list.length), lost: rows.filter(land => land.revolt).length, firm: rows.filter(land => land.hold >= 60).length, opposed: caps.includes('regime-opposition') };
}
