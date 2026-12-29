// Billing catalogue (src/data/billing-catalog.js): ids, kinds, base plans, funds amounts, permanent products, no hardcoded prices, import compatibility (game and Worker style).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const build = (await read('index.html')).match(/main\.js\?v=([^"']+)/)?.[1];
const mod = await import(new URL(`../src/data/billing-catalog.js?v=${build}`, import.meta.url).href);   // how the game imports its modules
const plain = await import(new URL('../src/data/billing-catalog.js', import.meta.url).href);            // how the Worker imports (no query)
const { PRODUCTS, PRODUCT_IDS, KIND, AD_FREE, getProduct, isKnownProduct, fundsAmount, fundsLedgerId, productsOfKind, FUNDS_PRODUCT_IDS } = mod;
const source = await read('src/data/billing-catalog.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log(`  ok  ${name}`); };

ok('ids are unique and the catalogue has the 16 products (the 9 of before, the complete bundle, the reactions, the day of the wheel, the Pass, the two modes and their bundle)', () => { assert.equal(new Set(PRODUCT_IDS).size, PRODUCT_IDS.length); assert.equal(PRODUCTS.length, 16); });
ok('exact ids', () => assert.deepEqual([...PRODUCT_IDS].sort(), ['politicando_accessories', 'politicando_adfree', 'politicando_archive_plus', 'politicando_complete_bundle', 'politicando_funds_100000', 'politicando_funds_15000', 'politicando_funds_40000', 'politicando_funds_6000', 'politicando_mode_crisi', 'politicando_mode_monarchia', 'politicando_modes_bundle', 'politicando_pass_premium', 'politicando_presidential_bundle', 'politicando_reactions_pack', 'politicando_wardrobe_presidential', 'politicando_wheel_day']));
ok('Ad-Free is the only subscription, with four base plans', () => {
  assert.deepEqual(productsOfKind(KIND.SUBSCRIPTION).map(p => p.id), ['politicando_adfree']);
  assert.deepEqual(AD_FREE.basePlans.map(p => p.id), ['weekly', 'monthly', 'six-months', 'yearly']);
  assert.deepEqual(AD_FREE.basePlans.map(p => p.period), ['P1W', 'P1M', 'P6M', 'P1Y']);
  assert.equal(getProduct('politicando_adfree').basePlans, AD_FREE.basePlans);
});
ok('Ad-Free keeps the voluntary rewarded videos', () => { const e = getProduct('politicando_adfree').effect; assert.deepEqual([...e.disables], ['banner', 'interstitial', 'mrec']); assert.deepEqual([...e.keeps], ['rewarded']); });
ok('funds packs are consumable with the exact amounts', () => {
  assert.deepEqual(productsOfKind(KIND.CONSUMABLE).map(p => p.id), [...FUNDS_PRODUCT_IDS, 'politicando_pass_premium', 'politicando_wheel_day']);
  assert.deepEqual(FUNDS_PRODUCT_IDS.map(fundsAmount), [6000, 15000, 40000, 100000]);
  for (const id of FUNDS_PRODUCT_IDS) { const e = getProduct(id).effect; assert.equal(e.type, 'personal-funds'); assert.equal(e.expires, false); assert.equal(e.transferableToPartyTreasury, true); assert.equal(`politicando_funds_${e.amount}`, id); }
  assert.equal(fundsAmount('politicando_adfree'), 0); assert.equal(fundsAmount('x'), 0);
});
ok('the day of the wheel is a consumable that is never funds; «Compra tutto» is apart, opened by its own switch of the server', () => {
  const day = getProduct('politicando_wheel_day'), mega = mod.MEGA_PRODUCT; assert.deepEqual([day.kind, day.effect.type, fundsAmount(day.id), day.toCreate], [KIND.CONSUMABLE, 'wheel-day', 0, true]);
  assert.ok(!PRODUCT_IDS.includes(mega.id) && mod.storeProductIds('google').includes(mega.id) && mod.storeProductIds('apple').includes(mega.id)); assert.equal(getProduct(mega.id), mega); assert.notEqual(mega.id, 'politicando_complete_bundle'); assert.equal(mega.competitiveAdvantage, false);
});
ok('permanent products are permanent, not consumable', () => {
  assert.deepEqual(productsOfKind(KIND.PERMANENT).map(p => p.id), ['politicando_archive_plus', 'politicando_wardrobe_presidential', 'politicando_accessories', 'politicando_presidential_bundle', 'politicando_complete_bundle', 'politicando_reactions_pack', 'politicando_mode_monarchia', 'politicando_mode_crisi', 'politicando_modes_bundle']);
  for (const p of productsOfKind(KIND.PERMANENT)) assert.ok(p.entitlement);
  for (const p of productsOfKind(KIND.CONSUMABLE)) assert.equal(p.entitlement, undefined);
});
ok('the bundle grants BOTH avatar entitlements and the single packs keep theirs (ids unchanged)', () => {
  const b = getProduct('politicando_presidential_bundle');
  assert.deepEqual([...mod.entitlementsOfProduct(b)], ['wardrobe_presidential', 'accessories']);
  assert.deepEqual([...mod.entitlementsOfProduct(getProduct('politicando_wardrobe_presidential'))], ['wardrobe_presidential']);
  assert.deepEqual([...mod.entitlementsOfProduct(getProduct('politicando_accessories'))], ['accessories']);
  assert.deepEqual([...mod.entitlementsOfProduct(getProduct('politicando_adfree'))], ['adfree']);
  assert.deepEqual([...mod.entitlementsOfProduct(getProduct('politicando_funds_6000'))], []); assert.deepEqual([...mod.entitlementsOfProduct(null)], []);
  assert.equal(b.effect.newContentOnly, true); assert.equal(b.kind, KIND.PERMANENT);
});
ok('the complete bundle is the avatar bundle and Archivio Plus, nothing else; nobody is led to pay twice for the same right', () => {
  const c = getProduct('politicando_complete_bundle'), miss = (...have) => mod.missingInstead(c, key => have.includes(key));
  assert.deepEqual([...mod.entitlementsOfProduct(c)].sort(), ['accessories', 'archive_plus', 'wardrobe_presidential']); assert.equal(c.kind, KIND.PERMANENT); assert.equal(c.onRevoke.deleteSaves, false);
  assert.equal(miss(), null); assert.equal(miss('wardrobe_presidential', 'accessories', 'archive_plus'), null);
  assert.deepEqual(miss('wardrobe_presidential', 'accessories'), ['politicando_archive_plus']); assert.deepEqual(miss('archive_plus'), ['politicando_presidential_bundle']);
  assert.deepEqual([...miss('wardrobe_presidential')].sort(), ['politicando_accessories', 'politicando_archive_plus']);
  assert.deepEqual(mod.missingInstead(getProduct('politicando_presidential_bundle'), key => key === 'accessories'), ['politicando_wardrobe_presidential']); assert.equal(mod.missingInstead(getProduct('politicando_archive_plus'), () => true), null);
});
ok('the reactions: one permanent product for the fifteen, no advantage', () => { const p = getProduct('politicando_reactions_pack'); assert.equal(p.kind, KIND.PERMANENT); assert.equal(p.competitiveAdvantage, false); assert.deepEqual([...mod.entitlementsOfProduct(p)], ['reactions_pack']); });
ok('Archive Plus: +5 manual local slots, online untouched, refund keeps the saves', () => {
  const p = getProduct('politicando_archive_plus');
  assert.deepEqual({ ...p.effect }, { type: 'save-slots', manualLocal: 5, online: 0 });
  assert.equal(p.onRevoke.deleteSaves, false); assert.equal(p.onRevoke.existingSavesReadable, true); assert.equal(p.onRevoke.blockNewSlotsBeyondFreeLimit, true);
});
ok('wardrobe and accessories add new content only', () => { for (const id of ['politicando_wardrobe_presidential', 'politicando_accessories', 'politicando_presidential_bundle']) assert.equal(getProduct(id).effect.newContentOnly, true); });
ok('account required and no competitive advantage on every product', () => { for (const p of PRODUCTS) { assert.equal(p.requiresAccount, true); assert.equal(p.competitiveAdvantage, false); } });
ok('the catalogue is deeply frozen', () => { assert.ok(Object.isFrozen(PRODUCTS) && Object.isFrozen(PRODUCTS[0]) && Object.isFrozen(PRODUCTS[1].effect) && Object.isFrozen(AD_FREE.basePlans[0])); assert.throws(() => { 'use strict'; PRODUCTS[1].effect.amount = 1; }); });
ok('no price in the catalogue (data or text)', () => {
  const walk = (value, path) => { if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { assert.ok(!/price|prezzo|currency|valuta|micros/i.test(k), `${path}.${k}`); walk(v, `${path}.${k}`); } };
  walk(PRODUCTS, 'PRODUCTS');
  assert.ok(!/\d+[.,]\d{2}\s*(€|eur|euro)|(€|eur)\s*\d+[.,]\d{2}|\b\d+[.,](69|49|99)\b/i.test(source), 'a price appears in the source');
  assert.ok(!/(?:price|prezzo|priceMicros)\s*[:=]/i.test(source));
});
ok('old, superseded funds ids are absent', () => { for (const id of ['2000', '5000', '12000', '25000']) assert.ok(!source.includes(`funds_${id}`)); });
ok('ledger id is deterministic and refuses anything but a hash', () => {
  const h = 'a'.repeat(64);
  assert.equal(fundsLedgerId(h), fundsLedgerId(h)); assert.equal(fundsLedgerId(h), `iap-funds-${h}`);
  for (const bad of ['', 'zz', 'abc', null, 'A'.repeat(64)]) assert.throws(() => fundsLedgerId(bad), RangeError);
});
ok('isKnownProduct and lookups', () => { assert.ok(isKnownProduct('politicando_accessories')); assert.ok(!isKnownProduct('politicando_funds_2000')); assert.equal(getProduct('nope'), null); });
ok('module has no imports and works with the game and Worker import styles', () => {
  assert.ok(!/^\s*import\s|\brequire\(|\bdocument\b|\bwindow\b|\blocalStorage\b/m.test(source.replace(/\/\/.*$/gm, '')));
  assert.deepEqual([...plain.PRODUCT_IDS], [...PRODUCT_IDS]);
});
const { STORE_APPLE, STORE_GOOGLE, APPLE_ADFREE, STORE_PRODUCT_IDS, resolveStoreProduct, storeIdFor, storeProductIds, APPLE_BUNDLE_ID } = mod;
ok('store ids: the ten single purchases (the bundles included) are the same on both stores, Ad-Free is one product (Google) or four (Apple)', () => {
  assert.equal(APPLE_BUNDLE_ID, 'it.politicando2026.app');
  assert.deepEqual(Object.values(APPLE_ADFREE), ['politicando_adfree_weekly', 'politicando_adfree_monthly', 'politicando_adfree_six_months', 'politicando_adfree_yearly']);
  assert.equal(storeProductIds(STORE_APPLE).length, 23); assert.equal(storeProductIds(STORE_GOOGLE).length, 20);
  assert.equal(new Set(STORE_PRODUCT_IDS.apple).size, 23);
  for (const p of PRODUCTS.filter(item => item.id !== 'politicando_adfree')) { assert.ok(STORE_PRODUCT_IDS.apple.includes(p.id) && STORE_PRODUCT_IDS.google.includes(p.id)); assert.equal(resolveStoreProduct('apple', p.id).product, p); assert.equal(resolveStoreProduct('google', p.id).product, p); }
});
ok('every Apple Ad-Free product grants the same entitlement as the Google subscription, with its base plan', () => {
  for (const [plan, id] of Object.entries(APPLE_ADFREE)) { const hit = resolveStoreProduct('apple', id); assert.equal(hit.product.id, 'politicando_adfree'); assert.equal(hit.product.entitlement, 'adfree'); assert.equal(hit.basePlan, plan); assert.equal(storeIdFor('apple', 'politicando_adfree', plan), id); assert.ok(AD_FREE.basePlans.some(b => b.id === plan)); }
  assert.equal(resolveStoreProduct('google', 'politicando_adfree').basePlan, null); assert.equal(storeIdFor('google', 'politicando_adfree', 'weekly'), 'politicando_adfree');
  assert.equal(resolveStoreProduct('google', 'politicando_adfree_weekly'), null); assert.equal(resolveStoreProduct('apple', 'politicando_adfree'), null); assert.equal(resolveStoreProduct('apple', 'politicando_funds_2000'), null);
  assert.equal(storeIdFor('apple', 'politicando_funds_6000'), 'politicando_funds_6000'); assert.equal(storeIdFor('apple', 'politicando_adfree', 'daily'), null);
});
ok('Google Play weekly plan: "weekly-vs" maps to the logical "weekly"; others unchanged', () => { const { logicalBasePlan } = mod; assert.equal(logicalBasePlan('weekly-vs'), 'weekly'); assert.equal(logicalBasePlan('weekly'), 'weekly'); assert.equal(logicalBasePlan('six-months'), 'six-months'); assert.equal(logicalBasePlan(null), null); });
ok('catalogue size: 20 Google Play products and 23 Apple products, no duplicates, the Apple bundle and the four Ad-Free ids', () => {
  const g = mod.storeProductIds('google'), a = mod.storeProductIds('apple');
  assert.equal(g.length, 20); assert.equal(a.length, 23); assert.equal(new Set(g).size, 20); assert.equal(new Set(a).size, 23);
  assert.ok(g.includes('politicando_presidential_bundle') && a.includes('politicando_presidential_bundle'));
  assert.ok(g.includes('politicando_adfree') && !a.includes('politicando_adfree'));
  assert.deepEqual(Object.values(mod.APPLE_ADFREE).sort(), ['politicando_adfree_monthly', 'politicando_adfree_six_months', 'politicando_adfree_weekly', 'politicando_adfree_yearly']); assert.ok(Object.values(mod.APPLE_ADFREE).every(id => a.includes(id)));
});
console.log(`billing catalogue: ${n} checks passed`);
