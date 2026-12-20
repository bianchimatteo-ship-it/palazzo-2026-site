// The identity of a real party or movement of the archive when it is chosen in Multiplayer (P3-MP-4): ONE mapping, used by the page (search of the catalog) and by
// scripts/build-duel-party-catalog.mjs, which freezes it for the server (duel/party-catalog.generated.js). The server accepts the stable id and rebuilds name, mark, colour
// and orientation from its own copy: a name typed by hand never passes for a registered party. No imports: the Worker build and the page read the same text.
export const POSITION_LEAN = Object.freeze({ 'estrema sinistra': -1, sinistra: -0.75, 'centro-sinistra': -0.4, centro: 0, 'centro-destra': 0.4, destra: 0.75, 'estrema destra': 1 });
const PALETTE = ['#264d82', '#8a3b2e', '#2e6b3a', '#6a4c93', '#a8742a', '#2a7f8f', '#9c2f4f', '#4f6b2a'];
export const colorOf = text => PALETTE[[...String(text)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];
export const abbrOf = name => { const w = String(name).replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(x => x.length > 2 && !/^(per|del|della|dei|delle|con|alle|degli|dello)$/i.test(x)); return (w.map(x => x[0]).join('') || String(name).slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'PAR'; };
// which records of the archive can be chosen: real, verified, not a duplicate of another record, not hidden by the administration
export const isCatalogParty = item => item?.source === 'real' && item.verified === true && !item.sameEntityAs && !item.adminHidden;
// The established parties of the Multiplayer field (duel/baseline.generated.js; check-mp-party-catalog keeps the two lists equal). A record of the archive that IS one of them
// (same name) is that party: it keeps its mark and colour and the server plays it as that party (baselineId), which leaves the field of the others. A different record whose mark
// would read the same (Forza Nuova «FN» beside Futuro Nazionale «FN») gets a longer mark from its own words, so that nobody confuses the two on the charts.
export const ESTABLISHED = Object.freeze([['ai-fdi', 'FdI', 'Fratelli d’Italia', '#1b3b8c'], ['ai-pd', 'PD', 'Partito Democratico', '#c8102e'], ['ai-m5s', 'M5S', 'Movimento 5 Stelle', '#e8b800'], ['ai-fn', 'FN', 'Futuro Nazionale', '#5b3a1e'], ['ai-fi', 'FI', 'Forza Italia', '#2c7be5'], ['ai-avs', 'AVS', 'Alleanza Verdi e Sinistra', '#2e8b57'], ['ai-lega', 'Lega', 'Lega', '#0b7a4b']]);
export const foldName = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]/g, '');
const longMark = name => String(name).split(/\s+/).filter(x => x.length > 2).map(x => x[0].toUpperCase() + (x[1] ?? '').toLowerCase()).join('').slice(0, 6);
export function catalogIdentity(item) {
  const base = rawIdentity(item);
  const same = ESTABLISHED.find(([, , name]) => foldName(name) === foldName(base.name));
  if (same) return { ...base, abbr: same[1], color: same[3], baselineId: same[0] };
  return ESTABLISHED.some(([, abbr]) => foldName(abbr) === foldName(base.abbr)) ? { ...base, abbr: longMark(base.name) } : base;
}
function rawIdentity(item) {
  return { id: item.id, kind: item.entityType === 'politicalMovement' ? 'movimento' : 'partito', name: String(item.officialName).slice(0, 60), abbr: (item.abbreviation || abbrOf(item.officialName)).slice(0, 6), color: /^#[0-9a-f]{6}$/i.test(item.color ?? '') ? item.color : colorOf(item.id), position: item.politicalPosition ?? '', lean: POSITION_LEAN[item.politicalPosition] ?? 0 };
}
