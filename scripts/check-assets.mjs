// THE REGISTRY OF THE PICTURES (src/data/assets.js): every entry has its file, at the size and weight declared, a Blender source and a script in art/blender/, a page that draws it and something drawn when the file does not arrive;
// no file of src/art/ is out of the registry; nothing of Blender is loaded by the game. The catalogue docs/catalogo-asset.md is this same list.
//   node scripts/check-assets.mjs            checks, and says if the catalogue is old
//   node scripts/check-assets.mjs --write    writes the catalogue
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), read = file => readFileSync(root + file, 'utf8');
const stamp = read('index.html').match(/main\.js\?v=([^"']+)/)[1];
const { ASSETS, RESOURCE_ASSET, resourceOfText } = await import(`../src/data/assets.js?v=${stamp}`);
// the groups: ids, script, scene of the script, blend, command of the export, where it is seen, the files that draw it, what remains without the file, the movement and what happens when it is reduced, the largest weight
const ASSET = 'python3 scripts/build-asset.py <cartella dei PNG>', WHEEL = 'python3 scripts/build-ruota.py <cartella dei PNG>';
const GROUPS = [
  { title: 'Risorse: icona piccola', rule: /^risorsa-/, script: 'ruota.py', scene: id => `premio-${id.slice(8)}`, make: ASSET, use: ['src/ui/visuals.js', 'src/ui/sections-kit.js', 'src/ui/hub-kit.js'], where: 'accanto a valori, etichette, costi e azioni: Home, Attività, Finanze, Partito, Elezioni, Negozio, Ricompense, Multiplayer', back: 'il disegno a tratto della stessa risorsa', move: 'ferma', max: 5e3 },
  { title: 'Risorse: premio grande', rule: /^premio-/, script: 'ruota.py', scene: id => id, make: WHEEL, use: ['src/ui/hub-rewards.js', 'src/ui/hub-kit.js'], where: 'Ruota, premi, depositi', back: 'il disegno a tratto', move: 'ferma', max: 2e4 },
  { title: 'Ruota: cornici e gettone', rule: /^(ruota-|gettone-)/, script: 'ruota.py', scene: id => id, make: WHEEL, use: ['src/ui/hub-rewards.js', 'src/ui/hub-kit.js', 'src/hub.css'], where: 'Ricompense, Ruota', back: 'la cornice disegnata', move: 'la gira il gioco sul risultato del server; con movimento ridotto appare già ferma sul premio', max: 1.3e5 },
  { title: 'Casse', rule: /^cassa-/, script: 'casse.py', scene: id => id.replace(/-(aperta|apre)$/, ''), make: ASSET, use: ['src/ui/prize-art.js', 'src/ui/chest-scene.js', 'src/chest.css'], where: 'Negozio, Pass, Ricompense, inventario, apertura', back: 'la cassa disegnata (chestDrawn)', move: '«-apre»: sette momenti affiancati, 0,66 s, partono solo dopo la risposta del server; con movimento ridotto si vede subito la cassa aperta', max: 1.4e5 },
  { title: 'Modalità speciali', rule: /^modo-/, script: 'modi.py', scene: id => id, make: ASSET, use: ['src/ui/shop-modes.js'], where: 'Negozio, Modalità speciali', back: 'la scena disegnata', move: 'ferma', max: 6e4 },
  { title: 'Sfondi del profilo', rule: /^card-/, script: 'profilo.py', scene: id => id, make: ASSET, use: ['src/ui/profile-items.js', 'src/ui/prize-art.js', 'src/ui/prize-rooms.js'], where: 'Profilo, anteprime, inventario, Pass', back: 'lo sfondo disegnato', move: 'il drappo ondeggia, i fuochi della Notte si aprono; con movimento ridotto restano fermi e completi', max: 5e4 },
  { title: 'Stanze del profilo', rule: /^room-/, script: 'profilo.py', scene: id => id, make: ASSET, use: ['src/ui/profile-items.js', 'src/ui/prize-art.js'], where: 'Profilo, dietro alla figura', back: 'la stanza disegnata', move: 'ferma', max: 4e4 },
  { title: 'Ingressi e vittorie', rule: /^(intro|win|picchetto)-/, script: 'profilo.py', scene: id => id, make: ASSET, use: ['src/ui/profile-items.js', 'src/ui/prize-rooms.js', 'src/ui/prize-art.js'], where: 'ingresso nel Multiplayer, schermata di vittoria, anteprime', back: 'lo stesso elemento disegnato', move: 'ante, guardie e cupola mosse dal codice (src/profile-items.css); con movimento ridotto si vede la posizione finale', max: 5e4 },
  { title: 'Ambienti delle scene', rule: /^ambiente-/, script: 'ambienti.py', scene: id => id, make: ASSET, use: ['src/ui/country-scene-view.js'], where: 'Società e istituzioni, Rivoluzione: scene', back: 'la stanza disegnata (ui/room-art.js)', move: 'fermi: persone, gesti e voti sono disegnati e mossi dal gioco', max: 4e4 },
  { title: 'Reazioni', rule: /^reazione-/, script: 'reazioni.py', scene: id => id, make: ASSET, use: ['src/ui/prize-art.js'], where: 'Multiplayer, profilo, casse', back: 'la reazione disegnata', move: 'un gesto breve (src/profile-items.css); con movimento ridotto ferme', max: 1.2e4 },
  { title: 'Logo del partito: rilievi', rule: /^rilievo-/, script: 'partito.py', scene: () => 'partito-rilievi', make: ASSET, use: ['src/ui/career-wizard.js'], where: 'creazione del partito, in carriera e nel Multiplayer', back: 'il logo piatto', move: 'ferma', max: 8e3 },
  { title: 'Palco della prima assemblea', rule: /^partito-palco$/, script: 'partito.py', scene: id => id, make: ASSET, use: ['src/ui/career-wizard.js'], where: 'creazione del partito', back: 'il riquadro non compare', move: 'ferma; i colori sono quelli scelti', max: 4e4 },
  { title: 'Marchi dei social', rule: /^social-/, script: 'social.py', scene: id => id, make: ASSET, use: ['src/ui/social-brands.js'], where: 'testata di Politigram e di Facepolis (nelle misure piccole resta il disegno)', back: 'il marchio disegnato', move: 'ferma', max: 1e4 },
  { title: 'Schermata iniziale', rule: /^apertura(?!-logo)/, script: 'apertura.py', scene: () => 'apertura-2', make: 'Blender --background --python art/blender/apertura-file.py -- <cartella dei PNG>', use: ['src/boot-guard.js', 'src/styles.css'], where: 'i primi istanti, mentre il gioco si carica', back: 'logo, nome e riga di avanzamento restano da soli', move: 'le quattro luci si accendono una dopo l’altra (src/boot-guard.js, src/styles.css), senza far aspettare l’avvio; con movimento ridotto la scena è ferma', max: 6.2e4 },
  { title: 'Schermata iniziale: la luce sul logo', rule: /^apertura-logo$/, script: 'apertura.py', scene: () => 'apertura-2', make: 'Blender --background --python art/blender/apertura-file.py -- <cartella dei PNG>', use: ['src/boot-guard.js', 'src/styles.css'], where: 'i primi istanti, mentre il gioco si carica', back: 'logo, nome e riga di avanzamento restano da soli', move: 'le quattro luci si accendono una dopo l’altra (src/boot-guard.js, src/styles.css), senza far aspettare l’avvio; con movimento ridotto la scena è ferma', max: 1e5 },
];
// width and height written in a webp (VP8X, VP8L or VP8)
function size(buffer) {
  const kind = buffer.toString('latin1', 12, 16); if (kind === 'VP8X') return [1 + buffer.readUIntLE(24, 3), 1 + buffer.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const bits = buffer.readUInt32LE(21); return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)]; } return [buffer.readUInt16LE(26) & 0x3fff, buffer.readUInt16LE(28) & 0x3fff];
}
const seen = new Set(); let total = 0, md = '';
for (const group of GROUPS) {
  const ids = Object.keys(ASSETS).filter(id => group.rule.test(id)); assert.ok(ids.length, `«${group.title}»: almeno una voce`);
  const script = read(`art/blender/${group.script}`); for (const file of group.use) assert.ok(existsSync(root + file), `${file} esiste`);
  assert.ok(group.use.some(file => /assets\.js|art\//.test(read(file))), `«${group.title}»: chi la disegna usa il registro`);
  md += `\n## ${group.title}\n\nSorgente: \`art/blender/${group.script}\`. Dove si vede: ${group.where}. Componenti: ${group.use.map(file => `\`${file}\``).join(', ')}. Senza il file: ${group.back}. Movimento: ${group.move}. Esportazione: \`${group.make}\`.\n\n| ID | Nome | Scena e sorgente | File | Misure | Peso |\n| --- | --- | --- | --- | --- | --- |\n`;
  for (const id of ids) {
    assert.ok(!seen.has(id), `${id} in un solo gruppo`); seen.add(id); const item = ASSETS[id], path = `src/art/${item.file}.webp`, scene = group.scene(id);
    assert.ok(existsSync(root + path), `${id}: manca ${path}`); const buffer = readFileSync(root + path), [w, h] = size(buffer);
    assert.deepEqual([w, h], [item.w, item.h], `${id}: misure dichiarate ${item.w}×${item.h}, vere ${w}×${h}`); assert.ok(buffer.length <= group.max, `${id}: ${buffer.length} byte, massimo ${group.max}`);
    assert.ok(item.text, `${id}: descrizione`); assert.ok(existsSync(`${root}art/blender/${scene}.blend`), `${id}: manca art/blender/${scene}.blend`); assert.ok(script.includes(scene) || script.includes(scene.split('-').pop()) , `${id}: ${group.script} costruisce ${scene}`);
    total += buffer.length; md += `| \`${id}\` | ${item.text} | \`${scene}\` (\`${scene}.blend\`) | \`${path}\` | ${w}×${h} | ${(buffer.length / 1024).toFixed(1).replace('.', ',')} KB |\n`;
  }
}
assert.deepEqual(Object.keys(ASSETS).filter(id => !seen.has(id)), [], 'ogni voce del registro ha il suo gruppo');
const files = new Set(Object.values(ASSETS).map(item => `${item.file}.webp`)), extra = readdirSync(`${root}src/art`).filter(name => /\.webp$/.test(name) && !files.has(name)); assert.deepEqual(extra, [], 'nessuna immagine fuori dal registro');
for (const [kind, id] of Object.entries(RESOURCE_ASSET)) assert.ok(ASSETS[id], `${kind} ha la sua icona`); assert.equal(new Set(Object.values(RESOURCE_ASSET)).size, 4, 'quattro risorse, quattro icone diverse');
for (const [text, kind] of [['3 capitale politico', 'capital'], ['Tesoreria del partito', 'treasury'], ['Preparazione elettorale', 'prep'], ['1.500 €', 'funds'], ['2 giorni', null]]) assert.equal(resourceOfText(text), kind, `«${text}»`);
const walk = dir => readdirSync(root + dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
for (const file of walk('src').filter(name => /\.(js|css)$/.test(name))) assert.ok(!/\.blend\b(?!-)['"`)]/.test(read(file)) && !/fetch\([^)]*art\/blender/.test(read(file)), `${file}: niente Blender nel gioco`);
const sources = readdirSync(`${root}art/blender`).filter(name => /\.blend$/.test(name)).reduce((sum, name) => sum + statSync(`${root}art/blender/${name}`).size, 0);
const page = `# Catalogo degli asset e delle icone\n\nScritto da \`node scripts/check-assets.mjs --write\` dal registro \`src/data/assets.js\`: non modificarlo a mano. ${seen.size} voci, ${(total / 1024).toFixed(0)} KB in tutto (ognuna si scarica solo quando serve); sorgenti Blender ${(sources / 1048576).toFixed(1).replace('.', ',')} MB, nel repository e non pubblicate col gioco.\n\nPer rifare un'immagine (Blender 5.3): \`Blender -b --factory-startup -P art/blender/<script> -- <cartella> <scena>\`, poi il comando di esportazione del gruppo (serve Pillow, solo qui). I pezzi comuni sono in \`art/blender/comune.py\` e \`art/blender/pezzi.py\`. Il gioco non dipende da Blender.\n\nRegole: un ID stabile per immagine; la stessa risorsa ha lo stesso oggetto in ogni pagina; se il file non arriva torna il disegno (\`src/ui/visuals.js\`, ascolto degli errori); nessun ciclo continuo; con movimento ridotto le immagini sono ferme e complete.\n${md}`;
if (process.argv.includes('--write')) { writeFileSync(`${root}docs/catalogo-asset.md`, page); console.log('docs/catalogo-asset.md scritto'); }
else assert.equal(existsSync(`${root}docs/catalogo-asset.md`) ? read('docs/catalogo-asset.md') : '', page, 'docs/catalogo-asset.md è vecchio: node scripts/check-assets.mjs --write');
console.log(`check-assets: ${seen.size} immagini del registro con file, misure, peso, sorgente Blender e ripiego; ${(total / 1024).toFixed(0)} KB in tutto; nessuna fuori dal registro.`);
