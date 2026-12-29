// The two modes on the first page of the shop («Consigliato») and in their own section: the bundle to who owns neither, the missing one to who owns one, nothing to sell to who owns both. Without a price from
// the store everything stays in sight with the button closed.     node scripts/check-modes-highlight.mjs
import assert from 'node:assert/strict';
const { modesHighlight } = await import('../src/ui/shop-modes.js');
const { MODE_PRODUCTS, MODE_BUNDLE } = await import('../src/data/mode-access.js');
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; };
const [first, second] = MODE_PRODUCTS, service = { reason: () => 'soon' }, snap = owned => ({ entitlements: Object.fromEntries(owned.map(id => [`mode_${id}`, { active: true }])), products: {} });
const none = modesHighlight(snap([]), service);
ok(none.includes(`data-shop-product="${MODE_BUNDLE.sku}"`) && /Consigliato/i.test(none), 'Nessuna modalità: il bundle, consigliato.');
ok(/disabled/.test(none) && !/€/.test(none), 'Senza prezzo dello store il pulsante è chiuso e non c’è un prezzo inventato.');
for (const [have, missing] of [[first, second], [second, first]]) { const one = modesHighlight(snap([have.id]), service); ok(one.includes(`data-shop-product="${missing.sku}"`) && !one.includes(MODE_BUNDLE.sku) && !one.includes(`"${have.sku}"`), `Con ${have.id}: si propone solo ${missing.id}.`); }
ok(modesHighlight(snap([first.id, second.id]), service) === '', 'Con entrambe: niente da vendere.');
console.log(`Bundle delle modalità in «Consigliato»: ${checks} controlli superati.`);
