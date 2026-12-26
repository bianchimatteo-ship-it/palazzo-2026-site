// Le cinque lingue (it, en, fr, es, ru) senza mai chiamare DeepL: il Worker accetta solo queste lingue di arrivo, chiama DeepL con il codice giusto (EN-GB, FR, ES, RU), tiene una cache per lingua e versione del
// glossario (l’inglese conserva le chiavi storiche), il dispositivo ha una cache per lingua, il gioco passa da una lingua all’altra restando in italiano quando la traduzione non c’è, e non parte nessun nome o dato.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startLocalWorker } from './lib/local-worker.mjs';
import { GLOSSARY_VERSION, TARGETS, targetOf } from '../worker-translate.js';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const realFetch = globalThis.fetch;
const calls = [];
globalThis.fetch = async (url, options) => {
  if (!/^https:\/\/api(-free)?\.deepl\.com\//.test(String(url))) return realFetch(url, options);
  const body = JSON.parse(options.body);
  calls.push({ url: String(url), body, raw: options.body });
  return new Response(JSON.stringify({ translations: body.text.map(payload => ({ text: `[${body.target_lang}] ${payload}`, detected_source_language: 'IT' })) }), { status: 200, headers: { 'content-type': 'application/json' } });
};
const local = await startLocalWorker({ port: 8798 });
const env = local.env;
Object.assign(env, { TRANSLATE_PROVIDER: 'deepl', TRANSLATE_API_KEY: 'chiave-di-prova-segreta' });
let ip = 40;
const ask = (texts, target) => local.worker.fetch(new Request(`${local.origin}/api/translate`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `203.0.113.${++ip}` }, body: JSON.stringify(target === undefined ? { texts } : { texts, target }) }), env);
try {
  // the languages the Worker knows, and the code of each for DeepL
  assert.deepEqual(Object.keys(TARGETS), ['en', 'fr', 'es', 'ru']); assert.deepEqual(Object.values(TARGETS), ['EN-GB', 'FR', 'ES', 'RU']);
  assert.equal(targetOf(undefined), 'en', 'Senza lingua: inglese (compatibilità).'); assert.equal(targetOf('fr'), 'fr'); assert.equal(targetOf('de'), null); assert.equal(targetOf('it'), null, 'L’italiano è la lingua di partenza, non di arrivo.'); assert.equal(targetOf('__proto__'), null);
  const bad = await ask(['Il governo è caduto'], 'de'); assert.equal(bad.status, 400); assert.equal(calls.length, 0, 'Lingua non supportata: nessuna chiamata.');
  const status = await (await local.worker.fetch(new Request(`${local.origin}/api/translate/status`), env)).json();
  assert.deepEqual(status.targets, ['en', 'fr', 'es', 'ru']); assert.equal(status.glossary, GLOSSARY_VERSION);
  assert.deepEqual(status.limits, { day: 10000, month: 100000, request: 2000, texts: 20, rate: 20 }, 'Limiti invariati.');

  // one call per language, the right code, the same anonymous payload, and caches that do not mix
  const text = 'La riforma è stata approvata';
  const seen = {};
  for (const target of [undefined, 'fr', 'es', 'ru']) {
    const before = calls.length;
    const response = await ask([text], target); const data = await response.json();
    assert.equal(response.status, 200); assert.equal(calls.length, before + 1, `${target ?? 'en'}: una chiamata a DeepL.`);
    const call = calls.at(-1); seen[target ?? 'en'] = call.body.target_lang;
    assert.equal(call.body.source_lang, 'IT'); assert.ok(!/chiave-di-prova/.test(call.raw), 'La chiave non è nel corpo.');
    assert.ok(data.translations[text].startsWith(`[${TARGETS[target ?? 'en']}]`), `${target ?? 'en'}: la risposta è nella sua lingua.`);
    assert.equal(data.target, target ?? 'en');
    const again = await ask([text], target); assert.equal(calls.length, before + 1, `${target ?? 'en'}: la seconda richiesta viene dalla cache, senza chiamate né spesa.`); assert.equal((await again.json()).translations[text], data.translations[text]);
  }
  assert.deepEqual(seen, { en: 'EN-GB', fr: 'FR', es: 'ES', ru: 'RU' });
  const keys = [...local.kvData.keys()].filter(key => key.startsWith('tr:'));
  assert.equal(keys.length, 4, 'Una voce di cache per lingua: le lingue non si sovrascrivono.');
  const used = local.sqlite.prepare("SELECT day_used FROM translate_budget WHERE id = 'global'").get().day_used;
  assert.ok(used > 0 && used < 400, `Si contano i caratteri davvero spediti (${used}), una volta per lingua.`);

  // nothing of a career leaves: a template with a name or a number is refused, exactly as for English
  const before = calls.length;
  const leaked = await (await ask(['Giorgia Meloni ha ottenuto 4821 voti a Siena'], 'fr')).json();
  assert.equal(calls.length, before, 'Un testo con nomi e numeri non parte.'); assert.equal(leaked.translations['Giorgia Meloni ha ottenuto 4821 voti a Siena'], null);
} finally { globalThis.fetch = realFetch; await local.close?.(); }

// the device: one cache per language (English keeps the historic key), and the request carries the target only when it is not English
{
  const { createAutoTranslator } = await import(`../src/core/i18n-auto.js?v=${build}`);
  const bodies = []; const store = new Map();
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) };
  const fetchImpl = async (url, options) => { bodies.push(JSON.parse(options.body)); const texts = JSON.parse(options.body).texts; return new Response(JSON.stringify({ ok: true, configured: true, translations: Object.fromEntries(texts.map(template => [template, `~${template}`])) }), { status: 200, headers: { 'content-type': 'application/json' } }); };
  for (const target of ['en', 'fr', 'es', 'ru']) {
    const auto = createAutoTranslator({ target, fetchImpl, storage });
    auto.request('Il governo è caduto'); await auto.flush();
    assert.equal(auto.lookup('Il governo è caduto'), '~Il governo è caduto', `${target}: tradotto e ricordato.`);
  }
  assert.deepEqual(bodies.map(body => body.target), [undefined, 'fr', 'es', 'ru'], 'Il corpo porta la lingua solo se non è l’inglese.');
  assert.deepEqual([...store.keys()].sort(), ['politicando.i18n.auto.v2', 'politicando.i18n.auto.v2.es', 'politicando.i18n.auto.v2.fr', 'politicando.i18n.auto.v2.ru'], 'Una cache per lingua sul dispositivo.');
  const second = createAutoTranslator({ target: 'fr', fetchImpl, storage }); assert.equal(second.lookup('Il governo è caduto'), '~Il governo è caduto', 'Il francese sopravvive al riavvio, senza rete.');
}

// the game: the five languages exist, Italian stays when nothing is translated, a known template is shown, and every language goes back to Italian
{
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const i18n = await import(`../src/core/i18n.js?v=${build}`);
  assert.deepEqual(i18n.LANGUAGES.map(item => item[0]), ['it', 'en', 'fr', 'es', 'ru']); assert.deepEqual(i18n.LANGUAGES.map(item => item[2]), ['it-IT', 'en-GB', 'fr-FR', 'es-ES', 'ru-RU']);
  const { SETTINGS_SCHEMA } = await import(`../src/core/settings.js?v=${build}`);
  assert.deepEqual(SETTINGS_SCHEMA.language.options.map(item => item[0]), ['it', 'en', 'fr', 'es', 'ru'], 'Le impostazioni offrono le cinque lingue.');
  const stub = lang => ({ lookup: text => text === 'Il governo è caduto' ? `${lang}: governo` : undefined, request() { stub.asked = (stub.asked ?? 0) + 1; }, status: () => ({ configured: true, reason: null, needs: [] }) });
  for (const lang of ['en', 'fr', 'es', 'ru']) i18n.setAutoTranslator(stub(lang), lang);
  // every language is real: its own phrase book first, then the translator of that language, Italian when neither knows
  const seen = { en: 'New game', fr: 'Nouvelle partie', es: 'Nueva partida', ru: 'Новая игра' }, dates = { fr: '1er avril 2027', es: '1 de abril de 2027', ru: '1 апреля 2027' };
  for (const lang of ['fr', 'es', 'ru']) {
    await i18n.setLanguage(lang); assert.equal(i18n.getLanguage(), lang); stub.asked = 0;
    assert.equal(i18n.translateText('Nuova partita'), seen[lang], `${lang}: dal dizionario.`); assert.equal(stub.asked, 0, 'Ciò che è nel dizionario non si chiede.');
    assert.equal(i18n.translateText('1 aprile 2027'), dates[lang], `${lang}: la data nella sua forma.`);
    assert.equal(i18n.translateText('Il governo è caduto'), `${lang}: governo`, `${lang}: dalla cache del traduttore.`);
    assert.equal(i18n.translateText('La valle resta senza strada per tre mesi.'), 'La valle resta senza strada per tre mesi.', 'Senza risposta resta l’italiano, intero.'); assert.equal(stub.asked, 1, 'E si chiede una volta.');
    i18n.translateText('La valle resta senza strada per tre mesi. Nuova partita'); assert.ok(i18n.translateText('La valle resta senza strada per tre mesi. Nuova partita').endsWith(seen[lang]), 'Frase per frase: mai mezza frase in una lingua e mezza in un’altra.');
    i18n.keepNames('prova', ['Lista Civica Padana']); assert.match(i18n.translateText('Lista Civica Padana'), /^Lista Civica Padana$/, 'Un nome scritto dal giocatore non si traduce.'); i18n.keepNames('prova', []);
  }
  assert.equal(await i18n.setLanguage('fr').then(() => i18n.translateText('Popolarità: 1.250.000')).then(text => /1\u202f250\u202f000/.test(text)), true, 'I numeri seguono la lingua.');
  // what the screen says when something stays Italian: only with a reason, in the language in use, never while it is simply being translated
  const { gapNotice } = await import(`../src/ui/lang-notice.js?v=${build}`);
  assert.equal(gapNotice('fr', 0, 'offline'), null); assert.equal(gapNotice('fr', 3, null), null); assert.equal(gapNotice('it', 3, 'offline'), null);
  for (const lang of ['en', 'fr', 'es', 'ru']) for (const code of ['offline', 'quota', 'service']) assert.ok(gapNotice(lang, 2, code).text.length > 40, `${lang}/${code}`);
  await i18n.setLanguage('en'); assert.equal(i18n.getLanguage(), 'en');
  await i18n.setLanguage('it'); assert.equal(i18n.translateText('Il governo è caduto'), 'Il governo è caduto', 'Tornando all’italiano il testo è quello originale.');
  await i18n.setLanguage('xx'); assert.equal(i18n.getLanguage(), 'it', 'Una lingua sconosciuta non si imposta.');
}
console.log('Cinque lingue: Worker con lingue di arrivo en/fr/es/ru (codici DeepL, cache per lingua e glossario, limiti invariati, nessun dato personale), cache per lingua sul dispositivo e dizionario per lingua con date e numeri locali, avviso quando un testo resta in italiano.');
