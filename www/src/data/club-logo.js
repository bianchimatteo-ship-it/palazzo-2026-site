// THE LOGO OF A CLUB DRAWN IN THE GAME: a shape, a field, a symbol and three colours. The Worker accepts only these words and colours; the page draws them (src/ui/club-crest.js). No symbol is the one of a real party.
export const CREST_SHAPES = Object.freeze({ scudo: 'Scudo', tondo: 'Tondo', esagono: 'Esagono', stendardo: 'Stendardo', rombo: 'Rombo', sigillo: 'Sigillo' });
export const CREST_FIELDS = Object.freeze({ pieno: 'Tinta unita', palo: 'A metà', fascia: 'Fascia', banda: 'Diagonale', raggi: 'Raggi', tricolore: 'Tricolore' });
export const CREST_SYMBOLS = Object.freeze({ sigla: 'Solo la sigla', stella: 'Stella', municipio: 'Municipio', torre: 'Torre', ponte: 'Ponte', urna: 'Urna', megafono: 'Megafono', bilancia: 'Bilancia', alloro: 'Alloro', corona: 'Corona', faro: 'Faro', timone: 'Timone', monte: 'Monte', libro: 'Libro', alleanza: 'Alleanza', fulmine: 'Fulmine' });
const COLOR = /^#[0-9a-f]{6}$/i;
export const defaultCrest = color => ({ shape: 'scudo', field: 'palo', symbol: 'sigla', main: COLOR.test(color ?? '') ? color : '#3d78c9', second: '#1b1d1a', mark: '#ffffff' });
// Whatever arrives becomes a crest that can be drawn, or null when it is not one at all.
export function cleanCrest(value, color) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null; const base = defaultCrest(color), pick = (list, x, fallback) => (Object.hasOwn(list, String(x)) ? String(x) : fallback), tint = (x, fallback) => (COLOR.test(x ?? '') ? String(x).toLowerCase() : fallback);
  return { shape: pick(CREST_SHAPES, value.shape, base.shape), field: pick(CREST_FIELDS, value.field, base.field), symbol: pick(CREST_SYMBOLS, value.symbol, base.symbol), main: tint(value.main, base.main), second: tint(value.second, base.second), mark: tint(value.mark, base.mark) };
}
