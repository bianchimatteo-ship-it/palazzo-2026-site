// POLITICANDO TEST LAB (the private TEST site only). Everything a tester may do beyond the game — edit a career, trigger events, keep scenarios and Director sequences — is allowed HERE, by the Worker:
//   · the lab exists only where the Worker has TEST_LAB_ENABLED="1" (wrangler.test.jsonc). The production Worker has no such variable: every route answers "not available", and the production save route
//     refuses a save that carries the mark of the lab (worker.js, decodeIncoming). A public client that is altered to show the panels gets nothing from the server.
//   · the person must be signed in (the same session as the game) and, when TEST_LAB_ACCOUNTS lists user names (comma separated), be one of them: the permission is decided here, never by the client.
//   · the data of the lab (scenarios, sequences) is kept apart in the KV of the TEST site under «lab:<user>:<type>:<id>»: never in the accounts, saves or logos of the game.
// No multiplayer: no rooms, no shared players, no sockets. Each item belongs to one account.
const TYPES = Object.freeze(['scenario', 'sequence']);
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const MAX_ITEM_CHARS = 1_500_000;     // a scenario is a whole game state (gzip-base64 or json)
const MAX_ITEMS_PER_TYPE = 60;
const labEnabled = env => String(env?.TEST_LAB_ENABLED ?? '') === '1';
const allowList = env => String(env?.TEST_LAB_ACCOUNTS ?? '').split(',').map(item => item.trim().toLowerCase()).filter(Boolean);

export async function labPermission(env, request, accountOf, ensureSchema) {
  if (!labEnabled(env)) return { enabled: false, allowed: false, reason: 'off' };
  if (!env.ACCOUNTS || !env.ADMIN_ARCHIVE) return { enabled: true, allowed: false, reason: 'unconfigured' };
  await ensureSchema?.(env.ACCOUNTS);
  const account = await accountOf(env.ACCOUNTS, request);
  if (!account) return { enabled: true, allowed: false, reason: 'login' };
  const list = allowList(env);
  if (list.length && !list.includes(String(account.username ?? '').toLowerCase())) return { enabled: true, allowed: false, reason: 'not-listed' };
  return { enabled: true, allowed: true, account };
}

export async function handleTestLab(request, env, url, { json, accountOf, ensureSchema }) {
  const path = url.pathname.replace(/\/+$/, '');
  const permission = await labPermission(env, request, accountOf, ensureSchema);
  if (path === '/api/testlab/status') {
    if (request.method !== 'GET') return json(request, { error: 'Metodo non consentito.' }, 405);
    return json(request, { enabled: permission.enabled, allowed: permission.allowed, reason: permission.reason ?? null, types: permission.allowed ? TYPES : [], user: permission.allowed ? permission.account.username : null });
  }
  // outside the TEST site the lab does not exist
  if (!permission.enabled) return json(request, { error: 'Non disponibile.' }, 404);
  if (!permission.allowed) return json(request, { error: permission.reason === 'login' ? 'Accedi con il tuo account per usare il Test Lab.' : 'Il tuo account non può usare il Test Lab.', code: permission.reason }, permission.reason === 'login' ? 401 : 403);
  const kv = env.ADMIN_ARCHIVE, user = permission.account.id;
  const prefixOf = type => `lab:${user}:${type}:`;
  if (path === '/api/testlab/items') {
    if (request.method !== 'GET') return json(request, { error: 'Metodo non consentito.' }, 405);
    const type = url.searchParams.get('type');
    if (!TYPES.includes(type)) return json(request, { error: 'Tipo non valido.' }, 400);
    const listed = await kv.list({ prefix: prefixOf(type), limit: MAX_ITEMS_PER_TYPE });
    return json(request, { items: listed.keys.map(key => ({ id: key.name.slice(prefixOf(type).length), meta: key.metadata ?? null })) });
  }
  const match = /^\/api\/testlab\/items\/([a-z]+)\/([a-z0-9-]+)$/.exec(path);
  if (!match || !TYPES.includes(match[1]) || !ID.test(match[2])) return json(request, { error: 'Percorso non valido.' }, 404);
  const [, type, id] = match, key = `${prefixOf(type)}${id}`;
  if (request.method === 'GET') {
    const value = await kv.get(key);
    return value === null ? json(request, { error: 'Elemento non trovato.' }, 404) : json(request, { id, type, data: value });
  }
  if (request.method === 'DELETE') { await kv.delete(key); return json(request, { ok: true }); }
  if (request.method === 'PUT') {
    const text = await request.text();
    if (text.length > MAX_ITEM_CHARS) return json(request, { error: 'Elemento troppo grande.' }, 413);
    let body; try { body = JSON.parse(text); } catch { body = null; }
    if (!body || typeof body.data !== 'string' || body.data.length > MAX_ITEM_CHARS - 2000) return json(request, { error: 'Elemento non valido.' }, 400);
    const existing = await kv.list({ prefix: prefixOf(type), limit: MAX_ITEMS_PER_TYPE + 1 });
    if (existing.keys.length >= MAX_ITEMS_PER_TYPE && !existing.keys.some(item => item.name === key)) return json(request, { error: `Hai raggiunto il limite di ${MAX_ITEMS_PER_TYPE} elementi di questo tipo.` }, 409);
    const label = typeof body.label === 'string' ? body.label.slice(0, 80) : id;
    await kv.put(key, body.data, { metadata: { label, savedAt: new Date().toISOString(), size: body.data.length } });
    return json(request, { ok: true, id });
  }
  return json(request, { error: 'Metodo non consentito.' }, 405);
}
