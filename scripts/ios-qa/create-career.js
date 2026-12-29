// Runs in the game's web view of the iOS simulator (DEBUG + simulator build only; see DebugScriptRunner.swift): the same test career as scripts/lib/browser.mjs createCareerInPage.
if (!localStorage.getItem('politicando.settings.v1')) localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it' }));
localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true }));
localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: false }));
const { store } = await import('/src/core/store.js?v=20261126-4');
const real = await import('/src/data/repositories/real-data.js?v=20261126-4');
await real.loadRealDatabase();
await real.loadRealCollections(['parties', 'politicalMovements', 'parliamentaryGroups']);
const waitUntil = async (check, ms = 30000) => { const t0 = Date.now(); while (!check() && Date.now() - t0 < ms) await new Promise(resolve => setTimeout(resolve, 100)); };
await waitUntil(() => ['government', 'politicians', 'parliamentaryGroups', 'localElections', 'electoralGeography'].every(name => real.isRealCollectionLoaded(name)));
await new Promise(resolve => setTimeout(resolve, 400));
const party = real.realDatabase.parties.find(item => item.id === 'party-registro-p1-2017-41-ir');
store.createCareer({ firstName: 'Prova', lastName: 'Verifica', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', initialLevel: 'deputato', partyMode: 'existing', partyId: party.id, parliamentStartMode: 'real-context', parliamentaryGroupId: 'cam-xix-03', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } }, real.realDatabase.parties, real.realDatabase.parliamentaryGroups);
location.reload();
return true;
