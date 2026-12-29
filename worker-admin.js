// THE RESERVED AREA OF THE OWNER ON THE WEB (/admin): one page with the state of the service, the figures, the reports of the players and the register of what was done. It adds NO new credential: the login is the one of /api/admin/session
// (the PIN of the owner, bound the first time with the Worker secret ADMIN_SETUP_CODE), and every figure comes from the routes that already ask for that session.
//   GET    /admin               the page (only where ADMIN_PAGE="1"; on the TEST site it is also behind the password of the site)
//   DELETE /api/admin/session   closes the session on the server
//   GET    /api/admin/audit     the register of the sensitive operations, newest first
//   GET    /api/admin/config    what is switched on, as yes or no: never a value, never a secret
// The page never holds the token: it lives in a cookie that scripts cannot read (HttpOnly, Secure, SameSite=Strict). A request that uses the cookie must carry the header x-admin-request and, when it changes something, come from this very site.
import { jobsState } from './worker-jobs.js';
import { ADMIN_LANGUAGES, adminLanguage, adminWords, translateAdminPage } from './worker-admin-words.js';
export const ADMIN_PATH = '/admin';
export const ADMIN_COOKIE = '__Host-pa_admin';
const AUDIT = 'audit:', AUDIT_DAYS = 400, FAR = 9_999_999_999_999;
const cookieHeader = (value, maxAge) => `${ADMIN_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Strict`;
const cookieOf = request => /(?:^|;\s*)__Host-pa_admin=([\da-f]{48})(?:;|$)/.exec(request.headers.get('cookie') ?? '')?.[1] ?? null;
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');

// ---------- the register ----------
// One key for each entry, never rewritten; the name counts the time backwards, so that a listing starts from the newest. No PIN, no token, no address: only a short mark that tells two connections apart.
export async function audit(env, request, action, ok, detail = '', now = Date.now()) {
  try {
    const mark = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`registro:${request.headers.get('cf-connecting-ip') ?? 'locale'}`))).slice(0, 6);
    const entry = { at: new Date(now).toISOString(), action, ok, detail: String(detail).slice(0, 120), from: mark };
    await env.ADMIN_ARCHIVE.put(`${AUDIT}${String(FAR - now).padStart(13, '0')}-${hex(crypto.getRandomValues(new Uint8Array(3)))}`, JSON.stringify(entry), { expirationTtl: AUDIT_DAYS * 86_400, metadata: entry });
  } catch { /* the register never stops the operation it tells about */ }
}
async function auditList(env, limit = 100) {
  const listed = await env.ADMIN_ARCHIVE.list({ prefix: AUDIT, limit });
  return (await Promise.all((listed.keys ?? []).slice(0, limit).map(async key => key.metadata ?? env.ADMIN_ARCHIVE.get(key.name, 'json')))).filter(Boolean);
}
// What is worth writing down, from the request and its answer.
function operation(request, path, status, body) {
  const ok = status < 400, method = request.method;
  if (path === '/api/admin/session' && method === 'POST') return ['accesso', ok, ok ? '' : status === 429 ? 'troppi tentativi' : 'credenziale rifiutata'];
  if (path === '/api/admin/credential' && method === 'POST') return ['credenziale', ok, ok ? 'sostituita: le altre sessioni sono chiuse' : 'sostituzione rifiutata'];
  if (path === '/api/admin' && method === 'PUT') return ['archivio', ok, ok ? `${body?.parties ?? 0} partiti e ${body?.politicians ?? 0} politici corretti` : 'pubblicazione rifiutata'];
  if (path === '/api/admin/stats' && method === 'PUT') return ['installazioni', ok, ok ? `${body?.saved?.store ?? ''} ${body?.saved?.day ?? ''}` : 'cifra rifiutata'];
  if (path.startsWith('/api/admin/catalog-logos/') && (method === 'PUT' || method === 'DELETE')) return [method === 'PUT' ? 'logo pubblicato' : 'logo tolto', ok, path.split('/')[4] ?? ''];
  return null;
}

// ---------- the routes ----------
// `serve(request)` is the API as it was. Here the cookie becomes the session the API knows, the answers that matter are written down, and the page gets its cookie instead of the token.
export async function handleAdmin(request, env, { json, sessionValid, serve }) {
  const url = new URL(request.url), path = url.pathname, method = request.method;
  if (!env.ADMIN_ARCHIVE) return serve(request);
  const fromPage = request.headers.get('x-admin-request') === '1', cookie = cookieOf(request);
  let inner = request;
  if (!request.headers.get('authorization') && fromPage && cookie) {
    if (method !== 'GET' && request.headers.get('origin') !== url.origin) return json(request, { error: 'Richiesta non accettata da questa pagina.', code: 'origin' }, 403);
    const headers = new Headers(request.headers); headers.set('authorization', `Bearer ${cookie}`); inner = new Request(request, { headers });
  }
  if (path === '/api/admin/session' && method === 'DELETE') {
    const known = await sessionValid(env, inner), token = (inner.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (known) { await env.ADMIN_ARCHIVE.delete(`sessione:${token}`); await audit(env, request, 'uscita', true); }
    const answer = json(request, { ok: true }); if (fromPage) answer.headers.append('set-cookie', cookieHeader('', 0)); return answer;
  }
  if (path === '/api/admin/audit' || path === '/api/admin/config') {
    if (method !== 'GET') return json(request, { error: 'Metodo non consentito.' }, 405);
    if (!await sessionValid(env, inner)) return json(request, { error: 'Sessione amministrativa non valida o scaduta.' }, 401);
    return json(request, path.endsWith('audit') ? { ok: true, days: AUDIT_DAYS, entries: await auditList(env) } : { ok: true, ...(await configuration(env)) });
  }
  if (path === '/api/admin/session' && method === 'POST' && fromPage && request.headers.get('origin') !== url.origin) return json(request, { error: 'Richiesta non accettata da questa pagina.', code: 'origin' }, 403);
  const answer = await serve(inner);
  const writes = method !== 'GET' && method !== 'OPTIONS', body = writes ? await answer.clone().json().catch(() => null) : null, done = writes ? operation(request, path, answer.status, body) : null;
  if (done) await audit(env, request, ...done);
  if (!fromPage || !body?.token) return answer;
  const { token, ...rest } = body, given = json(request, rest, answer.status); given.headers.append('set-cookie', cookieHeader(token, body.expiresIn)); return given;
}
async function configuration(env) {
  const on = name => env[name] === '1' || env[name] === 'true' || env[name] === 'on', has = name => Boolean(env[name]);
  const jobs = env.ACCOUNTS ? await jobsState(env.ACCOUNTS) : [];
  return { place: env.TEST_ACCESS_ENABLED === '1' ? 'TEST' : 'Production', jobs, items: [
    ['Codice di attivazione (ADMIN_SETUP_CODE)', has('ADMIN_SETUP_CODE')], ['Account e salvataggi online (D1)', Boolean(env.ACCOUNTS)], ['Loghi dei partiti (R2)', Boolean(env.LOGOS)], ['Password del sito di prova', env.TEST_ACCESS_ENABLED === '1'],
    ['Statistiche di attività (ADMIN_STATS)', on('ADMIN_STATS')], ['Multiplayer', on('MULTIPLAYER_ENABLED')], ['Politicando Pass', on('PASS_ENABLED')], ['Acquisti simulati del Pass', on('PASS_TEST_PURCHASES')], ['Acquisti negli store', on('BILLING_PURCHASES_ENABLED')],
    ['Verifica degli acquisti Google (PLAY_VERIFIER_SECRET)', has('PLAY_VERIFIER_SECRET')], ['Verifica degli acquisti Apple (APPLE_IAP_PRIVATE_KEY)', has('APPLE_IAP_PRIVATE_KEY')], ['Vendita delle casse', on('CHEST_SALES_ENABLED')], ['Notifiche push', on('PUSH_ENABLED')], ['Traduzioni (TRANSLATE_API_KEY)', has('TRANSLATE_API_KEY')], ['E-mail (EMAIL_GATEWAY_SECRET)', has('EMAIL_GATEWAY_SECRET')]
  ].map(([label, active]) => ({ label, active })) };
}

// ---------- the page ----------
export function adminPage(request, env) {
  if (env.ADMIN_PAGE !== '1') return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Metodo non consentito.', { status: 405 });
  const nonce = hex(crypto.getRandomValues(new Uint8Array(16))), test = env.TEST_ACCESS_ENABLED === '1';
  const language = adminLanguage(request), names = { it: 'Italiano', en: 'English', fr: 'Français', es: 'Español', ru: 'Русский' };
  const languages = ADMIN_LANGUAGES.map(code => `<a href="${ADMIN_PATH}?lang=${code}" lang="${code}"${code === language ? ' aria-current="true"' : ''}>${names[code]}</a>`).join('');
  const html = PAGE.replaceAll('%NONCE%', nonce).replace('%LANGUAGES%', languages).replaceAll('%PLACE%', test ? 'Sito di prova (TEST)' : 'Servizio pubblico (Production)').replace('%GAME%', env.GAME_WEB === '1' ? '<p class="note">Partiti, politici e loghi del catalogo si correggono nel gioco, con la stessa credenziale: <a href="/#amministrazione">apri il catalogo</a>.</p>' : '');
  return new Response(translateAdminPage(html, language).replace('%WORDS%', () => JSON.stringify(adminWords(language)).replaceAll('<', '\\u003c')).replace('%LOCALE%', { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', ru: 'ru-RU' }[language]), { headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', 'x-robots-tag': 'noindex, nofollow', 'strict-transport-security': 'max-age=31536000',
    'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'` } });
}
const PAGE = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Politicando, area riservata</title><style nonce="%NONCE%">
:root{color-scheme:dark;--ink:#f3efe6;--soft:#b9b3a6;--room:#16202b;--panel:#1f2c3a;--line:#35465a;--gold:#d8b065;--ok:#7fc79b;--no:#e58f7f}
*{box-sizing:border-box}body{margin:0;background:var(--room);color:var(--ink);font:16px/1.5 Georgia,'Times New Roman',serif;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 48px max(16px,env(safe-area-inset-left))}
main,header{max-width:1080px;margin:0 auto}header{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:baseline;justify-content:space-between;padding:12px 0 16px;border-bottom:2px solid var(--gold)}
h1{font-size:1.6rem;margin:0}h2{font-size:1.15rem;margin:0 0 10px}p{margin:0 0 10px;max-width:68ch}.place{color:var(--gold)}.note,small,td,th,label,input,button,li{font-family:system-ui,sans-serif}.note{color:var(--soft);font-size:.92rem}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));margin-top:18px}section{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:16px;min-width:0}.wide{grid-column:1/-1}
label{display:block;font-size:.92rem;margin:0 0 10px}input{display:block;width:100%;min-height:44px;margin-top:4px;padding:8px 10px;font-size:1rem;background:#121a23;color:var(--ink);border:1px solid var(--line);border-radius:4px}
button{min-height:44px;padding:8px 16px;font-size:1rem;border-radius:4px;border:1px solid var(--gold);background:var(--gold);color:#1a1509;cursor:pointer}button.quiet{background:none;color:var(--ink);border-color:var(--line)}:focus-visible{outline:3px solid #fff;outline-offset:2px}
ul{list-style:none;margin:0;padding:0}li{display:flex;gap:12px;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line);font-size:.94rem}li b{white-space:nowrap}.on{color:var(--ok)}.off{color:var(--soft)}
.scroll{overflow:auto;max-height:420px}table{border-collapse:collapse;width:100%;font-size:.9rem}th,td{text-align:left;padding:7px 10px 7px 0;border-top:1px solid var(--line);vertical-align:top}th{color:var(--soft);font-weight:500}.bad{color:var(--no)}[role=alert]{color:var(--no);min-height:1.5em;font-family:system-ui,sans-serif}a{color:var(--gold)}.langs{flex-basis:100%;display:flex;flex-wrap:wrap;gap:0 16px;font-family:system-ui,sans-serif;font-size:.9rem}.langs a{display:inline-flex;align-items:center;min-height:44px}.langs a[aria-current]{color:var(--ink);text-decoration:none}.login{max-width:420px;margin:28px auto}[hidden]{display:none!important}
</style></head><body><header><h1>Area riservata</h1><span class="place">%PLACE%</span><button class="quiet" id="out" hidden>Esci</button><nav class="langs" aria-label="Lingua">%LANGUAGES%</nav></header><main>
<section class="login" id="login" hidden><h2>Accedi</h2><p class="note" id="first" hidden>Nessun PIN è ancora impostato: la prima volta serve anche il codice di attivazione, che è il secret ADMIN_SETUP_CODE del Worker. Scegli adesso il tuo PIN.</p>
<form id="enter"><label>PIN<input id="pin" type="password" minlength="6" maxlength="64" autocomplete="current-password" required></label><label id="code-row" hidden>Codice di attivazione<input id="code" type="password" autocomplete="off"></label><button>Entra</button></form><p role="alert" id="login-error"></p></section>
<div class="grid" id="panel" hidden><section><h2>Stato del servizio</h2><ul id="config"></ul>%GAME%</section><section><h2>Account e carriere</h2><ul id="stats"></ul><p class="note" id="stats-note"></p></section>
<section class="wide"><h2>Lavori periodici</h2><div class="scroll" id="jobs" tabindex="0"></div><p class="note">«Completato» vuol dire che il lavoro è arrivato in fondo. Un lavoro interrotto o in ritardo non ha finito il suo ultimo giro.</p></section><section class="wide"><h2>Segnalazioni dei giocatori</h2><div class="scroll" id="reports" tabindex="0"></div></section><section class="wide"><h2>Registro delle operazioni</h2><div class="scroll" id="audit" tabindex="0"></div><p class="note">Accessi riusciti e rifiutati, cambi di PIN, pubblicazioni. Ogni voce resta 400 giorni e non contiene PIN né indirizzi.</p></section>
<section><h2>Cambia il PIN</h2><form id="change"><label>PIN attuale<input id="old" type="password" autocomplete="current-password" required></label><label>Nuovo PIN, da 6 a 64 caratteri<input id="new" type="password" minlength="6" maxlength="64" autocomplete="new-password" required></label><button>Cambia il PIN</button></form><p role="alert" id="change-error"></p><p class="note">Le altre sessioni aperte si chiudono subito.</p></section></div></main>
<script nonce="%NONCE%">
const W=%WORDS%,t=s=>W[s]??s,$=id=>document.getElementById(id),api=async(path,method='GET',body)=>{const r=await fetch('/api/admin'+path,{method,credentials:'same-origin',cache:'no-store',headers:{'x-admin-request':'1','content-type':'application/json'},body:body&&JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(t(d.error||'Il servizio non risponde.')),{status:r.status});return d;};
const when=x=>x?new Date(x).toLocaleString('%LOCALE%',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'}):t('mai');
const JOB={completato:'completato',errore:'errore','in-corso':'in corso',interrotto:'interrotto','in-ritardo':'in ritardo',mai:'mai avviato'};
const row=(name,value,tone)=>{const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('b');a.textContent=t(name);b.textContent=t(value);if(tone)b.className=tone;li.append(a,b);return li;};
const table=(host,heads,rows,none)=>{host.textContent='';if(!rows.length){const p=document.createElement('p');p.className='note';p.textContent=t(none);host.append(p);return;}const g=document.createElement('table'),h=g.insertRow();heads.forEach(x=>{const c=document.createElement('th');c.scope='col';c.textContent=t(x);h.append(c);});rows.forEach(cells=>{const r=g.insertRow();cells.forEach(x=>{const c=r.insertCell();c.textContent=t(x.text??x);if(x.bad)c.className='bad';});});host.append(g);};
async function login(){$('panel').hidden=$('out').hidden=true;$('login').hidden=false;const open=await fetch('/api/admin',{cache:'no-store'}).then(r=>r.json()).catch(()=>({configured:true}));$('first').hidden=$('code-row').hidden=Boolean(open.configured);$('pin').focus();}
async function show(){$('login').hidden=true;$('panel').hidden=$('out').hidden=false;const part=(job,id)=>job.catch(e=>{if(e.status===401)return login();$(id).textContent=e.message;});await Promise.all([
part(api('/config').then(d=>{$('config').replaceChildren(...d.items.map(i=>row(i.label,i.active?'attivo':'non attivo',i.active?'on':'off')));table($('jobs'),['Lavoro','Stato','Avvio','Fine','Durata','Esaminati','Aggiornati','Ultima riuscita','Ultimo errore'],d.jobs.map(j=>[j.label,{text:JOB[j.state]||j.state,bad:['errore','interrotto','in-ritardo'].includes(j.state)},when(j.started),j.completed&&j.state!=='in-corso'&&j.state!=='interrotto'?when(j.completed):'',j.ms==null?'':j.ms+' ms',String(j.seen??''),String(j.moved??''),when(j.lastOk),j.error?when(j.errorAt)+': '+j.error:'']),'Ancora nessuna operazione.');}),'config'),
part(api('/stats?days=30').then(d=>{$('stats').replaceChildren(row('Account registrati',d.accounts.total),row('Nuovi negli ultimi 30 giorni',d.accounts.newInPeriod),row('Carriere salvate online',d.careers.online),row('Carriere concluse',d.careers.ended),...(d.activity.current?[row('Attivi oggi',d.activity.current.dau),row('Attivi nella settimana',d.activity.current.wau),row('Attivi nel mese',d.activity.current.mau)]:[]));$('stats-note').textContent=t(d.activity.note);}),'stats'),
part(api('/reports').then(d=>table($('reports'),['Quando','Da','Contro','Volte','Motivo','Messaggio'],d.reports.map(r=>[when(r.at),r.from||'account eliminato',r.about||'account eliminato',String(r.times),t(r.reason)+(r.note?': '+r.note:''),r.message?r.message.text:'']),'Nessuna segnalazione.')),'reports'),
part(api('/audit').then(d=>table($('audit'),['Quando','Operazione','Esito','Dettaglio','Connessione'],d.entries.map(e=>[when(e.at),e.action,{text:e.ok?'riuscita':'rifiutata',bad:!e.ok},e.detail,e.from]),'Ancora nessuna operazione.')),'audit')]);}
$('enter').addEventListener('submit',async e=>{e.preventDefault();$('login-error').textContent='';try{await api('/session','POST',{pin:$('pin').value,setupCode:$('code').value});$('enter').reset();await show();}catch(x){$('login-error').textContent=x.message;}});
$('change').addEventListener('submit',async e=>{e.preventDefault();$('change-error').textContent='';try{await api('/credential','POST',{currentPin:$('old').value,newPin:$('new').value});$('change').reset();$('change-error').textContent=t('PIN cambiato.');await show();}catch(x){$('change-error').textContent=x.message;}});
$('out').addEventListener('click',async()=>{await api('/session','DELETE').catch(()=>null);await login();});
api('/session').then(show,login);
</script></body></html>`;
