// THE CHART OF A TERRITORY: what is known about a comune, a province, a region or the country, one entry at a time, each with its KIND, so that nobody takes one for the other:
//   reale       printed by an official source, with its name and year; never changes during a game
//   stima       computed here from real figures (how, is written in `how`): the births of a comune are its residents times the birth rate of its area, not a count
//   simulato    decided by the game (services, budget, works, satisfaction, votes)
//   assente     nobody publishes it at this level, or the game has not produced it yet: it is said, never filled in
// The same function serves the career and the Multiplayer (each player reads the chart of the own copy of the world) and gives the continuity of a territory: the real base plus how far the game has moved it.
import { AREAS, ITALY, REGION_FACTS, TERRITORY_SOURCES } from '../data/territory-facts.js?v=20261224-13';
export const FACT_KINDS = Object.freeze({ reale: 'Dato reale', stima: 'Stima', simulato: 'Simulato', assente: 'Non disponibile' });
export const FACT_GROUPS = Object.freeze({ popolazione: 'Popolazione ed età', movimento: 'Nascite e migrazioni', economia: 'Reddito e imprese', servizi: 'Servizi, bilancio e opere', voto: 'Soddisfazione e voto' });
const finite = Number.isFinite;
const cite = id => ({ ...TERRITORY_SOURCES[id], id });
const perThousand = (area, key) => area.flows[key] * 1000 / area.flows.residents;
const nameKey = value => String(value ?? '').normalize('NFC').replace(/'/g, '’').trim().toLowerCase();

// where the player's place is in the real index: { residents, comuni, regionName }
export function placeFigures(level, place, index) {
  const records = index ?? new Map(), region = (records.regions ?? []).find(item => nameKey(item.gameRegion ?? item.name) === nameKey(place?.region));
  if (level === 'nazionale') return { name: 'Italia', residents: records.regions?.length ? records.regions.reduce((sum, item) => sum + item.populationResident, 0) : null, comuni: (records.regions ?? []).reduce((sum, item) => sum + item.municipalities, 0) || null, whole: null };
  if (level === 'regione') return { name: place?.region ?? null, residents: region?.populationResident ?? null, comuni: region?.municipalities ?? null, whole: null };
  // (a career keeps the name of the comune, not always its code: the name inside the region finds it)
  const comune = records.get?.(String(place?.municipalityCode ?? '')) ?? (place?.municipality && region ? [...records.values()].find(item => item.regionCode === region.code && nameKey(item.name) === nameKey(place.municipality)) : null) ?? null;
  const unit = (records.units ?? []).find(item => item.code === String(place?.provinceCode ?? '')) ?? (records.units ?? []).find(item => nameKey(item.name) === nameKey(place?.provinceName) && (!region || item.regionCode === region.code)) ?? null;
  if (level === 'provincia') return { name: unit?.name ?? place?.provinceName ?? null, residents: unit?.populationResident ?? null, comuni: unit?.municipalities ?? null, whole: region?.populationResident ?? null };
  return { name: place?.municipality ?? comune?.name ?? null, residents: comune?.populationResident ?? null, comuni: null, whole: region?.populationResident ?? null };
}

// facts: { level, place: { region, municipality, municipalityCode, provinceName, provinceCode }, index, weeks (played), local (dashboard of the entity the player sits in, or null), region (simulated), national (simulated), votes }
export function territoryChart({ level = 'regione', place = {}, index = null, weeks = 0, local = null, region = null, national = null, votes = [] } = {}) {
  const own = level === 'nazionale' ? null : REGION_FACTS[Object.keys(REGION_FACTS).find(name => nameKey(name) === nameKey(place.region))] ?? null;
  const area = own ? AREAS[own.area] : null, base = area ?? ITALY, figures = placeFigures(level, place, index);
  const exact = level === 'regione' || level === 'nazionale', rows = [];
  const add = (group, id, label, value, kind, extra = {}) => rows.push({ group, id, label, value: kind === 'assente' ? null : value, kind, unit: '', digits: 0, source: null, scope: null, how: null, ...extra });
  // a rate of the region when the release prints it, else of its area; for a comune and a province it is always a rate of something wider, and the scope says which
  const rate = key => own && finite(own[key]) ? { value: own[key], scope: place.region } : { value: area ? area[key] : ITALY[key], scope: area ? (['internal', 'income', 'gdp'].includes(key) && !(area.broad === 'Mezzogiorno' && key !== 'internal') ? area.label : area.broad) : 'Italia' };
  const wide = scope => exact && scope === (level === 'nazionale' ? 'Italia' : place.region) ? null : scope;
  const known = finite(figures.residents);

  if (known) add('popolazione', 'residenti', 'Residenti', figures.residents, 'reale', { unit: 'persone', source: cite('comuni'), note: 'al 1° gennaio 2026' });
  else add('popolazione', 'residenti', 'Residenti', null, 'assente', { why: 'Scegli un comune per leggere quanti abitanti ha.' });
  if (known && finite(figures.whole)) add('popolazione', 'quota', 'Quota della regione', figures.residents * 100 / figures.whole, 'reale', { unit: '%', digits: figures.residents * 100 / figures.whole < 1 ? 2 : 1, source: cite('comuni'), note: `abitanti su quelli di ${place.region}` });
  if (figures.comuni) add('popolazione', 'comuni', 'Comuni', figures.comuni, 'reale', { source: cite('comuni') });
  const growth = rate('growth');
  if (known) add('popolazione', 'oggi', 'Residenti alla data della partita', Math.round(figures.residents * (1 + growth.value / 1000) ** (weeks / 52)), 'stima', { unit: 'persone', how: `se la popolazione continua a cambiare come nel 2025 (${growth.value.toFixed(1).replace('.', ',').replace('-', '−')} per mille l’anno)`, scope: wide(growth.scope) });
  add('popolazione', 'eta', 'Età media', area ? area.age : ITALY.age, 'reale', { unit: 'anni', digits: 1, source: cite('demo'), scope: wide(area ? area.broad : 'Italia') });
  add('popolazione', 'anziani', 'Dai 65 anni in su', ITALY.old, 'reale', { unit: '%', digits: 1, source: cite('demo'), scope: wide('Italia') });
  add('popolazione', 'giovani', 'Fino a 14 anni', ITALY.young, 'reale', { unit: '%', digits: 1, source: cite('demo'), scope: wide('Italia') });
  const life = area ? area.life : ITALY.life;
  add('popolazione', 'vita', 'Speranza di vita', `${life.map(value => value.toFixed(1).replace('.', ',')).join(' / ')}`, 'reale', { unit: 'anni', text: true, note: 'uomini / donne', source: cite('demo'), scope: wide(area ? area.broad : 'Italia') });

  // births, deaths, people who arrive and leave: counts only where they are counted (the country), a computation everywhere else
  const movement = [['nati', 'Nati in un anno', 'births', 1], ['morti', 'Morti in un anno', 'deaths', -1], ['arrivi', 'Arrivi dall’estero', 'abroadIn', 1], ['partenze', 'Partenze per l’estero', 'abroadOut', -1]];
  for (const [id, label, key, sign] of movement) {
    const per = perThousand(base, key);
    if (level === 'nazionale') add('movimento', id, label, ITALY.flows[key] * 1000, 'reale', { unit: 'persone', source: cite('demo'), per, sign });
    else if (known) add('movimento', id, label, Math.round(figures.residents * per / 1000), 'stima', { unit: 'persone', how: `residenti per il tasso del 2025: ${per.toFixed(1).replace('.', ',')} ogni mille`, scope: area.label, per, sign });
    else add('movimento', id, label, null, 'assente', { why: 'Serve la popolazione del luogo.', per, sign });
  }
  const internal = level === 'nazionale' ? { value: 0, scope: 'Italia' } : rate('internal');
  if (level !== 'nazionale') add('movimento', 'interne', 'Saldo con gli altri comuni', internal.value, 'reale', { unit: 'per mille', digits: 1, signed: true, source: cite('demo'), scope: wide(internal.scope) });
  const fertility = rate('fertility');
  add('movimento', 'figli', 'Figli per donna', fertility.value, 'reale', { digits: 2, source: cite('demo'), scope: wide(fertility.scope) });

  if (level !== 'nazionale') {
    const income = rate('income'), gdp = rate('gdp');
    add('economia', 'reddito', 'Reddito disponibile per abitante', income.value * 1000, 'reale', { unit: '€', source: cite('conti'), scope: wide(income.scope) });
    add('economia', 'pil', 'PIL per abitante', gdp.value * 1000, 'reale', { unit: '€', source: cite('conti'), scope: wide(gdp.scope) });
  } else add('economia', 'reddito', 'Reddito disponibile per abitante', null, 'assente', { why: 'Il rapporto usato qui lo stampa per ripartizione e per regione, non per l’Italia intera.' });
  const firms = own?.firms ?? (level === 'nazionale' ? ITALY.firms : null);
  if (firms) {
    add('economia', 'imprese', 'Imprese registrate', firms[0], 'reale', { source: cite('imprese'), scope: wide(level === 'nazionale' ? 'Italia' : place.region), note: 'al 31 dicembre 2025' });
    add('economia', 'aperte', 'Aperte e chiuse in un anno', firms[1] - firms[2], 'reale', { signed: true, source: cite('imprese'), scope: wide(level === 'nazionale' ? 'Italia' : place.region), note: `${firms[1].toLocaleString('it-IT')} iscrizioni, ${firms[2].toLocaleString('it-IT')} cessazioni` });
  }
  if (!exact) add('economia', 'imprese-luogo', level === 'comune' ? 'Imprese del comune' : 'Imprese della provincia', null, 'assente', { why: 'Le tabelle usate qui arrivano fino alla regione.' });

  // the public entity: figures of the game, only when the player sits in it
  if (local) {
    add('servizi', 'servizi', 'Qualità dei servizi', local.kpis.services.now, finite(local.kpis.services.now) ? 'simulato' : 'assente', { unit: '/100', delta: local.kpis.services.delta });
    add('servizi', 'bilancio', 'Disponibilità di bilancio', local.kpis.margin.points, 'simulato', { unit: 'punti' });
    add('servizi', 'debito', 'Debito', local.kpis.debt.now, 'simulato', { unit: 'punti' });
    add('servizi', 'opere', 'Opere aperte', local.kpis.works.open, 'simulato', { note: `${local.kpis.works.completed} finite, ${local.kpis.works.late} in ritardo` });
  } else if (level === 'nazionale' && national) {
    add('servizi', 'servizi', 'Servizi pubblici', national.indicators?.services ?? national.indicators?.servizi ?? null, finite(national.indicators?.services ?? national.indicators?.servizi) ? 'simulato' : 'assente', { unit: '/100', why: 'Nessuna misura ancora.' });
    add('servizi', 'deficit', 'Deficit pubblico', national.deficit, 'simulato', { unit: '% del PIL', digits: 1 });
    add('servizi', 'debito', 'Debito pubblico', national.debt, 'simulato', { unit: '% del PIL', digits: 1 });
  } else {
    if (level === 'regione' && region) for (const [id, value] of Object.entries(region.shown ?? {})) add('servizi', id, value.label, value.value, 'simulato', { unit: '/100' });
    add('servizi', 'bilancio', 'Bilancio e opere dell’ente', null, 'assente', { why: 'Il gioco li tiene per gli enti in cui hai un mandato.' });
  }

  const mood = level === 'nazionale' ? national : region;
  if (local) add('voto', 'soddisfazione', 'Soddisfazione dei cittadini', local.kpis.sat.now, 'simulato', { unit: '/100', delta: local.kpis.sat.delta });
  else if (finite(mood?.satisfaction)) add('voto', 'soddisfazione', 'Soddisfazione dei cittadini', mood.satisfaction, 'simulato', { unit: '/100', scope: exact ? null : place.region });
  if (finite(mood?.trust)) add('voto', 'fiducia', 'Fiducia nelle istituzioni', mood.trust, 'simulato', { unit: '/100', scope: exact ? null : place.region });
  const last = votes.at(-1) ?? null;
  if (last) add('voto', 'voto', 'Ultimo voto nella partita', last.winner, 'simulato', { text: true, note: last.note });
  else add('voto', 'voto', 'Ultimo voto nella partita', null, 'assente', { why: 'Nessun voto concluso qui, in questa partita.' });
  return { level, name: figures.name, region: place.region ?? null, area: area?.label ?? null, residents: figures.residents, rows, movement: rows.filter(item => item.group === 'movimento' && finite(item.per)).map(item => ({ id: item.id, label: item.label, per: item.per * item.sign, italy: perThousand(ITALY, { nati: 'births', morti: 'deaths', arrivi: 'abroadIn', partenze: 'abroadOut' }[item.id]) * item.sign })), counts: Object.fromEntries(Object.keys(FACT_KINDS).map(kind => [kind, rows.filter(item => item.kind === kind).length])) };
}
