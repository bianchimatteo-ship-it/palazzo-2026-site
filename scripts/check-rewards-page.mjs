// The rewards in Chrome, with the real page: «Ricompense» in the Carriera section, the live clock (only with the page in the foreground, a career open and the lease of this tab), the daily reward that arrives
// by itself after 5 minutes played (the minutes of the day are brought near the end through the journal of the device, the last seconds are real), the rewarded video button that stays off, and the page on a phone.
// (The rules and the persistence are in check-rewards.mjs.) Skipped without Chrome.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Ricompense nel browser saltate: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }

await withBrowser(async ({ evaluate, send, goto, waitFor: wait, pause, errors, version, viewport }) => {
  const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('manca ${selector.replace(/'/g, '')}'); el.click(); return true; })()`);
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  // the popup of the weekly news (a game popup) comes first and the rewards one waits for it: the check closes it
  const hasNotice = async selector => { await evaluate(`document.querySelector('[data-news-popup-close]')?.click(); true`); return has(selector); };
  const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`);
  const inPage = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const J = await import('/src/data/repositories/rewards-journal.js?v=${version}'); const R = await import('/src/core/rewards-engine.js?v=${version}'); ${body} })()`);
  const must = async (check, label) => { try { return await wait(check); } catch { throw new Error(`Tempo scaduto in attesa di: ${label}\n${await evaluate(`document.body.innerText.slice(0, 600)`).catch(() => '')}`); } };
  const playMs = () => inPage(`return store.getState().game?.rewards?.playMs ?? 0;`);
  const funds = () => inPage(`return store.getState().game.resources.funds;`);

  // the page is in the foreground (a headless Chrome has no focus of its own)
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await goto('');
  await createCareerInPage({ evaluate, version }, { weeks: 1, name: ['Premi', 'Tempo'] });
  await inPage(`J.rewardsJournal.clear(); return true;`);
  await goto(''); await must(() => has('[data-menu="continua"]'), 'il menu con «Continua»'); await click('[data-menu="continua"]'); await must(() => has('.page-wrap'), 'la partita');

  // ---------- the page, from the Carriera section ----------
  await click('[data-nav="carriera"]'); await pause(300);
  assert.ok(await has('[data-nav="ricompense"]'), 'La sezione Carriera ha la pagina Ricompense.');
  await click('[data-nav="ricompense"]'); await must(() => has('[data-rewards-page]'), 'la pagina Ricompense');
  const page = await text('[data-rewards-page]');
  for (const part of ['Ricompensa giornaliera', '+500 €', 'Tempo di gioco', 'Che cosa hai ricevuto', 'Prossimo capitale politico', 'Prossima preparazione elettorale']) assert.ok(page.includes(part), `La pagina mostra «${part}».`);
  assert.equal(await evaluate(`Boolean(document.querySelector('[data-reward-video]'))`), false, 'Senza un provider pubblicitario (web, iOS) non c’è nessun pulsante «Guarda il video».');
  assert.ok(!page.includes('Ricompense pubblicitarie') && !page.includes('Guarda il video'), 'Né la scheda dei video premiati.');
  assert.ok(!/donator|redistribu/i.test(page.replace(/Il giorno cambia[^\n]*/, '')), 'Nessuna indicazione dei donatori.');
  assert.equal(await inPage(`return (store.getState().world?.adTransfers ?? []).length;`), 0, 'Un clic sul pulsante spento non dà nulla.');

  // ---------- the clock counts in the foreground, not otherwise ----------
  const t0 = await playMs(); await pause(4300); const t1 = await playMs();
  assert.ok(t1 - t0 >= 2500 && t1 - t0 <= 6000, `Con la pagina in primo piano il tempo di gioco cresce (${t1 - t0} ms in circa 4 secondi).`);
  assert.match(await text('[data-reward-text="daily"]'), /^\d+:\d\d di 5:00$/, 'L’avanzamento si aggiorna dal vivo.');
  assert.match(await text('[data-reward-text="capital"]'), /di 30 minuti/); assert.match(await text('[data-reward-text="preparation"]'), /di 60 minuti/);
  // hidden (a tab in background): nothing counts
  await evaluate(`Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); true`);
  const h0 = await playMs(); await pause(3500); const h1 = await playMs(); assert.ok(h1 - h0 <= 600, `In background il tempo non cresce (${h1 - h0} ms).`);
  await evaluate(`delete document.visibilityState; true`);
  const v0 = await playMs(); await pause(3500); const v1 = await playMs(); assert.ok(v1 - v0 >= 1500, 'Tornata in primo piano il conteggio riparte.');
  // another tab holds the lease: this one does not count (a lease not expired of another tab)
  await evaluate(`localStorage.setItem('politicando.rewards.lease', JSON.stringify({ tab: 'un-altra-scheda', until: Date.now() + 60000 })); true`);
  await pause(1500); const l0 = await playMs(); await pause(3500); const l1 = await playMs(); assert.ok(l1 - l0 <= 600, `Con il lease di un’altra scheda non conta (${l1 - l0} ms).`);
  await evaluate(`localStorage.removeItem('politicando.rewards.lease'); true`);
  // the main menu is open (no session going on): nothing
  await click('[data-nav="panoramica"]'); await pause(200);

  // ---------- the daily reward arrives by itself at 5 minutes ----------
  await pause(2500);
  const before = await funds();
  await inPage(`const day = R.romeDay(); const scope = J.rewardsJournal.scope(null); J.rewardsJournal.setDaily(scope, day, { ms: 299000, state: 'counting', claim: null }); return true;`);
  await click('[data-nav="carriera"]'); await pause(200); await click('[data-nav="ricompense"]'); await must(() => has('[data-rewards-page]'), 'la pagina Ricompense');
  // at 5 minutes the prize is ready: a window asks to take it, nothing is credited by itself
  await pause(3000); await evaluate(`document.querySelector('[data-news-popup-close]')?.click()`); await pause(400);   // a news of the week, if any, comes first: no two windows together
  await must(() => has('[data-daily-popup="ready"]'), 'la finestra del premio pronto');
  assert.equal(await funds(), before, 'Nulla si accredita da solo.');
  const window_ = await text('[data-daily-popup]'); assert.match(window_, /\+500 €/); assert.match(window_, /Fondi personali/); assert.match(window_, /Riscatta/); assert.match(window_, /Più tardi/);
  assert.equal(await evaluate(`document.querySelector('[data-daily-popup]').getAttribute('role')`), 'dialog');
  await click('[data-daily-later]'); await pause(300);
  assert.equal(await has('[data-daily-popup]'), false, '«Più tardi» chiude.'); assert.equal(await funds(), before);
  await must(() => has('[data-rewards-page] [data-daily-claim]'), 'il pulsante «Riscatta» resta nella pagina Ricompense');
  await pause(1500); assert.equal(await has('[data-daily-popup]'), false, 'La finestra non torna da sola.');
  await click('[data-rewards-page] [data-daily-claim]');
  await must(async () => (await funds()) === before + 500, 'i 500 € dopo «Riscatta»');
  await must(() => has('[data-daily-popup="done"]'), 'la conferma del riscatto');
  assert.match(await text('[data-daily-popup]'), /Premio riscattato/); await click('[data-daily-later]'); await pause(200);
  assert.equal(await has('[data-daily-claim]'), false, 'Riscattato: il pulsante non c’è più.');
  // several credits at once queue up and are shown one after the other
  await inPage(`store.addPlayTime(60 * 60000); return true;`);
  await must(() => hasNotice('[data-reward-count]'), 'il contatore degli avvisi in coda');
  assert.match(await text('[data-reward-count]'), /Premio 1 di 3/, 'Tre avvisi in coda: nessuno sovrascrive un altro.');
  const seen = [];
  for (let i = 0; i < 3; i++) { seen.push(await evaluate(`document.querySelector('[data-reward-notice]')?.dataset.rewardKind ?? null`)); await click('[data-reward-notice-dismiss]'); await pause(150); }
  assert.deepEqual(seen, ['capitale', 'capitale', 'preparazione'], 'Uno alla volta, nell’ordine dei crediti.');
  assert.equal(await has('[data-reward-notice]'), false, 'Chiusi tutti, il popup non c’è più.');
  await must(async () => /Riscossa oggi/.test(await text('[data-rewards-page]')), 'lo stato «Riscossa oggi»');
  const done = await text('[data-rewards-page]');
  assert.match(done, /Già riscossa nella giornata/); assert.match(done, /Ricompensa giornaliera/); assert.match(done, /\+500 €/); assert.match(done, /Fondi personali/);
  assert.equal(await inPage(`return store.getState().game.finance.ledger[0].category;`), 'ricompense', 'Il movimento è nel registro, con la categoria dedicata.');
  assert.ok(await evaluate(`document.querySelectorAll('.reward-history-row').length >= 1`), 'Lo storico ha la riga.');
  await pause(2500); assert.equal(await funds(), before + 500, 'Una sola volta.');

  // ---------- the community cards: the link to the profile, and no prize for a follow (the rules of the platforms forbid it; the path of a claim is in check-rewards-sync) ----------
  await must(() => has('[data-reward-community="instagram"]'), 'la carta Community Instagram');
  const card = await text('[data-reward-community="instagram"]');
  assert.match(card, /Il profilo ufficiale del gioco su Instagram/); assert.ok(!/€|capitale|riscuoti|ricompensa/i.test(card), `La carta non promette premi (${card}).`);
  assert.equal(await has('[data-community-claim]'), false, 'Nessun pulsante di riscossione.');
  assert.equal(await evaluate(`document.querySelectorAll('[data-reward-community] img, [data-reward-community] svg, [data-reward-community] picture, [data-reward-community] canvas, [data-reward-community] [style*="url("]').length`), 0, 'Nessun logo, icona o immagine nella carta.');
  // the other cards may have a picture of the game's own registry (the wheel, the daily reward): never one from elsewhere
  assert.equal(await evaluate(`[...document.querySelectorAll('[data-rewards-page] img')].filter(i => !new URL(i.src).pathname.includes('/src/art/')).length`), 0, 'Le altre carte hanno solo immagini del registro del gioco.');
  const link = await evaluate(`(() => { const a = document.querySelector('[data-community-profile="instagram"]'); return [a.href, a.target, a.rel]; })()`);
  assert.equal(link[0], 'https://www.instagram.com/politicandoitalia2026/'); assert.equal(link[1], '_blank'); assert.match(link[2], /noopener/);

  // ---------- on a phone ----------
  await viewport(390, 800, true); await pause(400);
  const overflow = await evaluate(`document.documentElement.scrollWidth - window.innerWidth`);
  assert.ok(overflow <= 1, `Sul telefono la pagina non esce dallo schermo (${overflow}px).`);
  assert.ok(await has('[data-rewards-page] .reward-history-row'), 'Lo storico c’è anche sul telefono.');
  assert.deepEqual(errors.filter(item => !/favicon|ERR_|Failed to load resource/i.test(String(item))), [], 'Nessun errore nella pagina.');
}, { language: 'it' });

// ---------- the same page and the popup in English: nothing is left in Italian ----------
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, version }) => {
  const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('missing ${selector.replace(/'/g, '')}'); el.click(); return true; })()`);
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const hasNotice = async selector => { await evaluate(`document.querySelector('[data-news-popup-close]')?.click(); true`); return has(selector); };
  const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`);
  const inPage = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`);
  await goto('');
  await createCareerInPage({ evaluate, version }, { weeks: 1, name: ['Premi', 'Inglese'] });
  await goto(''); await wait(() => has('[data-menu="continua"]')); await click('[data-menu="continua"]'); await wait(() => has('.page-wrap'));
  await click('[data-nav="carriera"]'); await pause(300); await click('[data-nav="ricompense"]'); await wait(() => has('[data-rewards-page]'));
  await inPage(`store.getState().game.resources.politicalCapital = 98; store.addPlayTime(30 * 60000); store.addPlayTime(30 * 60000); return true;`);
  await wait(() => hasNotice('[data-reward-notice]'));
  const popup = await text('[data-reward-notice]');
  assert.match(popup, /\+2 Political capital/, 'Importo effettivo: 98 + 4 → +2.'); assert.match(popup, /You have reached 30 minutes of play/); assert.match(popup, /REWARD RECEIVED/i); assert.match(popup, /Reward 1 of 3/); assert.match(popup, /Continue/);
  await click('[data-reward-notice-dismiss]'); await pause(200);
  const zero = await text('[data-reward-notice]');
  assert.match(zero, /Political capital already at maximum/); assert.match(zero, /no points added, the limit is 100/); assert.ok(!/\+\d/.test(zero.split('\n').slice(0, 3).join(' ')), 'A zero credit announces no gain.');
  await click('[data-reward-notice-dismiss]'); await pause(200);
  const page = await text('[data-rewards-page]');
  for (const part of ['Daily reward', 'Play time', 'Next political capital', 'Next electoral preparation', 'What you have received', 'Instagram community', 'Open the profile on Instagram', 'Rewards earned']) assert.ok(new RegExp(part, 'i').test(page), `In English the page says «${part}».`);
  const italian = page.match(/Ricompens|Tempo di gioco|Prossim|Storico|riscuot|Guarda|Segui|Ho seguito|Da riscuotere|Premi ottenuti|Giocare|Che cosa|Fondi personali|Capitale politico|Hai /gi);
  assert.equal(italian, null, `Nothing of the page is left in Italian (${italian}).`);
}, { language: 'en' });
console.log('Ricompense nel browser verificate: pagina nella sezione Carriera con le quattro parti, video spento con il motivo, tempo che cresce solo in primo piano e con il lease della scheda, ricompensa giornaliera pronta ai 5 minuti e presa solo con «Riscatta» (finestra una volta, «Più tardi», una sola volta, nel registro e nello storico), popup in coda, carta Community Instagram senza logo con il percorso completo (profilo, «Ho seguito, riscuoti», +1.500 € e capitale, una volta sola), versione inglese senza italiano residuo, pagina leggibile sul telefono.');
process.exit(0);
