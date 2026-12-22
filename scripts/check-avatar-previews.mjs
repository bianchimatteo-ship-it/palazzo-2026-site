// The premium previews of the avatar editor must show what is chosen: no face-only crop (`focus: true`) for the items of the body, a crop per field on the part of the figure the item changes, and a preview that
// changes with the item (two items of the same field draw different pictures) and follows the look of the editor.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { avatarFullSvg } = await import('../src/ui/stage-art.js');
const stamp = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)[1]; await (await import(`../src/ui/avatar-svg.js?v=${stamp}`)).loadSeasonArt();
const { PREMIUM_OPTIONS, PREMIUM_FIELDS } = await import('../src/core/avatar.js');
const wizard = await readFile(new URL('../src/ui/career-wizard.js', import.meta.url), 'utf8');
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; };
const block = wizard.slice(wizard.indexOf('const premiumGroups'), wizard.indexOf('return `<section class="summary-section avatar-editor"'));
ok(!/focus: true/.test(block), 'Le anteprime premium non usano più il ritaglio sul solo volto.');
const crops = wizard.match(/FULL_CROP = \{([^}]+)\}/)[1];
for (const field of PREMIUM_FIELDS) ok(new RegExp(`\\b${field}:`).test(crops), `C’è un ritaglio dedicato per ${field}.`);
for (const field of PREMIUM_FIELDS) {
  const items = PREMIUM_OPTIONS[field].filter(item => item.id !== 'nessuno');
  const pictures = new Set(items.map(item => avatarFullSvg({ [field]: item.id }, { size: 64, label: '', preview: true, crop: '-40 -300 80 300' }).replace(/id="[^"]*"|url\(#[^)]*\)|data-avatar="[^"]*"/g, '')));
  ok(pictures.size === items.length, `${field}: ogni voce disegna un’anteprima diversa (${items.length}).`);
}
const base = { face: 'maschile', hair: 'corti' };
const withSuit = avatarFullSvg({ ...base, outfit: PREMIUM_OPTIONS.outfit[2].id }, { size: 110, preview: true, label: '' }), without = avatarFullSvg({ ...base }, { size: 110, preview: true, label: '' });
ok(withSuit !== without, 'L’abito cambia la figura intera.');
console.log(`Anteprime avatar: ${checks} controlli superati.`);
