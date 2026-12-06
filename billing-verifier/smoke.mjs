// Smoke test to run from Cloud Shell AFTER the deploy: node smoke.mjs <verifier url>   (the secret comes from the environment variable VERIFIER_SECRET, never from the command line, never printed).
// 1) an unsigned call must be refused (401)  2) a signed call with an invented token must reach Google and be answered "not found" (404): that proves signature, ADC token, scope and the Play Console permission.
//    A 502 "google-auth" means Google refused the identity (permission in the Play Console or the scope of the token: see docs/billing-verifier-cloud-run.md).
import { signRequest } from './signature.js';
const base = String(process.argv[2] ?? '').replace(/\/+$/, ''), secret = process.env.VERIFIER_SECRET ?? '';
if (!/^https:\/\//.test(base) || secret.length < 32) { console.error('usage: VERIFIER_SECRET=... node smoke.mjs https://<service>.run.app'); process.exit(2); }
const body = JSON.stringify({ sku: 'politicando_funds_6000', token: 'smoketest-invented-token-0000000000' }), path = '/v1/product';
const post = async headers => { const r = await fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body }); return [r.status, await r.json().catch(() => ({}))]; };
const [unsignedStatus] = await post({});
const [signedStatus, signedBody] = await post(await signRequest(secret, { method: 'POST', path, bodyText: body }));
console.log(`unsigned request  → ${unsignedStatus}  (expected 401)`);
console.log(`signed, fake token → ${signedStatus} ${JSON.stringify(signedBody)}  (expected 404 not-found)`);
process.exit(unsignedStatus === 401 && signedStatus === 404 ? 0 : 1);
