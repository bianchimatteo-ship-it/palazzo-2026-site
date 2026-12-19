// The ONE generator of identities for the people the game makes (candidates, local leaders, councillors, assessors, members of the European Parliament, secretariat staff…). A person who is not in the verified
// archive of real politicians gets a complete, believable name — never «Candidato simulato» or «figura simulata». Everything is deterministic: the same seed (a stable id of the person or of the role) always gives the
// same name and gender, so a refresh, a save and a reload never change who somebody is; `taken` (the names already used in the same organisation) is respected when possible. The names of the real politicians of the
// verified database and the names of real territories are never produced or altered here. Italian persons follow the region (a Sardinian council has its Sardinian surnames in the mix); members of the European
// Parliament follow a country of the Union.
const hash = value => { let n = 2166136261; for (const char of String(value)) { n ^= char.charCodeAt(0); n = Math.imul(n, 16777619) >>> 0; } return n >>> 0; };
const pick = (list, seed) => list[hash(seed) % list.length];

const IT_M = ['Alessandro', 'Andrea', 'Antonio', 'Bruno', 'Carlo', 'Claudio', 'Daniele', 'Davide', 'Edoardo', 'Emanuele', 'Enrico', 'Fabio', 'Federico', 'Filippo', 'Francesco', 'Gabriele', 'Giacomo', 'Giorgio', 'Giovanni', 'Giulio', 'Giuseppe', 'Guido', 'Leonardo', 'Lorenzo', 'Luca', 'Luigi', 'Manuel', 'Marco', 'Mario', 'Massimo', 'Matteo', 'Mattia', 'Michele', 'Nicola', 'Paolo', 'Pietro', 'Raffaele', 'Riccardo', 'Roberto', 'Salvatore', 'Samuele', 'Sergio', 'Simone', 'Stefano', 'Tommaso', 'Valerio', 'Vincenzo', 'Vittorio', 'Ettore', 'Gianluca'];
const IT_F = ['Alessia', 'Alice', 'Anna', 'Antonella', 'Barbara', 'Beatrice', 'Camilla', 'Carla', 'Caterina', 'Chiara', 'Claudia', 'Cristina', 'Daniela', 'Elena', 'Eleonora', 'Elisa', 'Emma', 'Federica', 'Francesca', 'Giada', 'Giorgia', 'Giovanna', 'Giulia', 'Ilaria', 'Irene', 'Laura', 'Lucia', 'Luisa', 'Margherita', 'Maria', 'Marta', 'Martina', 'Michela', 'Monica', 'Nicoletta', 'Paola', 'Patrizia', 'Roberta', 'Rosa', 'Sabrina', 'Sara', 'Silvia', 'Simona', 'Sofia', 'Stefania', 'Teresa', 'Valentina', 'Veronica', 'Vittoria'];
const IT_L = ['Abate', 'Agostini', 'Albanese', 'Amato', 'Bellini', 'Benedetti', 'Bernardi', 'Bianchi', 'Bruno', 'Caputo', 'Carbone', 'Caruso', 'Cattaneo', 'Ceccarelli', 'Colombo', 'Conte', 'Coppola', 'Costa', 'D’Angelo', 'De Angelis', 'De Luca', 'De Santis', 'Donati', 'Esposito', 'Farina', 'Ferrara', 'Ferrari', 'Ferretti', 'Ferri', 'Fontana', 'Fabbri', 'Galli', 'Gallo', 'Gentile', 'Giordano', 'Grassi', 'Greco', 'Guerra', 'Leone', 'Longo', 'Lombardi', 'Mancini', 'Marchetti', 'Marini', 'Martini', 'Messina', 'Monti', 'Moretti', 'Orlando', 'Palumbo', 'Parisi', 'Pellegrini', 'Piras', 'Rinaldi', 'Riva', 'Rizzo', 'Romano', 'Rossetti', 'Rossi', 'Ruggiero', 'Russo', 'Sala', 'Santoro', 'Sartori', 'Serra', 'Silvestri', 'Sorrentino', 'Testa', 'Valentini', 'Vitale', 'Villa', 'Zanetti', 'Zanini', 'Barone', 'Basile', 'Bellucci', 'Bonetti', 'Fiore', 'Gatti', 'Lanza', 'Mariani', 'Pagano', 'Piazza', 'Pace', 'Poli', 'Sanna', 'Todaro', 'Venturi', 'Zambelli'];
// Surnames that are common in a region, mixed in with the national ones (the identity follows the territory of the person)
const IT_REGIONAL = {
  'Valle d’Aosta': ['Blanc', 'Bionaz', 'Chabloz', 'Perrier', 'Bertolin'], Piemonte: ['Ferrero', 'Gallina', 'Bertolotti', 'Quaglia', 'Rolando'], Lombardia: ['Brambilla', 'Radaelli', 'Colombo', 'Sala'],
  'Trentino-Alto Adige': ['Pichler', 'Gruber', 'Zanon', 'Kofler', 'Defrancesco'], Veneto: ['Zanotto', 'Furlan', 'Visentin', 'Businaro'], 'Friuli-Venezia Giulia': ['Zorzut', 'Tomasin', 'Moro', 'Pitton', 'Sgubin'],
  Liguria: ['Garibaldi', 'Repetto', 'Cavo', 'Parodi', 'Canepa'], 'Emilia-Romagna': ['Zanotti', 'Malaguti', 'Guidetti', 'Tassinari', 'Rossi'], Toscana: ['Bartolini', 'Nencini', 'Cecchi', 'Becattini', 'Lazzeri'],
  Umbria: ['Cesarini', 'Mencarelli', 'Properzi', 'Fioriti', 'Bastioli'], Marche: ['Ceccacci', 'Pierantoni', 'Mancinelli', 'Giampieri', 'Brandoni'], Lazio: ['Proietti', 'Cerroni', 'Scarpellini', 'Fiorucci', 'Tozzi'],
  Abruzzo: ['Di Giacomo', 'D’Alessandro', 'Di Nicola', 'Colantonio', 'Ranalli'], Molise: ['Di Iorio', 'Paolella', 'Iannone', 'Mastropietro', 'Cofelice'], Campania: ['Iovine', 'Cuomo', 'Improta', 'De Rosa', 'Capasso'],
  Puglia: ['Lopez', 'Pugliese', 'Tarantino', 'Lacerenza', 'Ruggieri'], Basilicata: ['Lacertosa', 'Santarsiero', 'Labriola', 'Claps', 'Montemurro'], Calabria: ['Scalzo', 'Cosentino', 'Tallarico', 'Pelaggi', 'Muscatello'],
  Sicilia: ['Scaglione', 'La Rosa', 'Cannata', 'Spampinato'], Sardegna: ['Cabras', 'Murgia', 'Pinna', 'Mulas', 'Cossu']
};
// The members of the European Parliament: a country of the Union and its own names (roughly in proportion to the seats of the countries)
const EU = {
  DE: { w: 14, m: ['Lukas', 'Jonas', 'Felix', 'Maximilian', 'Paul', 'Tobias', 'Jan', 'Stefan'], f: ['Anna', 'Lena', 'Katharina', 'Julia', 'Sabine', 'Franziska', 'Hannah', 'Birgit'], l: ['Müller', 'Schneider', 'Fischer', 'Weber', 'Becker', 'Hoffmann', 'Schäfer', 'Koch', 'Richter', 'Wagner'] },
  FR: { w: 10, m: ['Julien', 'Antoine', 'Nicolas', 'Mathieu', 'Hugo', 'Thomas', 'Pierre', 'Étienne'], f: ['Camille', 'Claire', 'Élodie', 'Manon', 'Sophie', 'Marion', 'Juliette', 'Nathalie'], l: ['Martin', 'Bernard', 'Dubois', 'Moreau', 'Laurent', 'Lefèvre', 'Girard', 'Fontaine', 'Mercier', 'Roussel'] },
  ES: { w: 8, m: ['Javier', 'Carlos', 'Álvaro', 'Pablo', 'Diego', 'Sergio', 'Adrián', 'Rubén'], f: ['Lucía', 'Marta', 'Carmen', 'Elena', 'Paula', 'Irene', 'Laura', 'Pilar'], l: ['García', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Romero', 'Navarro', 'Ortega', 'Delgado', 'Vidal'] },
  PL: { w: 6, m: ['Piotr', 'Krzysztof', 'Marek', 'Tomasz', 'Michał', 'Paweł', 'Jakub', 'Adam'], f: ['Agnieszka', 'Katarzyna', 'Magdalena', 'Joanna', 'Anna', 'Ewa', 'Monika', 'Zofia'], l: ['Kowalski', 'Nowak', 'Wiśniewski', 'Wójcik', 'Kamiński', 'Lewandowski', 'Zieliński', 'Szymański', 'Dąbrowski', 'Jaworski'] },
  NL: { w: 4, m: ['Daan', 'Sven', 'Bram', 'Joris', 'Thijs', 'Maarten', 'Ruben', 'Wouter'], f: ['Sanne', 'Fleur', 'Lotte', 'Eva', 'Marloes', 'Iris', 'Femke', 'Anouk'], l: ['de Vries', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'Hendriks', 'Dekker'] },
  PT: { w: 3, m: ['João', 'Tiago', 'Rui', 'Miguel', 'Pedro', 'Nuno', 'André', 'Duarte'], f: ['Inês', 'Beatriz', 'Mariana', 'Catarina', 'Joana', 'Teresa', 'Rita', 'Sofia'], l: ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins', 'Carvalho', 'Almeida'] },
  EL: { w: 3, m: ['Nikos', 'Giorgos', 'Dimitris', 'Kostas', 'Yannis', 'Alexandros', 'Panagiotis', 'Christos'], f: ['Eleni', 'Maria', 'Katerina', 'Sofia', 'Georgia', 'Ioanna', 'Dimitra', 'Anastasia'], l: ['Papadopoulos', 'Vasileiou', 'Georgiou', 'Nikolaidis', 'Karagiannis', 'Pappas', 'Antoniou', 'Alexiou', 'Makris', 'Stavrou'] },
  SE: { w: 3, m: ['Erik', 'Johan', 'Anders', 'Magnus', 'Oskar', 'Henrik', 'Gustav', 'Fredrik'], f: ['Emma', 'Maja', 'Karin', 'Ingrid', 'Linnea', 'Sofia', 'Elin', 'Astrid'], l: ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsson', 'Lindberg', 'Hedlund', 'Bergström'] },
  RO: { w: 3, m: ['Andrei', 'Mihai', 'Florin', 'Cristian', 'Bogdan', 'Radu', 'Vlad', 'Ionuț'], f: ['Elena', 'Maria', 'Ioana', 'Andreea', 'Cristina', 'Alina', 'Raluca', 'Diana'], l: ['Popescu', 'Ionescu', 'Popa', 'Stan', 'Dumitru', 'Constantin', 'Marin', 'Radu', 'Moldovan', 'Munteanu'] },
  HU: { w: 2, m: ['László', 'Gábor', 'Péter', 'Zoltán', 'Balázs', 'Tamás', 'Ádám', 'Máté'], f: ['Katalin', 'Éva', 'Zsuzsanna', 'Anna', 'Réka', 'Judit', 'Eszter', 'Orsolya'], l: ['Nagy', 'Kovács', 'Tóth', 'Szabó', 'Horváth', 'Varga', 'Kiss', 'Molnár', 'Németh', 'Farkas'] },
  IE: { w: 2, m: ['Seán', 'Conor', 'Cian', 'Darragh', 'Eoin', 'Liam', 'Niall', 'Ronan'], f: ['Aoife', 'Niamh', 'Siobhán', 'Ciara', 'Orla', 'Saoirse', 'Róisín', 'Áine'], l: ['Murphy', 'Kelly', 'O’Sullivan', 'Walsh', 'Byrne', 'Ryan', 'O’Brien', 'Doyle', 'McCarthy', 'Gallagher'] },
  AT: { w: 2, m: ['Florian', 'Matthias', 'Thomas', 'Markus', 'Christoph', 'Michael', 'Georg', 'Lukas'], f: ['Katharina', 'Stefanie', 'Verena', 'Barbara', 'Claudia', 'Julia', 'Nicole', 'Eva'], l: ['Gruber', 'Huber', 'Bauer', 'Wagner', 'Pichler', 'Steiner', 'Moser', 'Mayer', 'Hofer', 'Leitner'] },
  CZ: { w: 2, m: ['Jan', 'Petr', 'Martin', 'Tomáš', 'Jakub', 'Ondřej', 'Lukáš', 'Michal'], f: ['Jana', 'Eva', 'Lucie', 'Petra', 'Kateřina', 'Markéta', 'Tereza', 'Veronika'], l: ['Novák', 'Svoboda', 'Dvořák', 'Černý', 'Procházka', 'Kučera', 'Veselý', 'Horák', 'Němec', 'Pokorný'] },
  IT: { w: 12, m: IT_M, f: IT_F, l: IT_L }
};
const EU_COUNTRIES = Object.entries(EU).flatMap(([code, spec]) => Array(spec.w).fill(code));
export const EU_COUNTRY_CODES = Object.freeze(Object.keys(EU));
const euCountryOf = seed => EU_COUNTRIES[hash(`${seed}|paese`) % EU_COUNTRIES.length];

// The text that was a placeholder in the saves of the first versions: a technical label, never a name.
const PLACEHOLDER = /(?:^|\s)(?:candidato|candidatura|responsabile|persona|figura|eletto|consigliere|assessore|dirigente)\s+simulat[oa]\b|\(figura simulata|figura simulata\)|^Figura\s+simulata$|^Coordinamento\s+(?:regionale|provinciale|comunale)\b|^(?:Segretario|Responsabile)\s+(?:regionale|provinciale|comunale|locale)$/i;
export const isPlaceholderName = text => PLACEHOLDER.test(String(text ?? '').trim());

export function genderFromSeed(seed) { return hash(`${seed}|genere`) % 2 ? 'donna' : 'uomo'; }
// identityOf('persona-xyz', { gender: 'donna', region: 'Sardegna' }) → { firstName, lastName, displayName, gender, country }
export function identityOf(seed, { gender = null, region = null, country = null, eu = false } = {}) {
  const g = gender === 'donna' || gender === 'femminile' || gender === 'f' ? 'donna' : gender === 'uomo' || gender === 'maschile' || gender === 'm' ? 'uomo' : genderFromSeed(seed);
  const code = country ?? (eu ? euCountryOf(seed) : 'IT');
  const spec = EU[code] ?? EU.IT;
  const first = pick(g === 'donna' ? spec.f : spec.m, `${seed}|nome`);
  let surnames = spec.l;
  if (code === 'IT' && region && IT_REGIONAL[region] && hash(`${seed}|zona`) % 3 === 0) surnames = IT_REGIONAL[region];
  const last = pick(surnames, `${seed}|cognome`);
  return { firstName: first, lastName: last, displayName: `${first} ${last}`, gender: g, country: code };
}
// The same, avoiding the names already used (an organisation never has two people with the same name when it can be avoided).
export function uniqueIdentity(seed, taken = new Set(), options = {}) {
  for (let salt = 0; salt < 80; salt++) {
    const id = identityOf(salt ? `${seed}|${salt}` : seed, options);
    if (!taken.has(id.displayName)) return id;
  }
  return identityOf(seed, options);
}
// Clean a label that is (or contains) a technical placeholder: the person that stands for the key, with the role kept (for a label like «Assessore (figura simulata) · Lista civica» → «Nome Cognome · Assessore · Lista civica»).
export function humanLabel(label, key, options = {}) {
  const text = String(label ?? '');
  if (!isPlaceholderName(text)) return text;
  const id = identityOf(key, options);
  const role = text.replace(/\s*\((?:figura simulata)[^)]*\)/i, '').replace(/\s*(?:simulat[oa])\b/i, '').replace(/\bn\.\s*\d+\b/g, '').replace(/\s*·\s*$/, '').replace(/\s{2,}/g, ' ').trim();
  const usefulRole = role && !/^(?:Candidato|Candidatura|Persona|Figura|Eletto)$/i.test(role) ? role : '';
  return usefulRole ? `${id.displayName} · ${usefulRole}` : id.displayName;
}
