// REAL figures of the Italian territories, copied from the official releases and never from memory. What a release does not print for a region is NOT here: the model shows the value of its area (and says so) or «Non disponibile».
// Sources (read on 24 December 2026):
//  demo    ISTAT, «Indicatori demografici – Anno 2025», 31 March 2026, provisional data (table of the population balance by area, figures by region quoted in the text)
//  conti   ISTAT, «Conti economici territoriali – Anni 2022-2024», 22 December 2025 (GDP and disposable income per inhabitant, 2024, thousands of euro)
//  imprese Unioncamere-InfoCamere, «Movimprese 2025», 23 January 2026, tab. 1 (registered businesses on 31 December 2025, opened and closed in the year)
//  comuni  ISTAT POSAS 2026 through the derived public table of src/data/real/municipal-population.json (its own provenance is written there)
export const TERRITORY_SOURCES = Object.freeze({
  demo: { name: 'ISTAT, Indicatori demografici', year: '2025', url: 'https://www.istat.it/wp-content/uploads/2026/03/Report_Indicatori-demografici_Anno-2025.pdf' },
  conti: { name: 'ISTAT, Conti economici territoriali', year: '2024', url: 'https://www.istat.it/wp-content/uploads/2025/12/REPORT-CONTI-TERRITORIALI_Anni-2022-2024.pdf' },
  imprese: { name: 'Unioncamere-InfoCamere, Movimprese', year: '2025', url: 'https://www.infocamere.it/dam/jcr:b69525da-fd2b-437a-87e2-5f803d17e20c/2025_a_4c.pdf' },
  comuni: { name: 'ISTAT, popolazione residente', year: '2026', url: 'https://demo.istat.it/app/?a=2026&i=POS&l=it' }
});

// the balance of 2025, in thousands: residents on 1 January, births, deaths, arrivals from abroad, departures abroad, arrivals from other comuni, departures to other comuni
const flows = (residents, births, deaths, abroadIn, abroadOut, innerIn, innerOut) => Object.freeze({ residents, births, deaths, abroadIn, abroadOut, innerIn, innerOut });
// the income and the GDP are thousands of euro per inhabitant; the ages are years; growth, internal and foreign are per thousand inhabitants
export const AREAS = Object.freeze({
  'nord-ovest': Object.freeze({ label: 'Nord-ovest', flows: flows(15918, 96, 180, 145, 45, 509, 489), income: 27.1, gdp: 46.1, internal: 1.3, age: 47.3, fertility: 1.15, life: [82.3, 86.2], growth: 2.2, broad: 'Nord' }),
  'nord-est': Object.freeze({ label: 'Nord-est', flows: flows(11595, 71, 126, 94, 34, 332, 313), income: 25.9, gdp: 43.6, internal: 1.6, age: 47.3, fertility: 1.15, life: [82.3, 86.2], growth: 2.2, broad: 'Nord' }),
  centro: Object.freeze({ label: 'Centro', flows: flows(11699, 64, 132, 88, 26, 259, 253), income: 24.1, gdp: 40, internal: 0.5, age: 47.7, fertility: 1.07, life: [82.1, 86], growth: 0, broad: 'Centro' }),
  sud: Object.freeze({ label: 'Sud', flows: flows(13381, 86, 143, 76, 26, 240, 274), income: 17.8, gdp: 24.8, internal: -2.6, age: 46.4, fertility: 1.16, life: [80.8, 84.9], growth: -3.1, broad: 'Mezzogiorno' }),
  isole: Object.freeze({ label: 'Isole', flows: flows(6350, 39, 71, 36, 13, 116, 127), income: 17.8, gdp: 24.8, internal: -1.8, age: 46.4, fertility: 1.16, life: [80.8, 84.9], growth: -3.1, broad: 'Mezzogiorno' })
});
export const ITALY = Object.freeze({ label: 'Italia', flows: flows(58943, 355, 652, 440, 144, 1455, 1455), age: 47.1, young: 11.6, working: 63.2, old: 25.1, fertility: 1.14, life: [81.7, 85.7], growth: 0, firms: [5849524, 323533, 266934] });

// firms: registered on 31 December 2025, opened, closed. The other keys only where the release prints the number of that region.
export const REGION_FACTS = Object.freeze({
  Piemonte: { area: 'nord-ovest', firms: [417011, 22782, 21548], internal: 1.7 },
  'Valle d’Aosta': { area: 'nord-ovest', firms: [11956, 640, 609], internal: 2.4, gdp: 47.7 },
  Lombardia: { area: 'nord-ovest', firms: [940477, 58814, 45471], growth: 3.2, gdp: 50.4, income: 28.2 },
  'Trentino-Alto Adige': { area: 'nord-est', firms: [113484, 6061, 4918], growth: 4.2, fertility: 1.4 },
  Veneto: { area: 'nord-est', firms: [455678, 25084, 22970] },
  'Friuli-Venezia Giulia': { area: 'nord-est', firms: [96790, 5219, 5008] },
  Liguria: { area: 'nord-ovest', firms: [158262, 7964, 7232], internal: 1.8 },
  'Emilia-Romagna': { area: 'nord-est', firms: [428845, 24017, 22413], growth: 3.4, internal: 2.1, income: 26.7 },
  Toscana: { area: 'centro', firms: [388746, 21634, 19945], gdp: 39.3 },
  Umbria: { area: 'centro', firms: [90231, 4341, 4068], gdp: 32.5 },
  Marche: { area: 'centro', firms: [145279, 7581, 7184], gdp: 34.1 },
  Lazio: { area: 'centro', firms: [591263, 35852, 23593], gdp: 43.2, fertility: 1.05 },
  Abruzzo: { area: 'sud', firms: [142611, 6899, 6492], gdp: 32.1 },
  Molise: { area: 'sud', firms: [32789, 1549, 1463], growth: -6.5, internal: -3.3, gdp: 27.7, fertility: 1.02 },
  Campania: { area: 'sud', firms: [594535, 31131, 23932], internal: -3, income: 17.2, fertility: 1.22 },
  Puglia: { area: 'sud', firms: [373787, 20309, 16017], internal: -1.7 },
  Basilicata: { area: 'sud', firms: [57279, 2471, 2280], growth: -9, internal: -5.5, gdp: 28.4 },
  Calabria: { area: 'sud', firms: [180532, 8872, 7214], internal: -3.8, gdp: 21.7, income: 16.8 },
  Sicilia: { area: 'isole', firms: [463772, 24547, 18332], internal: -2.4, gdp: 23.3, income: 17.4, fertility: 1.23 },
  Sardegna: { area: 'isole', firms: [166197, 7766, 6245], growth: -5.1, gdp: 27.7, fertility: 0.85 }
});
