// Flags of the diplomacy: a local SVG for each of the 20 countries of diplomacy-engine.js, mapped to its ISO 3166-1 alpha-2 code, shown next to the name in the list of countries, in the negotiation form, in the
// crises, in the treaties; no emoji, no network, a text for screen readers.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { COUNTRIES, createDiplomacy, diplomacyView } from '../src/core/diplomacy-engine.js';
import { FLAGS, flag } from '../src/ui/flags.js';
import { renderDiplomacy } from '../src/ui/diplomacy-view.js';
let n = 0; const ok = text => { n++; console.log(`  ok  ${text}`); };
const ISO = { francia: 'FR', germania: 'DE', spagna: 'ES', polonia: 'PL', 'stati-uniti': 'US', 'regno-unito': 'GB', turchia: 'TR', cina: 'CN', libia: 'LY', egitto: 'EG', grecia: 'GR', 'paesi-bassi': 'NL', svezia: 'SE', canada: 'CA', giappone: 'JP', india: 'IN', brasile: 'BR', 'emirati-arabi': 'AE', algeria: 'DZ', tunisia: 'TN' };
assert.equal(COUNTRIES.length, 20); assert.deepEqual(COUNTRIES.map(c => c.id).sort(), Object.keys(ISO).sort()); ok('the 20 countries of the engine are the ones mapped');
for (const country of COUNTRIES) {
  assert.equal(FLAGS[country.id]?.iso, ISO[country.id], country.id);
  const html = flag(country.id, country.label);
  assert.match(html, /role="img"/); assert.ok(html.includes(`aria-label="Bandiera: ${country.label}"`), country.id); assert.match(html, /<svg viewBox="0 0 30 20"/);
  const tags = html.match(/<(\/?)(svg|path|rect|circle|polygon|g)\b[^>]*?(\/?)>/g) ?? [];
  assert.ok(tags.length >= 3, `${country.id} ha un disegno`); assert.ok(!/NaN|undefined|http/.test(html), `${country.id} senza valori errati né rete`);
}
assert.equal(new Set(COUNTRIES.map(c => FLAGS[c.id].iso)).size, 20); ok('each country: ISO code, own drawing, text for screen readers, no NaN, no network');
assert.equal(flag('atlantide'), ''); ok('an unknown country draws nothing');
const state = { game: { week: 3 }, diplomacy: createDiplomacy({ date: '2026-12-01', week: 3, seed: 'bandiere' }), parliament: { government: { primeMinister: 'player' } }, presidency: { incumbent: {} } };
state.diplomacy.crises = [{ id: 'c1', kind: Object.keys((await import('../src/core/diplomacy-engine.js')).CRISIS_KINDS)[0], severity: 2, status: 'aperta', countries: ['francia', 'tunisia'], opened: '2026-12-01' }];
state.diplomacy.treaties = [{ id: 't1', type: Object.keys((await import('../src/core/diplomacy-engine.js')).TREATY_TYPES)[0], countryId: 'giappone', status: 'ratificato', label: 'Accordo', date: '2026-12-01' }];
state.diplomacy.negotiation = null;
const html = renderDiplomacy(state);
const shown = [...html.matchAll(/data-flag="([A-Z]{2})"/g)].map(m => m[1]);
for (const code of Object.values(ISO)) assert.ok(shown.includes(code), `bandiera ${code} nell'elenco`); ok('the list of countries shows the 20 flags');
assert.match(html, /<select name="country" data-dp-country>/); assert.equal((html.match(/<option value="[a-z-]+">/g) ?? []).length >= 20, true); assert.equal((html.match(/data-dp-flag-for=/g) ?? []).length, 20); assert.equal([...html.matchAll(/data-dp-flag-for="[^"]+"[^>]*>.*?<\/span>/g)].every(m => /data-flag=/.test(m[0])), true); ok('the negotiation menu offers 20 choices, each with its flag');
const crisisBlock = html.match(/class="dp-crisis".*?<\/li>/s)?.[0] ?? ''; assert.ok(/data-flag="FR"/.test(crisisBlock) && /data-flag="TN"/.test(crisisBlock), 'bandiere nella crisi'); ok('crises show the flags of the countries involved');
const treatyBlock = html.match(/id="dp-trattati".*?<\/li>/s)?.[0] ?? ''; assert.match(treatyBlock, /data-flag="JP"/); ok('treaties show the flag of the partner country');
assert.ok(!/[\u{1F1E6}-\u{1F1FF}]/u.test(html)); ok('no flag emoji (regional indicators)');
const css = await readFile(new URL('../src/sections.css', import.meta.url), 'utf8'); assert.match(css, /\.flag \{ display: inline-flex;[^}]*width: 24px; height: 16px/); ok('one uniform size (3:2)');
console.log(`diplomacy flags: ${n} checks passed`);
