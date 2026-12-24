// MULTIPLAYER — the parties of the archive of the career, for the screens of a match: loaded once, only when somebody needs them (the choice of the party, or the logo of a real party on a match screen).
// The server speaks of a real party by its id only (an established one, or a record of the archive): here the id finds its record, its usual mark and its logo.
import { catalogIdentity, isCatalogParty } from '../data/mp-party-identity.js?v=20261224-11';

// The records of the archive that ARE one of the established parties of the match under another registered name: chosen, they play as that party (its usual name, mark and colour)
const ARCHIVE_BASELINE = Object.freeze({ 'party-registro-p1-2014-04-ir': 'ai-fdi', 'party-registro-p1-2015-20-ir': 'ai-fi', 'party-registro-p1-2017-41-ir': 'ai-lega', 'coalition-alleanza-verdi-sinistra': 'ai-avs' });
export const archive = { state: 'idle', parties: [], leaderships: [], figures: [], logoFor: () => null };
export async function loadParties() {
  if (archive.state === 'ready' || archive.state === 'loading') return archive.promise;
  archive.state = 'loading';
  archive.promise = (async () => {
    try {
      const [data, logos, shared] = await Promise.all([import('../data/repositories/real-data.js?v=20261224-11'), import('../data/repositories/personal-logos.js?v=20261224-11'), import('../data/repositories/admin-sync.js?v=20261224-11')]);
      await data.loadRealCollections(['parties', 'politicalMovements', 'coalitions', 'partyLeaderships', 'politicalFigures']);
      const db = data.realDatabase;
      archive.parties = [...(db.parties ?? []), ...(db.politicalMovements ?? []), ...(db.coalitions ?? []).filter(item => ARCHIVE_BASELINE[item.id])].filter(isCatalogParty);
      archive.leaderships = db.partyLeaderships ?? []; archive.figures = db.politicalFigures ?? [];
      archive.logoFor = party => logos.resolveLogo(party.id) ?? shared.sharedLogoUrl(party.id) ?? null;
      archive.state = archive.parties.length ? 'ready' : 'error';
    } catch { archive.state = 'error'; }
  })();
  return archive.promise;
}
export const archiveState = () => archive.state;
// what the server is told about a record of the archive: the established party it is, or its stable id
export function choiceOf(partyId, rules) {
  const record = archive.parties.find(item => item.id === partyId); if (!record) return null;
  const identity = catalogIdentity(record), baselineId = ARCHIVE_BASELINE[record.id] ?? identity.baselineId ?? null;
  const base = baselineId ? rules.v2.baseline.find(item => item.id === baselineId) : null;
  return { record, baselineId: base ? baselineId : null, name: base?.name ?? identity.name, abbr: base?.abbr ?? identity.abbr, color: base?.color ?? identity.color, position: record.politicalPosition ?? '', logo: archive.logoFor(record) };
}

// the logo of a real party, when the archive is here and has one: `ref` = { baselineId } or { catalogId } as the server gives it
export function realLogoOf(ref) {
  if (archive.state !== 'ready' || !ref) return null;
  const record = archive.parties.find(item => ref.catalogId ? item.id === ref.catalogId : ref.baselineId && (ARCHIVE_BASELINE[item.id] ?? catalogIdentity(item).baselineId) === ref.baselineId);
  return record ? archive.logoFor(record) : null;
}
