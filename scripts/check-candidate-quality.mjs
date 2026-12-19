// The quality of the roster of candidates depends on the party (popularity, organisation, funds), the territory (committees, roots) and the type of vote, progressively, and the stats of the person
// have consequences: all on the existing race-engine (no second selection engine). Pure engine test, deterministic.
import assert from 'node:assert/strict';
const E = await import('../src/core/race-engine.js');
const { candidateProfile, rosterQuality, profileExtra, profileOrganisation, internalEffect, careerTrack, scopeOfRace, PROFILE_FIELDS } = E;
let n = 0; const ok = text => { n++; console.log(`  ok  ${text}`); };
const race = level => ({ id: `gara-${level}-x-2027-05-09`, level, territory: { kind: level === 'comunale' ? 'comune' : 'regione', name: 'Siena', region: 'Toscana' } });
const roster = (level, party, kind = 'cadre', size = 60, exact = false) => Array.from({ length: size }, (_, i) => candidateProfile({ kind, id: `p${i}`, rooting: { points: exact ? 2 : 0, exact, region: exact } }, { race: race(level), party }));
const mean = (list, key) => list.reduce((sum, item) => sum + item[key], 0) / list.length;
const strong = { popularity: 85, organisation: 80, resources: 80, territory: 80 }, weak = { popularity: 15, organisation: 25, resources: 15, territory: 15 }, mid = { popularity: 50, organisation: 50, resources: 50, territory: 50 };

// ---- party → quality of the pool ----
for (const level of ['comunale', 'regionale', 'politiche']) {
  const a = mean(roster(level, strong), 'fit'), b = mean(roster(level, mid), 'fit'), c = mean(roster(level, weak), 'fit');
  assert.ok(a > b + 2 && b > c + 2, `${level}: la rosa del partito forte (${a.toFixed(1)}) supera quella media (${b.toFixed(1)}) e quella del debole (${c.toFixed(1)})`);
}
ok('a popular, organised, funded party draws a better pool than a middling one, and a weak one the poorest (comunale, regionale, politiche)');
const gap = level => mean(roster(level, strong), 'fit') - mean(roster(level, weak), 'fit');
assert.ok(gap('politiche') > gap('comunale'), `il voto nazionale pesa di più del partito (${gap('politiche').toFixed(1)}) del voto di paese (${gap('comunale').toFixed(1)})`); ok('the type of vote decides how much the party counts (national > village)');
const weakPool = roster('politiche', weak, 'cadre', 200); const talents = weakPool.filter(item => item.fit >= mean(roster('politiche', mid, 'cadre', 200), 'fit'));
assert.ok(talents.length >= 4, `anche la rosa debole ha dei talenti (${talents.length} su 200)`); { const pool = roster('politiche', strong, 'cadre', 200); const m = mean(pool, 'fit'); assert.ok(pool.some(item => item.fit < m - 6) && pool.some(item => item.fit > m + 10), 'anche la rosa forte è varia'); } ok('a strong party does not get only stars');

// ---- territory → local roots (rootingOf: the committees lift who comes from the place more than a stranger) ----
const placeRace = { id: 'g', level: 'comunale', territory: { kind: 'comune', name: 'Siena', region: 'Toscana', municipalityCode: 'x' } };
const at = (from, committee) => E.rootingOf({ race: placeRace, from, committee }).points;
const home = { municipality: 'Siena', region: 'Toscana' }, away = { municipality: 'Livorno', region: 'Toscana' }, far = { municipality: 'Bari', region: 'Puglia' };
assert.ok(at(home, 90) - at(home, 10) > at(away, 90) - at(away, 10) && at(away, 90) - at(away, 10) > at(far, 90) - at(far, 10), 'la rete del partito pesa di più per chi è del posto'); assert.ok(at(home, 90) > at(away, 90) && at(away, 90) > at(far, 90));
ok('strong committees favour candidates rooted in the place more than strangers (and weak ones hurt them more); roots stay one rule');
// ---- ten stats kept, simulated, different people ----
const sample = roster('regionale', mid, 'politician', 80);
for (const field of PROFILE_FIELDS) assert.ok(sample.every(item => Number.isFinite(item[field]) && item[field] >= 0 && item[field] <= 100), field);
assert.deepEqual(PROFILE_FIELDS, ['experience', 'popularity', 'reputation', 'influence', 'rooting', 'organisation', 'charisma', 'loyalty', 'ambition', 'potential']); ok('the ten stats are kept, all in 0–100');
assert.ok(sample.every(item => item.simulated === true)); assert.ok(sample.every(item => item.verified.length === 3 || item.verified.length === 0)); ok('simulated and verified stay apart (no invented real statistics)');
const std = key => { const m = mean(sample, key); return Math.sqrt(sample.reduce((sum, item) => sum + (item[key] - m) ** 2, 0) / sample.length); };
assert.ok(PROFILE_FIELDS.filter(f => f !== 'rooting').every(f => std(f) > 4), 'every stat varies between people'); const corr = (a, b) => { const ma = mean(sample, a), mb = mean(sample, b); return sample.reduce((s, i) => s + (i[a] - ma) * (i[b] - mb), 0) / sample.length / (std(a) * std(b)); };
assert.ok(corr('ambition', 'loyalty') < 0.1, `l'ambizione non cammina con la fedeltà (${corr('ambition', 'loyalty').toFixed(2)})`); ok('characters differ: the stats vary and ambition does not follow loyalty');
// determinism
assert.deepEqual(roster('comunale', strong).map(x => x.fit), roster('comunale', strong).map(x => x.fit)); ok('same party, same race, same person: same profile');
// ---- consequences of the stats ----
const hi = candidateProfile({ kind: 'politician', id: 'a', rooting: { points: 1 } }, { race: race('politiche') }); const lo = { ...hi, experience: 20, charisma: 20, organisation: 20, popularity: 20, reputation: 20, influence: 20 }; const top = { ...hi, experience: 85, charisma: 85, organisation: 85, popularity: 85, reputation: 85, influence: 85 };
const ex = profileExtra(top), ey = profileExtra(lo); assert.ok(ex.experience > ey.experience && ex.notoriety > ey.notoriety && ex.popularity > ey.popularity && ex.reputation > ey.reputation && ex.influence > ey.influence); ok('experience, charisma (notoriety), popularity, reputation and influence move the campaign stats');
assert.ok(profileOrganisation(top) > profileOrganisation(lo) && profileOrganisation(top) > 5 && profileOrganisation(lo) < -5); ok('organisation changes the organisation of the campaign team');
assert.ok(internalEffect({ loyalty: 90, ambition: 40 }, { won: true }).cohesion > 0 && internalEffect({ loyalty: 90, ambition: 40 }, { won: true }).note); assert.ok(internalEffect({ loyalty: 30, ambition: 90 }, { won: false }).cohesion < 0); assert.equal(internalEffect({ loyalty: 90, ambition: 90 }, { won: false, mandate: true }).cohesion, 0); assert.ok(internalEffect({ loyalty: 50, ambition: 90 }, { won: true }).cohesion <= internalEffect({ loyalty: 50, ambition: 40 }, { won: true }).cohesion); ok('loyalty and ambition weigh on the party: the loyal who win strengthen it, the ambitious who lose (or the disloyal) shake it');
const held = [{ candidacy: { personId: 'z' }, status: 'held', result: { won: true } }, { candidacy: { personId: 'z' }, status: 'held', result: { won: false } }, { candidacy: { personId: 'y' }, status: 'planned' }];
assert.deepEqual(careerTrack(held, 'z'), { races: 2, wins: 1 }); const young = candidateProfile({ kind: 'cadre', id: 'z', rooting: { points: 0 } }, { race: race('regionale'), party: mid }), grown = candidateProfile({ kind: 'cadre', id: 'z', rooting: { points: 0 } }, { race: race('regionale'), party: mid, track: careerTrack(held, 'z') });
assert.ok(grown.experience > young.experience, 'chi ha già corso è cresciuto'); ok('potential and past races: whoever already ran has grown (experience, name)');
// ---- the type of vote changes what counts ----
assert.equal(scopeOfRace(race('comunale')), 'local'); assert.equal(scopeOfRace(race('regionale')), 'regional'); assert.equal(scopeOfRace(race('politiche')), 'national'); const rooted = { ...hi, rooting: 95, experience: 30, influence: 25, popularity: 40, reputation: 40, charisma: 40, organisation: 40, loyalty: 50 }; const known = { ...rooted, rooting: 30, experience: 85, influence: 80 };
const fitOf = (profile, level) => candidateProfile({ kind: 'cadre', id: 'q', rooting: { points: 0 } }, { race: race(level) }) && Object.entries({ local: 0 }).length && profile;
assert.equal(rosterQuality(null, race('comunale')).known, false); ok('without party data nothing changes (old careers and tests keep their rosters)');
console.log(`Qualità dei candidati verificata: ${n} controlli (partito, territorio, tipo di voto, dieci statistiche con conseguenze, crescita; stesso motore delle gare).`);
