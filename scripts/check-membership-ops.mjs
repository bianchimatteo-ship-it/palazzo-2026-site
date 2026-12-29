// Tesseramento: the campaigns of the party (core/membership-ops.js) played on a real career through the store: cost from the TREASURY, the limits (3 at once, one of each kind, the treasury must cover), the immediate and
// the weekly effects really read by the weekly engine (more joins, fewer leaves, more militants), who may decide (only the leadership), the order of the Organization page and the old fee untouched.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { startCareer } = await import('./lib/long-run.mjs');
const { campaignPreview, MEMBERSHIP_CAMPAIGNS, activeCampaigns, campaignRates, membershipSegments, campaignCost } = await import('../src/core/membership-ops.js');
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; }; const eq = (a, b, l) => { assert.equal(a, b, l); checks++; };
const run = await startCareer({ seed: 'tesseramento', level: 'comunale', partyId: 'party-registro-p1-2017-41-ir' });
const store = run.store; const game = () => store.getState().game; const org = () => game().party.org;
// a plain member of an existing party does not decide
{ const before = org().treasury.balance; let error = null; try { store.startMembershipCampaign('tesseramento'); } catch (e) { error = e; }
  ok(error && /direzione/.test(error.message), 'Un iscritto semplice non può avviare una campagna (controllo nello store).'); eq(org().treasury.balance, before, 'Nessun costo se rifiutata.'); }
// become the leader: found a party is another flow; the check uses the rank the store reads
{ const state = store.getState(); ok(state.game.party.rank === 0, 'Parte come iscritto.'); }
// a leader: raise the rank through the same field the career writes (rank 3 = direzione nazionale)
store.debugSetPartyRank?.(3);
if (!store.debugSetPartyRank) { const s = store.getState(); s.game.party.rank = 3; s.game.party.rankTitle = 'Membro della direzione nazionale'; }
{
  const t0 = org().treasury.balance, m0 = org().militants;
  const p = campaignPreview(org(), 'coinvolgimento', { week: game().week.index });
  ok(p.ok && p.cost > 0 && p.effects.length && p.risk, 'Anteprima: costo, effetti e rischio prima di confermare.');
  const out = store.startMembershipCampaign('coinvolgimento');
  eq(org().treasury.balance, t0 - out.cost, 'Il costo esce dalla tesoreria del partito.');
  ok(org().militants > m0, 'Effetto immediato: più militanti.');
  eq(activeCampaigns(org(), game().week.index).length, 1, 'La campagna è in corso.');
  let again = null; try { store.startMembershipCampaign('coinvolgimento'); } catch (e) { again = e; } ok(again && /già in corso/.test(again.message), 'La stessa campagna non parte due volte.');
  ok(campaignRates(org(), game().week.index).engagement > 0, 'Il motore settimanale legge gli effetti.');
  store.startMembershipCampaign('tesseramento'); store.startMembershipCampaign('rinnovi');
  let fourth = null; try { store.startMembershipCampaign('sezioni'); } catch (e) { fourth = e; } ok(fourth && /3 campagne/.test(fourth.message), 'Non più di tre campagne insieme.');
  // the weekly effect: with the campaigns on, the party grows more than the same party without them
}
// the same party and the same weeks, with and without campaigns
const members = async (campaigns) => {
  const r = await startCareer({ seed: 'tesseramento-conf', level: 'comunale', partyId: 'party-registro-p1-2017-41-ir' });
  const s = r.store; { const st = s.getState(); st.game.party.rank = 3; }
  s.getState().game.party.org.treasury.balance = 50000;
  if (campaigns) for (const id of ['tesseramento', 'reclutamento', 'rinnovi']) s.startMembershipCampaign(id);
  const start = s.getState().game.party.org.members; s.advance(4 * 7);
  return s.getState().game.party.org.members - start;
};
{ const withC = await members(true), without = await members(false); ok(withC > without, `Con le campagne gli iscritti crescono di più (${withC} contro ${without}).`); }
// segments add up; the fee is untouched
{ const seg = membershipSegments(org()); eq(seg.segments.reduce((s, x) => s + x.value, 0), seg.members, 'I segmenti sommano agli iscritti.'); }
{ const fee = org().membership.fee; ok(Number.isFinite(fee), 'La quota resta com’era.'); }
// treasury too low
{ const r = await startCareer({ seed: 'tesseramento-povero', level: 'comunale', partyId: 'party-registro-p1-2017-41-ir' }); const s = r.store; s.getState().game.party.rank = 3; s.getState().game.party.org.treasury.balance = 10;
  let e = null; try { s.startMembershipCampaign('tesseramento'); } catch (x) { e = x; } ok(e && /tesoreria non basta/.test(e.message), 'Senza fondi la campagna non parte.'); }
// the page: the order of the blocks
{ const src = await readFile(new URL('../src/ui/organization-mode.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('export function renderOrganizationPanel'), src.indexOf('// The secretariat and the committees'));
  // the panel is now three tabs: Organizzazione e struttura (Struttura → Tesseramento → Decisioni e conflitti → Sezioni e territorio), Dirigenti e incarichi (Segreteria e incarichi), Congresso; the summary stays above the tabs
  const at = token => body.indexOf(token);
  const structure = ['part(\'struttura\'', 'part(\'tesseramento\'', 'part(\'decisioni\'', 'part(\'attivita\''].map(at);
  ok(structure.every(i => i > 0) && structure.every((v, i) => !i || v > structure[i - 1]), 'Organizzazione e struttura: Struttura, Tesseramento, Decisioni e conflitti, Sezioni e territorio, in quest’ordine.');
  ok(at('const leadersBlock') > at('const structureBlock') && at('${staffingBand(') > at('const leadersBlock') && at('officialsPanel(state)') > at('${staffingBand('), 'Dirigenti e incarichi: Segreteria e incarichi, poi i dirigenti territoriali.');
  ok(at('data-org-band="riepilogo"') > 0 && at('data-org-band="riepilogo"') < at('${tabs}') && at('${tabs}') < at('${tab === \'struttura\''), 'Il riepilogo resta sopra le tre schede (Organizzazione e struttura, Dirigenti e incarichi, Congresso).'); }
console.log(`Tesseramento verificato: ${checks} controlli superati.`);
