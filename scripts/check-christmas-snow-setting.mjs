// «Neve natalizia» in Settings: shown only while the Christmas theme is on, On by default, saved with the other preferences (it survives a restart and a new career), and off means the snow is gone while lights and
// garland stay (the CSS side is in check-christmas-theme.mjs). The dates are NOT touched here: they live in core/season.js.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), key: i => [...store.keys()][i] ?? null, get length() { return store.size; } };
const { SETTINGS_SCHEMA, loadSettings, saveSetting, resetSettings } = await import('../src/core/settings.js');
const { settingsView } = await import('../src/ui/menu.js');
const { SEASONS } = await import('../src/core/season.js');
let n = 0; const ok = text => { n++; console.log(`  ok  ${text}`); };
assert.deepEqual(SEASONS.map(s => [s.id, s.from, s.to]), [['natale', '2026-12-05', '2027-01-06']]); ok('the dates are the owner’s ones (5 Dec 2026 – 6 Jan 2027), untouched');
assert.equal(SETTINGS_SCHEMA.xmasSnow.label, 'Neve natalizia'); assert.deepEqual(SETTINGS_SCHEMA.xmasSnow.options.map(o => o[1]), ['Attiva', 'Disattivata']); assert.equal(loadSettings().xmasSnow, 'on'); ok('«Neve natalizia» Attiva / Disattivata, On by default');
const inSeason = settingsView(loadSettings(), { season: 'natale' }), outOfSeason = settingsView(loadSettings(), { season: null });
assert.match(inSeason, /data-setting-row="xmasSnow"/); assert.match(inSeason, /data-setting-key="xmasSnow" data-setting-value="off"/); ok('shown in Settings while the theme is on');
assert.doesNotMatch(outOfSeason, /xmasSnow|Neve natalizia/); ok('not shown when the theme is off');
assert.throws(() => saveSetting('xmasSnow', 'forse'), /non valida/); ok('an invalid value is refused');
saveSetting('xmasSnow', 'off'); assert.equal(loadSettings().xmasSnow, 'off'); assert.equal(loadSettings('account:mario').xmasSnow, 'off'); ok('the choice is saved and is the same for every account and career of this browser');
assert.equal(JSON.parse(store.get('politicando.settings.v1')).xmasSnow, 'off'); ok('it lives in the preferences, apart from the career saves (a new career does not touch it)');
assert.match(settingsView(loadSettings(), { season: 'natale' }), /data-setting-key="xmasSnow" data-setting-value="off" class="active"/); ok('the view shows «Disattivata» as the current choice');
resetSettings(); assert.equal(loadSettings().xmasSnow, 'on'); ok('«Ripristina» brings it back to On');
console.log(`christmas snow setting: ${n} checks passed`);
