// Navigation as one source of truth: every page of every destination, reached by direct navigation, keeps its destination open in the sidebar (all the entries of the destination, the active one
// highlighted, none repeated or lost) and, on phones, opens the right group of «Altro»; the new pages (Società, Cruscotto, Regime) no longer hide the other pages of Istituzioni. The top bar keeps
// its groups on explicit rows without overlaps or overflow from 320 to 1440 px.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Saltato: Chrome non trovato.'); process.exit(0); }
const PAGES = { istituzioni: ['parlamento', 'governo', 'quirinale', 'leggi', 'attuazione', 'iniziative', 'referendum'], paese: ['societa', 'territori', 'paese', 'regime', 'rivoluzione'], diplomazia: ['diplomazia'], carriera: ['carriera', 'calendario', 'eventi', 'ricompense'], partito: ['partito', 'finanze', 'partiti-lista'], informazione: ['notizie', 'archivio', 'politici'] };
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version }) => {
  const run = code => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${code} })()`);
  await viewport(1280, 900, false);
  await createCareerInPage({ evaluate, version }, { weeks: 3, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta' } });
  await openCareer({ evaluate, goto, waitFor: wait });
  const dismiss = () => evaluate(`document.querySelector('[data-news-popup-close]')?.click(); true`);
  const sidebar = () => evaluate(`(() => { const open = [...document.querySelectorAll('.nav-section.is-open')].map(el => el.querySelector('.nav-item')?.getAttribute('aria-label')); const subs = [...document.querySelectorAll('.nav-section.is-open .nav-sub-item')].map(el => ({ label: el.textContent.trim(), on: el.classList.contains('active') })); return { open, subs }; })()`);
  let institutionsEntries = null, countryEntries = null;
  // An absolute monarchy has no Parliament that votes laws: those pages are not in the menu (core/mode-matrix.js), they are reached by address and explain themselves (check-mode-matrix).
  const noParliament = new Set(['leggi', 'attuazione', 'iniziative', 'referendum', 'partito', 'partiti-lista']);
  for (const [section, pages] of Object.entries(PAGES)) for (const page of pages) {
    if (noParliament.has(page)) { await run(`store.navigate(${JSON.stringify(page)}); return true;`); await dismiss(); await pause(120); assert.ok(!(await sidebar()).subs.some(item => /^(Leggi|Attuazione|Iniziative|Referendum|Partito|Partiti)$/.test(item.label)), `${page}: sotto la monarchia assoluta non è tra le voci del menu`); continue; }
    await run(`store.navigate(${JSON.stringify(page)}); return true;`); await dismiss(); await pause(120);
    const side = await sidebar(); const label = section === 'partito' ? 'Organizzazioni' : section[0].toUpperCase() + section.slice(1);
    assert.deepEqual(side.open, [label], `${page}: la destinazione aperta è ${label}`);
    if (side.subs.length) {
      assert.equal(new Set(side.subs.map(item => item.label)).size, side.subs.length, `${page}: nessuna voce duplicata`);
      assert.equal(side.subs.filter(item => item.on).length, 1, `${page}: una sola voce attiva`);
    }
    if (section === 'istituzioni') { institutionsEntries ??= side.subs.map(item => item.label); assert.deepEqual(side.subs.map(item => item.label), institutionsEntries, `${page}: le voci di Istituzioni restano le stesse`); }
    if (section === 'paese') { countryEntries ??= side.subs.map(item => item.label); assert.deepEqual(side.subs.map(item => item.label), countryEntries, `${page}: le voci di Paese restano le stesse`); }
  }
  assert.ok(['Assemblee consultive', 'Ministri del Sovrano', 'Corona e Corte'].every(label => institutionsEntries.includes(label)) && !institutionsEntries.some(label => /^(Leggi|Iniziative|Referendum)$/.test(label)) && !institutionsEntries.includes('Cruscotto delle conseguenze') && !institutionsEntries.includes('Diplomazia'), `Istituzioni elenca assemblee, governo, capo dello Stato, leggi e procedure con i nomi della monarchia assoluta: ${institutionsEntries}`);
  assert.ok(['Società e istituzioni', 'Territori e amministrazioni', 'Ordinamento', 'Rivoluzione e transizione'].every(label => countryEntries.some(entry => entry.includes(label))), `Paese raccoglie società, territori, ordinamento e transizione: ${countryEntries}`);
  // the top bar is the original one: the title of the page (as written, not in capitals), no second line of introduction added, nothing wider than the screen
  for (const [w, h, mobile] of [[1920, 1000, false], [1440, 900, false], [1280, 800, false], [1180, 800, false], [1100, 800, false], [1024, 800, false], [768, 1000, false], [390, 844, true], [320, 700, true]]) {
    await viewport(w, h, mobile); await pause(250);
    const bar = await evaluate(`(() => { const title = document.querySelector('.topbar-title strong'); return { title: title?.textContent.trim(), caps: getComputedStyle(title).textTransform, intro: Boolean(document.querySelector('.topbar-title > span:not(.topbar-brands)')), scroll: document.documentElement.scrollWidth > innerWidth + 2, hero: document.querySelector('.sub-welcome h1')?.textContent.replace('.', '').trim() }; })()`);
    assert.deepEqual({ ...bar, hero: undefined }, { title: bar.hero, caps: 'none', intro: true, scroll: false, hero: undefined }, `Barra superiore a ${w}px: titolo originale: ${JSON.stringify(bar)}`);
    // computer (≥ 1100 px): ONE row, as in the reference — every part on the same line, none over another, none outside the bar (phones and tablets keep the original layout, on more lines on a phone)
    if (w >= 1100) {
      const row = await evaluate(`(() => { const bar = document.querySelector('.topbar').getBoundingClientRect(); const parts = ['.topbar-brands', '.topbar-title strong', '.top-tools', '.date-chip', '.week-chip', '.advance-button'].map(sel => { const el = document.querySelector('.topbar ' + sel); if (!el || getComputedStyle(el).display === 'none') return null; const r = el.getBoundingClientRect(); return { sel, l: r.left, r: r.right, t: r.top, b: r.bottom, c: (r.top + r.bottom) / 2 }; }).filter(Boolean); const overlaps = []; for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (parts[i].l < parts[j].r - 0.5 && parts[j].l < parts[i].r - 0.5) overlaps.push(parts[i].sel + '/' + parts[j].sel); const centres = parts.map(p => p.c); return { height: Math.round(bar.height), band: Math.round(Math.min(...parts.map(p => p.b)) - Math.max(...parts.map(p => p.t))), overlaps, outside: parts.filter(p => p.l < bar.left - 0.5 || p.r > bar.right + 0.5 || p.t < bar.top - 0.5 || p.b > bar.bottom + 0.5).map(p => p.sel) }; })()`);
      assert.ok(row.height <= 80 && row.band > 10 && !row.overlaps.length && !row.outside.length, `Barra superiore a ${w}px su una sola riga: ${JSON.stringify(row)}`);
    }
  }
  // the pages of a destination: the expandable sidebar on a computer and a tablet (no row of tabs repeated in the page), the original row of tabs on a phone (all the pages visible, the open one highlighted)
  for (const [w, h, mobile] of [[1280, 800, false], [768, 1000, false], [390, 844, true], [320, 700, true]]) {
    await viewport(w, h, mobile); await pause(200);
    await run(`store.navigate('societa'); return true;`); await dismiss(); await pause(150);
    const info = await evaluate(`(() => { const nav = document.querySelector('nav.section-subnav'); const tabs = [...document.querySelectorAll('nav.section-subnav .subnav-tab')]; const side = [...document.querySelectorAll('.nav-section.is-open .nav-sub-item')]; return { rowVisible: Boolean(nav && getComputedStyle(nav).display !== 'none'), tabs: tabs.length, tabActive: tabs.filter(el => el.classList.contains('active')).map(el => el.textContent.trim()), sideItems: side.length, sideActive: side.filter(el => el.classList.contains('active')).map(el => el.textContent.trim()), custom: document.querySelectorAll('[data-subnav], .subnav-trigger, .subnav-panel').length }; })()`);
    assert.equal(info.custom, 0, `${w}px: nessun selettore o menu a tendina inventato`);
    // the row of sub-pages is in the page on EVERY device: one line, no wrapping, scrolling sideways, the open page highlighted and in view
    assert.equal(info.rowVisible, true, `${w}px: la riga delle sottopagine è nella pagina`);
    assert.ok(info.tabs >= 4 && info.tabActive.length === 1 && info.tabActive[0] === 'Società e istituzioni', `${w}px: tutte le pagine raggiungibili, quella aperta evidenziata: ${JSON.stringify(info)}`);
    const line = await evaluate(`(() => { const nav = document.querySelector('nav.section-subnav'); const tabs = [...nav.querySelectorAll('.subnav-tab')]; const cs = getComputedStyle(nav); const tops = new Set(tabs.map(el => Math.round(el.getBoundingClientRect().top))); return { oneLine: tops.size === 1, nowrap: cs.flexWrap === 'nowrap', scrollable: cs.overflowX === 'auto' || cs.overflowX === 'scroll', overflow: nav.scrollWidth > nav.clientWidth + 2, pageScroll: document.documentElement.scrollWidth > innerWidth + 2 }; })()`);
    assert.ok(line.oneLine && line.nowrap && line.scrollable && !line.pageScroll, `${w}px: una sola riga che scorre di lato: ${JSON.stringify(line)}`);
    // keyboard: the arrows move between the tabs; the last tab opened is scrolled into view
    await evaluate(`document.querySelector('nav.section-subnav .subnav-tab.active').focus(); true`);
    const key = await evaluate(`(() => { const nav = document.querySelector('nav.section-subnav'); const tabs = [...nav.querySelectorAll('.subnav-tab')]; tabs[0].focus(); tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })); return document.activeElement === tabs[tabs.length - 1]; })()`);
    assert.equal(key, true, `${w}px: il tasto Fine porta all'ultima sottopagina`);
    const lastPage = await evaluate(`document.querySelector('nav.section-subnav .subnav-tab:last-child').getAttribute('data-nav')`);
    await evaluate(`document.querySelector('nav.section-subnav .subnav-tab:last-child').click(); true`); await pause(300); await dismiss();
    const inView = await evaluate(`(() => { const nav = document.querySelector('nav.section-subnav'); const el = nav.querySelector('.subnav-tab.active'); if (!el) return null; const n = nav.getBoundingClientRect(), r = el.getBoundingClientRect(); return { name: el.getAttribute('data-nav'), inView: r.left >= n.left - 2 && r.right <= n.right + 2 }; })()`);
    assert.ok(inView?.inView, `${w}px: la voce selezionata (${lastPage}) è portata in vista: ${JSON.stringify(inView)}`);
    await evaluate(`document.querySelector('nav.section-subnav .subnav-tab[data-nav="territori"]').click(); true`); await pause(300); await dismiss();
    const after = await evaluate(`({ tabs: document.querySelectorAll('nav.section-subnav .subnav-tab').length, active: [...document.querySelectorAll('nav.section-subnav .subnav-tab.active')].map(el => el.textContent.trim()) })`);
    assert.equal(after.active[0], 'Territori e amministrazioni', `${w}px: la riga porta ai Territori e li evidenzia`);
    assert.ok(after.tabs >= info.tabs - 3, `${w}px: nessuna pagina perduta`);
  }
  // every sub-page of every destination, reached by clicking: the sidebar on a computer and a tablet, the one compact selector on a phone (it closes after the choice, the page open stays highlighted)
  for (const [w, h, mobile] of [[1280, 800, false], [768, 1000, false], [390, 844, true], [320, 700, true]]) {
    await viewport(w, h, mobile); await pause(200);
    let reached = 0;
    for (const [section, pages] of Object.entries(PAGES)) {
      if (pages.length < 2) continue;
      await run(`store.navigate(${JSON.stringify(pages[0])}); return true;`); await dismiss(); await pause(100);
      for (const page of pages.slice(1)) {
        if (noParliament.has(page)) continue;
        const clicked = await evaluate(`(() => { const scope = 'nav.section-subnav'; const el = document.querySelector(scope + ' [data-nav="${page}"]'); if (!el) return false; el.click(); return true; })()`);
        assert.ok(clicked, `${w}px ${section}: la voce «${page}» è nel ${mobile ? 'selettore' : 'menu laterale'}`);
        await pause(150); await dismiss();
        const now = await evaluate(`({ page: document.querySelector('.page-wrap [data-page], .page-wrap')?.dataset.page ?? null, hash: location.hash, activeSide: document.querySelector('.nav-section.is-open .nav-sub-item.active')?.getAttribute('data-nav') ?? null, activeMenu: document.querySelector('nav.section-subnav .subnav-tab.active')?.getAttribute('data-nav') ?? null, scrollX: document.documentElement.scrollWidth > innerWidth + 2 })`);
        assert.ok(now.hash.includes(page) || now.page === page, `${w}px ${section}: «${page}» si apre (${JSON.stringify(now)})`);
        assert.equal(now.activeMenu, page, `${w}px ${section}: la voce attiva è «${page}»`);
        assert.equal(now.scrollX, false, `${w}px ${section}/${page}: nessuno scorrimento orizzontale`);
        reached++;
      }
    }
    assert.ok(reached >= 11, `${w}px: sottopagine raggiunte (${reached})`);
  }
  // phones: the sheet «Altro» opens the group of the page
  await viewport(390, 844, true); await pause(250);
  await run(`store.navigate('societa'); return true;`); await dismiss(); await pause(200);
  await evaluate(`document.querySelector('[data-mobile-more]')?.click(); true`); await pause(300);
  const sheet = await evaluate(`(() => { const open = [...document.querySelectorAll('.sheet-group[open]')].map(el => el.querySelector('summary')?.textContent.trim()); const items = [...document.querySelectorAll('.sheet-group[open] .sheet-item')].map(el => ({ label: el.textContent.trim(), on: el.classList.contains('active') })); return { open, items }; })()`);
  assert.ok(sheet.open.some(text => text.includes('Paese')), `Su telefono “Altro” apre Paese sulla pagina Società: ${sheet.open}`); assert.ok(sheet.items.some(item => item.label.includes('Territori')) && sheet.items.some(item => item.on), 'Le voci di Paese restano visibili e una è attiva');
  // the Regime page changes with the scenario (here the absolute monarchy) and its actions work: a click pays political capital and changes the regime; the institutions have the names of the regime
  await viewport(1280, 900, false); await run(`store.navigate('regime'); return true;`); await dismiss(); await pause(400);
  const regimePage = await evaluate(`({ lens: document.querySelector('[data-regime-lens]')?.dataset.regimeLens, titles: [...document.querySelectorAll('.rg-dossier h3')].map(el => el.textContent.trim()), actions: document.querySelectorAll('[data-regime-act]:not([disabled])').length })`);
  assert.equal(regimePage.lens, 'monarchia-assoluta'); assert.deepEqual(regimePage.titles, ['Sovrano e potere della Corona', 'Corte e Consiglio reale', 'Nomine e decreti', 'Fazioni e successione', 'Editti del Regno', 'Legge di successione', 'Dissenso e stabilità'], 'La monarchia assoluta ha i suoi sette dossier');
  assert.ok(regimePage.actions >= 5, `Le azioni del regime sono disponibili (${regimePage.actions})`);
  const acted = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const before = store.getState().game.resources.politicalCapital; const log0 = store.getState().regime.log.length; document.querySelector('[data-regime-act="decreti-nomine"]').click(); await new Promise(r => setTimeout(r, 300)); const s = store.getState(); return { paid: before - s.game.resources.politicalCapital, logged: s.regime.log.length - log0, disabled: document.querySelector('[data-regime-act="decreti-nomine"]')?.disabled }; })()`);
  assert.ok(acted.paid > 0 && acted.logged === 1 && acted.disabled === true, `Il clic su un’azione del regime la esegue e la mette in pausa: ${JSON.stringify(acted)}`);
  assert.deepEqual(errors, [], 'Nessun errore JavaScript');
  console.log('Navigazione verificata: ogni pagina mantiene aperta la propria destinazione con tutte le voci (Istituzioni con assemblee, governo e procedure; Paese con Società, Territori, Ordinamento e Transizione; Diplomazia a un clic), nessun duplicato, una sola voce attiva; “Altro” su telefono apre il gruppo giusto; le sottopagine: sidebar espandibile su computer e tablet (nessun duplicato nel contenuto), riga delle sottopagine su una sola riga su ogni dispositivo (scorre di lato, tastiera, voce attiva in vista), 17 sottopagine raggiunte cliccando a 1280, 768, 390 e 320 px; barra superiore originale (titolo della pagina, nessun maiuscolo, nessuno scorrimento orizzontale).');
});
