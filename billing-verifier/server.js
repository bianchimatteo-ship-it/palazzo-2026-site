// Cloud Run entry point. Configuration (environment, set at deploy): VERIFIER_SECRET (from Secret Manager), PLAY_PACKAGE. No key file: Application Default Credentials of the runtime service account.
// PLAY_SCOPE_MODE=impersonate (optional): when the plain Cloud Run token is refused by the Android Publisher API for its scope, the service account gets a token WITH the androidpublisher scope by
// impersonating itself (it needs roles/iam.serviceAccountTokenCreator on itself); PLAY_SERVICE_ACCOUNT is then the e-mail of that account.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { GoogleAuth, Impersonated } from 'google-auth-library';
import { createHandler } from './handler.js';

const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const secret = process.env.VERIFIER_SECRET ?? '', packageName = process.env.PLAY_PACKAGE ?? '';
if (!secret || secret.length < 32 || !packageName) { console.error('configuration missing: VERIFIER_SECRET (32+ characters) and PLAY_PACKAGE are required'); process.exit(1); }
const products = JSON.parse(await readFile(new URL('./products.json', import.meta.url), 'utf8'));
const auth = new GoogleAuth({ scopes: [SCOPE] });
let impersonated = null;
async function getToken() {
  if (process.env.PLAY_SCOPE_MODE === 'impersonate') {
    impersonated ??= new Impersonated({ sourceClient: await auth.getClient(), targetPrincipal: process.env.PLAY_SERVICE_ACCOUNT, targetScopes: [SCOPE], lifetime: 3600, delegates: [] });
    return (await impersonated.getAccessToken()).token;
  }
  return (await auth.getAccessToken());
}
const handle = createHandler({ secret, packageName, products, getToken });

http.createServer((request, response) => {
  const chunks = []; let size = 0, dropped = false;
  request.on('data', chunk => { size += chunk.length; if (size > 8192) { dropped = true; request.destroy(); } else chunks.push(chunk); });
  request.on('end', async () => {
    if (dropped) return;
    const path = new URL(request.url ?? '/', 'http://x').pathname;
    const result = await handle({ method: request.method ?? 'GET', path, headers: request.headers, bodyText: Buffer.concat(chunks).toString('utf8') }).catch(() => ({ status: 500, body: { error: 'internal' } }));
    response.writeHead(result.status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    response.end(JSON.stringify(result.body));
  });
}).listen(Number(process.env.PORT) || 8080, () => console.log('verifier listening'));
