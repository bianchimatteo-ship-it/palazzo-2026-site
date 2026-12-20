// Archivio completo della carriera (src/data/repositories/career-archive.js): un solo .zip con manifest versionato, partita, loghi dei suoi partiti e foto dell'avatar.
// Store reale con una carriera vera, loghi sul ripiego in memoria di personal-logos (niente IndexedDB in Node), foto su localStorage simulato. Nessuna rete, nessuna produzione.
// Copre: export (manifest, checksum, elenco), roundtrip export → import → confronto dello stato, loghi e foto ripristinati, rifiuto di archivi alterati/incompleti/duplicati/
// futuri/estranei PRIMA di toccare la partita, salvataggi .json legacy, foto di un altro personaggio, conflitti di logo (resta quello attuale).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const mem = new Map();
globalThis.localStorage = { getItem: key => mem.get(key) ?? null, setItem: (key, value) => mem.set(key, String(value)), removeItem: key => mem.delete(key) };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.fetch = async url => { const body = await readFile(fileURLToPath(new URL(url)), 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(body) }; };
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const realData = await import(`../src/data/repositories/real-data.js${v}`);
const links = await import(`../src/data/repositories/party-links.js${v}`);
await realData.loadRealDatabase();
await realData.loadRealCollections(['parties', 'politicalMovements', 'coalitions', 'twoPerThousand', 'realPolls', 'parliamentaryGroups']);
const db = realData.realDatabase;
const { store } = await import(`../src/core/store.js${v}`);
const logos = await import(`../src/data/repositories/personal-logos.js${v}`);
const logoArchive = await import(`../src/data/repositories/logo-archive.js${v}`);
const photos = await import(`../src/core/photo-avatar-store.js${v}`);
const archive = await import(`../src/data/repositories/career-archive.js${v}`);

let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed++; };
const rejects = async (promise, pattern, message) => { await assert.rejects(promise, error => pattern.test(error.message), message); passed++; };

// ---- a PNG of a colour ----
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = bytes => { let c = 0xffffffff; for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]); const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), 8 + data.length); return out; };
const png = (r, g, b, side = 32) => { const head = Buffer.alloc(13); head.writeUInt32BE(side, 0); head.writeUInt32BE(side, 4); head[8] = 8; head[9] = 2; const row = Buffer.alloc(1 + side * 3); for (let x = 0; x < side; x++) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; } return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: side }, () => row)))), chunk('IEND', Buffer.alloc(0))]); };
const prepared = bytes => ({ blob: new Blob([bytes], { type: 'image/png' }), mimeType: 'image/png', width: 32, height: 32, bytes: bytes.length });

// ---- a real career ----
store.setRealReference({ twoPerThousand: db.twoPerThousand, parties: db.parties, movements: db.politicalMovements, coalitions: db.coalitions, polls: db.realPolls, governingIds: links.governingEntityIds?.() ?? [] });
const party = { id: 'party-registro-p1-2017-44-ir' };
store.createCareer({ firstName: 'Aldo', lastName: 'Archivio', birthDate: '1979-04-02', gender: 'uomo', region: 'Lazio', municipality: 'Roma', municipalityCode: '058091', previousProfession: 'Archivista', initialLevel: 'comunale', parliamentaryGroupId: '', partyMode: 'existing', partyId: party.id, policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } }, db.parties, db.parliamentaryGroups);
ok(store.hasCareer(), 'Carriera creata.');
// the reference is the career as the game holds it after one load (a load fills the defaults of newer versions: the archive must not change anything beyond that)
store.importGame(store.exportSave(), 'normalizzata');
const before = JSON.parse(store.exportSave());
const careerId = before.career.id, playerId = before.career.playerId;
const ownParty = String(before.dataset.politicians.find(item => item.id === playerId)?.partyId ?? party.id);
// a logo for a party of the career, one for a party that is not in it
await logos.loadLogos();
await logos.saveLogo(ownParty, prepared(png(200, 30, 30)), { fileName: 'mio.png' });
await logos.saveLogo('partito-estraneo-xyz', prepared(png(10, 200, 30)), { fileName: 'altro.png' });
// a photo of the avatar of this player
const photo = `data:image/jpeg;base64,${Buffer.from('foto-ridotta-di-prova').toString('base64')}`;
photos.savePhotoAvatar(playerId, { photo, settings: { zoom: 1.2, x: 3, y: -2 } });

// ---------- 1. export ----------
const made = await archive.exportCareerArchive({ store, photos, now: new Date('2026-12-20T10:00:00Z') });
const names = made.manifest.files.map(file => file.name);
ok(made.manifest.format === 'politicando-carriera' && made.manifest.version === 1, 'Manifest con formato e versione.');
ok(made.manifest.career.careerId === careerId && made.manifest.career.schema === before.version, 'Il manifest descrive la carriera e lo schema del salvataggio.');
ok(names.includes('carriera.json') && names.includes('loghi.zip') && names.includes('foto-avatar.json'), 'L’archivio contiene partita, loghi e foto.');
ok(made.manifest.files.every(file => /^[0-9a-f]{64}$/.test(file.sha256) && file.bytes > 0), 'Ogni file ha dimensione e SHA-256.');
ok(made.manifest.files.find(file => file.kind === 'logos').count === 1, 'Solo i loghi dei partiti della carriera (non quello estraneo).');
ok(/^politicando-carriera-.+-2026-12-20\.zip$/.test(made.fileName), 'Nome del file con carriera e data.');
const zipBytes = made.bytes;

// ---------- 2. analysis: preview without writing ----------
const savesBefore = mem.size;
const analysis = await archive.analyzeCareerArchive(zipBytes, { validPhoto: photos.validPhoto });
ok(analysis.ok && !analysis.legacy && analysis.errors.length === 0, 'Archivio valido.');
ok(analysis.career.careerId === careerId && analysis.career.gameDate === before.clock.currentDate.slice(0, 10), 'Anteprima: carriera e data.');
ok(analysis.logos.counts.same === 1 && analysis.photo?.playerId === playerId, 'Anteprima: logo già presente, foto del personaggio.');
ok(mem.size === savesBefore, 'L’analisi non scrive nulla.');

// ---------- 3. roundtrip into a clean device ----------
const snapshot = new Map(mem);
for (const key of [...mem.keys()]) mem.delete(key);
for (const record of await logos.logoStore.all(logos.scopeNow())) await logos.logoStore.remove(logos.logoStore.keyOf(logos.scopeNow(), record.partyId));
await logos.loadLogos();
ok(!photos.photoAvatarOf(playerId), 'Dispositivo pulito: nessuna foto.');
const fresh = await archive.analyzeCareerArchive(zipBytes, { validPhoto: photos.validPhoto });
ok(fresh.logos.counts.new === 1, 'Sul dispositivo pulito il logo è nuovo.');
const report = await archive.applyCareerArchive(fresh, { store, photos });
const after = JSON.parse(store.exportSave());
const strip = save => { const { exportedAt, exportedBy, ui, saveMeta, ...rest } = save; return rest; };
ok(JSON.stringify(strip(after)) === JSON.stringify(strip(before)), 'Roundtrip: lo stato della carriera importata coincide con quello esportato.');
ok(report.career && report.logos.imported === 1 && report.photo === true && report.problems.length === 0, 'Roundtrip: loghi e foto ripristinati, nessun problema.');
await logos.loadLogos();
ok(Boolean(logos.logoInfo(ownParty)), 'Il logo del partito è di nuovo nel catalogo.');
ok(photos.photoAvatarOf(playerId)?.photo === photo && photos.photoAvatarOf(playerId).settings.zoom === 1.2, 'La foto dell’avatar e la sua inquadratura sono ripristinate.');
for (const [key, value] of snapshot) if (!mem.has(key)) mem.set(key, value);

// ---------- 4. damaged, incomplete, duplicated, future, foreign archives: refused before anything is touched ----------
const entries = await logoArchive.readZip(zipBytes);
const rebuild = (mutate, manifestMutate = m => m) => { const list = [...entries].map(([name, bytes]) => ({ name, bytes })); const manifest = JSON.parse(new TextDecoder().decode(entries.get('manifest.json'))); const next = mutate(list.filter(item => item.name !== 'manifest.json')) ; return logoArchive.zipStore([{ name: 'manifest.json', bytes: new TextEncoder().encode(JSON.stringify(manifestMutate(manifest))) }, ...next]); };
const careerBefore = store.exportSave();
const same = () => JSON.stringify(strip(JSON.parse(store.exportSave()))) === JSON.stringify(strip(JSON.parse(careerBefore)));
// altered save (checksum)
const altered = rebuild(list => list.map(item => item.name === 'carriera.json' ? { ...item, bytes: new TextEncoder().encode(new TextDecoder().decode(item.bytes).replace('"Archivio"', '"Archivia"')) } : item));
const a1 = await archive.analyzeCareerArchive(altered);
ok(!a1.ok && a1.errors.some(text => /SHA-256|dimensione/.test(text)), 'Partita alterata: rifiutata per dimensione o checksum.');
await rejects(archive.applyCareerArchive(a1, { store, photos }), /non è valido/, 'Un archivio rifiutato non si può applicare.');
ok(same(), 'La partita in corso non è stata toccata.');
// missing file
const a2 = await archive.analyzeCareerArchive(rebuild(list => list.filter(item => item.name !== 'loghi.zip')));
ok(!a2.ok && a2.errors.some(text => /Manca il file «loghi\.zip»/.test(text)), 'File mancante: archivio incompleto rifiutato.');
// file not in the manifest
const a3 = await archive.analyzeCareerArchive(rebuild(list => [...list, { name: 'extra.txt', bytes: new TextEncoder().encode('x') }]));
ok(!a3.ok && a3.errors.some(text => /non elencato/.test(text)), 'File estraneo non elencato: rifiutato.');
// duplicate in the manifest
const a4 = await archive.analyzeCareerArchive(rebuild(list => list, m => ({ ...m, files: [...m.files, m.files[0]] })));
ok(!a4.ok && a4.errors.some(text => /due volte/.test(text)), 'File duplicato nel manifest: rifiutato.');
// future version
await rejects(archive.analyzeCareerArchive(rebuild(list => list, m => ({ ...m, version: 99 }))), /versione più recente/, 'Versione futura: rifiutata con messaggio chiaro.');
// a logo archive is not a career archive
const logoZip = new Uint8Array(await (await logoArchive.exportLogosZip()).blob.arrayBuffer());
await rejects(archive.analyzeCareerArchive(logoZip), /non è un archivio di carriera/, 'Un archivio di loghi non è scambiato per una carriera.');
// truncated zip
await rejects(archive.analyzeCareerArchive(zipBytes.subarray(0, zipBytes.length - 40)), /ZIP|archivio/i, 'Archivio troncato: rifiutato.');
// manifest of another career
const a5 = await archive.analyzeCareerArchive(rebuild(list => list, m => ({ ...m, career: { ...m.career, careerId: 'altra-carriera' } })));
ok(!a5.ok && a5.errors.some(text => /carriera diversa/.test(text)), 'Manifest incoerente con la partita: rifiutato.');
ok(same(), 'Dopo tutti i rifiuti la partita in corso è intatta.');

// ---------- 5. legacy .json, photo of another player, logo conflict ----------
const legacy = await archive.analyzeCareerArchive(new TextEncoder().encode(careerBefore));
ok(legacy.ok && legacy.legacy && legacy.warnings.some(text => /Salvataggio semplice/.test(text)), 'Il salvataggio .json legacy è accettato e dichiarato tale.');
await rejects(archive.analyzeCareerArchive(new TextEncoder().encode('{"x":1}')), /non contiene una partita/, 'Un JSON qualsiasi è rifiutato.');
const otherPhoto = rebuild(list => list.map(item => item.name === 'foto-avatar.json' ? { ...item, bytes: new TextEncoder().encode(JSON.stringify({ playerId: 'altro', photo })) } : item), m => m);
// the manifest checksum must be recomputed for this case
const otherEntries = await logoArchive.readZip(otherPhoto);
const fixed = JSON.parse(new TextDecoder().decode(otherEntries.get('manifest.json')));
for (const file of fixed.files) { const data = otherEntries.get(file.name); file.bytes = data.length; file.sha256 = await archive.sha256Hex(data); }
const otherZip = logoArchive.zipStore([{ name: 'manifest.json', bytes: new TextEncoder().encode(JSON.stringify(fixed)) }, ...[...otherEntries].filter(([name]) => name !== 'manifest.json').map(([name, bytes]) => ({ name, bytes }))]);
const a6 = await archive.analyzeCareerArchive(otherZip, { validPhoto: photos.validPhoto });
ok(a6.ok && !a6.photo && a6.warnings.some(text => /altro personaggio/.test(text)), 'Foto di un altro personaggio: esclusa e dichiarata, la partita resta importabile.');
await logos.saveLogo(ownParty, prepared(png(5, 5, 250)), { fileName: 'nuovo.png' });
const a7 = await archive.analyzeCareerArchive(zipBytes, { validPhoto: photos.validPhoto });
ok(a7.ok && a7.logos.counts.conflict === 1 && a7.warnings.some(text => /resta quello attuale/.test(text)), 'Logo diverso già presente: conflitto dichiarato, resta quello attuale.');

// ---------- 6. validazione completa: dimensioni obbligatorie, hash, tipo, schema, nomi doppi, partita non apribile ----------
const sealed = (mutateManifest, mutateFiles = list => list) => {
  const list = mutateFiles([...entries].filter(([name]) => name !== 'manifest.json').map(([name, bytes]) => ({ name, bytes })));
  const manifest = JSON.parse(new TextDecoder().decode(entries.get('manifest.json')));
  return logoArchive.zipStore([{ name: 'manifest.json', bytes: new TextEncoder().encode(JSON.stringify(mutateManifest(manifest))) }, ...list]);
};
const noSize = await archive.analyzeCareerArchive(sealed(m => ({ ...m, files: m.files.map(f => f.name === 'carriera.json' ? { name: f.name, kind: f.kind, sha256: f.sha256 } : f) })));
ok(!noSize.ok && noSize.errors.some(text => /non indica la dimensione/.test(text)), 'Dimensione mancante nel manifest: archivio rifiutato (non verificabile).');
const badHash = await archive.analyzeCareerArchive(sealed(m => ({ ...m, files: m.files.map(f => f.name === 'carriera.json' ? { ...f, sha256: 'xyz' } : f) })));
ok(!badHash.ok && badHash.errors.some(text => /SHA-256 valido/.test(text)), 'Hash mancante o malformato: archivio rifiutato.');
const wrongKind = await archive.analyzeCareerArchive(sealed(m => ({ ...m, files: m.files.map(f => f.name === 'carriera.json' ? { ...f, kind: 'logos' } : f) })));
ok(!wrongKind.ok && wrongKind.errors.some(text => /tipo dichiarato/.test(text)), 'Tipo incoerente con il nome del file: rifiutato.');
const wrongSchema = await archive.analyzeCareerArchive(sealed(m => ({ ...m, career: { ...m.career, schema: (m.career.schema ?? 1) + 7 } })));
ok(!wrongSchema.ok && wrongSchema.errors.some(text => /schema/i.test(text)), 'Schema del manifest diverso da quello della partita: rifiutato.');
const dupCase = await archive.analyzeCareerArchive(sealed(m => m, list => [...list, { name: 'Carriera.json', bytes: new TextEncoder().encode('{}') }]));
ok(!dupCase.ok && dupCase.errors.length > 0, 'Nome doppio con maiuscole diverse: rifiutato.');
const refused = await archive.analyzeCareerArchive(zipBytes, { validPhoto: photos.validPhoto, validSave: () => false });
ok(!refused.ok && refused.errors.some(text => /sappia aprire/.test(text)) && refused.saveText === null, 'Partita che il gioco non sa aprire: archivio rifiutato in analisi.');
// applicazione: se il gioco rifiuta la partita non si scrive nulla (né loghi né foto) e la carriera in corso resta quella
const freshAnalysis = await archive.analyzeCareerArchive(zipBytes, { validPhoto: photos.validPhoto });
const brokenStore = { canImport: () => true, importGame: () => { throw new Error('rifiutata'); } };
const logosBefore = (await logos.logoStore.all(logos.scopeNow())).length;
await rejects(archive.applyCareerArchive(freshAnalysis, { store: brokenStore, photos }), /rifiutata/, 'Se il gioco rifiuta la partita l’applicazione si ferma.');
ok((await logos.logoStore.all(logos.scopeNow())).length === logosBefore && same(), 'Nessun logo scritto e carriera in corso intatta dopo l’applicazione fallita.');
await rejects(archive.applyCareerArchive(freshAnalysis, { store: { canImport: () => false, importGame: () => { throw new Error('non deve arrivare qui'); } }, photos }), /non si può aprire/, 'Con la verifica del gioco negativa non si tocca nulla.');
// compatibilità: un archivio esportato dalla versione attuale resta importabile con la verifica reale del gioco
const compat = await archive.analyzeCareerArchive(zipBytes, { validPhoto: photos.validPhoto, validSave: save => store.canImport(save) });
ok(compat.ok && compat.errors.length === 0, 'Archivio valido: accettato anche con la verifica del gioco.');
const legacyChecked = await archive.analyzeCareerArchive(new TextEncoder().encode(careerBefore), { validSave: save => store.canImport(save) });
ok(legacyChecked.ok && legacyChecked.legacy, 'Il vecchio .json resta importabile con la verifica del gioco.');

console.log(`check-career-archive: PASS (${passed} verifiche)`);
