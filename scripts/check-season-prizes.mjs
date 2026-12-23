// The prizes of the first ten of a season, on the server: who gets what, once even with two sweeps together or a retry, ties, who is not eligible, fewer than ten, the world ranking, the chests that open and the vouchers in the deposit.
import { createHarness } from './lib/mp-harness.mjs';
import { awardSeasons, purgeMultiplayerUser, rankingBoard, seasonRange } from '../worker-mp-social.js';
import { openChest } from '../worker-chests.js';
import { CHEST_TOOLS } from '../worker-rewards.js';
import { COMPENSATION, PIECES, POOL, SEASON_PRIZES, SILVER_FIXED, seasonFunds, seasonPrizeOf } from '../src/data/chests.js';

let passed = 0; const failed = []; const ok = (cond, label, extra = '') => { if (cond) { passed++; console.log(`  ok  ${label}`); } else { failed.push(label); console.log(`FAIL  ${label} ${extra}`); } };
try {
  const h = createHarness({ start: '2027-01-20T08:00:00.000Z' }); const { db } = h, q = (sql, ...a) => db.sqlite.prepare(sql).all(...a);
  const names = Array.from({ length: 14 }, (_, i) => `g${String(i + 1).padStart(2, '0')}`); h.addUsers(...names); await h.call('g01', 'GET', '/api/mp/hub');
  const rate = (name, season, rating, extra = {}) => { const r = { played: 10, won: 6, lost: 4, completed: 10, abandoned: 0, ranked: 10, ...extra }; db.sqlite.prepare('INSERT INTO mp_ratings (user_id, season, rating, played, won, lost, completed, abandoned, ranked, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(`u-${name}`, season, rating, r.played, r.won, r.lost, r.completed, r.abandoned, r.ranked, h.now()); };
  // g01..g11 in order; g12 has a higher rating but left too many matches, g13 played too little, g14 does not show in the ranking; g05 and g06 are level on points and wins
  for (let i = 0; i < 11; i++) rate(names[i], 'S1', 1300 - i * 10 - (i === 5 ? -10 : 0)); rate('g12', 'S1', 1500, { completed: 4, abandoned: 6 }); rate('g13', 'S1', 1500, { ranked: 2 }); rate('g14', 'S1', 1500);
  await h.call('g14', 'PUT', '/api/mp/settings', { ranking: false }); for (const name of names) rate(name, 'world', 1400);
  ok(await awardSeasons(db, h.now()) === 0 && !q('SELECT 1 FROM mp_season_awards').length, 'a stagione in corso non si dà nulla');
  const end = seasonRange('S1').end, just = new Date(Date.parse(end) + 60000).toISOString(), later = new Date(Date.parse(end) + 2 * 3600000).toISOString();
  ok(await awardSeasons(db, just) === 0, 'nella prima ora si aspettano le ultime partite');
  const both = await Promise.all([awardSeasons(db, later), awardSeasons(db, later), awardSeasons(db, later)]);
  ok(both.reduce((a, b) => a + b, 0) === 10, 'tre passaggi insieme: premiano una volta sola', String(both));
  await awardSeasons(db, later); await awardSeasons(db, new Date(Date.parse(later) + 864e5).toISOString());
  const awards = q("SELECT position, user_id, badge FROM mp_season_awards WHERE season = 'S1' AND position > 0 ORDER BY position");
  ok(JSON.stringify(awards.map(a => a.user_id)) === JSON.stringify(names.slice(0, 10).map(n => `u-${n}`)), 'i primi dieci, in ordine; chi è a pari punti ha sempre lo stesso posto', JSON.stringify(awards.map(a => a.user_id)));
  ok(!awards.some(a => ['u-g11', 'u-g12', 'u-g13', 'u-g14'].includes(a.user_id)), 'fuori: l’undicesimo, chi abbandona, chi ha giocato poco, chi non compare in classifica');
  const expected = { 1: ['tricolore', 3, 10000], 2: ['tricolore', 2, 9250], 3: ['tricolore', 1, 8500], 4: ['argento', 2, 5000], 7: ['argento', 2, 5000], 8: ['argento', 1, 3500], 10: ['argento', 1, 3500] };
  for (const [position, [kind, count, funds]] of Object.entries(expected)) {
    const user = `u-${names[position - 1]}`, chests = q('SELECT kind, state, source FROM reward_chests WHERE user_id = ?', user), money = q("SELECT amount, state, payload FROM credit_ledger WHERE user_id = ? AND source = 'classifica'", user);
    ok(chests.length === count && chests.every(c => c.kind === kind && c.state === 'disponibile' && c.source === 'classifica') && money.length === 1 && Number(money[0].amount) === funds && money[0].state === 'pending', `${position}° posto: ${count} ${kind}, buono da ${funds} €`);
  }
  ok(q('SELECT COUNT(*) AS n FROM reward_chests')[0].n === 3 + 2 + 1 + 8 + 3 && q("SELECT COUNT(*) AS n FROM credit_ledger WHERE source = 'classifica'")[0].n === 10, 'in tutto 17 casse e 10 buoni: nessun doppione');
  const champion = q("SELECT user_id, item_id FROM cosmetic_grants WHERE source LIKE 'classifica:%'");
  ok(champion.length === 2 && champion.every(g => g.user_id === 'u-g01') && champion.map(g => g.item_id).sort().join() === 'frame-primato,title-primato', 'la personalizzazione esclusiva è solo del primo');
  ok(!q("SELECT 1 FROM mp_season_awards WHERE season = 'world' AND position > 0").length, 'la classifica mondiale non dà premi');
  const id = q("SELECT id FROM reward_chests WHERE user_id = 'u-g01' LIMIT 1")[0].id; const [status, opened] = await openChest(db, 'u-g01', id, CHEST_TOOLS);
  ok(status === 200 && opened.chest.contents.length > 0 && (await openChest(db, 'u-g02', id, CHEST_TOOLS))[0] === 404, 'la cassa del primo si apre, e solo lui può farlo');
  const board = await rankingBoard(db, 'u-g01', 'S1', later); ok(board.awards.filter(a => a.position > 0).length === 10 && board.prizes.length === 5 && (await rankingBoard(db, 'u-g01', 'world', later)).prizes.length === 0, 'la pagina della classifica riceve premi e vincitori');
  // the second season: four eligible; the third: nobody
  for (let i = 0; i < 4; i++) rate(names[i], 'S2', 1200 - i); const s3 = new Date(Date.parse(seasonRange('S3').end) + 2 * 3600000).toISOString();
  ok(await awardSeasons(db, s3) === 4 && q("SELECT COUNT(*) AS n FROM mp_season_awards WHERE season = 'S2' AND position > 0")[0].n === 4, 'con quattro giocatori validi si premiano quattro posti');
  ok(q("SELECT position, user_id FROM mp_season_awards WHERE season = 'S3'").map(r => `${r.position}${r.user_id}`).join() === '0_nobody', 'una stagione senza nessuno si chiude senza premi');
  await purgeMultiplayerUser(db, 'u-g01', s3); const before = q('SELECT COUNT(*) AS n FROM reward_chests')[0].n; await awardSeasons(db, s3); ok(q('SELECT COUNT(*) AS n FROM reward_chests')[0].n === before, 'un account eliminato non riapre l’assegnazione');
  ok(seasonPrizeOf(11) === null && SEASON_PRIZES.every((p, i) => !i || p.from === SEASON_PRIZES[i - 1].to + 1), 'le fasce coprono dal primo al decimo, senza buchi');
  // in the personal funds of a career: with the objects still to win, and when the account owns them all (compensation in funds)
  const luck = POOL.find(row => row.prize.kind === 'oggetto').weight / 100, orderedBy = (silver, tricolore) => SEASON_PRIZES.map(p => p.funds + p.count * (p.chest === 'argento' ? silver : tricolore)), falls = list => list.every((value, i) => !i || value < list[i - 1]);
  const fresh = orderedBy(SILVER_FIXED.amount, 0), full = orderedBy(SILVER_FIXED.amount + luck * COMPENSATION.argento.amount, PIECES * COMPENSATION.tricolore.amount);
  ok(falls(fresh) && falls(full), 'un posto migliore dà sempre più fondi, in media, anche a chi ha già tutti gli oggetti', `${fresh.join(' > ')} · ${full.join(' > ')}`); console.log(`      fondi medi per fascia: ${fresh.join(' > ')}; con tutti gli oggetti: ${full.join(' > ')}`);
  ok(JSON.stringify(SEASON_PRIZES.map(p => [p.funds, p.count, p.chest])) === JSON.stringify([[10000, 3, 'tricolore'], [9250, 2, 'tricolore'], [8500, 1, 'tricolore'], [5000, 2, 'argento'], [3500, 1, 'argento']]), 'gli importi e le casse sono quelli approvati');
  const most = SEASON_PRIZES.map(p => seasonFunds(p).most); ok(most.join() === '32500,24250,16000,12000,7000', 'il massimale conta una compensazione per ogni oggetto, tre per ogni Tricolore', most.join());
} catch (error) { failed.push(error.message); console.error(error.stack); }
console.log(`\nseason prizes: ${passed} checks passed, ${failed.length} failed`); process.exit(failed.length ? 1 : 0);
