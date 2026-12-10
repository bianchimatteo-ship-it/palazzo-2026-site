// Navigation as one source of truth: every page of every destination, reached by direct navigation, keeps its destination open in the sidebar (all the entries of the destination, the active one
// highlighted, none repeated or lost) and, on phones, opens the right group of «Altro»; the new pages (Società, Cruscotto, Regime) no longer hide the other pages of Istituzioni. The top bar keeps
// its groups on explicit rows without overlaps or overflow from 320 to 1440 px.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Saltato: Chrome non trovato.'); process.exit(0); }
const PAGES = { istituzioni: ['parlamento', 'governo', 'diplomazia', 'quirinale', 'leggi', 'iniziative', 'referendum', 'rivoluzione', 'societa', 'cruscotto', 'regime'], carriera: ['carriera', 'calendario', 'eventi', 'ricompense'], partito: ['partito', 'finanze', 'partiti-lista'], informazione: ['notizie', 'archivio', 'politici'], territori: ['territori', 'paese'] };
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, version }) => {
  const run = code => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${code} })()`);
  await viewport(1280, 900, false);
  await createCareerInPage({ evaluate, version }, { weeks: 3, draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta' } });
  await openCareer({ evaluate, goto, waitFor: wait });
  const dismiss = () => evaluate(`document.querySelector('[data-news-popup-close]')?.click(); true`);
  const sidebar = () => evaluate(`(() => { const open = [...document.querySelectorAll('.nav-section.is-open')].map(el => el.querySelector('.nav-item')?.getAttribute('aria-label')); const subs = [...document.querySelectorAll('.nav-section.is-open .nav-sub-item')].map(el => ({ label: el.textContent.trim(), on: el.classList.contains('active') })); return { open, subs }; })()`);
  let institutionsEntries = null;
  for (const [section, pages] of Object.entries(PAGES)) for (const page of pages) {
    await run(`store.navigate(${JSON.stringify(page)}); return true;`); await dismiss(); await pause(120);
    const side = await sidebar(); const label = section[0].toUpperCase() + section.slice(1);
    assert.deepEqual(side.open, [label], `${page}: la destinazione aperta è ${label}`);
    if (side.subs.length) {
      assert.equal(new Set(side.subs.map(item => item.label)).size, side.subs.length, `${page}: nessuna voce duplicata`);
      assert.equal(side.subs.filter(item => item.on).length, 1, `${page}: una sola voce attiva`);
    }
    if (section === 'istituzioni') { institutionsEntries ??= side.subs.map(item => item.label); assert.deepEqual(side.subs.map(item => item.label), institutionsEntries, `${page}: le voci di Istituzioni restano le stesse`); }
  }
  assert.ok(['Camere', 'Governo', 'Diplomazia', 'Quirinale', 'Leggi', 'Iniziative', 'Referendum', 'Rivoluzione', 'Società e istituzioni', 'Cruscotto delle conseguenze', 'Regime'].every(label => institutionsEntries.includes(label)), 'Istituzioni elenca le pagine storiche e le nuove');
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
    if (!mobile) {
      assert.equal(info.rowVisible, false, `${w}px: nessuna navigazione duplicata nel contenuto`);
      assert.ok(info.sideItems >= 10 && info.sideActive.length === 1 && info.sideActive[0] === 'Società e istituzioni', `${w}px: la sidebar elenca le pagine con quella attiva: ${JSON.stringify(info)}`);
      await evaluate(`[...document.querySelectorAll('.nav-section.is-open .nav-sub-item')].find(el => el.textContent.trim() === 'Governo').click(); true`); await pause(300); await dismiss();
      assert.equal(await evaluate(`document.querySelector('.nav-section.is-open .nav-sub-item.active')?.textContent.trim()`), 'Governo', `${w}px: la sidebar porta a Governo e lo evidenzia`);
    } else {
      assert.equal(info.rowVisible, true, `${w}px: su telefono c'è la riga delle pagine originale`);
      assert.ok(info.tabs >= 10 && info.tabActive.length === 1 && info.tabActive[0] === 'Società e istituzioni', `${w}px: tutte le pagine visibili, quella aperta evidenziata: ${JSON.stringify(info)}`);
      await evaluate(`[...document.querySelectorAll('nav.section-subnav .subnav-tab')].find(el => el.textContent.trim() === 'Governo').click(); true`); await pause(300); await dismiss();
      const after = await evaluate(`({ tabs: document.querySelectorAll('nav.section-subnav .subnav-tab').length, active: [...document.querySelectorAll('nav.section-subnav .subnav-tab.active')].map(el => el.textContent.trim()) })`);
      assert.deepEqual(after, { tabs: info.tabs, active: ['Governo'] }, `${w}px: scegliendo Governo le altre pagine restano e Governo è evidenziato`);
    }
  }
  // every sub-page of every destination, reached by clicking: the sidebar on a computer and a tablet, the one compact selector on a phone (it closes after the choice, the page open stays highlighted)
  for (const [w, h, mobile] of [[1280, 800, false], [768, 1000, false], [390, 844, true], [320, 700, true]]) {
    await viewport(w, h, mobile); await pause(200);
    let reached = 0;
    for (const [section, pages] of Object.entries(PAGES)) {
      if (pages.length < 2) continue;
      await run(`store.navigate(${JSON.stringify(pages[0])}); return true;`); await dismiss(); await pause(100);
      for (const page of pages.slice(1)) {
        const clicked = await evaluate(`(() => { const scope = ${mobile ? `'nav.section-subnav'` : `'.nav-section.is-open .nav-sub'`}; const el = document.querySelector(scope + ' [data-nav="${page}"]'); if (!el) return false; el.click(); return true; })()`);
        assert.ok(clicked, `${w}px ${section}: la voce «${page}» è nel ${mobile ? 'selettore' : 'menu laterale'}`);
        await pause(150); await dismiss();
        const now = await evaluate(`({ page: document.querySelector('.page-wrap [data-page], .page-wrap')?.dataset.page ?? null, hash: location.hash, activeSide: document.querySelector('.nav-section.is-open .nav-sub-item.active')?.getAttribute('data-nav') ?? null, activeMenu: document.querySelector('nav.section-subnav .subnav-tab.active')?.getAttribute('data-nav') ?? null, scrollX: document.documentElement.scrollWidth > innerWidth + 2 })`);
        assert.ok(now.hash.includes(page) || now.page === page, `${w}px ${section}: «${page}» si apre (${JSON.stringify(now)})`);
        assert.equal(mobile ? now.activeMenu : now.activeSide, page, `${w}px ${section}: la voce attiva è «${page}»`);
        assert.equal(now.scrollX, false, `${w}px ${section}/${page}: nessuno scorrimento orizzontale`);
        reached++;
      }
    }
    assert.ok(reached >= 18, `${w}px: sottopagine raggiunte (${reached})`);
  }
  // phones: the sheet «Altro» opens the group of the page
  await viewport(390, 844, true); await pause(250);
  await run(`store.navigate('societa'); return true;`); await dismiss(); await pause(200);
  await evaluate(`document.querySelector('[data-mobile-more]')?.click(); true`); await pause(300);
  const sheet = await evaluate(`(() => { const open = [...document.querySelectorAll('.sheet-group[open]')].map(el => el.querySelector('summary')?.textContent.trim()); const items = [...document.querySelectorAll('.sheet-group[open] .sheet-item')].map(el => ({ label: el.textContent.trim(), on: el.classList.contains('active') })); return { open, items }; })()`);
  assert.ok(sheet.open.some(text => text.includes('Istituzioni')), 'Su telefono “Altro” apre Istituzioni sulla pagina Società'); assert.ok(sheet.items.some(item => item.label.includes('Parlamento') || item.label.includes('Camere')) && sheet.items.some(item => item.on), 'Le voci di Istituzioni restano visibili e una è attiva');
  assert.deepEqual(errors, [], 'Nessun errore JavaScript');
  console.log('Navigazione verificata: ogni pagina mantiene aperta la propria destinazione con tutte le voci (Istituzioni con Società, Cruscotto e Regime), nessun duplicato, una sola voce attiva; “Altro” su telefono apre il gruppo giusto; le sottopagine: sidebar espandibile su computer e tablet (nessun duplicato nel contenuto), riga di schede originale su telefono, voce attiva evidenziata, 18 sottopagine raggiunte cliccando a 1280, 768, 390 e 320 px; barra superiore originale (titolo della pagina, nessun maiuscolo, nessuno scorrimento orizzontale).');
});
