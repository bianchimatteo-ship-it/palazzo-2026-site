// The progress bar of the Politicando Pass through the thirty levels (and the one above them), in a real browser: silver for the free track, gold with Premium, nothing coloured at the start, and what has been walked
// always one third green, one third white, one third red, stretch by stretch. Initial, half way and completed, for both.   node scripts/check-pass-bar.mjs [--shots=<folder>]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
import { xpAt } from '../src/data/pass-season.js';
const SHOTS = process.argv.find(a => a.startsWith('--shots='))?.slice(8); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms)), port = 8871, local = await startLocalWorker({ port });
Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: new Date(Date.now() - 20 * 864e5).toISOString() });
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const SILVER = 'rgb(185, 187, 179)', GOLD = 'rgb(196, 166, 106)', FLAG = /rgb\(0, 137, 63\) 0(px|%)?,? ?(rgb\(0, 137, 63\) )?33\.333%, rgb\(247, 248, 243\) 33\.333%,? ?(rgb\(247, 248, 243\) )?66\.667%, rgb\(207, 43, 54\) 66\.667%/;
let checks = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; }, ok = (v, label) => { assert.ok(v, label); checks++; };
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors }) => {
    const until = async (expression, label) => { for (let i = 0; i < 150; i++) { if (await evaluate(expression)) return; await pause(100); } throw new Error(`Attesa scaduta: ${label}`); };
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el?.click(); return Boolean(el); })()`);
    const account = `import('/src/data/repositories/account-sync.js?v=${stamp}')`;
    const open = async () => { await goto(''); await until(`!!document.querySelector('[data-menu="profilo"]:not([data-hub-tab])')`, 'il menu'); await pause(400); for (let i = 0; i < 20 && !await evaluate(`!!document.querySelector('.hb-overlay:not([hidden]) .hb-sheet')`); i++) { await click('[data-menu="profilo"]:not([data-hub-tab])'); await pause(600); } await click('[data-hub-tab="pass"]'); await until(`!!document.querySelector('.hb-track')`, 'il percorso'); await pause(900); };
    const read = () => evaluate(`(() => { const track = document.querySelector('.hb-track'), rails = [...track.querySelectorAll('.hb-rail')], fills = rails.map((r, k) => { const i = r.querySelector('i'); return i ? Math.round(i.getBoundingClientRect().width / (r.getBoundingClientRect().width - (k ? 32 : 16)) * 1000) / 10 : 0; }), numbers = [...track.querySelectorAll('.hb-rung b')], edges = rails.every((r, k) => { const i = r.querySelector('i'); return !i || !k || (Math.abs(i.getBoundingClientRect().left - numbers[k - 1].getBoundingClientRect().right) < 1 && i.getBoundingClientRect().right <= numbers[k].getBoundingClientRect().left + 1); });
      const top = document.querySelector('.hb-level .xp-bar'), first = track.querySelector('.hb-rail i'), col = track.querySelector('.hb-col'), r = e => e.getBoundingClientRect(), num = r(col.querySelector('.hb-rung b')), [up, down] = col.querySelectorAll('.hb-rung')[0] ? [col.children[0], col.children[2]] : [];
      return { edges, base: [...new Set(rails.map(x => getComputedStyle(x).backgroundColor))], top: getComputedStyle(top).backgroundColor, fills, flag: first ? getComputedStyle(first).backgroundImage : '', shadow: getComputedStyle(rails[0]).boxShadow, gap: [Math.round(num.top - r(up).bottom), col.children[2].classList.contains('is-empty') ? null : Math.round(r(down).top - num.bottom)], inner: Math.round(r(col.querySelector('.hb-rung')).height), numbers: [...track.querySelectorAll('.hb-rung b')].slice(0, 30).every(b => { b.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); const q = b.getBoundingClientRect(); return document.elementFromPoint(q.x + q.width - 3, q.y + q.height / 2) === b; }) }; })()`);
    const state = async (name, base, full, part) => {
      await open(); const s = await read(); ok(s.edges, `${name}: ogni tratto colorato sta tutto fra i due numeri, con i tre terzi in vista.`); ok(s.numbers, `${name}: i trenta numeri stanno sopra la barra.`);
      eq([s.base, s.top], [[base], base], `${name}: fondo ${base === GOLD ? 'oro' : 'argento'}, nel percorso e sopra.`);
      { const t = await evaluate(`(() => { const b = document.querySelector('.hb-level .xp-bar'), i = b.querySelector('i'); return { got: i.getBoundingClientRect().width / b.getBoundingClientRect().width, want: Number(b.getAttribute('aria-valuenow')) / Number(b.getAttribute('aria-valuemax')), image: getComputedStyle(i).backgroundImage }; })()`); ok(Math.abs(t.got - t.want) < 0.015 && FLAG.test(t.image), `${name}: barra XP in alto proporzionale agli XP (${t.got.toFixed(3)} su ${t.want.toFixed(3)}).`); }
      eq(s.fills.filter(v => v > 99.4).length, full, `${name}: ${full} tratti completi.`);
      if (part == null) eq(s.fills.filter(v => v > 0 && v <= 99.4).length, 0, `${name}: nessun tratto a metà.`); else ok(Math.abs(s.fills[full] - part) < 1.5 && s.fills.slice(full + 1).every(v => v === 0), `${name}: il tratto successivo al ${part}% (${s.fills[full]}).`);
      if (full || part) ok(FLAG.test(s.flag), `${name}: tre terzi uguali, verde, bianco e rosso (${s.flag}).`); else eq(s.flag, '', `${name}: nessun tricolore.`);
      ok(s.shadow === 'none' && s.inner >= 50 && s.gap[0] >= 9, `${name}: senza effetti e con spazio fra numeri e premi (${s.gap}, ${s.inner}).`);
      if (SHOTS) for (const [w, h] of [[390, 844], [1280, 900]]) { await viewport(w, h); await pause(300); await evaluate(`(() => { const t = document.querySelector('[data-hub-track]'); t.scrollLeft = ${Math.max(0, full - 1)} * t.querySelector('.hb-col').offsetWidth; document.querySelector('.hb-track-wrap').scrollIntoView({ block: 'center', behavior: 'instant' }); return true; })()`); await pause(500); await screenshot(`${SHOTS}/barra-${name.replaceAll(' ', '-')}-${w}.png`); }
      await viewport(1280, 900);
    };
    let n = 0; const xp = (uid, amount) => local.sqlite.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) VALUES (?, 's1-istituzioni', ?, 'settimanale', ?, '2026-12-20', NULL, ?)").run(uid, `prova:${++n}`, amount, new Date().toISOString());
    const id = name => local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(name).id;
    const premium = uid => local.sqlite.prepare("INSERT INTO pass_rights (id, user_id, kind, season_id, source, state, starts_at, ends_at, level_cap, created_at, updated_at) VALUES (?, ?, 'stagione', 's1-istituzioni', 'prova', 'attivo', ?, ?, NULL, ?, ?)").run(`r-${uid}`, uid, Date.now() - 1000, Date.now() + 864e7, new Date().toISOString(), new Date().toISOString());
    const need = xpAt(13) - xpAt(12), mid = xpAt(12) + Math.round(need * 0.6), part = Math.round(need * 0.6) / need * 100;
    await viewport(1280, 900); await goto(''); await evaluate(`${account}.then(a => a.register('barra.gratis', 'PasswordDiProva1')).then(() => true)`); const free = id('barra.gratis');
    await state('gratis iniziale', SILVER, 0, null);
    xp(free, xpAt(1)); await state('gratis livello 1', SILVER, 1, null);
    xp(free, mid - xpAt(1)); await state('gratis intermedio', SILVER, 12, part);
    xp(free, xpAt(29) - mid); await state('gratis livello 29', SILVER, 29, null);
    xp(free, xpAt(30) - xpAt(29)); await state('gratis completato', SILVER, 30, null);
    await evaluate(`localStorage.clear(); sessionStorage.clear(); true`); await goto(''); await evaluate(`${account}.then(a => a.register('barra.premium', 'PasswordDiProva1')).then(() => true)`); const paid = id('barra.premium'); premium(paid);
    await state('premium iniziale', GOLD, 0, null);
    xp(paid, xpAt(1)); await state('premium livello 1', GOLD, 1, null);
    xp(paid, mid - xpAt(1)); await state('premium intermedio', GOLD, 12, part);
    xp(paid, xpAt(29) - mid); await state('premium livello 29', GOLD, 29, null);
    xp(paid, xpAt(30) - xpAt(29)); await state('premium completato', GOLD, 30, null);
    // on a phone: the road is right under the season, the numbers stay readable between the two rows of prizes, nothing leaves the screen
    for (const w of [320, 360, 390, 430, 768, 1024, 1280]) { await viewport(w, 844, w < 800); await open(); const p = await evaluate(`(() => { const hero = document.querySelector('.hb-pass'), wrap = document.querySelector('.hb-track-wrap'), cols = [...wrap.querySelectorAll('.hb-col')], r = e => e.getBoundingClientRect(); return { after: hero.nextElementSibling === wrap, wide: document.documentElement.scrollWidth - innerWidth, over: cols.filter(c => { const [up, rung, down] = c.children, n = r(rung.querySelector('b')); return r(up).bottom > n.top - 6 || (!down.classList.contains('is-empty') && r(down).top < n.bottom + 6); }).length, size: parseFloat(getComputedStyle(cols[0].querySelector('.hb-rung b')).fontSize) }; })()`); ok(p.after && p.wide <= 1 && p.over === 0 && p.size >= 12, `${w} px: percorso sotto la stagione, numeri leggibili, nessuna sovrapposizione (${JSON.stringify(p)}).`); }
    eq(errors.filter(e => /pass|hub/i.test(e)), [], 'Nessun errore nella pagina.');
  }, { serverPort: port, language: 'it' });
} finally { await local.close?.(); }
console.log(`Barra del Pass: ${checks} controlli superati (gratis e Premium: iniziale, intermedio, completato).`);
process.exit(0);
