// WHAT A MULTIPLAYER CAREER MAY ASK THE ENGINE. In a match the browser never sends a state: it sends the NAME of a command of the store and its arguments, and the server runs it on its own copy of the
// career. Every command of the store has one class, and one only (check-mp-career-commands.mjs fails when a new one has none):
//   PLAY   what a player does in his week: the server repeats it, with the same rules, limits and costs as the career;
//   WEEK   what makes time pass: only the server does it, with dice the browser cannot know;
//   WORLD  the real data a page hands to the engine: the server uses ITS data, the arguments of the browser are ignored;
//   SCREEN what belongs to this screen (the page that is open, a notice that is closed): never sent;
//   BARRED saves, rewards, purchases, vouchers, the Test Lab, a new career: impossible in a match.
const words = text => Object.freeze(text.trim().split(/\s+/));
export const PLAY = words(`
  castOpenVote startDebateScene sceneChoose sceneAbandon sceneSkip startRallyScene startActivityScene startTalkShowScene countrySceneStart countrySceneChoose countryScenePause countrySceneClose cinematicDone euAct diplomacyAction
  regimeOrgAct regimeLand regimeDecide regimePush regimeAct civicAct personAct appoint figureAct composeList moveOnList lawCycleAct personalToggle personalAct personalDecide civicDecide radicalPromote radicalFound radicalMovementAct
  radicalMovementDecide radicalAction cabinetAction ministryAction markPromisesReminded actOnRequest startInitiative organizeInitiative depositInitiative withdrawInitiative startChallenge abandonChallenge addProposal editProposal
  setProposalState moveProposal deleteProposal linkProposal makePromise modifyPromise setPromisePriority negotiatePromise proposalToBill withdrawPromise announcePromise advanceElectionNight answerElectionNight concludeElectionNight
  clearCampaign dismissCelebration dismissOutcome setCampaignPicks openCandidacyRoute candidacyPrepAction clearCandidacyPrep startCampaign performCampaignActivity decideCampaignEvent setCampaignStrategy planCampaignActivity unplanCampaignActivity setCampaignGoal publishSocial replySocial manageSocial reactSocial socialGroup setSocialProfile openTalk moveTalk signTalk leaveTalk breakTalkPact negotiateCampaignAlliance
  breakCampaignAlliance performWeeklyActivity setPartyProgram setCommunication setPartyLine assignOrgans primariesCampaign setCandidacyRule callEarlyCongress partyTreasuryOperation partyInvestment chooseRaceCandidate committeeAction
  disciplineGroup expelDissidents invest saveReserve takeReserve saveForElection setBudget setPartyPriority setMembershipFee startMembershipCampaign issuePartyCard holdSecretariatMeeting assignSecretariatTask pushSecretariatTask dropSecretariatTask promiseToBill proposalToPromise designateOfficial renewOfficial revokeOfficial resolveAgendaItem contestPartyRank retireCareer
  declareAmbition alignPartyCurrent joinParty proposeAlliance inviteToAlliance negotiateCompromise registerCoalition withdrawCoalition proposeAllianceTerm answerAllianceCounter dismissAllianceReport setPlayerAvatar breakAlliance
  respondPartyRequest breakPartyPact executePlan startTreasuryOperation requestPartyFunds payIntoParty giveStaffMandate changeStaffMandate setStaffMandate partyCadreAction partyCongressWork rebuildParty foundParty mergeParty
  dissolveMerger renameParty resign leaveParty presidentialCandidacy presidentialWithdraw presidentialMove presidentialLine presidentialVote presidentActivity presidentReturnLaw presidentDissolve presidentLifeSenator presidentResign
  contestCommitteeRole joinParliamentaryGroup proposeLaw startAllyActivity startReferendum linkReferendumCollection askReferendumCouncils supportReferendum referendumAction proposeRevision startConstitutionalCollection
  requestConstitutionalReferendum proposeStatuteChange amendLaw negotiateLaw compromiseLaw advanceLaw answerAccord offerAccordConcession formGovernment setGovernmentProgram proposeGovernmentBill issueDecree presentBudget proposeProject
  dossierAction setProjectFunding stopProject applyEuCall reportEuCall reviewSpending holdSocialTable majoritySummit reshuffleMinister askConfidence amendLawPolicy acceptLawDemand withdrawLaw speakOnLaw amendOthersLaw proposeLocalAct
  withdrawLocalAct proposeLocalWork requestWorkCofin manageLocalWork castLocalVote questionLocalExecutive respondLocalProtest markLocalProtestSeen doLocalDecision answerLocalInitiative reshuffleLocalGiunta setLocalTaxLevel concedeLocal
  bidEuropeanRapporteur tableEuropeanAmendment requestEuropeanCommittee runForEuropeanRole castConfidenceVote giveGroupDirective castLawVote negotiateGovernmentSupport reviseGovernmentCoalition assignMinister voteGovernmentConfidence
  supportGovernment withdrawGovernmentSupport settleOffices requestGovernmentPost triggerGovernmentCrisis chooseNationalCoalition setNationalCampaignLine`);
export const WEEK = words('advanceTurn advanceToDate fastForwardToElection');
export const WORLD = words('setRealReference setReferenceGovernment setParliamentaryGroups initializeParliament initializeCommittees setTerritorialData setMunicipalPopulation setLocalCalendar setElectoralGeography calibrateSociety syncRealContacts');
// SEEN: what the player has already read or watched. The career keeps it, so the server does too; it is never refused
export const SEEN = words('setFloorMode setAulaProgress markAulaSeen sceneMarkSeen markNewsRead dismissHomeNews weeklyNewsPopup');
export const SCREEN = words('navigate setElectionNightLive setRewardsAuthoritative setHeadlessVoter addPlayTime confirmPlayTime labelSave planPreview subscribe onRewardCredit');
export const BARRED = words(`
  advance advanceToDateInner advanceTurnInner advanceToStart save saveStatus whenSaved slotConfirmed cloudSnapshot listSlots slotCareerId preserveCheck preserveCurrent saveToSlot loadSlot exportSlot slotInfo localVersions restoreLocalVersion
  exportLocalVersion deleteSlot loadGame importGame canImport exportSave creditWelcomeReward careerIdsOnDevice detachCareer resumeLastCareer clearAllSaves creditDailyReward creditCommunityReward claimAdReward claimFundsAdReward
  claimTreasuryAdReward claimPrepAdReward claimPurchasedFunds applyVoucher reconcileRewards removeHallEntry labState labApply labRun labUndo labUndoDepth labDescribe labAdvance reset createCareer changeMember queueCinematic openMatch matchEvent riseStart riseAbandon riseAct`);
const SETS = { play: new Set([...PLAY, ...SEEN]), week: new Set(WEEK), world: new Set(WORLD), screen: new Set(SCREEN), barred: new Set(BARRED) };
export const classOf = name => Object.keys(SETS).find(key => SETS[key].has(name)) ?? null;   // null: a command that only reads

// The arguments that may travel: plain data, of a size a page can produce. Anything else is refused before the engine sees it.
export const COMMAND_LIMITS = Object.freeze({ batch: 40, args: 8, chars: 60_000, depth: 8, text: 40_000 });
export function argsProblem(args) {
  if (!Array.isArray(args) || args.length > COMMAND_LIMITS.args) return 'argomenti';
  const bad = (value, depth) => {
    if (value === null || value === undefined || typeof value === 'boolean') return false;
    if (typeof value === 'number') return !Number.isFinite(value);
    if (typeof value === 'string') return value.length > COMMAND_LIMITS.text;
    if (depth > COMMAND_LIMITS.depth || typeof value !== 'object') return true;
    if (Array.isArray(value)) return value.length > 500 || value.some(item => bad(item, depth + 1));
    return Object.keys(value).some(key => key === '__proto__' || key === 'constructor' || key === 'prototype' || bad(value[key], depth + 1));
  };
  if (args.some(value => bad(value, 1))) return 'argomenti';
  return JSON.stringify(args).length > COMMAND_LIMITS.chars ? 'dimensione' : null;
}
// The options of a week the browser may choose: how the open matters are delegated. The number of weeks is always one (the clock of the match counts them).
export const weekOptions = value => ({ mode: value?.mode === 'delega' ? 'delega' : 'decisioni', delegate: value?.delegate === true, staffVotes: value?.staffVotes && typeof value.staffVotes === 'object' && !Array.isArray(value.staffVotes) ? value.staffVotes : typeof value?.staffVotes === 'string' ? value.staffVotes.slice(0, 40) : null });
