// The complete archive of ONE career: a single zip with the save, the logos of the parties it uses and the photo of the avatar kept on this device, described by a versioned manifest
// (format, version, schema of the save, list of files with size and SHA-256). It reuses what already exists: the save is store.exportSave(), the logos are a standard logo archive
// (logo-archive.js, with its own validation and conflict rules) stored inside as logos.zip, the photo is the entry of photo-avatar-store.js.
//   - Export `exportCareerArchive`: nothing is changed. Logos and photo are optional (none in the catalog, none taken): the manifest says what is there.
//   - Import, step 1 `analyzeCareerArchive`: nothing is written. Zip, manifest, every listed file (present, size, checksum, no extra or repeated file), the save, the logos and the photo
//     are all checked; a legacy .json export is accepted (save only, said in the preview). The result is a preview (career, date, week, logos, photo) with `errors` (import refused) and
//     `warnings` (imported, with something left out and said).
//   - Import, step 2 `applyCareerArchive`: only an analysis without errors. The save goes in through store.importGame (the usual rules: a copy never goes back over a more advanced one);
//     only if that succeeded are the logos (policy: an existing different logo is kept) and the photo written. What could not be written is reported, never hidden.
import { readZip, zipStore, analyzeLogoArchive, applyLogoImport, exportLogosZip } from './logo-archive.js?v=20261224-10';
import { logoStore, scopeNow } from './personal-logos.js?v=20261224-10';

export const CAREER_ARCHIVE_FORMAT = 'politicando-carriera';
export const CAREER_ARCHIVE_VERSION = 1;
const MANIFEST = 'manifest.json';
const SAVE = 'carriera.json';
const LOGOS = 'loghi.zip';
const PHOTO = 'foto-avatar.json';
const KNOWN = new Set([MANIFEST, SAVE, LOGOS, PHOTO]);
const KINDS = Object.freeze({ [SAVE]: 'save', [LOGOS]: 'logos', [PHOTO]: 'photo' });
const LIMITS = Object.freeze({ maxEntries: 8, maxEntryBytes: 90 * 1024 * 1024, maxTotalBytes: 120 * 1024 * 1024, maxArchiveBytes: 120 * 1024 * 1024 });
const fail = (message, code = 'career-archive') => Object.assign(new Error(message), { code });
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
const slug = text => String(text ?? 'carriera').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'carriera';
const playerOf = save => save?.dataset?.politicians?.find?.(item => item.id === save?.career?.playerId) ?? null;
// the logos a career uses: every personal logo whose party id appears in the save (its own party, allies, rivals, a party it founded)
const partyIdsOf = async text => new Set((await logoStore.all(scopeNow()).catch(() => [])).filter(record => record.blob && !record.deleted).map(record => String(record.partyId ?? '')).filter(id => id && text.includes(`"${id}"`)));
const summaryOf = save => {
  const player = playerOf(save);
  return {
    careerId: String(save?.career?.id ?? ''),
    name: String(save?.career?.name ?? '').slice(0, 160),
    player: player ? String(player.name ?? player.fullName ?? '').slice(0, 120) : null,
    gameDate: String(save?.clock?.currentDate ?? '').slice(0, 10) || null,
    week: Number(save?.game?.week?.number ?? save?.game?.week?.index ?? 0) || 0,
    schema: Number.isFinite(save?.version) ? save.version : null
  };
};
// the minimum that makes a file a save of the game (store.importGame checks the rest when it is applied)
const looksLikeSave = save => Boolean(save && typeof save === 'object' && save.career?.id && save.dataset && Array.isArray(save.dataset.politicians) && save.clock);

// ---------- export ----------
// store: the running store (exportSave). logos/photos: the modules (injected so that the archive can be tested without a browser).
export async function exportCareerArchive({ store, photos = null, withLogos = true, now = new Date() } = {}) {
  if (!store?.hasCareer?.()) throw fail('Non c’è una carriera in corso da esportare.', 'empty');
  const text = store.exportSave();
  const save = JSON.parse(text);
  const files = [{ name: SAVE, bytes: encoder.encode(text), kind: 'save' }];
  const notes = [];
  if (withLogos) {
    const ids = await partyIdsOf(text);
    try { const made = ids.size ? await exportLogosZip({ only: ids, now }) : null; if (made) { files.push({ name: LOGOS, bytes: new Uint8Array(await made.blob.arrayBuffer()), kind: 'logos', count: made.count }); if (made.skipped.length) notes.push(`${made.skipped.length} loghi non validi non sono stati inclusi.`); } }
    catch (error) { if (error?.code !== 'empty') notes.push(`Loghi non inclusi: ${error.message}`); }
  }
  const player = playerOf(save);
  const photo = player && photos?.photoAvatarOf ? photos.photoAvatarOf(player.id) : null;
  if (photo) files.push({ name: PHOTO, bytes: encoder.encode(JSON.stringify({ playerId: player.id, ...photo })), kind: 'photo' });
  const list = [];
  for (const file of files) list.push({ name: file.name, kind: file.kind, bytes: file.bytes.length, sha256: await sha256Hex(file.bytes), ...(file.count ? { count: file.count } : {}) });
  const manifest = { format: CAREER_ARCHIVE_FORMAT, version: CAREER_ARCHIVE_VERSION, generator: 'POLITICANDO 2026', exportedAt: now.toISOString(), career: summaryOf(save), files: list };
  const zip = zipStore([{ name: MANIFEST, bytes: encoder.encode(JSON.stringify(manifest, null, 2)) }, ...files.map(({ name, bytes }) => ({ name, bytes }))], now);
  return { blob: new Blob([zip], { type: 'application/zip' }), bytes: zip, fileName: `politicando-carriera-${slug(manifest.career.name)}-${now.toISOString().slice(0, 10)}.zip`, manifest, notes };
}

// ---------- import, step 1: analysis (nothing is written) ----------
const isZip = bytes => bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
export async function analyzeCareerArchive(file, { validPhoto = () => true, validSave = looksLikeSave } = {}) {
  let bytes;
  try { bytes = file instanceof Uint8Array ? file : new Uint8Array(await file.arrayBuffer()); } catch { throw fail('Non riesco a leggere il file scelto.'); }
  if (!bytes.length) throw fail('Il file è vuoto: scegli un salvataggio esportato dal gioco.');
  const errors = [], warnings = [];
  // a legacy export (.json): the save alone
  if (!isZip(bytes)) {
    let save;
    try { save = JSON.parse(decoder.decode(bytes)); } catch { throw fail('Il file non è un salvataggio leggibile (né un archivio .zip né un file .json del gioco).'); }
    if (!looksLikeSave(save) || !validSave(save)) throw fail('Il file non contiene una partita di POLITICANDO 2026.');
    warnings.push('Salvataggio semplice (.json): contiene la partita, non i loghi né la foto dell’avatar.');
    return { ok: true, legacy: true, version: 0, career: summaryOf(save), saveText: decoder.decode(bytes), logos: null, photo: null, errors, warnings };
  }
  const entries = await readZip(bytes, LIMITS);
  const raw = entries.get(MANIFEST);
  if (!raw) throw fail('Questo ZIP non è un archivio di carriera di POLITICANDO (manca manifest.json). Se è un archivio di loghi, importalo dal catalogo dei loghi.');
  let manifest;
  try { manifest = JSON.parse(decoder.decode(raw)); } catch { throw fail('Il manifest dell’archivio non si legge: il file è danneggiato.'); }
  if (manifest?.format !== CAREER_ARCHIVE_FORMAT || !Array.isArray(manifest.files)) throw fail('Questo ZIP non è un archivio di carriera di POLITICANDO.');
  if (!Number.isInteger(manifest.version) || manifest.version < 1) throw fail('La versione dell’archivio non è valida.');
  if (manifest.version > CAREER_ARCHIVE_VERSION) throw fail('Questo archivio è stato creato da una versione più recente del gioco: aggiorna POLITICANDO per importarlo.');
  const listed = new Map();
  for (const item of manifest.files) {
    const name = typeof item?.name === 'string' ? item.name : '';
    if (!KNOWN.has(name) || name === MANIFEST) { errors.push(`Il manifest elenca un file sconosciuto («${name || '?'}»).`); continue; }
    if (listed.has(name)) { errors.push(`Il manifest elenca due volte «${name}».`); continue; }
    // dimension and checksum are required for every file (an entry without them could not be verified); the kind, when present, must be the one of the name
    if (!Number.isInteger(item.bytes) || item.bytes < 0) { errors.push(`Il manifest non indica la dimensione di «${name}»: archivio non verificabile.`); continue; }
    if (typeof item.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(item.sha256)) { errors.push(`Il manifest non indica un controllo SHA-256 valido per «${name}»: archivio non verificabile.`); continue; }
    if (item.kind !== undefined && item.kind !== KINDS[name]) { errors.push(`Il tipo dichiarato per «${name}» non corrisponde al file: archivio non coerente.`); continue; }
    listed.set(name, item);
  }
  // the same name written in two ways (Carriera.json / carriera.json) is a duplicate on the systems that ignore the case
  const folded = new Set();
  for (const name of entries.keys()) { const key = name.toLowerCase(); if (folded.has(key)) errors.push(`L’archivio contiene due file con lo stesso nome («${name}»).`); folded.add(key); }
  for (const name of entries.keys()) if (name !== MANIFEST && !listed.has(name)) errors.push(`L’archivio contiene un file non elencato nel manifest («${name}»).`);
  for (const [name, item] of listed) {
    const data = entries.get(name);
    if (!data) { errors.push(`Manca il file «${name}» elencato nel manifest: archivio incompleto.`); continue; }
    if (item.bytes !== data.length) { errors.push(`Il file «${name}» non ha la dimensione indicata nel manifest.`); continue; }
    if (item.sha256 !== await sha256Hex(data)) errors.push(`Il file «${name}» non corrisponde al suo controllo (SHA-256): archivio alterato o danneggiato.`);
  }
  if (!listed.has(SAVE)) errors.push('L’archivio non contiene la partita (carriera.json).');
  let save = null, saveText = null;
  if (listed.has(SAVE) && entries.has(SAVE)) {
    saveText = decoder.decode(entries.get(SAVE));
    try { save = JSON.parse(saveText); } catch { errors.push('La partita dell’archivio non si legge: file danneggiato.'); }
    if (save && (!looksLikeSave(save) || !validSave(save))) { errors.push('Il file della partita dell’archivio non contiene una partita di POLITICANDO 2026 che il gioco sappia aprire.'); save = null; }
  }
  const career = save ? summaryOf(save) : (manifest.career ?? null);
  if (save && manifest.career?.careerId && manifest.career.careerId !== String(save.career.id)) errors.push('Il manifest descrive una carriera diversa da quella contenuta: archivio non coerente.');
  if (save && Number.isFinite(manifest.career?.schema) && Number.isFinite(save.version) && manifest.career.schema !== save.version) errors.push('Lo schema indicato nel manifest non è quello della partita contenuta: archivio non coerente.');
  // logos: the standard analysis of a logo archive (nothing written)
  let logos = null;
  if (listed.has(LOGOS) && entries.has(LOGOS) && !errors.length) {
    try {
      const analysis = await analyzeLogoArchive(entries.get(LOGOS));
      logos = { analysis, counts: analysis.counts };
      const declared = listed.get(LOGOS)?.count;
      if (Number.isInteger(declared) && analysis.counts.total !== declared) warnings.push('Il numero di loghi nell’archivio non è quello dichiarato nel manifest: vengono importati solo quelli verificati.');
      if (analysis.counts.invalid) warnings.push(`${analysis.counts.invalid} loghi dell’archivio non sono validi e non verranno importati.`);
      if (analysis.counts.conflict) warnings.push(`${analysis.counts.conflict} partiti hanno già un logo diverso su questo dispositivo: resta quello attuale.`);
    } catch (error) { warnings.push(`I loghi non si possono importare: ${error.message}`); }
  }
  // photo of the avatar (kept only on the device)
  let photo = null;
  if (listed.has(PHOTO) && entries.has(PHOTO) && !errors.length) {
    try {
      const value = JSON.parse(decoder.decode(entries.get(PHOTO)));
      if (!value?.playerId || !validPhoto(value.photo)) warnings.push('La foto dell’avatar non è valida e non verrà importata.');
      else if (save && String(value.playerId) !== String(save.career.playerId)) warnings.push('La foto dell’avatar appartiene a un altro personaggio: non verrà importata.');
      else photo = value;
    } catch { warnings.push('La foto dell’avatar non si legge e non verrà importata.'); }
  }
  return { ok: errors.length === 0, legacy: false, version: manifest.version, exportedAt: manifest.exportedAt ?? null, career, saveText: errors.length ? null : saveText, logos, photo, errors, warnings };
}

// ---------- import, step 2: apply ----------
// store.importGame (and preserveCurrent, done by the caller first) is the only way the save goes in. photos: photo-avatar-store.js.
export async function applyCareerArchive(analysis, { store, photos = null } = {}) {
  if (!analysis?.ok || !analysis.saveText) throw fail('L’archivio non è valido: nessuna modifica è stata fatta.');
  // the save goes in first and alone: if the game refuses it nothing else is written (no logo, no photo) and the career in progress is exactly as it was
  if (typeof store.canImport === 'function' && !store.canImport(analysis.saveText)) throw fail('La partita dell’archivio non si può aprire: nessuna modifica è stata fatta.');
  store.importGame(analysis.saveText, 'Carriera importata dall’archivio');
  const report = { career: true, logos: { imported: 0, failed: 0 }, photo: false, problems: [] };
  if (analysis.logos?.analysis) {
    try {
      const applied = await applyLogoImport(analysis.logos.analysis, { policy: 'keep' });
      report.logos.imported = applied?.imported?.length ?? applied?.counts?.imported ?? 0;
      report.logos.failed = applied?.failed?.length ?? 0;
      if (report.logos.failed) report.problems.push(`${report.logos.failed} loghi non sono stati scritti: riprova dal catalogo dei loghi.`);
    } catch (error) { report.problems.push(`Loghi non importati: ${error.message}`); }
  }
  if (analysis.photo && photos?.savePhotoAvatar) {
    try { const { playerId, photo, settings, readings, manual } = analysis.photo; photos.savePhotoAvatar(playerId, { photo, settings, readings, manual }); report.photo = true; }
    catch (error) { report.problems.push(`Foto dell’avatar non importata: ${error.message}`); }
  }
  return report;
}
