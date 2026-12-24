// How many deputies in office each region has (the weights of the regions in the simulated society): read by the pages of the career and by the server of the Multiplayer career.
import { DATA_SOURCES } from '../schema.js?v=20261224-12';
const regionKeys = new Map();
const regionKey = value => { const text = String(value ?? ''); let key = regionKeys.get(text); if (key === undefined) { key = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('it-IT').replace(/[^a-z]/g, ''); if (regionKeys.size > 2000) regionKeys.clear(); regionKeys.set(text, key); } return key; };
export function deputiesByRegion(politicians) {
  const counts = {};
  const regions = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', 'Valle d’Aosta', 'Veneto'];
  for (const person of politicians) {
    if (person.source !== DATA_SOURCES.REAL || person.verified !== true || person.chamber !== 'camera' || person.termEnd) continue;
    const region = regions.find(name => regionKey(person.circoscription).startsWith(regionKey(name)));
    if (region) counts[region] = (counts[region] ?? 0) + 1;
  }
  return counts;
}
