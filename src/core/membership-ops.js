// The membership campaigns of the party (data/simulation/membership-campaigns.js): costs from the TREASURY of the party, a start at once and weekly effects that the weekly engine of the organization reads
// (organization-engine.js, advance of the membership). Pure functions on the organization; the store checks who may decide (the leadership) and books the cost. Also the segments of the members, a simulation.
import { CAMPAIGN_BY_ID, CAMPAIGN_LIMITS, MEMBERSHIP_CAMPAIGNS } from '../data/simulation/membership-campaigns.js?v=20261224-11';

const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));
// A party of 5.000 members is the reference: smaller parties pay less and gain less in absolute terms, larger ones the opposite (always between 0.4 and 3).
export const sizeFactor = org => Math.min(3, Math.max(0.4, Math.sqrt(Math.max(1, org?.members ?? 1) / 5000)));
export const campaignCost = (org, id) => { const spec = CAMPAIGN_BY_ID[id]; return spec ? Math.round(spec.cost * sizeFactor(org) / 10) * 10 : null; };
export const campaignsOf = org => (org?.membership?.campaigns ?? []).filter(item => CAMPAIGN_BY_ID[item.id]);
export const activeCampaigns = (org, week) => campaignsOf(org).filter(item => item.untilWeek >= week);
// What the running campaigns add this week (read by the engine): the sum of the rates, already scaled.
export function campaignRates(org, week) {
  const rates = { join: 0, retention: 0, engagement: 0, vitality: 0, incomePenalty: 0 };
  for (const item of activeCampaigns(org, week)) {
    const spec = CAMPAIGN_BY_ID[item.id];
    for (const key of Object.keys(rates)) rates[key] += (spec[key] ?? 0) * (item.scale ?? 1);
  }
  return rates;
}
// What the player sees before confirming: the cost, the duration, the effects in words, the risk, and whether it can start now (and why not).
export function campaignPreview(org, id, { week = 0, treasury = org?.treasury?.balance ?? 0 } = {}) {
  const spec = CAMPAIGN_BY_ID[id];
  if (!spec) return null;
  const cost = campaignCost(org, id), active = activeCampaigns(org, week);
  const running = active.find(item => item.id === id);
  let blocked = null;
  if (running) blocked = `È già in corso (finisce alla settimana ${running.untilWeek}).`;
  else if (active.length >= CAMPAIGN_LIMITS.simultaneous) blocked = `Non più di ${CAMPAIGN_LIMITS.simultaneous} campagne insieme.`;
  else if (treasury - cost < CAMPAIGN_LIMITS.minTreasuryAfter) blocked = 'La tesoreria non basta.';
  const factor = sizeFactor(org), members = org?.members ?? 0;
  const effects = [];
  if (spec.join) effects.push(`≈ +${Math.round(members * spec.join * factor * spec.weeks)} adesioni in ${spec.weeks} settimane (stima)`);
  if (spec.retention) effects.push(`≈ −${Math.round(members * spec.retention * factor * spec.weeks)} abbandoni in ${spec.weeks} settimane (stima)`);
  if (spec.engagement) effects.push('più iscritti diventano militanti');
  if (spec.now?.militants) effects.push(`militanti subito +${Math.round(spec.now.militants * 100)}% degli iscritti`);
  if (spec.now?.cohesion) effects.push(`coesione +${spec.now.cohesion}`);
  if (spec.now?.conflicts) effects.push('tensioni interne in calo');
  if (spec.vitality || spec.now?.vitality) effects.push(`vitalità delle sezioni +${spec.now?.vitality ?? 0}${spec.vitality ? `, poi +${spec.vitality} a settimana` : ''}`);
  if (spec.incomePenalty) effects.push('meno quote dai nuovi iscritti per tutta la durata');
  return { id, label: spec.label, group: spec.group, detail: spec.detail, risk: spec.risk, weeks: spec.weeks, cost, effects, blocked, ok: !blocked };
}
// Starts a campaign: the cost goes out of the treasury now, the immediate effects apply, the weekly ones are read by the engine until `untilWeek`. Returns { line, cost } or throws with the reason.
export function startCampaign(org, id, { week = 0, book }) {
  const preview = campaignPreview(org, id, { week });
  if (!preview) throw new Error('Campagna sconosciuta.');
  if (!preview.ok) throw new Error(preview.blocked);
  const spec = CAMPAIGN_BY_ID[id], scale = sizeFactor(org);
  book(org, -preview.cost, 'tesseramento', `Campagna: ${spec.label}`);
  if (spec.now?.militants) org.militants = Math.min(org.members, Math.round(org.militants + org.members * spec.now.militants));
  if (spec.now?.cohesion) org.cohesion = Math.round(clamp(org.cohesion + spec.now.cohesion));
  if (spec.now?.conflicts && org.conflicts?.length) for (const conflict of org.conflicts) conflict.intensity = Math.round(clamp(conflict.intensity + spec.now.conflicts));
  if (spec.now?.vitality) for (const section of org.sections) section.vitality = Math.round(clamp(section.vitality + spec.now.vitality));
  const membership = { ...(org.membership ?? {}) };
  membership.campaigns = [...campaignsOf(org).filter(item => item.untilWeek >= week), { id, startWeek: week, untilWeek: week + spec.weeks, scale, cost: preview.cost }];
  membership.campaignLog = [{ id, week, cost: preview.cost }, ...(membership.campaignLog ?? [])].slice(0, 30);
  org.membership = membership;
  return { line: `${spec.label}: ${preview.cost.toLocaleString('it-IT')} € dalla tesoreria, ${spec.weeks} settimane`, cost: preview.cost };
}
// The members as the party sees them (a SIMULATION built from the sections: it is not a statistic of any real party): militants, active members, dormant members (sections that are barely alive), and who pays the fee.
export function membershipSegments(org, { collected = 1 } = {}) {
  const sections = org?.sections ?? [];
  const members = Math.max(0, org?.members ?? 0), militants = Math.min(members, Math.max(0, org?.militants ?? 0));
  const dormant = Math.min(members - militants, Math.round(sections.reduce((sum, item) => sum + (item.vitality < 35 ? item.members * 0.6 : item.vitality < 50 ? item.members * 0.3 : item.members * 0.1), 0)));
  const active = Math.max(0, members - militants - dormant);
  const payers = Math.round(members * Math.min(1, Math.max(0, collected)));
  return { members, segments: [{ id: 'militanti', label: 'Militanti attivi', value: militants }, { id: 'attivi', label: 'Iscritti attivi', value: active }, { id: 'dormienti', label: 'Iscritti dormienti', value: dormant }], payers, exempt: members - payers };
}
export { MEMBERSHIP_CAMPAIGNS };
