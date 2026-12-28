// The heavy engines of a career (the newsroom, the regime of the ALTERNATIVA family, the interactive scenes, the referendums) are not part of the first download: the store reaches them
// through this facade, and the game loads them once with ensureEngines() before it mounts a saved career, and before any screen that starts or loads one (main.js waits for it together with the
// real data). Same names, same behaviour as the engines: only the moment the code arrives changes.
//   · concurrent callers share one load; after a failure the next call tries again (the module that failed to load is requested again under a retry stamp);
//   · in a Node script (the test suites, no page) the module waits for them while it evaluates, so a script can import the store and use it at once.
const LOADERS = {
  news: () => import('./news-engine.js?v=20261228-1'),
  regime: () => import('./regime-engine.js?v=20261228-1'),
  scene: () => import('./scene-engine.js?v=20261228-1'),
  referendum: () => import('./referendum-engine.js?v=20261228-1'),
  lab: () => import('./test-lab.js?v=20261228-1'),
  office: () => import('./party-office.js?v=20261228-1'),
  plan: () => import('./campaign-plan.js?v=20261228-1'),
  talks: () => import('./talks-engine.js?v=20261228-1'),
  social: () => import('./social-engine.js?v=20261228-1'),
  radical: () => import('./radical-change.js?v=20261228-1'),
  eu: () => import('./eu-engine.js?v=20261228-1')
};
const FILES = { news: './news-engine.js', regime: './regime-engine.js', scene: './scene-engine.js', referendum: './referendum-engine.js', lab: './test-lab.js', office: './party-office.js', plan: './campaign-plan.js', talks: './talks-engine.js', social: './social-engine.js', radical: './radical-change.js', eu: './eu-engine.js' };
const loaded = {};
let pending = null;
let attempts = 0;

export const enginesReady = () => Object.keys(LOADERS).every(key => loaded[key]);

export function ensureEngines() {
  if (enginesReady()) return Promise.resolve();
  if (!pending) {
    const retry = attempts++ ? `&retry=${attempts}` : '';
    pending = Promise.all(Object.keys(LOADERS).filter(key => !loaded[key]).map(async key => {
      loaded[key] = retry ? await import(/* @vite-ignore */ `${FILES[key]}?v=${stamp()}${retry}`) : await LOADERS[key]();
    })).then(() => undefined, error => { pending = null; throw error; });
  }
  return pending;
}

function stamp() { try { return new URL(import.meta.url).searchParams.get('v') ?? ''; } catch { return ''; } }

function need(key) {
  if (loaded[key]) return loaded[key];
  throw new Error('I motori della carriera non sono ancora stati caricati: attendi la fine del caricamento.');
}
// Node (scripts and tests, with or without a fake DOM): the engines are ready before the store evaluates; the browser skips this line and main.js waits for ensureEngines() instead.
if (typeof process !== 'undefined' && process.versions?.node && !process.versions.electron) await ensureEngines();

export const late = {
  news: () => need('news'),
  regime: () => need('regime'),
  scene: () => need('scene'),
  referendum: () => need('referendum'),
  lab: () => need('lab'),
  office: () => need('office'),
  plan: () => need('plan'),
  talks: () => need('talks'),
  social: () => need('social'),
  radical: () => need('radical'),
  eu: () => need('eu')
};
const call = (key, name) => (...args) => need(key)[name](...args);

export const activityArticle = call('news', 'activityArticle');
export const composeHeadline = call('news', 'composeHeadline');
export const markHomeSeen = call('news', 'markHomeSeen');
export const markRead = call('news', 'markRead');
export const newsroomWeek = call('news', 'newsroomWeek');
export const weeklyNews = call('news', 'weeklyNews');
export const weeklyPopup = call('news', 'weeklyPopup');

// The commands of the Test Lab (the private TEST site) and the situations a career may start in, which are the same commands (start-situations.js).
export const MAX_ADVANCE_WEEKS = 520;
export const cleanLabParams = call('lab', 'cleanParams');
export const describeLabCommand = call('lab', 'describeCommand');
export const enableLab = call('lab', 'enableLab');
export const isLab = call('lab', 'isLab');
export const labCommand = call('lab', 'labCommand');
export const labLog = call('lab', 'labLog');
export const runLabCommand = call('lab', 'runCommand');

export const actRegime = call('regime', 'actRegime');
export const advanceRegime = call('regime', 'advanceRegime');
export const createRegime = call('regime', 'createRegime');
export const decideRegime = call('regime', 'decideRegime');
export const pushRegime = call('regime', 'pushRegime');
export const regimeView = call('regime', 'regimeView');
export const actRise = call('regime', 'actRise');
export const advanceRise = call('regime', 'advanceRise');
export const createRise = call('regime', 'createRise');
export const riseViewOf = call('regime', 'riseView');

export const abandonKindScene = call('scene', 'abandonKindScene');
export const autoPlay = call('scene', 'autoPlay');
export const chooseInScene = call('scene', 'chooseInScene');
export const createDebateScene = call('scene', 'createDebateScene');
export const createRallyScene = call('scene', 'createRallyScene');
export const createTalkShowScene = call('scene', 'createTalkShowScene');
export const createVoteScene = call('scene', 'createVoteScene');
export const invitedShows = call('scene', 'invitedShows');
export const sceneEffects = call('scene', 'sceneEffects');
export const showFor = call('scene', 'showFor');
export const withStats = call('scene', 'withStats');

export const advanceReferendum = call('referendum', 'advanceReferendum');
export const askCouncils = call('referendum', 'askCouncils');
export const campaignAction = call('referendum', 'campaignAction');
export const createAbrogative = call('referendum', 'createAbrogative');
export const eligibility = call('referendum', 'eligibility');
export const fileRequest = call('referendum', 'fileRequest');
export const isActive = call('referendum', 'isActive');
export const maybeRevision = call('referendum', 'maybeRevision');
export const requestConstitutional = call('referendum', 'requestConstitutional');

// The edge of the system (radical-change.js): the pressure, the episodes, the movements.
export const advanceMovement = call('radical', 'advanceMovement');
export const advanceRadical = call('radical', 'advanceRadical');
export const answerRadical = call('radical', 'answerRadical');
export const createRadical = call('radical', 'createRadical');
export const foundMovement = call('radical', 'foundMovement');
export const legacyEffects = call('radical', 'legacyEffects');
export const movementAct = call('radical', 'movementAct');
export const movementDecide = call('radical', 'movementDecide');
export const movementView = call('radical', 'movementView');
export const promoteRadical = call('radical', 'promoteRadical');
export const radicalView = call('radical', 'radicalView');

// The European Parliament (eu-engine.js).
export const advanceEu = call('eu', 'advanceEu');
export const euAction = call('eu', 'euAction');
export const euView = call('eu', 'euView');
