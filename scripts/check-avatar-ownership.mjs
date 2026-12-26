// What the player does not own is never drawn on the worn character (bust, full figure, scenes, miniatures), while the shop preview shows it; all eight premium fields are validated.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// the modules import each other with the build stamp (?v=…): the test uses the same URLs, or it would load a second copy of the avatar module with its own premium gate
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/\?v=(\d{8}-\d+)/)[1];
const { PREMIUM_FIELDS, PREMIUM_OPTIONS, PREMIUM_ENTITLEMENT, setPremiumGate, normalizeAvatar, defaultAvatarFor, isFreeItem } = await import(`../src/core/avatar.js?v=${stamp}`);
const { avatarSvg, loadSeasonArt } = await import(`../src/ui/avatar-svg.js?v=${stamp}`); await loadSeasonArt();
const { avatarFullSvg, actorSvg } = await import(`../src/ui/stage-art.js?v=${stamp}`);

assert.equal(PREMIUM_FIELDS.length, 8, 'Otto campi premium.');
const base = defaultAvatarFor('prova');
// 1. validation: every paid option of every field survives normalisation, an unknown id never does
for (const field of PREMIUM_FIELDS) {
  for (const item of PREMIUM_OPTIONS[field]) assert.equal(normalizeAvatar({ ...base, [field]: item.id })[field] ?? 'nessuno', item.id === 'nessuno' ? 'nessuno' : item.id, `${field}/${item.id}: validato.`);
  assert.ok(!normalizeAvatar({ ...base, [field]: 'inventato-xyz' })[field] || normalizeAvatar({ ...base, [field]: 'inventato-xyz' })[field] === 'nessuno', `${field}: un valore sconosciuto viene scartato.`);
}
// 2. ownership: with nothing owned, the worn figure carries none of the paid detail; with the pack, it does; the preview always shows it
const strip = svg => svg.replace(/id="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, '').replace(/(clip-path|data-avatar)="[^"]*"/g, '');
const tracked = ['outfit'];
for (const id of ['gessato', 'presidenziale', 'giacca-presidenziale']) {
  const look = { ...base, outfit: id };
  setPremiumGate(() => false);
  const worn = actorSvg({ id: 'x', role: 'x', avatar: look }, { gesture: 'idle', posture: 'stand' }, 'u1');
  const preview = actorSvg({ id: 'x', role: 'x', avatar: look }, { gesture: 'idle', posture: 'stand' }, 'u1', { preview: true });
  setPremiumGate(() => true);
  const owned = actorSvg({ id: 'x', role: 'x', avatar: look }, { gesture: 'idle', posture: 'stand' }, 'u1');
  const marker = id === 'gessato' ? 'stroke="#c9d0dd" stroke-width="1" opacity=".42"' : 'stroke="#d9bb6a" stroke-width="2.2"';
  assert.ok(!worn.includes(marker), `${id}: senza possesso le maniche non mostrano ${id === 'gessato' ? 'il gessato' : 'i polsini dorati'}.`);
  assert.ok(owned.includes(marker) && preview.includes(marker), `${id}: con il pacchetto (e nell’anteprima del negozio) le maniche lo mostrano.`);
}
for (const field of PREMIUM_FIELDS) {
  const paid = PREMIUM_OPTIONS[field].find(item => !isFreeItem(field, item.id));
  assert.ok(paid, `${field}: ha almeno un articolo a pagamento.`);
  const look = { ...base, [field]: paid.id };
  setPremiumGate(() => false);
  const none = strip(avatarSvg(look, { size: 96 })), nonePreview = strip(avatarSvg(look, { size: 96, preview: true }));
  const clean = strip(avatarSvg({ ...base, [field]: 'nessuno' }, { size: 96 }));
  assert.equal(none, clean, `${field}/${paid.id}: senza possesso il busto è identico a quello senza articolo.`);
  setPremiumGate(() => true);
  const ownedBust = strip(avatarSvg(look, { size: 96 }));
  setPremiumGate(() => false);
  assert.equal(nonePreview, ownedBust, `${field}/${paid.id}: l’anteprima del busto è identica a quella con il possesso (trousers e scarpe non compaiono nel busto: uguale al vuoto).`);
  const fullNone = strip(avatarFullSvg(look, { size: 200 })), fullClean = strip(avatarFullSvg({ ...base, [field]: 'nessuno' }, { size: 200 }));
  assert.equal(fullNone, fullClean, `${field}/${paid.id}: senza possesso anche la figura intera è identica a quella senza articolo.`);
  setPremiumGate(() => true);
  const fullOwned = strip(avatarFullSvg(look, { size: 200 }));
  setPremiumGate(() => false);
  assert.notEqual(fullOwned, fullClean, `${field}/${paid.id}: la figura intera mostra l’articolo posseduto.`);
  assert.equal(strip(avatarFullSvg(look, { size: 200, preview: true })), fullOwned.replace(/fig\d+/g, 'figN'), `${field}/${paid.id}: anteprima della figura intera uguale a quella con il possesso.`);
  setPremiumGate(() => true);
}
// 3. every paid option of every field (not just the first): the thumbnail of the editor and the shop draws it (differs from the empty look), is well-formed, and without ownership the worn figure never shows it
let optionsChecked = 0;
for (const field of PREMIUM_FIELDS) {
  const clean = strip(avatarFullSvg({ ...base, [field]: 'nessuno' }, { size: 120 }));
  for (const item of PREMIUM_OPTIONS[field].filter(entry => entry.id !== 'nessuno' && !isFreeItem(field, entry.id))) {
    const look = { ...base, [field]: item.id };
    setPremiumGate(() => false);
    const preview = strip(avatarFullSvg(look, { size: 120, preview: true })), worn = strip(avatarFullSvg(look, { size: 120 })), bust = avatarSvg(look, { size: 64, preview: true });
    setPremiumGate(() => true);
    assert.ok(!/NaN|undefined|\[object/.test(preview + bust), `${field}/${item.id}: la miniatura è ben formata.`);
    assert.ok(preview.startsWith('<svg') && bust.startsWith('<svg'), `${field}/${item.id}: la miniatura è un SVG.`);
    assert.notEqual(preview, clean, `${field}/${item.id}: la miniatura dell’editor mostra l’articolo.`);
    assert.equal(worn, clean, `${field}/${item.id}: senza possesso la figura indossata non lo mostra.`);
    optionsChecked++;
  }
}
assert.ok(optionsChecked >= 16, `Controllate le miniature di ${optionsChecked} articoli a pagamento.`);
setPremiumGate(() => true);
console.log(`Avatar e possesso: otto campi premium validati, nessun dettaglio non posseduto nel busto né nella figura intera (maniche comprese), anteprime con tutto (${PREMIUM_FIELDS.map(f => PREMIUM_ENTITLEMENT[f]).filter((v, i, a) => a.indexOf(v) === i).join(', ')}).`);
