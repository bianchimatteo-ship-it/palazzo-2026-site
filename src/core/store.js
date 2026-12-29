import { jsonClone } from './json-clone.js?v=20261228-2';
import { resolveMergerIdentity, mergerRecord } from './merger-identity.js?v=20261228-2';
import { territoryWeightsOf } from './territory-weights.js?v=20261228-2';
import { addPlayTime as engineAddPlayTime, confirmPlayTime as engineConfirmPlayTime, creditCommunity as engineCreditCommunity, creditDaily as engineCreditDaily, normalizeRewards, reconcileRewards as engineReconcileRewards } from './rewards-engine.js?v=20261228-2';
import { rewardsJournal } from '../data/repositories/rewards-journal.js?v=20261228-2';
import { AD_REWARD } from '../data/simulation/reward-rules.js?v=20261228-2';
import { bandOfMunicipality, indexMunicipalPopulation, residentsOfMunicipality, setMunicipalPopulationIndex } from './municipal-rules.js?v=20261228-2';
import { uniqueId } from './ids.js?v=20261228-2';
import { DATA_SOURCES, emptyDataset, isSelectableParty, isUsableReal } from '../data/schema.js?v=20261228-2';
import { makeDemoState } from '../data/demo.js?v=20261228-2';
import { CAREER_LEVELS, ITALIAN_REGIONS, hasProvincialLevel, initialCareerStatistics, regionIdOf } from '../data/regions.js?v=20261228-2';
import { isOthersRow, withVotes } from './electorate.js?v=20261228-2';
import { MAX_AUTO_SLOTS, compareSaveProgress, slotLimit, storage } from './storage.js?v=20261228-2';
import { loadSettings } from './settings.js?v=20261228-2';
import { advanceNight, answerStatement, createNight, NIGHT_HOURS } from './night-engine.js?v=20261228-2';
import { F as FEMALE_FACE, avatarOf, avatarForGender, genderOf, statedGender } from './avatar.js?v=20261228-2';
import { CAMPAIGN_ACTIVITIES, DEBATE_TOPICS } from '../data/simulation/campaign-rules.js?v=20261228-2';
import { abandonKindScene, autoPlay, chooseInScene, createDebateScene, createRallyScene, createTalkShowScene, createVoteScene, invitedShows, sceneEffects, showFor, withStats as sceneWithStats, actRise, advanceRise, createRise, riseViewOf } from './late-engines.js?v=20261228-2';
import { abandonRally } from './rally-abandon.js?v=20261228-2';
import { answerRivalMove, rivalPulse, rivalsView } from './rival-life-engine.js?v=20261228-2';
import { abandonChallenge as abandonChallengeRun, challengeView as challengeViewOf, recordVerdict as recordChallengeVerdict, startChallenge as startChallengeRun, tickChallenge } from './challenge-engine.js?v=20261228-2';
import { tickerFor } from './studio-ticker.js?v=20261228-2';
import { assessProposal, createProposal, placeProposal, linkProposal as linkProposalTo, moveProposals, programPreview as programPreviewOf, proposalContext, proposalCredibility, proposalsOf, removeProposals, setProposalState as setProposalStateOf, updateProposal as updateProposalOf, linkableTo, FINANCING, TERRITORIES, DEADLINES, PROPOSAL_LIMIT } from './program-proposals.js?v=20261228-2';
import { isSurveyed } from './world-engine.js?v=20261228-2';
import { PREP_ACTIONS, applyPrepAction, missingOf, newPrep, openingShare, routeFactor, routesFor } from './candidacy-routes.js?v=20261228-2';
import { promiseAgenda, promiseFeasibility as promiseFeasibilityOf, accordPromises, areaIndicator as areaIndicatorOf, fiscalRoom, credibility as baseProgramCredibility, derivePriorities, makePromise as makeProgramPromise, modifyPromise as modifyProgramPromise, negotiatePromise as negotiateProgramPromise, promisesOf, PROMISE_SETTLED, rivalProgram, setPromisePriority as setProgramPromisePriority, tickPromises, topicOfArea, withdrawPromise as withdrawProgramPromise } from './program-engine.js?v=20261228-2';
import { advanceDays, formatDate } from './time.js?v=20261228-2';
import { CALENDAR_RULES } from './calendar-planner.js?v=20261228-2';
import { GENDERS, STARTING_OFFICES, STARTING_ROLES, normalizeGender, validateNewCareerDraft } from './career-rules.js?v=20261228-2';
import { candidateLabel, activityAvailability, advanceCampaign, excludeFromRace, applyCrewProfile, breakCampaignAlliance, campaignDebts, createCampaign, decayEndorsers, decideCampaignEvent, followWorld, mergeEndorsers, mergeRivalRegistry, negotiateCampaignAlliance, performCampaignActivity, rivalLedger, setCampaignStrategy, setExpectation } from './campaign-engine.js?v=20261228-2';
import { electionAftermath } from './aftermath-engine.js?v=20261228-2';
import { advancementOdds, progressionFactors } from './progression-engine.js?v=20261228-2';
import { hasStart, planLines, startMods, startPlan, startStatDeltas } from './start-engine.js?v=20261228-2';
import { objectiveMods } from './objective-engine.js?v=20261228-2';
import { END_KINDS, addToHall, careerFacts, hallEntry, legacyBoon, legacyScore, legacyTags, retirementProblem, sortedHall } from './legacy-engine.js?v=20261228-2';
import { COMMITTEE_ACTIONS, committeeSupport, committeesAfterVote, createCommittees } from './committee-engine.js?v=20261228-2';
import { changePartner } from './parliament-engine.js?v=20261228-2';
import { governmentSpendingReview, playerSeatedOn, accordApplies, accordConflicts, parliamentInternals, premierGroupOf, answerCommitment, ensureAccord, offerConcession, tickAccord, changeSeats, checkMajority, record as recordParliament, setConfidenceVote, setGroupDirective, createReferenceGovernment, neverHadGovernment, offerGroupSupport, requestGovernmentPost, withdrawGroupSupport, partnerSatisfaction, acceptLawDemand, activeMinisters, amendLawPolicy, askConfidenceOnLaw, groupProfile, issueDecree, majoritySummit, reshuffleMinister, setGovernmentProgram, settlePartnerDemand, withdrawLaw, playerInMajority, advanceGovernmentWeek, majorityShift, advanceLaw, amendLaw, assignMinister, assignPlayerGroup, canManageParliament, compromiseLaw, contestCommitteeRole, createParliamentState, enterParliament, formGovernment, leaveParliament, negotiateGovernmentSupport, negotiateLaw, normalizeParliamentState, proposeLaw, reviseGovernmentCoalition, triggerGovernmentCrisis, voteGovernmentConfidence } from './parliament-engine.js?v=20261228-2';
import { secretariatWork, activityProblem, dissolutionWait, situation, addProvincialCalendar, declareAmbition, scheduleEarlyLocalElection, alignLocalCalendar, localCalendarOf, committeeAction, partyTreasuryOp, startTreasuryOperation, requestFundsFromParty, payIntoParty, staffChange, staffGive, staffSetStatus, setCommunication, setPartyProgram, addSituationEvent, addWorldReaction, advanceWeek, alignCurrent, assignOrgans, callEarlyCongress, contestPartyRank, createGameState, disciplineGroup, expelDissidents, isSecretary, joinParty, makeInvestment, nextPartyRank, partyInvestment, lifeBreakPact, lifeCadre, lifeCongress, lifeFound, lifeMerge, lifeOverview, lifeRebuild, lifeRename, lifeRespond, partyOpsAvailability, saveForElection, saveReserve, takeReserve, scheduleEarlyElection, primariesCampaign, setCandidacyRule, setPartyLine, markElectionHeld, markElectionRunning, normalizeGameState, openElection, performActivity, quitParty, recordResignation, refreshObjectives, relationValue, resolveInboxItem, spendTime, resumeElections, suspendElections, upcomingElections } from './career-engine.js?v=20261228-2';
import { ADVANCE_RULES, AMENDMENT_CAPITAL_COST, COMMUNICATION_STYLES, GOVERNMENT_CAPITAL_COSTS, PARLIAMENT_TIME_COSTS, PARTY_RANKS } from '../data/simulation/career-rules.js?v=20261228-2';
import { introduceInitiativeBill, lawState, statutesOf as statutesOfParliament, syncAgendas, advanceLegislativeWeek, amendOthersLaw, amendmentOdds, castFloorVote, floorKeyOf, linkGroupsToParties, setPlayerVote, speakOnLaw, BALLOTS, openVotesNotice, openVotesOf } from './lawmaking-engine.js?v=20261228-2';
import { seededRandom } from './vote-engine.js?v=20261228-2';
import { advanceCabinetWeek, joinAsSupport, majorityMargin } from './cabinet-engine.js?v=20261228-2';
import { actRegime, advanceRegime, createRegime, decideRegime, pushRegime, regimeView as regimeViewOf } from './late-engines.js?v=20261228-2';
import { actOnMember, advanceOrgs, orgsView } from './regime-people.js?v=20261228-2';
import { canStartMode } from '../data/mode-access.js?v=20261228-2';
import { settleMinistry, syncMandates } from './mandate-register.js?v=20261228-2';
import { FORMS, REGIME_ROLES as REGIME_ROLE_SPECS, candidacyRoleBlock, partyRoleBlock, homePlaceOf, altStartOf, careerFieldsOf, electoralModeOf, formHasPresident, formOf, crownText, formAllows, isScenarioStart, modeProfile, positionOf, regimeRoleCaps, regimeRoleOf, startTitleOf } from './game-modes.js?v=20261228-2';
import { actOnFigure, actOnPerson, advanceFigures, advancePeople, appointInRoster, candidatesFor, compatibility, refreshAppointments, POSITIONS as PEOPLE_POSITIONS, POSITION_BY_ID as PEOPLE_POSITION_BY_ID, composeList as composeListOf, createPeople, figuresView, listStrength, markOfficial, moveOnList as moveOnListOf, peopleView as peopleViewOf, rememberListMove, termOf } from './people-engine.js?v=20261228-2';
import { actOnLaw, advanceLawCycle, createLawCycle, lawCycleView as lawCycleViewOf } from './law-cycle-engine.js?v=20261228-2';
import { advancePersonal, createPersonal, decidePersonal, doPersonal, personalView as personalViewOf } from './personal-engine.js?v=20261228-2';
import { actCivic, advanceCivic, civicView as civicViewOf, createCivic, decideCivic } from './civic-engine.js?v=20261228-2';
import { chargePrice, priceOf, priceText } from './price.js?v=20261228-2';
import { ageOn } from './birth-date.js?v=20261228-2';
import { applyLinks, weeklyLinks } from './links-engine.js?v=20261228-2';
import { MAX_START_WEEKS, applyStartSituation, startDateProblem, startSituation } from './start-situations.js?v=20261228-2';
import { MAX_ADVANCE_WEEKS, cleanLabParams, describeLabCommand, enableLab, isLab, labCommand, labLog, runLabCommand } from './late-engines.js?v=20261228-2';
const labUndoStack = [];
import { advanceMovement, advanceRadical, answerRadical, createRadical, foundMovement, legacyEffects, movementAct, movementDecide, movementView, promoteRadical, radicalView } from './late-engines.js?v=20261228-2';
import { advanceEu, euAction, euView as euViewOf } from './late-engines.js?v=20261228-2';
import { COUNTRY_SCENE_RULES, applyCountryScene, chooseCountryScene, cinematicChoices, cinematicOf, cinematicsBetween, countrySceneList, countrySceneNode, countrySceneSummary, sceneCounterpart, startCountryScene } from './civic-scenes.js?v=20261228-2';
import { GROUPS as CIVIC_GROUPS } from './civic-engine.js?v=20261228-2';
import { CRISIS_ANSWERS, advanceDiplomacy, answerCrisis, createDiplomacy, decideSummit, diplomacyView, negotiate, openNegotiation, presidentTreaty } from './diplomacy-engine.js?v=20261228-2';
import { advanceCabinetLife, cabinetView, convokeMeeting as convokeCabinetMeeting, decideMeeting as decideCabinetMeeting, ministerFactor, resolveConflict as resolveCabinetConflict, resolveRequest as resolveCabinetRequest } from './cabinet-life-engine.js?v=20261228-2';
import { draftDossierBill, fundDossier, openDossiers, postponeDossier, settleProgram, tickDossiers, withdrawDossier } from './dossier-engine.js?v=20261228-2';
import { carryOverTerm, compactClosedInstitution, yearsAway, EP_COSTS, EP_GROUPS_2024, EP_ROLES, INSTITUTIONS, advanceInstitutionWeek, castLocalFloorVote, applyLocalEffect, bidRapporteur, concedeToGroup, createInstitution, committeeById, epGroupFor, grantDelega, localAreas, mandateRecord, proposeCofinance, proposeLocalAct, withdrawLocalAct, questionExecutive, requestCommittee, reshuffleLocal, revokeDelega, runForCommitteeRole, sameTerritory, setLocalVote, tableAmendment, territoryOf, territoryValue, weakCityAreas, withLocalState } from './local-engine.js?v=20261228-2';
import { answerProtest, payUpkeep, planWork, refundWork, resizeWork, resumeWork, setWorkFunding, settleCofinance, settleWorkIssue, suspendWork, workGap, workRequestFor } from './local-works-engine.js?v=20261228-2';
import { WORK_BY_ID, WORK_RULES } from '../data/simulation/local-works.js?v=20261228-2';
import { applyObjectiveOutcome, markProtestSeen, performDecision, respondToInitiative, respondToProtest } from './local-life-engine.js?v=20261228-2';
import { cadreName, cadreRoster as cadreRosterOf, LOCAL_ROLES } from './party-life-engine.js?v=20261228-2';
import { announceOutcome, celebrate, dismissCelebration, dismissOutcome, electionTone, electionVerdict, electionWin, voteVerdict } from './celebration.js?v=20261228-2';
import { candidacyBlock, candidacyLapses, candidacyRecord, incompatibleWith, institutionOffice, lapsesFor, lostOffices, officeLabel, officeScope, personalCandidacies } from './office-engine.js?v=20261228-2';
import { actTypeOf } from '../data/simulation/local-acts.js?v=20261228-2';
import { SECTOR_GAINS, competenceIn, gainSector, sectorFloors, standingFactors } from './standing-engine.js?v=20261228-2';
import { AREA_BY_ID, areasOfPortfolio, BILLION_PER_POINT, BUDGET_SESSION, GOVERNMENT_LINES, POLICY_AREAS, SOCIAL_TABLE, SPENDING_REVIEW, areaOf } from '../data/simulation/policy-rules.js?v=20261228-2';
import { negotiateCompromise as negotiateCompromiseOn, registerCoalition as registerCoalitionOn, withdrawCoalition as withdrawCoalitionOn, programAnalysis as programAnalysisOf, proposeTerm as proposeTermOn, termOptions as termOptionsOf, requestsView as requestsViewOf, refusedUntil, previewTerm as previewTermOn, answerCounter as answerCounterOn, expireNegotiations, settleDueTerms, settleOfficeTerms, negotiationsOf } from './world-engine.js?v=20261228-2';
import { migrateElectionVotes } from './result-migration.js?v=20261228-2';
import { positionOf as programPositionOf, THEMES as PROGRAM_THEMES, coalitionBlock, coalitionDeadline, coalitionMembersFor, isElectoralFor, registrationFor } from './alliance-rules.js?v=20261228-2';
import { addAdTransfer, opinionEffect, recordAccordOutcome, settleElectoralTerms, allianceBlock, allianceOf, inviteBlock, inviteImpact, inviteOdds, inviteToAlliance, playerAlliance, electionRoster, forceProfiles, mergeCandidates, mergeIntoPlayerForce, renamePlayerForce, setPlayerAgenda, splitPlayerForce, localShares, regionalShares, withRegionalLeans, withLocalCalendar, joinCoalition, acceptAlliance, addWorldEffects, advanceWorld, alignWorldToVote, allianceOdds, applyWorldSignals, axisOf, breakAlliance, campaignPollBonus, createWorld, isLegacyWorld, normalizeWorld, proposeAlliance, setGoverningForces, setPlayerParty, withCanonicalForces, withLatentForces, withPartyIdentities, withPositions } from './world-engine.js?v=20261228-2';
import { candidacyQuotas, FORMATION_PHASES, LEGISLATURE_RULES, NATIONAL_LINES, acceptMandate, crisisFormation, seatResult, startFormation, buildCoalitions, campaignWeekEffects, coalitionOptions, compactResult, contestedDistricts, createNationalState, europeanListSeats, formationStep, groupOfParty, homeDistricts, legislatureGroups, legislatureTerm, nationalCalendar, nationalHistory, nationalProjection, normalizeNationalState, openLegislature, politicheOutcome, regionalBreakdown, runEuropeanVote, runNationalVote, seatOutsider, seatPlayer, voteForces } from './legislature-engine.js?v=20261228-2';
import { classifyOutcome, nationalListShares, preferenceStanding } from './election-engine.js?v=20261228-2';
import { DIFFICULTIES, difficultyId, difficultyOf } from '../data/simulation/difficulty-rules.js?v=20261228-2';
import { POLL_EXTENSIONS, WORLD_PARTY_COUNT } from '../data/simulation/polling-rules.js?v=20261228-2';
import { hasPower as holdsPower } from './office-engine.js?v=20261228-2';
import { resignationPosts as resignationPostsOf } from './resignations.js?v=20261228-2';
import { powerProfile, commitmentGate as commitmentGateOf, commitmentMenu as commitmentMenuOf, commitmentVoice as commitmentVoiceOf } from './powers.js?v=20261228-2';
import { commitmentAgenda as commitmentAgendaOf, commitmentRegistry as commitmentRegistryOf, commitmentVerifier, evidenceOf, INDICATOR_AREA, isTerritorialPromise, territorialVerdict, weeklyCommitmentItems } from './commitments.js?v=20261228-2';
import { playerRoles, candidacyFacts, heldOfficesOf, institutionTarget as officeTargetOf, isPrimeMinister, officeFactsDetail, officeFactsDetailOf } from './roles.js?v=20261228-2';
import { activityFor, costProblem, leavePartyFor, sceneFactor, memoryAbout, memoryBalance, memoryWeight, recordWhy, remember, scheduleFollowUp } from './career-engine.js?v=20261228-2';
import { addLedger, advanceElection, ledgerLabel, affinity, applyPresidentCredit, composeAssembly, createPresidency, dealWithBloc, declareCandidacy, lineText, normalizePresidency, openElection as openPresidentialElection, playerStanding, presidencySchedule, presidentActivityEffects, presidentActivityProblem, politicalCrisis, presidentWeek, presidentialEligibility, proclaim, projection, quorumFor, resignPresidency, setPlayerLine, setPlayerVote as setPresidentialVote, settleLedger, sponsorCandidate, startPlayerPresidency, termEndOf, vetoCandidate, whiteSemester, withdrawCandidacy } from './presidency-engine.js?v=20261228-2';
import { PRESIDENCY_RULES, PRESIDENT_ACTIVITIES, PRESIDENT_ACTS } from '../data/simulation/presidency-rules.js?v=20261228-2';
import { PARTY_LINES, WEEKLY_ACTIVITIES } from '../data/simulation/career-rules.js?v=20261228-2';
import { CADRE_ACTIONS } from '../data/simulation/party-life-rules.js?v=20261228-2';
import { TREASURY_OPERATIONS } from '../data/simulation/finance-rules.js?v=20261228-2';
import { FINANCING as MINISTRY_FINANCING, MINISTRY_RULES, answerCrisis as answerMinistryCrisis, holdSession, lobbyColleague, newMinistry, openProposals, prepareProposal, respondAssignment, setPriority as setMinistryPriority, submitProposal, tickMinistry, withdrawProposal } from './ministry-engine.js?v=20261228-2';
import { dueReminders, markReminded } from './promise-reminders.js?v=20261228-2';
import { REQUEST_RULES, actionsFor as requestActionsFor, advanceRequest, generateRequest, linkOf as requestLinkOf, openRequests, takeAction as takeRequestAction } from './citizen-requests-engine.js?v=20261228-2';
import { ALLY_ACTIVITIES, isOpenActivity as allyActivityOpen, oddsOf as allyActivityOdds, resolveActivity as resolveAllyActivity, startActivity as startAllyActivity } from './alliance-activities.js?v=20261228-2';
import { advanceReferendum, askCouncils, campaignAction as referendumCampaignAction, createAbrogative, eligibility as referendumEligibility, fileRequest as fileReferendumRequest, isActive as referendumActive, late, maybeRevision, requestConstitutional } from './late-engines.js?v=20261228-2';
import { INITIATIVE_KINDS, advanceCollection, advanceParliamentPhase, createInitiative, depositInitiative as depositInitiativeRecord, endingEffects as initiativeEnding, isActive as initiativeActive, organize as organizeInitiativeRecord, overview as initiativeOverview, settleVerification, weeklyCost as initiativeWeeklyCost, withdraw as withdrawInitiativeRecord } from './initiative-engine.js?v=20261228-2';
import { repealMeasure, advanceSociety, applyBudgetPlan, applyLawToSociety, applySocialTable, applySpendingReview, calibrateWeights, createSociety, explainMood, measureDesign, mediaEvent, normalizeSociety, provisionalBudget, publicBudgetChoice, regionAttention, revokeMeasure, scheduleRegionalEffects, segmentAttention, societyMood, societyShock, observatorySociety } from './society-engine.js?v=20261228-2';
import { ACTIVITY_MEDIA, INDICATORS, ISSUE_TOPICS, SEGMENTS } from '../data/simulation/society-rules.js?v=20261228-2';
import { book, hasAsset, releaseElectionFund, setBudgetLevel } from './finance-engine.js?v=20261228-2';
import { WELCOME_PROMO, creditGame as creditWelcomeGame } from './welcome-reward.js?v=20261228-2';
import { BUDGET_SECTORS, EU_CALLS, PROJECT_TYPES } from '../data/simulation/project-rules.js?v=20261228-2';
import { applyCall, projectQuote, proposeProject, reportCall, setProjectFunding, settleProjectIssue, suspendProject } from './project-engine.js?v=20261228-2';
import { isPartyLeader, setMembershipFee as applyMembershipFee, treasuryBook } from './organization-engine.js?v=20261228-2';
import { startCampaign as applyMembershipCampaign } from './membership-ops.js?v=20261228-2';
import { appointmentPreview, applyAppointmentEffects, closePartyPosts, NO_PARTY_POSTS, TERM_WEEKS } from './appointment-economics.js?v=20261228-2';
import { OFFICIAL_TIERS, PROCEDURES, canPartyAct, installOfficial, officialCandidates, officialPreview, officialRenewal, officialsOf, officialsViewOf, partyRoleOf, partyRoleViewOf, postsHeld, refreshOfficials, renewOfficial, runSectionVote, slotId } from './party-roles.js?v=20261228-2';
import { selectContacts, syncContacts } from './contacts-engine.js?v=20261228-2';
import { POLL_SCENARIOS, fitCustom, normalizePollScenario, scenarioPoll } from './poll-scenario.js?v=20261228-2';
import { activityArticle, composeHeadline, markHomeSeen, markRead, newsroomWeek, weeklyNews, weeklyPopup } from './late-engines.js?v=20261228-2';
import { macroAreaOf, MACRO_AREAS } from '../data/simulation/policy-rules.js?v=20261228-2';
import { RACE_ROLES, RACE_RULES } from '../data/simulation/race-rules.js?v=20261228-2';
import { trainingBonus } from './party-treasury-ops.js?v=20261228-2';
import { humanLabel, isPlaceholderName } from './identity.js?v=20261228-2';
import { buildSlate, candidateOptions, candidateProfile, profileExtra, profileOrganisation, internalEffect, chooseCandidate, mergeSlate, profileStats, raceDue, raceOutcome, rootingOf, runRace, syncRoundRaces } from './race-engine.js?v=20261228-2';
import { MEMBER_HISTORY_LIMIT, closeVacancy, drawMemberChange, fillSeat, inOffice, isSeatPerson, leaveSeat, moveSeat, newMember, normalizeSeatPerson, openVacancy, partsWithGuests, rosterInSync, rosterPeople, rosterSeats, seatOf, syncRoster, vacanciesOf, withMemberEntry } from './seat-roster.js?v=20261228-2';

const STATE_VERSION = 10;
const POSITIONS_SET = new Set(['estrema sinistra', 'sinistra', 'centro-sinistra', 'centro', 'centro-destra', 'destra', 'estrema destra']);
const PARLIAMENTARY_CAMPAIGN_ROLES = Object.freeze({ deputato: 'camera', uninominale: 'camera', senatore: 'senato' });
const isRestorableSave = saved => saved && typeof saved === 'object' && saved.career && typeof saved.career === 'object' && saved.clock?.currentDate && saved.dataset && Array.isArray(saved.dataset.politicians);

import { isHiddenFrom, signedInUsername } from '../data/repositories/career-visibility.js?v=20261228-2';
import { PREMIUM_FIELDS, defaultAvatarFor, normalizeAvatar, premiumItemAllowed } from './avatar.js?v=20261228-2';
// The career that was running when the player left the account stays in the browser but is not opened for anybody else: the game starts empty and the career is back for its account.
const storedRaw = storage.load();
const careerHiddenAtStart = Boolean(storedRaw?.career?.id && isHiddenFrom(storedRaw.career.id, signedInUsername()));
const storedState = careerHiddenAtStart ? null : storedRaw;
// While a career is put away the empty start never overwrites the copy the browser holds of it.
let careerAway = careerHiddenAtStart;
// The slots and their index say the same thing from the first moment (a write that stopped half way leaves nothing orphaned or missing).
try { storage.repairSlots(); } catch { /* the slots are read as they are */ }
// A save written by a newer version of the game is not for this one: it is neither read down nor written over (this version stops saving while it is there).
const isFutureSave = saved => Number.isFinite(saved?.version) && saved.version > STATE_VERSION;
const futureProblem = version => `Salvataggio di una versione più recente del gioco (versione ${version}, questa è la ${STATE_VERSION}): non lo carico e non lo modifico. Aggiorna il gioco per riaprirlo.`;
// How the last save went, as facts (whatever message is shown): the changes not saved yet, why the last write failed, how many writes succeeded, the save of the previous version still to be kept aside, a lock.
let weekClosed = false;
let unsaved = false;
let saveFailure = null;
let saveSeq = 0;
let saveLock = isFutureSave(storedState) ? futureProblem(storedState.version) : null;
// The appointments of the Government in office, as the accords on offices read them: each minister's portfolio with the party of its group (both Chambers).
function governmentAppointments(parliament) {
  const government = parliament?.government;
  if (!government?.id) return null;
  const groups = ['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []);
  const partyOf = groupId => groups.find(group => group.groupId === groupId)?.partyId ?? null;
  return { id: government.id, proposedAt: government.proposedAt ?? null, majorityPartyIds: government.majorityPartyIds ?? [], ministers: (government.ministers ?? []).map(item => ({ portfolio: item.portfolio, partyId: partyOf(item.groupId), label: item.appointeeLabel ?? item.groupName ?? null, endedAt: item.endedAt ?? null })) };
}
function hydrateState(saved) {
  if (!saved) return makeDemoState();
  if (!isRestorableSave(saved)) {
    // Keep the unreadable save aside instead of overwriting it with the demo.
    storage.backup(saved, 'struttura-non-valida');
    return makeDemoState();
  }
  if (saved.version >= 5) return saved;
  if (saved.version >= 4) return { ...saved, parliament: saved.parliament ?? null };
  if (saved.version >= 3) return { ...saved, campaign: saved.campaign ?? null, parliament: null };
  const defaults = emptyDataset();
  const dataset = { ...defaults, ...(saved.dataset ?? {}) };
  for (const collection of Object.keys(defaults)) if (Array.isArray(defaults[collection])) {
    dataset[collection] = (saved.dataset?.[collection] ?? []).filter(record => record.source === DATA_SOURCES.SIMULATION || record.source === DATA_SOURCES.USER);
  }
  return { ...saved, dataset, ui: { ...(saved.ui ?? {}) }, campaign: saved.campaign ?? null, parliament: saved.parliament ?? null };
}

// The credibility of the programme: the promises (program-engine.js) and the published proposals of the programme editor (program-proposals.js: covered ones help, uncovered ones hurt).
function programCredibility(game, options = {}) {
  const base = baseProgramCredibility(game, options), extra = proposalCredibility(game, { society: options.society ?? null });
  return extra.delta || extra.notes.length ? { ...base, score: Math.round(Math.max(5, Math.min(100, base.score + extra.delta))), notes: [...base.notes, ...extra.notes] } : base;
}
const playerOf = s => s.dataset.politicians.find(item => item.id === s.career.playerId) ?? null;
// Can a rewarded video of the polls really help this career now? Only with a party of the player's in the national poll and a form of State with free parties: otherwise the video is
// not offered (the pages show the reason) — an advantage is never sold that could not apply.
function adRewardBlock(s) {
  if (!s?.game || !s.world || !s.career?.id) return 'Crea o carica una carriera per usare i video premiati.';
  const form = formOf(s);
  if (form && !formAllows(form, 'parties')) return `Sotto la forma «${FORMS[form]?.label ?? form}» non ci sono partiti liberi nei sondaggi: il video dei sondaggi non è disponibile in questa carriera.`;
  const party = s.world.parties?.find(item => item.id === s.world.playerPartyId && item.active);
  if (!party) return 'Il vantaggio va al tuo partito nei sondaggi: entra in un partito o fondane uno per usare questo video.';
  return null;
}
// The player on the stage of a country scene or a ceremony: the saved avatar, the name, the title the player really holds (the office in the regime, else the most important office held)
const PARTY_ROLE_KINDS = new Set(['fondatore', 'segretario', 'direzione', 'dirigente', 'iscritto']);
// what the choices of a scene look at: the capital in hand and the qualities of the player
const sceneContext = s => { const stats = statsOf(s); return { capital: s.game?.resources?.politicalCapital ?? 0, stats: Object.fromEntries(['experience', 'influence', 'reputation', 'notoriety'].map(key => [key, stats[key] ?? 50])) }; };
function scenePlayer(s) {
  const player = playerOf(s);
  const role = s.regime && !s.regime.ended ? REGIME_ROLE_SPECS[s.regime.playerRole] : null;
  const roles = (() => { try { return playerRoles(s).roles; } catch { return []; } })();
  const title = role ? (role.head ? s.regime.head?.title ?? role.label : role.label) : (roles.find(item => !PARTY_ROLE_KINDS.has(item[0])) ?? roles[0])?.[1] ?? 'Politico';
  return { id: player?.id ?? 'giocatore', role: 'giocatore', name: player?.displayName ?? [s.career?.firstName, s.career?.lastName].filter(Boolean).join(' ') ?? 'Tu', title, avatar: avatarOf(player), player: true, crown: Boolean(role?.head && /monarchia/.test(s.regime?.form ?? '')), uniform: s.regime?.playerRole === 'ufficiale' ? 'militare' : null };
}
const statsOf = s => Object.fromEntries(s.dataset.statistics.filter(item => item.subjectId === s.career.playerId).map(item => [item.metric, item.value]));
const playerStat = (s, metric, fallback = 50) => statsOf(s)[metric] ?? fallback;
const elapsedDays = (from, to) => Math.max(0, Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86400000));
const round2 = value => Math.round(value * 100) / 100;
const clampTo = (value, min, max) => Math.max(min, Math.min(max, value));
const deepCopy = value => value == null ? value : jsonClone(value);
const hashText = value => [...String(value)].reduce((n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0, 2166136261) || 1;
// (a Multiplayer match gives every player the same seed, `matchStart`, written by the server only: the name and the age of a person never change the world he starts in)
const seedOf = s => { const player = playerOf(s); return s.career.matchStart?.seed ?? `${player?.displayName}|${player?.birthDate}|${s.career.startedAt}|${s.career.initialLevel}`; };
const indicatorLabel = id => INDICATORS.find(item => item.id === id)?.label ?? id;

// Verified deputies of the player's own circoscrizione, from different groups, as campaign opponents.
const territoryKey = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('it-IT').replace(/[^a-z]/g, '');
function pertinentDeputies(people = {}, region, seedText) {
  const target = territoryKey(region);
  if (!target) return [];
  const groups = new Map((people.groups ?? []).map(group => [group.id, group.officialName]));
  const rank = person => [...`${seedText}|${person.id}`].reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 7);
  // Only deputies in office: a mandate that ended (e.g. Bagnai, 15/09/2026) leaves the pool.
  const pool = (people.politicians ?? []).filter(person => person.source === DATA_SOURCES.REAL && person.verified === true && person.chamber === 'camera' && !person.termEnd && territoryKey(person.circoscription).startsWith(target)).sort((a, b) => rank(a) - rank(b));
  const picked = [];
  for (const person of pool) {
    if (picked.length === 3) break;
    if (picked.some(item => item.groupId === person.groupId)) continue;
    picked.push({ id: person.id, fullName: person.fullName, chamber: person.chamber, groupId: person.groupId, groupName: groups.get(person.groupId) ?? null, electedOnList: person.electedOnList ?? null, circoscription: person.circoscription, sourceUrl: person.sourceUrl, sourceName: person.sourceName });
  }
  return picked;
}

// Where the player lives for the career: the comune and the region, and the province when it has organs of its own.
function placeOf(s) {
  const player = playerOf(s);
  const home = homePlace(s);
  return { municipality: player?.municipality ?? null, region: player?.region ?? null, ...(hasProvincialLevel(home) ? { province: home.provinceName ?? null, provinceCode: home.provinceCode ?? null, provinceType: home.provinceType ?? null } : {}) };
}
function buildGame(s, { partyLabel = null, founder = null, funds = null } = {}) {
  const player = playerOf(s);
  const partyId = player ? player.partyId : s.career.partyId;
  const partyRecord = s.dataset.parties.find(item => item.id === partyId);
  return createGameState({
    seedText: seedOf(s),
    currentDate: s.clock.currentDate, level: s.career.initialLevel,
    party: partyId ? { id: partyId, label: partyLabel ?? partyRecord?.officialName ?? partyRecord?.name ?? null, founder: founder ?? partyRecord?.source === DATA_SOURCES.USER } : null,
    place: placeOf(s),
    stats: statsOf(s), parliament: s.parliament, funds, difficulty: s.career.difficulty ?? 'normale', localCalendar: localCalendarFor(s), start: s.career.start ?? null
  });
}
function playerGovernment(parliament, playerId, playerGroupId, date) {
  if (!parliament) return parliament;
  const groups = ['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []);
  const byId = new Map(groups.map(group => [group.groupId, group]));
  const coalition = new Set([...(parliament.government?.coalitionGroupIds ?? []), playerGroupId].filter(id => byId.has(id)));
  for (const chamber of ['camera', 'senato']) {
    const rows = groups.filter(group => group.chamber === chamber);
    const needed = Math.floor(rows.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) / 2) + 1;
    let seats = rows.filter(group => coalition.has(group.groupId)).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0);
    for (const group of rows.filter(group => !coalition.has(group.groupId)).sort((a, b) => (b.simulatedSeats ?? 0) - (a.simulatedSeats ?? 0))) {
      if (seats >= needed) break;
      coalition.add(group.groupId); seats += group.simulatedSeats ?? 0;
    }
  }
  const coalitionGroupIds = [...coalition];
  const coalitionReferenceGroupId = byId.has(playerGroupId) ? playerGroupId
    : [parliament.government?.premierGroupId, ...coalitionGroupIds, ...[...groups].sort((a, b) => (b.simulatedSeats ?? 0) - (a.simulatedSeats ?? 0)).map(group => group.groupId)].find(id => byId.has(id) && coalition.has(id)) ?? null;
  const externalPrimeMinister = !byId.has(playerGroupId);
  const government = {
    ...(parliament.government ?? {}), id: parliament.government?.id ?? makeId('governo-giocatore-iniziale'),
    name: 'Governo iniziale del giocatore', status: 'active', formedBy: 'player', primeMinister: 'player',
    premierGroupId: coalitionReferenceGroupId, coalitionReferenceGroupId, externalPrimeMinister, coalitionGroupIds, supportingGroupIds: [], ministers: parliament.government?.ministers ?? [],
    partners: Object.fromEntries(coalitionGroupIds.filter(id => id !== playerGroupId).map(id => [id, { satisfaction: 65, demand: null, source: DATA_SOURCES.SIMULATION }])),
    confidenceVotes: [], crisisSeverity: 0, stability: 65, formedAt: date, inheritedAt: null,
    source: DATA_SOURCES.SIMULATION, startingMandate: true, playerId
  };
  const next = { ...parliament, government };
  return recordParliament(next, date, 'governo-costituito', 'La carriera inizia con il giocatore Presidente del Consiglio e una maggioranza simulata in entrambe le Camere.', { governmentId: government.id, primeMinister: 'player', formedBy: 'player', externalPrimeMinister, coalitionReferenceGroupId, coalitionGroupIds, source: DATA_SOURCES.SIMULATION });
}
function withCapital(parliament, game) {
  if (!parliament || !game) return parliament;
  // (whether the player leads the national group is a fact of the career: the interface reads it from here to offer the directive of vote)
  const leadsGroup = Boolean(parliament.player?.groupId && game.flags?.groupLeader?.groupId === parliament.player.groupId);
  const player = parliament.player && parliament.player.leadsGroup !== leadsGroup ? { ...parliament.player, leadsGroup } : parliament.player;
  return { ...parliament, ...(player ? { player } : {}), difficulty: game.difficulty ?? parliament.difficulty ?? 'normale', resources: { ...parliament.resources, politicalCapital: game.resources.politicalCapital } };
}
// Real forces that populate the political world. With a real poll in the dataset, the career opens with it:
// the forces it measures, with their real shares and source; otherwise the most chosen parties in the 2x1000 (MEF).
// Every force carries its documented collocazione and whether it belongs to the real majority in office.
let realForces = [];
let twoPerThousandById = new Map();
let realPollStart = null;
let realPositions = new Map();
// The other forces of the database, outside the opening poll: they can enter the polls later in the simulation.
let realLatent = [];
// One force per party in the polls: MEF aliases → the registered party; components of a list the poll measures as
// one force (Sinistra Italiana, Europa Verde → Alleanza Verdi e Sinistra) → that force. identities: the real
// catalogue with the owner's corrections (names, abbreviations, colours, collocazione).
let realForceMap = {};
let realIdentities = {};
// New careers start on the date of the real snapshot, so that government, Parliament and the opening poll are current.
let realStartDate = null;
// The Government in office at the start, derived from the real data (government-reference.js): every career finds it.
let referenceGovernment = null;
// The verified groups of the real Chambers: with them the national Parliament works from the first week of every
// career, also when the player does not sit in it.
let realParliamentaryGroups = [];
// Ids (as the polls know them) of the forces that stood at the last general election: the starting point of the roster of the next one.
let precedentNational = new Set();
// The real calendar of local and regional votes (local-elections.json): each comune and region votes in its year.
let localElections = null;
// The population of the comuni (ISTAT, imported): the size class of a comune comes from it (src/core/municipal-rules.js); null until the file is imported.
const bandOfComune = code => bandOfMunicipality(code);
const localCalendarFor = s => { if (!localElections) return null; const place = homePlace(s); return localCalendarOf(localElections, { municipalityCode: place.municipalityCode, region: place.region, seed: `${place.region}|${place.municipality}`, provinceCode: place.provinceCode }); };
// How each region leans compared with the country, camp by camp: the real vote of 2022 (Camera, single-member colleges).
const CAMP_OF_ALLIANCE_2022 = Object.freeze({ cdx: 'destra', csx: 'sinistra', m5s: 'sinistra', 'azione-iv': 'centro' });
function regionalLeans(geography) {
  if (!geography?.camera?.collegi?.length) return null;
  const allianceOf = new Map((geography.lists ?? []).map(item => [item.code, CAMP_OF_ALLIANCE_2022[item.alliance2022] ?? null]));
  const totals = {};
  const national = { destra: 0, sinistra: 0, centro: 0, all: 0 };
  for (const district of geography.camera.collegi) {
    const region = totals[district.region] ??= { destra: 0, sinistra: 0, centro: 0, all: 0 };
    for (const [code, votes] of Object.entries(district.votes ?? {})) {
      const camp = allianceOf.get(code);
      region.all += votes; national.all += votes;
      if (camp) { region[camp] += votes; national[camp] += votes; }
    }
  }
  const pct = (part, all) => all ? part * 100 / all : 0;
  return Object.fromEntries(Object.entries(totals).map(([region, value]) => [region, Object.fromEntries(['destra', 'sinistra', 'centro'].map(camp => [camp, Math.round((pct(value[camp], value.all) - pct(national[camp], national.all)) * 10) / 10]))]));
}
const localSummary = doc => ({ regions: doc.regions, municipalities: Object.fromEntries(Object.entries(doc.municipalities ?? {}).map(([date, codes]) => [date, codes.length])) });
function forcesFrom({ twoPerThousand = [], parties = [], movements = [], coalitions = [], polls = [], governingIds = [], startDate = null, electoralLists = [] }) {
  realStartDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate ?? '') ? startDate : null;
  const entities = [...parties, ...movements, ...coalitions].filter(isUsableReal);
  const catalog = new Map(entities.map(item => [item.id, item]));
  const canonical = id => catalog.get(id)?.sameEntityAs ?? id;
  realPositions = new Map(entities.filter(item => item.politicalPosition).map(item => [item.id, item.politicalPosition]));
  twoPerThousandById = new Map(twoPerThousand.filter(row => row.source === DATA_SOURCES.REAL && row.verified === true && catalog.has(row.partyId)).map(row => [canonical(row.partyId), row]));
  const governing = new Set(governingIds.map(canonical));
  const reference = reference2x1000;
  // The latest real poll available on the day the career starts.
  const poll = polls.filter(item => item.source === DATA_SOURCES.REAL && (item.verified === true || item.verificationStatus === 'in-attesa-di-conferma') && item.results?.length && (!realStartDate || String(item.publishedAt) <= realStartDate)).sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
  let forces;
  if (poll) {
    const rows = poll.results.filter(row => catalog.has(canonical(row.entityId)));
    realPollStart = { id: poll.id, label: poll.label, publishedAt: poll.publishedAt, verificationStatus: poll.verified === true ? 'verificato' : 'in-attesa-di-conferma', verifiedAt: poll.verifiedAt ?? null, transcribedAt: poll.transcribedAt ?? null, referenceDate: poll.referenceDate ?? null, deltaNote: poll.deltaNote ?? null, fieldworkFrom: poll.fieldworkFrom ?? null, fieldworkTo: poll.fieldworkTo ?? null, method: poll.method ?? null, sourceUrl: poll.sourceUrl, sourceName: poll.sourceName, results: rows.map(row => ({ partyId: canonical(row.entityId), share: row.share, delta: row.delta ?? 0 })) };
    forces = rows.map(row => {
      const entity = catalog.get(canonical(row.entityId));
      // The name in the poll is the short one the source uses; a name the owner corrected wins over it, so a correction reaches the polls from the first day.
      return { id: entity.id, label: entity.adminEdited?.fields?.includes('officialName') ? entity.officialName : row.label, officialName: entity.officialName, abbreviation: entity.abbreviation ?? null, brandColor: entity.color ?? null, share: row.share, position: entity.politicalPosition ?? null, governing: governing.has(entity.id), reference: reference(entity.id), pollReference: { share: row.share, label: poll.label, publishedAt: poll.publishedAt, sourceUrl: poll.sourceUrl, source: DATA_SOURCES.REAL } };
    });
  } else {
    realPollStart = null;
    forces = [...twoPerThousandById.entries()].sort((a, b) => b[1].validChoices - a[1].validChoices).slice(0, WORLD_PARTY_COUNT).map(([id, row]) => {
      const party = catalog.get(id) ?? catalog.get(row.partyId);
      return { id: party.id, label: party.officialName, abbreviation: party.abbreviation ?? null, share: row.shareOfChoices, position: party.politicalPosition ?? null, governing: governing.has(party.id), reference: reference(party.id) };
    });
  }
  realLatent = latentCandidates(entities, parties, forces, coalitions);
  const measured = new Set(forces.map(force => force.id));
  realForceMap = Object.fromEntries([
    ...entities.filter(item => item.sameEntityAs && catalog.has(item.sameEntityAs)).map(item => [item.id, item.sameEntityAs]),
    ...coalitions.filter(item => measured.has(item.id)).flatMap(item => (item.componentPartyIds ?? []).map(id => [id, item.id]))
  ]);
  // The forces that stood at the last general election (the lists of 2022 and the parties they bring together), as the polls know them: the roster of the next vote starts from them.
  precedentNational = new Set(electoralLists.filter(item => item.source === DATA_SOURCES.REAL && item.verified === true && item.electionId === 'election-it-politiche-2022').flatMap(item => [item.partyId, item.coalitionId, ...(item.componentPartyIds ?? [])]).filter(Boolean).map(id => realForceMap[canonical(id)] ?? canonical(id)));
  realIdentities = Object.fromEntries([...entities, ...parties.filter(item => item.adminCreated)].map(item => [item.id, { label: forces.find(force => force.id === item.id)?.label ?? item.officialName, officialName: item.officialName, abbreviation: item.abbreviation ?? null, position: item.politicalPosition ?? null, color: item.color ?? null }]));
  return forces;
}
// The force the polls measure for a party: itself, the registered party of an alias, or the list it runs in.
function pollForceOf(partyId) {
  return realForceMap[partyId] ?? partyId;
}
// Saves are brought in line with one force per party and with the owner's corrections, without losing history.
function alignWorld(world) {
  if (!world) return world;
  return withPartyIdentities(withCanonicalForces(world, realForceMap, realIdentities), realIdentities);
}
const reference2x1000 = id => { const row = twoPerThousandById.get(id); return row ? { validChoices: row.validChoices, shareOfChoices: row.shareOfChoices, amountEuro: row.amountEuro, year: row.declarationYear, source: DATA_SOURCES.REAL } : null; };
// Every other force of the database can enter the polls later: the active real parties and movements (not the
// historical ones, not the duplicates, not the components of a list the poll already measures) and the parties added
// by the owner. They start outside the polls, with no published figure.
function latentCandidates(entities, parties, forces, coalitions) {
  const measured = new Set(forces.map(force => force.id));
  const inLists = new Set(coalitions.filter(item => measured.has(item.id)).flatMap(item => item.componentPartyIds ?? []));
  // The forces a world already has are skipped by the world itself (an older career may have started from another
  // poll): here only the aliases and the components of a list measured as one force are left out.
  const real = entities.filter(item => item.entityType !== 'coalition' && !item.sameEntityAs && item.status === 'active' && !item.adminHidden && !inLists.has(item.id));
  const added = parties.filter(item => item.adminCreated && !item.adminHidden);
  return [...real, ...added].map(item => ({
    id: item.id, label: item.officialName ?? item.name, officialName: item.officialName ?? null, abbreviation: item.abbreviation ?? null, position: item.politicalPosition ?? null,
    brandColor: item.color ?? null, regional: item.level === 'regional', regionId: item.regionId ?? null, regionalPresence: Boolean(item.regionalPresence), weight: twoPerThousandById.get(item.id)?.shareOfChoices ?? 0,
    refSource: item.source === DATA_SOURCES.REAL ? 'real' : 'user', origin: item.adminCreated ? 'admin' : 'real', reference: reference2x1000(item.id)
  }));
}
// A world is out of date when it never received the forces outside the polls, or when the database changed since.
function latentOutOfDate(world) {
  if (!world || !realLatent.length) return false;
  if (!world.latentSeeded) return true;
  const known = new Set([...world.parties.map(party => party.id), ...(world.latent ?? []).map(item => item.id)]);
  const wanted = new Set(realLatent.map(item => item.id));
  const regionOf = new Map(realLatent.map(item => [item.id, item.regionId ?? null]));
  return realLatent.some(item => !known.has(item.id)) || (world.latent ?? []).some(item => !wanted.has(item.id) || (regionOf.get(item.id) ?? null) !== (item.regionId ?? null));
}
// The player's party as the simulated world sees it: a real party is only an id, a label and its collocazione.
function worldPartyOf(s, record = null) {
  const player = playerOf(s);
  const ownId = player ? player.partyId : s.career.partyId;
  if (!ownId) return null;
  // A party measured inside a list (SI, EV → AVS) or under another name is the force of that list in the polls.
  const partyId = pollForceOf(ownId);
  if (partyId !== ownId) {
    const identity = realIdentities[partyId] ?? {};
    const own = record ?? s.dataset.parties.find(item => item.id === ownId) ?? null;
    return { id: partyId, label: identity.label ?? identity.officialName ?? partyId, abbreviation: identity.abbreviation ?? null, brandColor: identity.color ?? null, refSource: DATA_SOURCES.REAL, founder: false, position: identity.position ?? null, reference: null, component: { id: ownId, label: own?.officialName ?? own?.name ?? null } };
  }
  const known = record ?? s.dataset.parties.find(item => item.id === partyId) ?? null;
  const reference = twoPerThousandById.get(partyId);
  return {
    id: partyId, label: known?.officialName ?? known?.name ?? s.game?.party?.label ?? null, abbreviation: known?.abbreviation ?? null,
    brandColor: known?.color ?? null, refSource: known?.source ?? DATA_SOURCES.REAL,
    founder: s.game?.party?.affiliation === 'founder', initialShare: reference?.shareOfChoices,
    position: known?.politicalPosition ?? realPositions.get(partyId) ?? known?.position ?? null,
    reference: reference ? { validChoices: reference.validChoices, shareOfChoices: reference.shareOfChoices, amountEuro: reference.amountEuro, year: reference.declarationYear, source: DATA_SOURCES.REAL } : null
  };
}
function buildSociety(s) {
  const player = playerOf(s);
  return createSociety({ seedText: seedOf(s), date: s.clock.currentDate, week: s.game?.week.index ?? 1, homeRegion: player?.region ?? null, notoriety: playerStat(s, 'notoriety', 20) });
}
// The poll a career opens with: the latest real Supermedia, or (career.pollScenario, chosen in the wizard) an invented picture over the same forces. The scenario depends only on the mode, the seed and
// the real rows, never on the player or the date, so the wizard shows exactly what the game will start from and a rebuilt world gets the same one. The real data (realPollStart, realForces) are never changed.
const scenarioRows = () => { const known = new Set(realForces.map(force => force.id)); return (realPollStart?.results ?? []).filter(row => known.has(row.partyId)); };
export function openingScenario(raw) {
  const scenario = normalizePollScenario(raw);
  const rows = scenarioRows();
  if (scenario.mode === 'realistico' || !rows.length) return null;
  return { scenario, label: POLL_SCENARIOS[scenario.mode].label, poll: scenarioPoll(scenario, { rows, seedText: 'politicando' }), base: realPollStart };
}
// THE SAME STRENGTH FOR EVERY PLAYER OF A MATCH (core/mp-engine.js). The parties the players chose share what they are worth together in the latest real poll, half each (a new party or one no poll measures counts zero, and nobody
// starts under MATCH_FLOOR): every other force keeps its real figure in every career of the match. What a chosen party loses in the career where the other one does not exist goes to «Altri».
const MATCH_FLOOR = 3;
export function matchPicture(partyIds) {
  const real = new Map(scenarioRows().map(row => [row.partyId, row.share])), forces = [...new Set(partyIds.map(id => (real.has(pollForceOf(id)) ? pollForceOf(id) : id)))];
  const share = Math.max(MATCH_FLOOR, Math.round(partyIds.reduce((sum, id) => sum + (real.get(pollForceOf(id)) ?? 0), 0) / Math.max(1, partyIds.length) * 10) / 10);
  return { share, shares: Object.fromEntries(forces.filter(id => real.has(id)).map(id => [id, share])) };
}
function matchOpening(match, ownId) {
  const rows = scenarioRows().map(row => ({ ...row, share: match.shares[row.partyId] ?? row.share, delta: 0 })), own = pollForceOf(ownId);
  if (!rows.some(row => row.partyId === own)) rows.push({ partyId: own, share: match.share, delta: 0 });
  // never more than a hundred: what is too much leaves the forces nobody chose, in proportion
  const sum = rows.reduce((n, row) => n + row.share, 0), chosen = row => row.partyId === own || match.shares[row.partyId] !== undefined, free = rows.filter(row => !chosen(row)).reduce((n, row) => n + row.share, 0), over = sum - 99;
  if (over > 0 && free > 0) for (const row of rows) if (!chosen(row)) row.share = Math.round((row.share - over * row.share / free) * 10) / 10;
  return { scenario: { mode: 'personalizzato', seed: null }, label: 'Partenza alla pari', poll: { rows }, base: realPollStart, own };
}
function buildWorld(s, record = null) {
  const player = playerOf(s);
  const equal = s.career?.matchStart && realPollStart ? matchOpening(s.career.matchStart, player?.partyId ?? s.career.partyId) : null;
  const opening = equal ?? openingScenario(s.career?.pollScenario);
  const shares = opening ? new Map(opening.poll.rows.map(row => [row.partyId, row.share])) : null;
  const forces = shares ? realForces.map(force => shares.has(force.id) ? { ...force, share: shares.get(force.id) } : force) : realForces;
  const realPoll = opening ? { ...opening.base, results: opening.poll.rows, scenario: { mode: opening.scenario.mode, seed: opening.scenario.seed, label: opening.label, basedOn: { id: opening.base.id, label: opening.base.label, publishedAt: opening.base.publishedAt, referenceDate: opening.base.referenceDate ?? null } } } : realPollStart;
  return createWorld({
    seedText: seedOf(s),
    date: s.clock.currentDate, week: s.game?.week.index ?? 1, place: { region: player?.region ?? null, municipality: player?.municipality ?? null },
    playerParty: worldPartyOf(s, record), forces, stats: statsOf(s), realPoll, pollNoise: difficultyOf(s.career?.difficulty).pollNoise, latent: realLatent, equalShare: equal ? s.career.matchStart.share : null
  });
}
// The demo protagonist used to carry a realistic invented name: it becomes an explicit demo label.
function renameLegacyDemo(raw) {
  const politicians = raw.dataset?.politicians;
  if (!politicians?.some(item => item.id === 'politico-demo' && item.displayName === 'Giulia Rinaldi')) return raw;
  return { ...raw, dataset: { ...raw.dataset, politicians: politicians.map(item => item.id === 'politico-demo' && item.displayName === 'Giulia Rinaldi' ? { ...item, firstName: 'Profilo', lastName: 'Demo', displayName: 'Profilo demo (simulato)' } : item) } };
}
// A save that used one of the old invented demo parties keeps it as the player's own (user) party; the others disappear.
function migrateDemoParty(s) {
  const demo = s.dataset.parties.filter(party => party.source === DATA_SOURCES.SIMULATION);
  if (!demo.length || s.career.status === 'demo') return s;
  const partyId = playerOf(s)?.partyId ?? s.career.partyId;
  const parties = s.dataset.parties.filter(party => party.source !== DATA_SOURCES.SIMULATION || party.id === partyId).map(party => party.id === partyId ? { ...party, source: DATA_SOURCES.USER, legacyDemo: true } : party);
  return { ...s, dataset: { ...s.dataset, parties } };
}
// The institutions of an older save get what the works and the province's own services need (a place with its codes, an empty list of works, the province's services starting
// from the region's): what they already have stays as it is. Closed institutions too, their record is read later.
function migrateLocal(local, society) {
  if (!local?.institutions?.length) return local;
  let changed = false;
  const institutions = local.institutions.map(inst => { const next = compactClosedInstitution(withLocalState(inst, society?.regions?.[inst.region]?.indicators ?? null)); if (next !== inst) changed = true; return next; });
  return changed ? { ...local, institutions } : local;
}
// The player's record on load: the avatar cleaned (a trait that no longer exists or is missing takes the stable default of the character) and the gender brought to man or woman (an older value is kept in legacyGender).
function withPlayerLook(person, playerId) {
  if (!person) return person;
  let next = person;
  if (person.id === playerId && typeof person.gender === 'string' && !GENDERS.includes(person.gender)) next = { ...next, gender: normalizeGender(person.gender), legacyGender: person.gender };
  // the saved look keeps every choice; its base follows the gender the record states (a woman's avatar saved with the masculine face, or with a beard, is set right: core/avatar.js)
  // (a gender kept from an old value the game no longer has, `legacyGender`, is not a stated gender: the look stays as it was)
  if (person.avatar !== undefined) next = { ...next, avatar: avatarForGender(normalizeAvatar(person.avatar, defaultAvatarFor(person.id)), next.legacyGender ? null : statedGender(next)) };
  return next;
}
let storeReady = false;
function prepareState(input) {
  const raw = renameLegacyDemo(input);
  const parliament = normalizeParliamentState(raw.parliament);
  // A message on screen belongs to the moment it was shown, not to the save.
  const careerId = String(raw.career?.id ?? raw.saveMeta?.careerId ?? `carriera-recuperata-${hashText(`${raw.career?.playerId ?? 'senza-player'}|${raw.career?.startedAt ?? raw.clock?.currentDate ?? ''}`).toString(36)}`);
  const base = { ...raw, version: STATE_VERSION, saveMeta: { ...(raw.saveMeta ?? {}), careerId, revision: Math.max(Number.isSafeInteger(raw.saveMeta?.revision) ? raw.saveMeta.revision : 0, storage.latestRevision(careerId)) }, campaign: raw.campaign ?? null, parliament, ui: { ...(raw.ui ?? {}), toast: null } };
  const normalized = normalizeGameState(raw.game) ?? buildGame(base);
  // A career made before the provincial level, in a place that has a province with organs: its next vote enters the calendar.
  const game = addProvincialCalendar(normalized, homePlace({ ...base, game: normalized }), localCalendarFor({ ...base, game: normalized }), normalized.week?.startedAt ?? base.clock?.currentDate);
  // The date never stays behind the week in progress (saves where a new career had put the real start date back).
  if (game?.week?.startedAt && base.clock?.currentDate && base.clock.currentDate < game.week.startedAt) base.clock = { ...base.clock, currentDate: game.week.startedAt };
  // Governments formed before Prime Ministers were tracked were the player's.
  if (parliament?.government && !parliament.government.formedBy) parliament.government = { ...parliament.government, formedBy: 'player', primeMinister: ['active', 'crisis'].includes(parliament.government.status) ? 'player' : null, agenda: parliament.government.agenda ?? [] };
  const world = normalizeWorld(raw.world) ?? buildWorld({ ...base, game });
  const society = normalizeSociety(raw.society) ?? buildSociety({ ...base, game });
  // The national cycle (calendar, campaign, last votes, formation of the Government) follows the career's legislature.
  let national = normalizeNationalState(raw.national, { currentDate: base.clock.currentDate, legislature: raw.national ? null : game.legislature ?? null });
  if ((game.legislature?.number ?? 19) > national.legislature.number) national = normalizeNationalState({ ...national, legislature: { ...game.legislature } }, { currentDate: base.clock.currentDate });
  // The President of the Republic: the term in office and the next election (older saves find the current term).
  const presidency = normalizePresidency(raw.presidency, { date: base.clock.currentDate, seed: seedOf({ ...base, game }) });
  const prepared = { ...base, game, world, society, national, presidency, parliament: withCapital(parliament, game), local: migrateLocal(raw.local, society), races: { version: 2, items: Array.isArray(raw.races?.items) ? raw.races.items : [], archive: Array.isArray(raw.races?.archive) ? raw.races.archive : [] } };
  // Saves of the first versions kept technical labels as names for the assessors of the councils and the leaders of the committees («Assessore (figura simulata) · Lista»): the name they should have, from a stable key.
  // (only those placeholders; every other name — and every real politician — is left as it is)
  const fixIdentities = state => {
    const institutions = (state.local?.institutions ?? []).map(inst => {
      const exec = inst.executive;
      if (!exec) return inst;
      const members = (exec.members ?? []).map(member => isPlaceholderName(member.label) ? { ...member, label: humanLabel(member.label, `${inst.kind}|${inst.name}|${member.portfolio}`, { region: inst.region ?? null }) } : member);
      const label = isPlaceholderName(exec.label) ? humanLabel(exec.label, `${inst.kind}|${inst.name}|guida`, { region: inst.region ?? null }) : exec.label;
      return members.some((m, i) => m !== exec.members[i]) || label !== exec.label ? { ...inst, executive: { ...exec, label, members } } : inst;
    });
    const committees = state.game?.party?.org?.committees;
    if (committees?.some(item => isPlaceholderName(item.leader?.label))) state.game.party.org.committees = committees.map(item => isPlaceholderName(item.leader?.label) ? { ...item, leader: { ...item.leader, label: humanLabel(item.leader.label, `${item.id}|responsabile`, { region: item.region }) } } : item);
    return institutions.some((inst, i) => inst !== state.local.institutions[i]) ? { ...state, local: { ...state.local, institutions } } : state;
  };
  // (the first preparation runs while this module is still being read: what the form of State needs is defined further down, so the saved career is aligned at the end of the file)
  const settled = storeReady ? syncRegime(relabelAltStart(prepared), prepared.clock?.currentDate) : prepared;
  const looked = fixIdentities({ ...settled, dataset: { ...settled.dataset, politicians: (settled.dataset.politicians ?? []).map(person => withPlayerLook(normalizeSeatPerson(person), settled.career?.playerId)) } });
  // Saves written before the fix of the double count of «Altri» (result-migration.js): repaired only when the old rule is proved, with the original votes kept and a copy of the whole save set aside first.
  // Saves with a campaign still running for a candidacy the party had already excluded (the old rule kept the player in the race until the vote): closed now, with the same record.
  if (looked.campaign?.status === 'active' && looked.campaign.nomination?.status === 'excluded' && looked.career) return closeExcludedCampaign(looked, excludeFromRace(deepCopy(looked.campaign), 'Il partito non ha confermato la candidatura (chiusura applicata al salvataggio).'));
  const votes = migrateElectionVotes(looked);
  if (votes.changed) { try { storage.backup(input, 'prima-correzione-voti'); } catch { /* the backup is a safety net, never a reason to stop */ } return { ...votes.state, saveMeta: { ...(votes.state.saveMeta ?? {}), votesMigration: { version: 1, notes: votes.notes } } }; }
  return votes.notes.length && !looked.saveMeta?.votesMigration ? { ...looked, saveMeta: { ...(looked.saveMeta ?? {}), votesMigration: { version: 1, notes: votes.notes } } } : looked;
}

const hydratedState = saveLock ? storedState : hydrateState(storedState);
// The rewards of time played and of the videos: what the device remembers of this career (the journal) and the game does not (a save that was not written, a manual save, an older copy) is credited once,
// and what the game already has is never credited again (rewards-engine.js). Called whenever a career comes into memory.
// Everything that is credited by the rewards (time played, daily reward, community reward, what comes back from the journal) is announced to whoever listens (the rewards service of the page, which tells the player and
// confirms the blocks to the Worker). What is credited before anybody listens (a career loaded when the page starts) is kept and handed over to the first listener.
const rewardListeners = new Set(), rewardBacklog = [];
// With an account whose time the Worker merges, the blocks of 30/60 minutes are credited only from the time the Worker confirms (confirmPlayTime); otherwise from the device's own count.
let rewardsAuthoritative = false;
function announceCredit(entries, careerId) {
  for (const entry of entries ?? []) {
    if (!rewardListeners.size) { rewardBacklog.push({ entry, careerId }); if (rewardBacklog.length > 100) rewardBacklog.shift(); continue; }
    for (const listener of rewardListeners) { try { listener(entry, careerId); } catch { /* a listener must not stop the credit */ } }
  }
}
function reconcileRewardsState(s) {
  if (!s?.game || !s.career?.id) return s;
  const careerId = s.career.id;
  const journal = rewardsJournal.career(careerId);
  const game = { ...s.game, resources: { ...s.game.resources }, finance: s.game.finance ? jsonClone(s.game.finance) : s.game.finance, rewards: normalizeRewards(s.game.rewards) };
  const before = JSON.stringify([game.rewards, game.resources, game.prep]);
  const credited = engineReconcileRewards(game, journal, { careerId, date: s.clock?.currentDate ?? null, credit: !rewardsAuthoritative });
  announceCredit(credited, careerId);
  let world = s.world;
  for (const ad of journal.ads) {
    if (game.rewards.ads.includes(ad.id) || Date.now() - Date.parse(ad.at) > 7 * 86400000) continue;
    const out = world ? addAdTransfer(world, { id: ad.id }) : { world, transfer: null };
    if (out.transfer) world = out.world;
    game.rewards.ads = [...game.rewards.ads, ad.id].slice(-AD_REWARD.keep);
    if (!game.rewards.history.some(item => item.id === ad.id)) game.rewards.history = [{ id: ad.id, kind: 'video', at: ad.at, requested: AD_REWARD.points, amount: AD_REWARD.points, resource: 'Sondaggi nazionali' }, ...game.rewards.history].slice(0, 60);
  }
  rewardsJournal.setCareerMs(careerId, game.rewards.playMs);
  return JSON.stringify([game.rewards, game.resources, game.prep]) === before && world === s.world ? s : { ...s, game, world };
}
let state = saveLock ? storedState : prepareState(hydratedState);
if (!saveLock && state?.game) state = reconcileRewardsState(state);
let lastSaved = saveLock ? saveLock : storedState ? (isRestorableSave(storedState) ? 'Salvataggio caricato' : 'Salvataggio non valido: copia conservata') : 'Nuova carriera demo';
if (saveLock) { unsaved = true; saveFailure = saveLock; }
else if (isRestorableSave(storedState) && storedState.version < STATE_VERSION) {
  // storage.save preserves the previous schema before replacing main; a failed attempt remains retryable.
  try { state = storage.save(state).state; lastSaved = 'Salvataggio aggiornato'; }
  catch (error) { lastSaved = 'Salvataggio locale non disponibile'; unsaved = true; saveFailure = error?.message || lastSaved; }
}
const listeners = new Set();
let timelineBase = state;

// While a plan of several operations is being tried or carried out, the individual steps neither save nor notify: the plan saves once, at the end, or leaves nothing behind.
let batchDepth = 0;
// Every change of the state that reaches the listeners moves this counter: whatever depends on the whole state (the preview of the plan) is valid while it stays the same. The preview runs
// inside a batch (nothing is emitted), so it never moves it.
let revision = 0;
function emit() { if (batchDepth) return; revision++; for (const listener of listeners) listener(state, lastSaved); }
// ---------- career timeline ----------
// Every save compares the career with the previous save and writes down what changed.
const TIMELINE_LIMIT = 300;
// The events of the dataset are read for what is coming: the past ones are kept only up to this number.
const EVENTS_LIMIT = 240;
function addTimeline(s, entries) {
  if (!entries.length || !s.game) return s;
  const week = s.game.week.index;
  const items = entries.map(entry => ({ id: makeId('storia'), week, date: s.clock.currentDate, detail: null, tone: 'neutral', source: DATA_SOURCES.SIMULATION, ...entry }));
  return { ...s, game: { ...s.game, timeline: [...(s.game.timeline ?? []), ...items].slice(-TIMELINE_LIMIT) } };
}
function timelineDiff(before, after) {
  if (!before?.game || !after?.game || before.career.id !== after.career.id) return [];
  const entries = [];
  const playerId = after.career.playerId;
  const b = before.game.party, a = after.game.party;
  if (b?.partyId !== a?.partyId) {
    if (b) entries.push({ kind: 'partito', title: `Lasci ${b.label ?? 'il partito'}`, tone: 'bad' });
    if (a) entries.push({ kind: 'partito', title: a.affiliation === 'founder' ? `Fondi ${a.label ?? 'il tuo partito'}` : `Aderisci a ${a.label ?? 'un partito'}`, tone: 'good' });
  } else if (a && b && a.rank !== b.rank) entries.push({ kind: 'partito', title: a.rank > b.rank ? `Nuovo ruolo nel partito: ${a.rankTitle}` : `Perdi il ruolo di ${b.rankTitle.toLowerCase()}`, detail: a.rank > b.rank ? null : `Ora ${a.rankTitle.toLowerCase()}`, tone: a.rank > b.rank ? 'good' : 'bad' });
  if (a?.line && a.line !== b?.line) entries.push({ kind: 'partito', title: `Linea del partito: ${PARTY_LINES[a.line]?.label ?? a.line}`, tone: 'neutral' });
  const openBefore = new Set(before.dataset.offices.filter(item => !item.endDate && item.politicianId === playerId).map(item => item.id));
  const openAfter = new Set(after.dataset.offices.filter(item => !item.endDate && item.politicianId === playerId).map(item => item.id));
  for (const office of after.dataset.offices) if (openAfter.has(office.id) && !openBefore.has(office.id)) entries.push({ kind: 'incarico', title: `Nuovo incarico: ${office.title}`, detail: office.institution, tone: 'good' });
  for (const office of before.dataset.offices) if (openBefore.has(office.id) && !openAfter.has(office.id)) entries.push({ kind: 'incarico', title: `Fine dell’incarico: ${office.title}`, detail: office.institution, tone: 'neutral' });
  const gb = before.parliament?.government, ga = after.parliament?.government;
  if (ga && (ga.id !== gb?.id || ga.status !== gb?.status)) {
    if (ga.status === 'active' && gb?.status !== 'active') entries.push({ kind: 'governo', title: `${ga.name} ottiene la fiducia`, detail: ga.primeMinister === 'player' ? 'Sei Presidente del Consiglio' : null, tone: 'good' });
    else if (ga.status === 'crisis') entries.push({ kind: 'governo', title: `Crisi di governo: ${ga.name}`, tone: 'bad' });
    else if (ga.status === 'fallen') entries.push({ kind: 'governo', title: `Cade ${ga.name}`, tone: 'bad' });
  }
  const known = new Set((before.parliament?.history ?? []).map(item => item.id));
  for (const item of after.parliament?.history ?? []) if (!known.has(item.id) && !item.details?.auto && ['iter-approved', 'iter-rejected'].includes(item.type)) entries.push({ kind: 'legge', title: item.text, tone: item.type === 'iter-approved' ? 'good' : 'bad' });
  for (const result of (after.career.electionHistory ?? []).slice(before.career.electionHistory?.length ?? 0)) entries.push({ kind: 'elezione', title: `Elezioni ${result.electionType}: ${String(Math.round((result.percent ?? 0) * 10) / 10).replace('.', ',')}%`, detail: result.personalMandate ? 'Mandato conquistato' : 'Nessun mandato', tone: result.personalMandate ? 'good' : 'bad' });
  if (after.game.legislature?.number !== before.game.legislature?.number) entries.push({ kind: 'governo', title: `Si apre la ${after.game.legislature.label}`, tone: 'neutral' });
  if (after.game.status === 'ended' && before.game.status !== 'ended') entries.push(after.game.endKind ? { kind: 'fine', title: after.game.endReason ?? 'La carriera si chiude', detail: after.game.legacy ? `Eredità politica: ${after.game.legacy.score}/100 · ${after.game.legacy.tier.label}` : null, tone: 'neutral' } : { kind: 'fine', title: 'La carriera si chiude', detail: after.game.endReason, tone: 'bad' });
  return entries;
}
// Autosave follows the player's setting: after every action, at the end of each week, or only by hand.
// The outcome is technical (saved or not, dirty, why): nothing reads it back from the message on screen. A write that fails leaves the changes unsaved (dirty) and is tried again at the next save.
const saveOutcome = saved => ({ ok: !saveFailure, saved, dirty: unsaved, error: saveFailure });
// What changed since the last look goes on the timeline of the career: every save does it, and so does every step of an advance to a date (a long jump keeps the story of each week, not only the net change).
function recordTimeline() {
  // the offices held, with their results, and the ministries left (mandate-register.js): what ended is closed before the timeline is written
  if (state.game) { const portfolio = playerMinisterOf(state)?.portfolio ?? null; if (state.game.ministry && state.game.ministry.portfolio !== portfolio) { state = syncMandates(state); state = { ...state, game: settleMinistry(state.game, portfolio, state.clock.currentDate) }; } else state = syncMandates(state); }
  if (timelineBase) state = addTimeline(state, timelineDiff(timelineBase, state));
  timelineBase = state;
}
let durablePending = false;
// Each call of persist() is one more step; the late confirmation of a copy speaks only if nothing was saved or changed since (a newer save speaks for itself).
let persistEpoch = 0;
function persist({ force = false } = {}) {
  if (batchDepth) return null;
  if (careerAway) { if (state.career.status === 'demo') return saveOutcome(true); careerAway = false; }
  const epoch = ++persistEpoch;
  recordTimeline();
  const mode = loadSettings().autosave;
  if (!force && (mode === 'manual' || (mode === 'week' && !weekClosed))) { unsaved = true; lastSaved = mode === 'manual' ? 'Modifiche non salvate' : 'Salvataggio a fine settimana'; return saveOutcome(false); }
  weekClosed = false;
  try {
    if (saveLock) throw new Error(saveLock);
    const saved = storage.save(state);
    state = saved.state;
    timelineBase = state;
    if (saved.durable === false) {
      // The copy is not in localStorage (no room): it lives in memory until IndexedDB confirms it. The game does not say "saved" before: the state stays unsaved, with the reason, and the
      // confirmation (or the failure) arrives later.
      unsaved = true; saveFailure = null; saveSeq++; durablePending = true;
      lastSaved = 'Salvataggio nel database del browser in corso…';
      saved.confirm.then(ok => {
        if (epoch !== persistEpoch) return; // saved or changed since: the next save speaks
        durablePending = false;
        if (ok) { unsaved = false; saveFailure = null; lastSaved = `Salvato alle ${new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`; }
        else { unsaved = true; weekClosed = true; saveFailure = 'Il browser non ha confermato la scrittura: la carriera è solo in memoria. Esportala su file prima di chiudere la pagina.'; lastSaved = 'Salvataggio non confermato'; }
        emit();
      });
      return saveOutcome(true);
    }
    unsaved = false; saveFailure = null; saveSeq++; durablePending = false;
    lastSaved = `Salvato alle ${new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`;
  } catch (error) {
    unsaved = true; weekClosed = true; saveFailure = error?.message || 'Salvataggio non disponibile';
    lastSaved = saveLock ?? 'Salvataggio non disponibile';
  }
  return saveOutcome(!saveFailure);
}
// The game about to be replaced (by another one loaded or a new career) is kept in a slot first; if it cannot be kept, nothing is replaced.
function keepCurrent(name, { requireDurable = true } = {}) {
  try {
    const slots = storage.listSlots();
    const content = value => JSON.stringify({ ...value, ui: null, saveMeta: null, exportedAt: null });
    const now = content(state);
    const existing = slots.find(entry => {
      if (!entry.autoPreserve) return false;
      try { return storage.loadSlot(entry.id)?.career?.id === state.career.id; } catch { return false; }
    });
    // The copy kept a moment ago holds exactly this game (what changes between the two calls is only the notice on screen and the save counter): it is not written again, so a copy that the
    // browser has already confirmed stays confirmed.
    if (existing) {
      try {
        const kept = storage.loadSlot(existing.id);
        if (content(kept) === now && storage.slotDurability(existing.id).durable) return existing.id;
      } catch { /* a copy that cannot be compared is written again */ }
    }
    const slotId = store.saveToSlot(name, existing?.id ?? null, { autoPreserve: true });
    // A copy that is only in memory (no room in localStorage) is not "kept" until IndexedDB has confirmed it: `store.preserveCurrent()` waits for that before the career is replaced.
    if (requireDurable && !storage.slotDurability(slotId).durable) throw new Error('La copia non è ancora confermata dal browser. Riprova tra un istante.');
    return slotId;
  } catch (error) {
    const recovery = /spazio del browser esaurito/i.test(error.message)
      ? ' Annulla la nuova carriera, poi apri Menu → Carica partita → Esporta su file; puoi quindi liberare spazio eliminando uno slot manuale e riprovare.'
      : '';
    throw new Error(`La partita in corso non può essere conservata e resta intatta. ${error.message}${recovery}`);
  }
}
// A copy chosen by the player: if the career has a more advanced copy somewhere (the running game, a slot) the chosen one cannot replace that lineage (a save never goes back), so it comes
// back as a career of its own, with a new identity; otherwise it loads as it is.
function restoreOlderOrSame(payload, toast) {
  if (!isRestorableSave(payload) || isFutureSave(payload)) return store.loadGame(payload, toast);
  const newest = storage.bestForCareer(payload.career.id, null);
  if (!newest || compareSaveProgress(newest, payload) <= 0) return store.loadGame(payload, toast);
  const careerId = makeId('carriera');
  const fork = { ...structuredClone(payload), career: { ...payload.career, id: careerId, restoredFromCareerId: payload.career.id }, saveMeta: { careerId, revision: 0, label: payload.saveMeta?.label ?? null, switchFromCareerId: null, switchIntent: null } };
  return store.loadGame(fork, 'Copia caricata come carriera separata: quella più avanzata resta nel suo slot');
}
// What a save slot shows before it is opened.
// How an alternative career begins in its own history: the office in the scenario and the State, never a post or a place of the classic start.
const altStartEntry = (career, party) => ({ title: `Inizia la carriera: ${startTitleOf(career.scenario, career.alternativeStart?.role ?? career.regimeRole)}`, detail: `${modeProfile(career).label} · ${homePlaceOf(career)}${party ? ` · ${party.officialName ?? party.name}` : ''}` });
// The alternative careers saved before the explicit start kept «Semplice iscritto» (the way the wizard had to start them): they get the office they really held.
function relabelAltStart(s) {
  if (!isScenarioStart(s.career) || s.career.alternativeStart) return s;
  const role = s.regime?.roleHistory?.[0]?.from ?? s.regime?.playerRole ?? s.career.regimeRole ?? null;
  const career = { ...s.career, alternativeStart: { scenario: s.career.scenario, role }, ...(s.career.startingOffice === 'iscritto' ? { startingOffice: 'scenario', name: String(s.career.name ?? '').replace(/ — Semplice iscritto — nessun incarico$/, ` — ${startTitleOf(s.career.scenario, role)}`) } : {}) };
  const first = s.game?.timeline?.[0];
  const game = first?.kind === 'inizio' && /^Inizia la carriera: Semplice iscritto/.test(first.title ?? '') ? { ...s.game, timeline: [{ ...first, ...altStartEntry(career, null) }, ...s.game.timeline.slice(1)] } : s.game;
  return { ...s, career, game };
}
function slotMeta(s) {
  const player = playerOf(s);
  const office = s.dataset.offices.find(item => item.id === player?.roleId);
  return { player: player?.displayName ?? 'Carriera', role: positionOf(s) ?? office?.title ?? null, party: s.game?.party?.label ?? (positionOf(s) ? modeProfile(s.career).label : 'Indipendente'), partyId: s.game?.party?.partyId ?? null, scenario: modeProfile(s.career).alternative ? modeProfile(s.career).label : null, week: s.game?.week.index ?? 1, gameDate: s.clock.currentDate, status: s.game?.status ?? 'active',
    territory: player?.municipality ?? player?.region ?? null, avatar: player?.avatar ?? null, title: s.saveMeta?.label?.name ?? null, note: s.saveMeta?.label?.note ?? null };
}
// The name and the note the player gives to a save (ui/save-dialog.js): plain text, one line for the name, no control characters.
export const SAVE_NAME_MAX = 60, SAVE_NOTE_MAX = 200;
export const cleanLabel = ({ name = '', note = '' } = {}) => { const text = (value, max) => String(value ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim(); return { name: text(name, SAVE_NAME_MAX) || null, note: text(note, SAVE_NOTE_MAX) || null }; };
function makeId(prefix) {
  const token = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return `${prefix}-${token}`;
}

const roundStat = value => Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
const playerStats = s => Object.fromEntries(['influence', 'reputation', 'experience'].map(metric => [metric, playerStat(s, metric)]));
const chamberInstitution = chamber => chamber === 'camera' ? 'Camera dei deputati' : 'Senato della Repubblica';
// How the player's party moved in the last four polls (points): a sudden swing in one poll is noise, a month of decline or growth is a story.
function pollTrendOf(s) {
  const shares = (s.world?.polls ?? []).slice(-5).map(poll => poll.results?.find(row => row.partyId === s.world?.playerPartyId)?.share).filter(Number.isFinite);
  return shares.length >= 5 ? Math.round((shares.at(-1) - shares[0]) * 10) / 10 : 0;
}
// The career engine sees the climate it works in: polls of the player's party and the country's mood.
// The sectors of public policy the offices held cover: a delega, a ministry, the committees of the European Parliament, the competences of an
// executive the player leads. They are the floor of the influence in each sector (standing-engine).
function standingFloorsOf(s) {
  const institutions = (s.local?.institutions ?? []).filter(item => item.status === 'active');
  const government = s.parliament?.government;
  const minister = ['active', 'crisis'].includes(government?.status) ? activeMinisters(government).find(item => item.playerAppointed) : null;
  return sectorFloors({
    delegas: institutions.filter(inst => inst.playerDelega).map(inst => ({ areas: inst.playerDelega.areas, kind: inst.playerDelega.kind })),
    euAreas: institutions.filter(inst => inst.ep?.member).flatMap(inst => committeeById(inst.ep.member)?.areas ?? []),
    headAreas: institutions.filter(inst => inst.executive?.leader === 'player').flatMap(inst => localAreas(inst.kind)),
    ministerAreas: minister ? POLICY_AREAS.filter(item => item.portfolio === minister.portfolio).map(item => item.id) : [],
    premier: isPrimeMinister(s.parliament)
  });
}
function gameEnv(s) {
  const poll = s.world?.polls?.at(-1);
  const row = poll?.results?.find(item => item.partyId === s.world?.playerPartyId);
  // The party's estimated share in every region (national share and the regional offset of the simulated polls).
  const force = s.world?.parties?.find(item => item.isPlayer);
  const regionalShares = force && row ? Object.fromEntries(Object.entries(force.regional ?? {}).map(([region, offset]) => [region, Math.max(0, row.share + offset)])) : {};
  return { office: late.office(), verifyCommitment: commitmentVerifier(s), career: s.career, offices: s.dataset.offices, campaign: s.campaign, player: playerOf(s), currentDate: s.clock.currentDate, institutions: s.local?.institutions ?? [], standingFloors: standingFloorsOf(s), presidency: s.presidency?.incumbent ? { kind: s.presidency.incumbent.kind, credit: s.presidency.incumbent.credit ?? 0 } : null, pollShare: row?.share ?? null, pollDelta: row?.delta ?? 0, pollTrend: pollTrendOf(s), regionalShares, mood: s.society ? societyMood(s.society) : 50, signals: worldSignalsFor(s), localRounds: s.world?.localCalendar?.rounds ?? null, regime: s.regime ? { form: s.regime.form, scenario: s.regime.scenario, ended: Boolean(s.regime.ended) } : null };
}
// Where the player lives: region, comune and the ISTAT unit (province or metropolitan city) of the comune.
function homePlace(s) {
  const player = playerOf(s);
  const comune = (s.dataset.territories ?? []).find(item => item.kind === 'comune' && item.source === DATA_SOURCES.USER) ?? null;
  return { region: player?.region ?? s.game?.place?.region ?? null, municipality: player?.municipality ?? comune?.name ?? null, municipalityCode: player?.municipalityCode ?? comune?.istatCode ?? null, provinceCode: comune?.provinceCode ?? null, provinceName: comune?.provinceName ?? player?.province ?? null, provinceType: comune?.provinceType ?? null };
}
// The state of the country, the Government and the career that events read to decide whether they make sense.
function worldSignalsFor(s) {
  const month = Number(String(s.clock.currentDate).slice(5, 7));
  const government = s.parliament?.government;
  const laws = (s.parliament?.laws ?? []).filter(law => !['approved', 'rejected', 'lapsed'].includes(law.stage));
  const inCommission = laws.find(law => law.stage === 'commission' && law.origin !== 'governo' ? true : law.stage === 'commission' && isPrimeMinister(s.parliament));
  const atVote = laws.find(law => law.origin === 'governo' && ['amendments', 'final-vote'].includes(law.stage));
  const now = s.game?.week.index ?? 0;
  const recall = (s.game?.memory ?? []).find(item => item.tone === 'bad' && now - item.week >= 26 && (item.weight ?? 1) * Math.pow(0.5, (now - item.week) / 104) >= 0.4);
  const politiche = (s.game?.elections ?? []).find(item => item.type === 'politiche' && item.status !== 'held');
  const electionSoon = Boolean(politiche && (politiche.status === 'open' || elapsedDays(s.clock.currentDate, politiche.windowOpensAt) <= 56));
  const works = s.society?.projects ?? [];
  const activeWorks = works.filter(item => ['progettazione', 'gara', 'cantiere', 'collaudo'].includes(item.stage));
  const slowest = [...activeWorks].sort((a, b) => (b.pending ? 1000 : 0) + b.delayWeeks - ((a.pending ? 1000 : 0) + a.delayWeeks))[0] ?? null;
  const lately = works.filter(item => item.stage === 'completato' && now - (item.completedWeek ?? -99) <= 12).at(-1) ?? null;
  const finance = s.society?.publicFinance;
  const cut = Object.entries(finance?.sectors ?? {}).filter(([, level]) => level < 0).sort((a, b) => a[1] - b[1])[0] ?? null;
  const dueCall = (finance?.eu?.calls ?? []).find(call => call.status === 'assegnato' && call.amount - call.committed > 0.5 && call.spendByWeek - now <= 26) ?? null;
  const portfolioOf = item => AREA_BY_ID[PROJECT_TYPES[item?.type]?.area]?.portfolio ?? null;
  const works1 = { active: activeWorks.length, delayed: activeWorks.filter(item => item.delayWeeks >= 3).length, overrun: activeWorks.filter(item => item.pending).length, done: lately ? 1 : 0, workId: slowest?.id ?? null, workTitle: slowest?.title ?? null, workRegion: slowest?.region ?? null, workDelay: slowest?.delayWeeks ?? 0, workMinistry: portfolioOf(slowest), doneTitle: lately?.title ?? null, doneRegion: lately?.region ?? null, doneId: lately?.id ?? null };
  const budget1 = { fresh: finance?.budget?.approvedWeek !== undefined && now - finance.budget.approvedWeek <= 40 && !finance.budget.provisional, cutId: cut?.[0] ?? null, cutLabel: BUDGET_SECTORS.find(item => item.id === cut?.[0])?.label.toLowerCase() ?? null, excise: finance?.stance?.accise ?? 0, relief: finance?.stance?.agevolazioni ?? 0, controls: finance?.stance?.sanzioni ?? 0, deficit: s.society?.economy?.deficit ?? 3 };
  const eu1 = { dueId: dueCall?.id ?? null, dueTitle: dueCall?.title ?? null, dueWeeks: dueCall ? dueCall.spendByWeek - now : 0, lost: finance?.eu?.lost ?? 0 };
  return {
    works: works1, budget: budget1, eu: eu1,
    crime: s.society?.security?.crime ?? 45, perceived: s.society?.security?.perceived ?? 50, spread: s.society?.publicFinance?.spread ?? 130, euStatus: s.society?.publicFinance?.euStatus ?? 'regolare',
    stability: government?.stability ?? 60, ministers: activeMinisters(government).length, majorityMood: partnerSatisfaction(s.parliament) ?? 60,
    summer: month >= 6 && month <= 8, autumn: month >= 9 && month <= 11, winter: month === 12 || month <= 2,
    regions: Object.values(s.society?.regions ?? {}).map(region => ({ name: region.name, indicators: region.indicators })),
    partyAxis: s.world?.parties?.find(party => party.isPlayer)?.axis ?? null,
    partyGoverning: Boolean(s.world?.parties?.find(party => party.isPlayer)?.governing), neighbours: s.world ? mergeCandidates(s.world) : [],
    memoryRecall: recall?.text ?? null, electionSoon, openLawInCommission: Boolean(inCommission), lawAtVote: Boolean(atVote), lawTitle: (inCommission ?? atVote)?.title ?? null, lawId: (inCommission ?? atVote)?.id ?? null
  };
}

function writeStats(s, stats) {
  const playerId = s.career.playerId;
  const date = s.clock.currentDate;
  const statistics = s.dataset.statistics.map(item => item.subjectId === playerId && item.metric in stats && item.value !== stats[item.metric] ? { ...item, value: stats[item.metric], asOf: date, source: DATA_SOURCES.SIMULATION } : item);
  for (const [metric, value] of Object.entries(stats)) {
    if (!statistics.some(item => item.subjectId === playerId && item.metric === metric)) statistics.push({ id: makeId('stat-' + metric), subjectId: playerId, metric, value, unit: '100', asOf: date, source: DATA_SOURCES.SIMULATION });
  }
  return statistics;
}

// Simulated offices mirror parliamentary, party and government roles in the career record.
function openOffice(dataset, office) {
  return { ...dataset, offices: [...dataset.offices, { level: 'parlamentare', endDate: null, source: DATA_SOURCES.SIMULATION, ...office }] };
}
function closeOffices(dataset, ids, date, endReason = 'altra-causa') {
  const closing = new Set(ids.filter(Boolean));
  if (!closing.size) return dataset;
  return { ...dataset, offices: dataset.offices.map(item => closing.has(item.id) && !item.endDate ? { ...item, endDate: date, endReason } : item) };
}
function closeTermOffices(dataset, playerId, electionType, date, endReason = 'scadenza') {
  const levels = electionType === 'politiche' ? ['politiche', 'deputato', 'senatore'] : [electionType];
  const offices = dataset.offices.map(item => item.politicianId === playerId && !item.endDate && levels.includes(item.level) && !/inizial/i.test(item.title) ? { ...item, endDate: date, endReason } : item);
  // The office shown for the player follows the terms still open: a lost vote ends that term, not the others.
  const roleId = dataset.politicians?.find(item => item.id === playerId)?.roleId;
  const open = offices.find(item => item.id === roleId)?.endDate ? offices.filter(item => item.politicianId === playerId && !item.endDate).sort((a, b) => String(b.startDate ?? '').localeCompare(String(a.startDate ?? '')))[0] : null;
  return { ...dataset, offices, ...(open ? { politicians: dataset.politicians.map(item => item.id === playerId ? { ...item, roleId: open.id } : item) } : {}) };
}
function closeRaceOffices(dataset, playerId, level, targetId, targetName, date, endReason) {
  const relevant = item => item.politicianId === playerId && !item.endDate && item.level === level && (targetId ? item.territoryId === targetId : targetName && (item.institution === targetName || item.institution?.endsWith(` ${targetName}`)));
  const offices = dataset.offices.map(item => relevant(item) ? { ...item, endDate: date, endReason } : item);
  const roleId = dataset.politicians?.find(item => item.id === playerId)?.roleId;
  const open = offices.find(item => item.id === roleId)?.endDate ? offices.filter(item => item.politicianId === playerId && !item.endDate).sort((a, b) => String(b.startDate ?? '').localeCompare(String(a.startDate ?? '')))[0] : null;
  return { ...dataset, offices, ...(open ? { politicians: dataset.politicians.map(item => item.id === playerId ? { ...item, roleId: open.id } : item) } : {}) };
}
// The offices of the player in ONE institution (its place) end with that mandate: the offices held in other territories stay open. An office with no institution of a place (an older save, a
// scenario office) counts as the player's own.
const PLACE_INSTITUTION = /^(Comune|Provincia|Città metropolitana|Libero consorzio|Regione)\b/;
function closeLocalTermOffices(dataset, playerId, level, institutionName, date, endReason = 'scadenza') {
  const relevant = item => item.politicianId === playerId && !item.endDate && item.level === level && !/inizial/i.test(item.title) && (item.institution === institutionName || !PLACE_INSTITUTION.test(item.institution ?? ''));
  const offices = dataset.offices.map(item => relevant(item) ? { ...item, endDate: date, endReason } : item);
  const roleId = dataset.politicians?.find(item => item.id === playerId)?.roleId;
  const open = offices.find(item => item.id === roleId)?.endDate ? offices.filter(item => item.politicianId === playerId && !item.endDate).sort((a, b) => String(b.startDate ?? '').localeCompare(String(a.startDate ?? '')))[0] : null;
  return { ...dataset, offices, ...(open ? { politicians: dataset.politicians.map(item => item.id === playerId ? { ...item, roleId: open.id } : item) } : {}) };
}
// The level of a local or European career: the highest term still open (Comune, Regione, Parlamento europeo).
const LOCAL_LEVELS = Object.freeze({ comunale: 'comunale', provinciale: 'provinciale', regionale: 'regionale', europee: 'europeo' });
function localCareerLevel(offices, playerId) {
  const open = new Set(offices.filter(item => item.politicianId === playerId && !item.endDate).map(item => LOCAL_LEVELS[item.level]).filter(Boolean));
  return ['europeo', 'regionale', 'provinciale', 'comunale'].find(level => open.has(level)) ?? null;
}
// After a local or European term opens or ends (a seat in Parliament stays the reference while it lasts).
function withLocalLevel(s) {
  if (!s.career || s.career.parliamentContext) return s;
  const level = localCareerLevel(s.dataset.offices, s.career.playerId);
  return level || Object.values(LOCAL_LEVELS).includes(s.career.currentLevel) ? { ...s, career: { ...s.career, currentLevel: level } } : s;
}
const roleOfficeId = role => 'incarico-' + role.id;
const ministerOfficeId = appointment => 'incarico-' + appointment.id;
function endedRoleOfficeIds(before, after) {
  const closedNow = (after?.careerStanding?.roles ?? []).filter(role => role.endedAt).map(role => role.id);
  return (before?.careerStanding?.roles ?? []).filter(role => !role.endedAt && (closedNow.includes(role.id) || !after?.careerStanding)).map(roleOfficeId);
}
function endedMinisterOfficeIds(before, after) {
  const open = new Set(activeMinisters(after?.government).filter(item => item.playerAppointed).map(item => item.id));
  return activeMinisters(before?.government).filter(item => item.playerAppointed && !open.has(item.id)).map(ministerOfficeId);
}
function withObjectives(s) {
  if (!s.game || s.game.status === 'ended') return s;
  const ctx = { game: jsonClone(s.game), stats: statsOf(s), parliament: s.parliament };
  if (!refreshObjectives(ctx, gameEnv(s), [], s.clock.currentDate).length) return s;
  return { ...s, game: ctx.game, parliament: withCapital(s.parliament, ctx.game) };
}

// Who answers for a law in front of the voters: the player for the own bills (and for the Government's when in the
// majority), the player's party for the bills of the player's group, the others otherwise.
function lawCredit(law, parliament) {
  if (!law) return 'others';
  const governs = Boolean(parliament?.player?.groupId && playerInMajority(parliament));
  if (!law.auto) return law.origin === 'governo' ? (governs || isPrimeMinister(parliament) ? 'player' : 'others') : 'player';
  if (law.sponsor?.kind === 'governo') return governs ? 'player' : 'others';
  return law.sponsor?.groupId && law.sponsor.groupId === parliament?.player?.groupId ? 'group' : 'others';
}
function worldSignalsFrom(entries, parliament) {
  const government = parliament?.government;
  const inMajority = Boolean(government && parliament.player?.groupId && [...government.coalitionGroupIds, ...government.supportingGroupIds].includes(parliament.player.groupId));
  const lawTitle = id => parliament?.laws.find(law => law.id === id)?.title ?? 'proposta';
  // The laws of the Government and of the other groups move their own parties (legislativeEffects), not the player's.
  const own = entry => !entry.details?.auto || lawCredit(parliament?.laws.find(law => law.id === entry.details?.lawId), parliament) === 'player';
  return entries.flatMap(entry => {
    if (entry.type === 'iter-approved' && own(entry)) return [{ type: 'law-approved', title: lawTitle(entry.details?.lawId) }];
    if (entry.type === 'iter-rejected' && own(entry)) return [{ type: 'law-rejected', title: lawTitle(entry.details?.lawId) }];
    if (entry.type === 'fiducia-ottenuta') return [entry.details?.renewed ? { type: 'chronicle', kind: 'governo', icon: 'dome', title: 'Il governo supera la crisi', body: 'La maggioranza conferma la fiducia in entrambe le Camere (simulazione).', tone: 'neutral' } : { type: 'government-formed', inMajority }];
    if (entry.type === 'fiducia-negata' || entry.type === 'dimissioni-governo') return [{ type: 'government-fallen', inMajority }];
    // The life of a Government led by others: the news reports it.
    if (['rimpasto', 'nuovo-ministro', 'sostegno-esterno', 'verifica-maggioranza'].includes(entry.type)) return [{ type: 'chronicle', kind: 'governo', icon: entry.type === 'sostegno-esterno' ? 'link' : 'dome', title: { rimpasto: 'Rimpasto di governo', 'nuovo-ministro': 'Cambio nel governo', 'sostegno-esterno': 'Nuovo sostegno al governo', 'verifica-maggioranza': 'Verifica di maggioranza' }[entry.type], body: entry.text, tone: 'neutral' }];
    if (['crisi-governo', 'crisi-spontanea'].includes(entry.type) || (entry.type === 'cambio-maggioranza' && government?.status === 'crisis')) return [{ type: 'crisis', inMajority }];
    if (MEMBER_NEWS[entry.type]) return [{ type: 'chronicle', kind: 'parlamento', icon: 'dome', title: MEMBER_NEWS[entry.type], body: entry.text, tone: 'neutral' }];
    if (entry.type === 'nomina-ministro-giocatore') return [{ type: 'minister', portfolio: government?.ministers.find(item => item.id === entry.details?.appointmentId)?.portfolio ?? 'ministero' }];
    return [];
  });
}

function computeParliamentUpdate(currentState, parliament, toast, metricDeltas = {}, officeChanges = {}) {
  const currentDate = currentState.clock.currentDate;
  const knownIds = new Set((currentState.parliament?.history ?? []).map(item => item.id));
  const newEntries = (parliament?.history ?? []).filter(item => !knownIds.has(item.id));
  // An approved law works its way through public finances, territories and citizens.
  const deltas = { ...metricDeltas };
  let society = currentState.society;
  const chronicle = [];
  const week = currentState.game?.week.index ?? 1;
  const territorial = {};
  const memories = [];
  let programHits = 0;
  const playerGoverns = Boolean(parliament?.player?.groupId && playerInMajority(parliament));
  const measureTaken = (law, summary, headline) => {
    society = mediaEvent(society, { outletId: 'tv-nazionale', tone: summary.covered && (summary.controversy ?? 0) < 0.8 ? 1 : -0.7, intensity: 1.2, headline, date: currentDate, week });
    const responsible = lawCredit(law, parliament);
    chronicle.push({ type: 'chronicle', kind: 'legge', icon: 'law', title: headline, body: `${law.auto && law.sponsor ? `Proposta di ${law.sponsor.kind === 'governo' ? 'governo' : law.sponsor.label}. ` : ''}${summary.covered ? 'Coperture trovate nei conti pubblici' : 'Coperture insufficienti: effetti ridotti e deficit in aumento'}. Effetti più visibili in ${(summary.topRegions ?? []).map(item => item.name).join(', ') || 'tutto il Paese'} nelle prossime settimane.`, tone: summary.covered ? 'good' : 'bad', chain: lawChain(summary, law.title, Boolean(currentState.world?.playerPartyId) && responsible !== 'others') }, ...lawReaction(summary, law.title));
    if (!summary.covered && responsible === 'player') deltas.reputation = (deltas.reputation ?? 0) - 1;
    const credit = lawCredit(law, parliament);
    // Acting on the party's programme keeps the party together.
    if (currentState.game?.party?.program?.areas?.includes(summary.area) && credit !== 'others') programHits += 1;
    if (credit === 'player') {
      memories.push({ kind: 'legge', text: `${law.kind === 'decreto' ? 'Decreto' : 'Legge'}: ${law.title}`, area: summary.area ?? null, weight: 1 });
      if (['irpef', 'imprese', 'consumi', 'rendite'].includes(summary.financing)) memories.push({ kind: 'tasse', text: `${summary.financingLabel} per finanziare “${law.title}”`, segments: (summary.losers ?? []).map(item => item.id), weight: 1.2 });
      if (summary.financing === 'tagli') memories.push({ kind: 'tagli', text: `Tagli per finanziare “${law.title}”`, weight: 0.8 });
    }
    // Whoever is responsible gains where the measure lands and loses where it leaves people out.
    if (credit !== 'others') {
      for (const item of summary.topRegions ?? []) territorial[item.name] = round2((territorial[item.name] ?? 0) + 0.35);
      for (const item of summary.bottomRegions ?? []) if (summary.target && summary.target !== 'nazionale') territorial[item.name] = round2((territorial[item.name] ?? 0) - 0.25);
    }
    // Allies judge the content against their own priorities.
    if (parliament?.government?.partners && law.policy?.area) {
      for (const groupId of Object.keys(parliament.government.partners)) {
        const profile = groupProfile(['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []).find(group => group.groupId === groupId) ?? groupId);
        const delta = (profile.likes.includes(law.policy.area) ? 3 : 0) - (profile.dislikes.includes(law.policy.area) ? 3 : 0) - (law.policy.financing === profile.dislikesFinancing ? 2 : 0);
        const partner = parliament.government.partners[groupId];
        if (partner.demand?.type === 'misura' && partner.demand.area === law.policy.area) parliament = settlePartnerDemand(parliament, groupId, true, currentDate);
        else if (delta) parliament = { ...parliament, government: { ...parliament.government, partners: { ...parliament.government.partners, [groupId]: { ...partner, satisfaction: Math.max(0, Math.min(100, partner.satisfaction + delta)) } } } };
      }
    }
  };
  for (const entry of newEntries) {
    const law = parliament?.laws.find(item => item.id === entry.details?.lawId);
    if (!law || !society) continue;
    if (entry.type === 'decreto-adottato' || (entry.type === 'iter-approved' && law.kind !== 'decreto')) {
      if (law.kind === 'manovra') {
        society = applyBudgetPlan(society, law.policy?.plan ?? {}, { date: currentDate, week, title: law.title });
        parliament = { ...parliament, government: parliament.government ? { ...parliament.government, budgetYear: Number(currentDate.slice(0, 4)) + (Number(currentDate.slice(5, 7)) >= 9 ? 1 : 0) } : parliament.government };
        chronicle.push({ type: 'chronicle', kind: 'legge', icon: 'money', title: `Approvata la legge di bilancio`, body: 'Le nuove priorità di spesa e le entrate valgono per tutto l’anno.', tone: 'neutral' });
        continue;
      }
      if (law.policy?.repeals) { const old = statutesOfParliament(currentState.parliament).find(item => item.id === law.policy.repeals); if (old) society = repealMeasure(society, old.title, 1); }
      else if (law.policy?.amends) { const old = statutesOfParliament(currentState.parliament).find(item => item.id === law.policy.amends); if (old) society = repealMeasure(society, old.title, 0.5); }
      const result = applyLawToSociety(society, { factor: law.origin === 'governo' || law.kind === 'decreto' ? ministerFactor(parliament, law.policy?.area ?? null) : 1, category: law.category, compromiseLevel: law.compromiseLevel ?? 0, title: law.title, origin: law.kind === 'decreto' ? 'decreto' : law.origin === 'governo' ? 'governo' : 'parlamento', date: currentDate, week, policy: law.policy?.area ? law.policy : null, lawId: law.id });
      if (!result.summary) continue;
      society = result.society;
      measureTaken(law, result.summary, law.kind === 'decreto' ? `In vigore il decreto-legge “${law.title}”` : `Approvata la legge “${law.title}”`);
    } else if (entry.type === 'iter-approved' && law.kind === 'decreto') {
      chronicle.push({ type: 'chronicle', kind: 'legge', icon: 'law', title: `Convertito in legge il decreto “${law.title}”`, body: 'Il Parlamento conferma il decreto: gli effetti diventano definitivi.', tone: 'good' });
      if (parliament.government) parliament = { ...parliament, government: { ...parliament.government, stability: Math.min(100, (parliament.government.stability ?? 50) + 2) } };
    } else if (entry.type === 'decreto-decaduto' || (entry.type === 'iter-rejected' && law.kind === 'decreto')) {
      society = revokeMeasure(society, law.title);
      society = mediaEvent(society, { outletId: 'quotidiani', tone: -1, intensity: 1.3, headline: `Decade il decreto “${law.title}”: figuraccia del governo`, date: currentDate, week });
      if (lawCredit(law, parliament) === 'player') deltas.reputation = (deltas.reputation ?? 0) - 1.5;
      if (parliament.government?.primeMinister === 'player') memories.push({ kind: 'decreto-decaduto', text: `Decaduto il decreto “${law.title}”`, weight: 1.5 });
      chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'alert', title: `Decade il decreto “${law.title}”`, body: 'Non convertito in tempo: gli effetti futuri si fermano e parte di quelli già prodotti viene annullata.', tone: 'bad' });
    }
  }
  if (Object.keys(territorial).length) chronicle.push({ type: 'territorial', regions: territorial });
  for (const entry of newEntries) {
    if (entry.type === 'fiducia-negata' && currentState.parliament?.government?.primeMinister === 'player') memories.push({ kind: 'governo-caduto', text: 'Il tuo governo perde la fiducia', weight: 2 });
    if (entry.type === 'richiesta-respinta') memories.push({ kind: 'alleato-tradito', text: entry.text, groupId: entry.details?.groupId ?? null, weight: 1 });
    if (entry.type === 'crisi-governo') memories.push({ kind: 'crisi-aperta', text: 'Hai aperto una crisi di governo', weight: 1.5 });
    if (entry.type === 'crisi-spontanea' && playerGoverns) memories.push({ kind: 'crisi-governo', text: 'La maggioranza di cui fai parte entra in crisi', weight: 0.8 });
    if (entry.type === 'fiducia-ottenuta' && playerGoverns) memories.push({ kind: 'lealta', text: `Sostegno alla nascita di ${parliament?.government?.name ?? 'un governo'}`, weight: 0.8 });
  }
  let statistics = [...currentState.dataset.statistics];
  const playerId = currentState.career.playerId;
  const journal = currentState.game ? deepCopy(currentState.game.why ?? { week: currentState.game.week.index, entries: [] }) : null;
  for (const [metric, delta] of Object.entries(deltas)) {
    if (!delta) continue;
    if (journal) recordWhy({ why: journal, week: currentState.game.week }, metric, delta, toast ?? 'Attività parlamentare');
    const index = statistics.findIndex(item => item.subjectId === playerId && item.metric === metric);
    if (index < 0) statistics.push({ id: makeId('stat-' + metric), subjectId: playerId, metric, value: roundStat(delta), unit: '100', asOf: currentDate, source: DATA_SOURCES.SIMULATION });
    else statistics[index] = { ...statistics[index], value: roundStat(statistics[index].value + delta), asOf: currentDate, source: DATA_SOURCES.SIMULATION };
  }
  const lawRecords = (parliament?.laws ?? []).filter(law => !law.auto || !['approved', 'rejected', 'lapsed'].includes(law.stage)).map(law => ({ id: law.id, title: law.title, summary: law.summary, category: law.category, status: law.status, stage: law.stage, chamberId: 'chamber-' + law.firstChamber, introducedAt: law.introducedAt, updatedAt: law.updatedAt, source: DATA_SOURCES.SIMULATION }));
  // The career keeps the player's parliamentary life; the calendar of the other actors stays in the parliament.
  const careerEntries = newEntries.filter(entry => !entry.details?.auto);
  let dataset = {
    ...currentState.dataset, statistics, laws: lawRecords,
    events: [...currentState.dataset.events, ...careerEntries.map(event => ({ id: event.id, title: event.text, date: event.date, category: 'parlamento', status: event.type, territoryId: null, impact: event.details, source: DATA_SOURCES.SIMULATION }))].slice(-EVENTS_LIMIT)
  };
  // The Prime Minister stays in office for current business after the vote (caretaker), until a new Government is sworn in.
  const premierEnded = currentState.parliament?.government?.primeMinister === 'player' && !(['active', 'crisis', 'caretaker'].includes(parliament?.government?.status) && parliament.government.id === currentState.parliament.government.id) ? [`incarico-premier-${currentState.parliament.government.id}`] : [];
  dataset = closeOffices(dataset, [...endedRoleOfficeIds(currentState.parliament, parliament), ...endedMinisterOfficeIds(currentState.parliament, parliament), ...premierEnded, ...(officeChanges.close ?? [])], currentDate);
  for (const office of officeChanges.open ?? []) dataset = openOffice(dataset, office);
  const oneSource = entry => { if (!entry.details || entry.details.source !== entry.source) return entry; const { source, ...details } = entry.details; return { ...entry, details }; };   // the record of a career lasts for ever: the origin is written once, on the entry
  let career = careerEntries.length ? { ...currentState.career, parliamentHistory: [...(currentState.career.parliamentHistory ?? []), ...careerEntries.map(oneSource)] } : currentState.career;
  if (parliament?.player && career.parliamentContext) career = { ...career, parliamentContext: { ...career.parliamentContext, chamber: parliament.player.chamber, groupId: parliament.player.groupId } };
  const world = currentState.world && newEntries.length ? applyWorldSignals(currentState.world, [...worldSignalsFrom(newEntries, parliament), ...chronicle], currentDate) : currentState.world;
  // The parliament engine spends political capital; the career keeps a single balance.
  let game = currentState.game && parliament ? { ...currentState.game, resources: { ...currentState.game.resources, politicalCapital: parliament.resources?.politicalCapital ?? currentState.game.resources.politicalCapital } } : currentState.game;
  if (game && journal) game = { ...game, why: journal };
  if (game && memories.length) { game = deepCopy(game); for (const entry of memories) { remember(game, { date: currentDate, ...entry }); if (entry.kind === 'legge' && entry.area) gainSector(game, entry.area, SECTOR_GAINS.lawApproved, { cause: entry.text }); } }
  // the decisive moments of the Chambers for the player: an own proposal (or the budget of the own Government) decided for good, a vote of confidence, the majority that breaks up
  if (game) {
    const premier = p => p?.government?.primeMinister === 'player', cards = [];
    for (const entry of newEntries) {
      const law = parliament?.laws.find(item => item.id === entry.details?.lawId), leading = premier(parliament) || premier(currentState.parliament);
      if (['iter-approved', 'iter-rejected'].includes(entry.type) && law && (!law.auto || (law.kind === 'manovra' && leading))) {
        const vote = law.votes?.at(-1), no = vote ? vote.against ?? vote.no : null; if (!vote) continue;
        const verdict = voteVerdict({ passed: entry.type === 'iter-approved', yes: vote.yes, no });
        cards.push({ id: `esito-voto-${entry.id}`, kind: 'parlamento', tone: verdict === 'approvazione' ? 'win' : 'loss', verdict, title: law.kind === 'manovra' ? 'Legge di bilancio' : law.kind === 'decreto' ? 'Conversione del decreto' : 'Voto finale in Parlamento',
          headline: `«${law.title}»`, lines: [`Risultato: ${vote.yes} sì`, `Contrari: ${no}, astenuti: ${vote.abstain ?? 0}`, `Soglia per l’approvazione: ${vote.needed} voti`, verdict === 'approvazione' ? 'La norma entra in vigore: gli effetti arrivano nelle settimane che seguono.' : verdict === 'pareggio' ? 'Con lo stesso numero di sì e di no la proposta non passa.' : 'La proposta si ferma qui: puoi ripresentarla con un testo diverso.'], data: { yes: vote.yes, no, needed: vote.needed, total: vote.total } });
      }
      if (['fiducia-ottenuta', 'fiducia-negata'].includes(entry.type) && entry.details?.votes && (parliament?.player || leading)) {
        const passed = entry.type === 'fiducia-ottenuta', votes = entry.details.votes, tight = votes.reduce((a, b) => (b.yes - b.needed < a.yes - a.needed ? b : a)), ours = leading || playerGoverns, chamber = id => (id === 'senato' ? 'Senato' : 'Camera');
        const full = parliament.government?.confidenceVotes?.at(-1)?.votes?.find(vote => vote.chamber === tight.chamber);
        cards.push({ id: `esito-fiducia-${entry.id}`, kind: 'governo', tone: passed === ours ? 'win' : 'loss', verdict: voteVerdict({ confidence: true, passed }), title: passed && !entry.details.renewed ? 'Nasce un nuovo Governo' : 'Voto di fiducia', headline: passed ? `${entry.details.governmentName ?? 'Il Governo'} ottiene la fiducia` : `${entry.details.governmentName ?? 'Il Governo'} non ha la fiducia`,
          lines: [...votes.map(vote => `${chamber(vote.chamber)}: ${vote.yes} sì, ne servivano ${vote.needed}`), leading ? (passed ? 'Resti alla guida del Governo.' : 'Il tuo Governo cade: restano gli affari correnti fino al successore.') : playerGoverns ? 'Il tuo gruppo è nella maggioranza.' : 'Il tuo gruppo è all’opposizione.'], data: { yes: tight.yes, no: full?.against ?? null, needed: tight.needed, total: full?.total ?? null } });
      }
      if (entry.type === 'crisi-spontanea' && playerGoverns) cards.push({ id: `esito-crisi-${entry.id}`, kind: 'governo', tone: 'loss', verdict: 'perdita-maggioranza', title: 'Crisi di governo', headline: 'La maggioranza non tiene più', lines: [entry.text, 'Serve una verifica: nuova intesa, nuova fiducia oppure la fine del Governo.'] });
    }
    if (cards.length) { game = deepCopy(game); for (const card of cards) announceOutcome(game, { ...card, date: currentDate }); }
  }
  if (game?.party?.org && programHits) game = { ...game, party: { ...game.party, org: { ...game.party.org, cohesion: Math.min(100, game.party.org.cohesion + 2 * programHits) } } };
  // The accord of the coalition follows the Government (written when the player has a hand in it, closed when it ends).
  if (parliament?.government) {
    // (the groups of the real Chambers are linked to their forces before the accord is written: their interests are those of the force)
    const linked = !parliament.government.accord && world ? syncAgendas(linkGroupsToParties(parliament, world) ?? parliament, world) : parliament;
    const written = ensureAccord(linked, currentDate, { temper: accordTemper(game, world, linked) });
    parliament = written !== linked ? written : parliament;
  }
  return withChamberRosters(currentState, withConfidenceVotes(currentState, { ...currentState, parliament, dataset, career, game, world, society, ui: { ...currentState.ui, toast } }));
}
// How much each ally of the majority remembers against the Government's side, 0–3: broken accords on record, bad relations, a grudge between the forces. It makes its requests harder.
function accordTemper(game, world, parliament) {
  const government = parliament?.government;
  const premier = government?.premierGroupId ?? (government?.primeMinister === 'player' || government?.formedBy === 'player' ? parliament.player?.groupId : null);
  const premierParty = ['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []).find(group => group.groupId === premier)?.partyId ?? null;
  const out = {};
  for (const id of [...(government?.coalitionGroupIds ?? []), ...(government?.supportingGroupIds ?? [])]) {
    const partyId = ['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []).find(group => group.groupId === id)?.partyId ?? null;
    const grudge = partyId && premierParty ? world?.grudges?.[[partyId, premierParty].sort().join('|')] ?? 0 : 0;
    const memory = partyId && game ? memoryAbout(game, partyId, 'bad') - memoryAbout(game, partyId, 'good') : 0;
    out[id] = (memory > 0.8 ? 1 : 0) + ((parliament.relations?.[id]?.value ?? 50) < 40 ? 1 : 0) + (grudge > 0 ? 1 : 0);
  }
  return out;
}
// Every week the accord is read against what the game has done; the player's memory and the ties between the forces keep what came of it.
function tickAccordWeek(s, date) {
  // (a Government the player has a hand in that has no accord yet — a game saved before, or a mandate just begun — gets it through the usual funnel)
  if (s.parliament?.government && !s.parliament.government.accord) return accordApplies(s.parliament) ? computeParliamentUpdate(s, s.parliament, s.ui.toast) : s;
  if (!s.parliament?.government?.accord) return s;
  const out = tickAccord(s.parliament, date, { temper: accordTemper(s.game, s.world, s.parliament) });
  if (!out.settled.length) return out.parliament === s.parliament ? s : { ...s, parliament: out.parliament };
  const player = s.parliament.player?.groupId ?? null;
  const toWorld = id => id && id === s.career.partyId ? s.world?.playerPartyId ?? id : id;
  let game = s.game ? deepCopy(s.game) : s.game, world = s.world;
  for (const item of out.settled) {
    const partner = toWorld(item.partyId), premier = toWorld(item.premierPartyId);
    if (world) world = recordAccordOutcome(world, { fromPartyId: premier, toPartyId: partner, outcome: item.outcome, weight: item.commitment.weight, text: item.text }, date);
    if (!game || item.outcome === 'rinviato') continue;
    const mine = item.groupId === player;
    const leads = out.parliament.government.primeMinister === 'player' || out.parliament.government.formedBy === 'player';
    if (leads && !mine && partner) remember(game, { date, kind: item.outcome === 'mantenuto' ? 'promessa-mantenuta' : 'promessa-tradita', text: item.text, subject: partner, partyId: partner, weight: 0.6 + 0.3 * item.commitment.weight });
    else if (mine && premier) remember(game, { date, kind: item.outcome === 'mantenuto' ? 'lealta' : 'alleato-tradito', text: item.text, subject: premier, partyId: premier, weight: 0.6 + 0.3 * item.commitment.weight });
  }
  return computeParliamentUpdate({ ...s, game, world }, out.parliament, s.ui.toast);
}
// The player's decided vote on a confidence vote (agenda or Governo page) weighs like a vote on a law.
function withConfidenceVotes(before, after) {
  if (!after.game) return after;
  const known = new Set((before.parliament?.history ?? []).map(entry => entry.id));
  let next = after;
  for (const entry of (after.parliament?.history ?? []).filter(item => !known.has(item.id) && ['fiducia-ottenuta', 'fiducia-negata'].includes(item.type) && item.details?.decided && item.details.playerChoice)) {
    const details = entry.details;
    next = playerVoteOutcome(next, { kind: 'fiducia', title: details.governmentName ?? 'governo', choice: details.playerChoice, line: details.playerLine, passed: entry.type === 'fiducia-ottenuta', finalVote: true, yes: details.yes, needed: details.needed, decisive: details.decisive, confidence: true, fromGovernment: true, inMajority: details.playerLine === 'favorevole', sponsor: { kind: 'governo' } }).state;
  }
  return next;
}
function applyParliamentUpdate(...args) {
  state = withObjectives(computeParliamentUpdate(...args));
  persist(); emit();
  return state;
}

// Parliamentarians who back the player (or signed the bill) bring their group closer, once per law.
// The manual iter (present, negotiate, compromise, vote, withdraw) is for the player's own bills; the bills of the
// Government and of the other groups follow the calendar of the Chambers.
// What the diplomacy leaves on the economy and the mood, each within its own limits (the economy keeps its own rules: these are small weekly pushes).
// The effects of the regime and of the civic layer are {trust, satisfaction, stability}; the country takes them as the one «satisfaction» that moves its trust.
const gentleEffects = fx => ({ satisfaction: (fx?.satisfaction ?? 0) + (fx?.trust ?? 0) / 2 });
function applyDiplomacyEffects(society, effects = {}) {
  if (!society) return society;
  const economy = { ...society.economy };
  if (effects.growth) economy.growth = Math.round(Math.max(-4, Math.min(5, economy.growth + effects.growth)) * 100) / 100;
  if (effects.inflation) economy.inflation = Math.round(Math.max(-1, Math.min(9, economy.inflation + effects.inflation)) * 100) / 100;
  if (effects.deficit) economy.deficit = Math.round(Math.max(0, Math.min(12, economy.deficit + effects.deficit)) * 100) / 100;
  const publicFinance = effects.spread ? { ...society.publicFinance, spread: Math.max(40, (society.publicFinance?.spread ?? 130) + effects.spread) } : society.publicFinance;
  return { ...society, economy, publicFinance, trust: effects.satisfaction ? Math.max(0, Math.min(100, (society.trust ?? 48) + effects.satisfaction * 2)) : society.trust };
}
// ---------- the context of a rally or of a guest spot: what the speeches can be made of ----------
// The headline of an entry of the diary for a scene to mention: the title of the event without the way it ended («Titolo — Scelta (senza decisione)»), which is not what the newspapers wrote.
// The headlines a studio or an encounter may mention as «the news of these days»: what happened in the country (a situation, an event, a promise broken in the territory, an election, a consequence), never the
// player's own bookkeeping (an appointment, a milestone, an activity, a scene, a commitment), which no newspaper would write.
const PUBLIC_LOG_KINDS = new Set(['situazione', 'territorio', 'conseguenza', 'elezioni', 'evento']);
const publicHeadlines = (game, count) => (game?.log ?? []).filter(item => PUBLIC_LOG_KINDS.has(item.kind)).slice(0, count).map(item => headlineOf(item.title)).filter(Boolean);
const headlineOf = title => String(title ?? '').split(' — ')[0].replace(/[.]$/, '');
function stageContext(s) {
  const game = s.game, player = playerOf(s);
  const region = player?.region ?? game.place?.region ?? null;
  const reputation = playerStat(s, 'reputation'), notoriety = playerStat(s, 'notoriety');
  const stats = { competence: (playerStat(s, 'experience') + playerStat(s, 'influence')) / 2, charisma: (notoriety + reputation) / 2, reputation, notoriety };
  const promises = promisesOf(game);
  const open = promises.filter(item => !['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata'].includes(item.status));
  const quality = programCredibility(game, { society: s.society, reputation });
  const regionState = s.society?.regions?.[region] ?? null;
  const problems = Object.entries(regionState?.indicators ?? {}).filter(([, value]) => value < 52).sort((a, b) => a[1] - b[1]).slice(0, 3)
    .map(([id, value]) => ({ id, area: AREA_BY_ID[INDICATOR_AREA[id]] ? INDICATOR_AREA[id] : null, label: indicatorLabel(id), severity: Math.round(52 - value) }));
  const trust = regionState?.trust ?? s.society?.trust ?? 50;
  const economy = { inflation: s.society?.economy?.inflation ?? 2, growth: s.society?.economy?.growth ?? 0.8 };
  const governing = isPrimeMinister(s.parliament);
  const approval = s.world?.polls?.at(-1)?.government?.approval ?? s.world?.polls?.at(-1)?.executive?.approval ?? 50;
  const broken = promises.filter(item => item.status === 'non-mantenuta').length;
  const memoryBad = (game.memory ?? []).filter(item => /tradit|scandal|polemic|sconfitt|attacco|interrott/.test(String(item.kind ?? ''))).length;
  // the facts of the game a protest can come from: a work that is late, a cut to a sector, a controversial or critical event of the last weeks (never invented)
  const triggers = [];
  const lateWork = (s.society?.projects ?? []).filter(item => ['progettazione', 'gara', 'cantiere'].includes(item.stage) && (item.delayWeeks ?? 0) >= 8).sort((a, b) => b.delayWeeks - a.delayWeeks)[0];
  if (lateWork) triggers.push({ kind: 'opera', area: null, label: `l’opera «${lateWork.title ?? lateWork.name ?? 'in ritardo'}» ferma da ${lateWork.delayWeeks} settimane`, weight: 1.5 + Math.min(1, lateWork.delayWeeks / 40) });
  const cutSector = Object.entries(s.society?.publicFinance?.sectors ?? {}).filter(([, level]) => level < 0).sort((a, b) => a[1] - b[1])[0];
  if (cutSector) triggers.push({ kind: 'tagli', area: AREA_BY_ID[cutSector[0]] ? cutSector[0] : null, label: `i tagli a ${String(AREA_BY_ID[cutSector[0]]?.label ?? cutSector[0]).toLowerCase()}`, weight: 1.6 });
  for (const entry of (game.log ?? []).slice(0, 8)) if (/sciopero|crisi|polemic|decreto contest|chiusur|tagli|sospes|inchiest/i.test(String(entry.title ?? ''))) { triggers.push({ kind: 'evento', area: null, label: String(entry.title).replace(/[.]$/, ''), weight: 1.3 }); break; }
  for (const issue of (s.society?.issues ?? []).filter(item => item.region === region).slice(0, 2)) if (INDICATOR_AREA[issue.indicator]) triggers.push({ kind: 'territorio', area: INDICATOR_AREA[issue.indicator], label: `la situazione su ${String(issue.topic ?? indicatorLabel(issue.indicator)).toLowerCase()} in ${region}`, weight: 1.4 + (issue.severity ?? 0) / 60 });
  const protestLevel = Math.max(0, Math.min(1, (50 - trust) / 70 + broken * 0.16 + (economy.inflation >= 4.5 ? 0.12 : 0) + Math.min(0.2, memoryBad * 0.07) + (governing && approval < 42 ? 0.2 : 0) + (problems[0]?.severity ?? 0) / 120));
  return {
    stats, credibility: quality.score, promises: promises.map(item => ({ id: item.id, label: item.label, area: item.area, status: item.status, intervention: item.intervention })), programAreas: [...new Set([...proposalContext(game, { society: s.society }).areas, ...(game.party?.program?.areas ?? [])])], proposals: proposalContext(game, { society: s.society }),
    territory: { name: region, trust, problems }, economy, events: publicHeadlines(game, 2), governing, government: { approval }, relations: { civic: game.relations?.find(item => item.id === 'civic')?.value ?? 50 },
    triggers, memoryBad, protestLevel, rallyMemory: game.flags?.rallyLog ?? [],
    responsibility: (() => { const kinds = new Set((playerRoles(s)?.roles ?? []).map(item => item[0])); return governing || ['premier', 'vicepremier', 'ministro', 'sottosegretario'].some(kind => kinds.has(kind)) ? 'governo' : ['esecutivo-locale', 'assessore', 'sindaco', 'presidente'].some(kind => kinds.has(kind)) ? 'amministrazione' : (s.parliament?.player?.groupId || (s.local?.institutions ?? []).some(item => item.status === 'active')) ? 'eletto' : 'nessuna'; })()
  };
}
// What the programme editor shows: every proposal with its assessment, the promise it is linked to (and how that promise stands), the promises it can be linked to, the indicator of its area, the preview.
function proposalsView(s) {
  const game = s.game;
  const region = playerOf(s)?.region ?? game?.place?.region ?? null;
  const promises = promisesOf(game);
  const list = [...proposalsOf(game)].sort((a, b) => a.priority - b.priority).map(item => ({
    ...item, assessment: assessProposal(game, item, { society: s.society }), linked: promises.find(promise => promise.id === item.linkedPromiseId) ?? null,
    linkable: linkableTo(game, item).map(promise => ({ id: promise.id, label: promise.label, intervention: promise.intervention, status: promise.status })),
    indicator: areaIndicatorOf(s.society, item.area, item.territory === 'nazionale' ? null : (item.region ?? region))
  }));
  const party = game?.party?.label ?? 'Indipendente';
  return { list, limit: PROPOSAL_LIMIT, room: fiscalRoom(s.society), financing: Object.entries(FINANCING).map(([id, spec]) => ({ id, ...spec })), territories: TERRITORIES, deadlines: DEADLINES, region, preview: programPreviewOf(game, { society: s.society, party, player: playerOf(s)?.displayName ?? '' }) };
}
const HOSTS = ['Marco Valenti', 'Giulia Ferri', 'Paolo Conti', 'Elena Mariani'];
const GUESTS = ['Roberto Neri', 'Chiara Bosco', 'Davide Longo', 'Silvia Marchetti', 'Andrea Costa', 'Laura Pellegrini'];
function buildRallyScene(s, mode) {
  const player = playerOf(s), game = s.game;
  const week = game.week.index;
  const id = mode === 'campagna' ? `comizio-${s.campaign.id}-${s.campaign.day}` : `comizio-${s.career.id ?? 'carriera'}-${week}`;
  const party = game.party ? { id: game.party.partyId, name: game.party.label ?? game.party.name ?? 'il partito' } : { id: null, name: 'la mia lista' };
  const scene = createRallyScene({ id, seed: `${s.career.id ?? 'carriera'}|${id}`, player: { name: player?.displayName ?? 'Tu' }, playerAvatar: avatarOf(player), party, place: { municipality: player?.municipality ?? null, region: player?.region ?? game.place?.region ?? null }, mode, campaignId: s.campaign?.id ?? null, date: s.clock.currentDate, context: stageContext(s) });
  return scene;
}
// The tags of the people of a studio (the lower-thirds show them whole) and the strip of headlines of the show: made from what the game knows.
const PROMISE_STATE = { 'in-corso': 'in corso', mantenuta: 'mantenuta', 'parzialmente-mantenuta': 'in parte mantenuta', 'non-mantenuta': 'non mantenuta', modificata: 'modificata' };
// What the career holds that an activity scene mentions and who sits in it: the party of the player, one of his open promises, his territory, a rival force, the headline of the week; and the parties the
// guests of a committee (the groups of the Chamber of the player) or of the Council of Ministers (the groups of the majority) belong to. Nothing is invented: a datum the career lacks is left out.
function activitySceneContext(s, sceneKey) {
  const game = s.game, parliament = s.parliament;
  const party = game?.party?.label ?? null;
  const rivalForce = (s.world?.parties ?? []).filter(item => item.active !== false && !item.isPlayer && item.label).sort((a, b) => (b.baseline ?? 0) - (a.baseline ?? 0))[0];
  const groups = Object.values(parliament?.chambers ?? {}).flatMap(chamber => chamber.groups ?? []);
  const groupName = id => groups.find(group => group.groupId === id)?.officialName ?? null;
  const majority = [...new Set([parliament?.government?.premierGroupId, ...(parliament?.government?.commitments ?? []).map(item => item.groupId)].filter(Boolean).map(groupName).filter(Boolean))];
  const own = (parliament?.chambers?.[parliament?.player?.chamber]?.groups ?? []).map(group => group.officialName).filter(Boolean).slice(0, 6);
  return {
    party: party ? { label: party } : null,
    refs: { party, region: playerOf(s)?.region ?? game?.place?.region ?? '', rival: rivalForce?.label ?? '' },
    // what the encounter may quote, with what it is about: the open promises (with their policy area) and the latest headlines of the diary; the encounter quotes one only when it is about its subject
    promises: promisesOf(game).filter(item => !['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata'].includes(item.status)).map(item => ({ label: String(item.intervention ?? item.label ?? '').slice(0, 70), area: item.area ?? null })).filter(item => item.label),
    news: publicHeadlines(game, 6).map(item => item.slice(0, 70)),
    pool: sceneKey === 'consiglio' ? majority : sceneKey === 'commissione' ? own : [],
    // the ministers of the Government of the game, portfolio by portfolio (the Council of Ministers shows the group of each one, never one drawn from the majority)
    cabinet: sceneKey === 'consiglio' ? (parliament?.government?.ministers ?? []).filter(item => !item.endedAt).map(item => ({ portfolio: item.portfolio, groupId: item.groupId ?? null, groupName: item.groupId ? (groupName(item.groupId) ?? item.groupName ?? null) : null, technical: !item.groupId, playerAppointed: Boolean(item.playerAppointed) })) : []
  };
}
function studioTags(s, { rivalTag = 'Ospite', hostTag = 'Conduttore' } = {}) {
  // the player's tag: an office held now, else «già …» for one really held, else the party role
  const player = playerOf(s), held = s.dataset.offices.filter(item => item.politicianId === player?.id && item.level !== 'partito');
  const current = held.find(item => item.id === player?.roleId && !item.endDate) ?? held.find(item => !item.endDate) ?? null;
  const past = !current ? [...held].filter(item => item.endDate && item.startDate && item.endDate > item.startDate).sort((a, b) => String(b.endDate).localeCompare(String(a.endDate)))[0] ?? null : null;
  // in a campaign: the list the player really runs with (a civic list, a coalition list), else the party
  const running = s.campaign?.status === 'active' ? s.campaign.candidates?.find(item => item.isPlayer) ?? null : null;
  const party = running?.partyLabel ?? s.game?.party?.label ?? 'Indipendente';
  const partyRole = s.game?.party ? (s.game.party.rankTitle ?? (player?.gender === 'uomo' ? 'Iscritto' : 'Iscritta')) : null;
  // an office as the public knows it: without the notes of the data («(scenario di simulazione)»)
  const plain = title => String(title ?? '').replace(/\s*\([^)]*\)/g, '').trim();
  const campaign = s.campaign?.status === 'active' ? (player?.gender === 'donna' ? 'Candidata' : 'Candidato') : current?.title ? plain(current.title) : (past?.title ? `già ${plain(past.title).charAt(0).toLowerCase()}${plain(past.title).slice(1)}` : partyRole ?? 'Politico');
  return { player: `${campaign} · ${party}`, rival: rivalTag, host: hostTag };
}
function studioTicker(s, { topic, rivalName = '', rivalProgramLabels = [] } = {}) {
  const ctx = stageContext(s);
  const promises = ctx.promises.filter(item => item.label).slice(0, 2).map(item => ({ label: item.label, status: PROMISE_STATE[item.status] ?? 'in corso' }));
  const events = publicHeadlines(s.game, 2);
  return { events, ticker: tickerFor({ topic, promises, events, rivalProgram: rivalProgramLabels[0] ?? null, rivalName }) };
}
function buildTalkScene(s, source, showId = null) {
  const player = playerOf(s), game = s.game;
  const id = `ospitata-${s.career.id ?? 'carriera'}-${game.week.index}-${source}`;
  const rivals = (s.world?.parties ?? []).filter(item => item.active && !item.isPlayer && item.baseline >= 3);
  const rivalParty = rivals.length ? rivals[hashSeed(id) % rivals.length] : null;
  const guestName = GUESTS[hashSeed(`${id}|ospite`) % GUESTS.length];
  // The subject of the evening: the first problem of the country when there is one (its area gives the topic of the debate catalogue), otherwise one of the eight topics by the seed — so what the
  // player can say (data/studio-lines.js DEBATE_CHOICES) is about the subject of the show, not the same four sentences every time.
  const firstIssue = (s.society?.issues ?? [])[0] ?? null;
  const issueArea = firstIssue ? INDICATOR_AREA[firstIssue.indicator] ?? null : null;
  const topicIds = DEBATE_TOPICS.map(item => item.id);
  const talkTopicId = issueArea ? topicOfArea(issueArea) : topicIds[hashSeed(`${id}|tema`) % topicIds.length];
  const topicLabel = firstIssue?.topic ?? DEBATE_TOPICS.find(item => item.id === talkTopicId)?.label ?? 'Attualità';
  const ctx = stageContext(s);
  const invited = invitedShows(`${s.career.id ?? ''}|${game.week.index}`, playerStat(s, 'notoriety', 20));
  const show = showFor(showId && invited.some(item => item.id === showId) ? showId : (showId && showFor(showId, 'salotto').id === showId ? showId : invited[hashSeed(`${id}|show`) % Math.max(1, invited.length)]?.id ?? 'salotto'), 'salotto');
  const hostName = HOSTS[hashSeed(id) % HOSTS.length];
  const guestTag = `Ospite${rivalParty ? ` · ${rivalParty.label ?? rivalParty.name}` : ''}`;
  const { events, ticker } = studioTicker(s, { topic: topicLabel });
  const tags = studioTags(s, { rivalTag: guestTag, hostTag: show.host === 'giornalista' ? 'Giornalista' : genderOf({ name: hostName }) === FEMALE_FACE ? 'Conduttrice' : 'Conduttore' });
  return createTalkShowScene({
    id, seed: `${s.career.id ?? 'carriera'}|${id}`, show: show.id, player: { name: player?.displayName ?? 'Tu', tag: tags.player }, playerAvatar: avatarOf(player), rival: { id: `ospite-${guestName.split(' ')[0].toLowerCase()}`, name: guestName, partyId: rivalParty?.id ?? null, tag: tags.rival },
    host: { id: `conduttore-${hostName}`, name: hostName, tag: tags.host }, topic: { id: talkTopicId, label: topicLabel }, promises: ctx.promises.filter(item => item.status !== 'non-mantenuta' || true).map(item => ({ ...item, topic: item.area })),
    credibility: ctx.credibility, prep: 0, rivalProgram: [], rivalReadiness: 45 + hashSeed(`${id}|prep`) % 25, rivalAggression: 30 + hashSeed(`${id}|agg`) % 50, crisis: false, date: s.clock.currentDate, ticker, events
  });
}
const DEBATE_TOPICS_BY_ID = Object.freeze(Object.fromEntries(DEBATE_TOPICS.map(item => [item.id, item])));
const hashSeed = text => { let h = 2166136261 >>> 0; for (let i = 0; i < String(text).length; i++) { h ^= String(text).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
// The scene is over: what it gave goes into the campaign through the same debate activity (cost, days, reactions, rivals' memory) with the verdict of the scene; a refused or abandoned one costs
// a little in the media. The scene leaves the state; the line stays in the campaign's history and in the toast.
// The rally played as a scene: costs and base effects of the activity (weekly) or of the campaign rally are applied ONCE, here at the end — also when the player leaves in the middle (the leaving is a
// verdict of its own) — so that leaving the screen never saves a cost or a risk. The speeches then move the numbers of the game through its own engines; the speeches of the last rallies are
// remembered (the public gets tired of the same words); a public pledge becomes a promise of the programme.
const PROTEST_FOR_CAMPAIGN = { gestita: 'gestita', incerta: 'gestita', degenerata: 'degenerata' };
function finishRally(scene) {
  const effects = sceneEffects(scene);
  state = { ...state, scene: null };
  let toast = effects.line;
  const campaign = state.campaign;
  if (scene.mode === 'campagna' && campaign?.status === 'active') {
    store.performCampaignActivity('rally', { sceneEdge: effects.edge, sceneProtest: PROTEST_FOR_CAMPAIGN[effects.protest] ?? 'nessuna', territoryId: undefined });
    toast = `${effects.line} ${state.campaign?.history?.[0]?.text ?? ''}`.trim();
  } else {
    const result = performActivity({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), 'comizio-piazza', null);
    state = applyGameResult(state, result.ctx, effects.line, result.specials ?? []);
    state = applyStatDeltas(state, { popularity: effects.deltas.popularity, reputation: effects.deltas.reputation, notoriety: effects.deltas.notoriety, consensus: effects.deltas.consensus });
    const home = playerOf(state)?.region ?? null;
    state = publicEcho(state, 'comizio-piazza', effects.protest === 'degenerata' || effects.performance < 40 ? 'bad' : 'good', { region: home, tone: effects.performance >= 62 ? 1 : 0.3, regionDelta: effects.attention });
    if (state.society && home && effects.protest === 'degenerata') state = { ...state, society: regionAttention(state.society, home, -1.5) };
  }
  const game = deepCopy(state.game);
  const week = game.week.index;
  game.flags = { ...game.flags, rallyLog: [...(game.flags?.rallyLog ?? []), { week, place: effects.place?.label ?? null, topics: effects.topics.map(item => item.area ?? item.id), lines: effects.topics.map(item => item.line).filter(Number.isFinite), performance: effects.performance, protest: effects.protest }].slice(-6) };
  remember(game, { date: state.clock.currentDate, kind: effects.protest === 'degenerata' || effects.interrupted ? 'comizio-interrotto' : 'comizio', text: effects.line, region: playerOf(state)?.region ?? null, weight: effects.interrupted ? 1.2 : 0.8 });
  game.log = [{ id: `diario-comizio-${effects.sceneId}`, week, date: state.clock.currentDate, kind: 'territorio', title: effects.interrupted ? 'Comizio interrotto' : 'Comizio in piazza', lines: [effects.line], tone: effects.performance >= 55 && !effects.interrupted ? 'good' : 'bad', source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])].slice(0, 120);
  state = { ...state, game, ui: { ...state.ui, toast } };
  if (effects.pledge?.area) { try { store.makePromise({ area: effects.pledge.area, scope: scene.mode === 'campagna' ? 'candidato' : 'candidato', instrument: 'investimento', ambition: 'media' }); } catch { /* the same promise is already open: the pledge confirms it */ } }
  persist(); emit();
  return state;
}
// A guest spot on television: through the weekly activity (talk show) or through the invitation of the agenda; the verdict of the scene is the outcome of both.
function finishTalkShow(scene) {
  const effects = sceneEffects(scene);
  state = { ...state, scene: null };
  const toast = effects.line;
  if (scene.source === 'attivita') {
    const result = performActivity({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), 'talk', null, { sceneEdge: effects.edge });
    state = applyGameResult(state, result.ctx, toast, result.specials ?? []);
    state = publicEcho(state, 'talk', result.report.tone, { tone: effects.mediaTone });
  } else {
    state = applyStatDeltas(state, effects.deltas);
    state = publicEcho(state, 'prima-serata', effects.performance < 45 ? 'bad' : 'good', { tone: effects.mediaTone });
  }
  const game = deepCopy(state.game);
  remember(game, { date: state.clock.currentDate, kind: 'ospitata', text: effects.line, weight: 0.8 });
  state = { ...state, game, ui: { ...state.ui, toast } };
  persist(); emit();
  return state;
}
function finishVote() {
  state = { ...state, scene: null, ui: { ...state.ui, toast: 'Hai votato: ora la serata elettorale' } };
  persist(); emit();
  return state;
}
// The optional scene of a weekly activity ends: the plain activity is performed ONCE here (its cost and its effects, scaled by the verdict of the scene, the same engine as «Simula»), the family of topics is
// remembered (the next scene of this kind does not repeat it), and a line goes in the diary. Opening, playing or leaving the scene never touches the week.
// What an activity leaves in the country beyond the effects the career-engine applies: the echo in the media, the attention of a group of citizens and of the territory, the signal in the world. The plain
// activity, the scene played and the scene simulated all end here, so none of them forgets a consequence and none applies it twice. `edge`: the verdict of a scene (it scales what the activity gives);
// `society`: what the decisions taken in the scene add for the citizens' group (`segment`) and for the trust of the territory (`home`); `mediaTone`: how the press took the scene.
function settleActivity(result, targetId, { edge = null, society = null, mediaTone = null } = {}) {
  const activity = result.activity, bad = result.report.tone === 'bad';
  const factor = Number.isFinite(edge) ? sceneFactor(edge) : 1;
  const home = playerOf(state)?.region ?? null;
  const region = activity.target === 'region' || activity.target === 'region-away' ? targetId : activity.category === 'territorio' ? home : null;
  // a press conference is written up according to the player's reputation
  const reputation = playerStat(state, 'reputation');
  const tone = mediaTone ?? (activity.media?.tone === 'reputation' ? (reputation >= 55 ? 1 : reputation < 40 ? -1 : 0.3) : activity.media?.tone);
  state = publicEcho(state, activity.id, result.report.tone, { outlet: activity.media?.outlet, region, tone });
  if (!state.society) return state;
  const forSegment = activity.target === 'segment';
  const segment = (activity.society?.segment ? activity.society.segment * (bad ? -0.4 : factor) : 0) + (forSegment ? society?.segment ?? 0 : 0);
  if (segment) state = { ...state, society: segmentAttention(state.society, targetId, segment, home) };
  const homeTrust = (activity.society?.homeTrust ?? 0) * (bad ? 1 : factor) + (society?.home ?? 0) + (forSegment ? 0 : society?.segment ?? 0);
  if (homeTrust && home) state = { ...state, society: regionAttention(state.society, home, homeTrust) };
  // a visit to another region leaves its mark on that region's attention (and a visit that went wrong, a smaller opposite one)
  if (activity.society?.regionTrust && activity.target === 'region-away' && targetId) state = { ...state, society: regionAttention(state.society, targetId, activity.society.regionTrust * (bad ? -0.4 : 1)) };
  if (activity.effects?.world && state.world) state = { ...state, world: applyWorldSignals(state.world, [{ type: 'stance', delta: bad ? -activity.effects.world / 2 : activity.effects.world * factor, title: activity.label }], state.clock.currentDate) };
  return state;
}
// The optional scene of a weekly activity ends: the plain activity is performed ONCE here (its cost and its effects, scaled by the verdict of the scene, plus what the decisions of the scene add and the
// commitments taken — the same engine as «Simula»), the family of topics is remembered (the next scene of this kind does not repeat it), and a line goes in the diary. Opening, playing or leaving the scene
// never touches the week.
// The memory of the scenes played (sceneLog): wordings, people, attitudes (activity-scenes.js freshIndex).
const referendumBan = (game, target, date) => { if (referendumsOf(game).some(item => item.target?.statuteId === target.statuteId && date < (item.banUntil ?? ''))) throw new Error('Il voto non ha abrogato questa legge: per cinque anni nessun nuovo referendum su di essa (art. 38, L. 352/1970).'); };
function sceneMemory(log) {
  const lines = {};
  for (const entry of log) for (const [key, index] of entry.lines ?? []) (lines[key] ??= []).push(index);
  return { lines, names: log.flatMap(entry => entry.names ?? []), stances: log.map(entry => entry.stance).filter(Boolean) };
}
const SEGMENT_FAMILY = { giovani: 'lavoro', famiglie: 'scuola', anziani: 'sanita', imprese: 'lavoro', fragili: 'casa' };
function finishActivityScene(scene) {
  const effects = sceneEffects(scene);
  state = { ...state, scene: null };
  const toast = effects.line;
  let result = null;
  // an activity that is no longer available (a save edited by hand, a role lost) closes the scene without costs or effects: the scene never leaves the game stuck
  try { result = performActivity({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), scene.activityId, scene.target ?? null, { sceneEdge: effects.edge, extras: effects.extras, commitments: effects.commitments }); } catch (error) { state = { ...state, ui: { ...state.ui, toast: error.message } }; persist(); emit(); return state; }
  state = applyGameResult(state, result.ctx, toast, result.specials ?? []);
  settleActivity(result, scene.target ?? null, { edge: effects.edge, society: effects.society, mediaTone: effects.mediaTone });
  const game = deepCopy(state.game);
  const week = game.week.index;
  game.flags = { ...game.flags, sceneLog: [...(game.flags?.sceneLog ?? []), { key: scene.sceneKey, family: scene.familyId, week, performance: effects.performance, kind: effects.kind ?? null, picks: effects.picks ?? [], commits: (effects.commitmentList ?? []).map(item => ({ kind: item.kind, due: week + item.weeks })), lines: Object.values(scene.lines ?? {}).map(item => [item.key, item.index]), names: (scene.cast ?? []).filter(item => item.role !== 'giocatore').map(item => item.name), stance: scene.cast?.find(item => item.role === 'ospite')?.stance ?? null }].slice(-24) };
  remember(game, { date: state.clock.currentDate, kind: 'scena-attivita', text: effects.line, weight: 0.7 });
  state = { ...state, game, ui: { ...state.ui, toast } };
  persist(); emit();
  return state;
}
function finishScene() {
  const kind = state.scene?.kind;
  if (kind === 'attivita') return finishActivityScene(state.scene);
  if (kind === 'comizio') return finishRally(state.scene);
  if (kind === 'talkshow') return finishTalkShow(state.scene);
  if (kind === 'voto') return finishVote();
  const scene = state.scene;
  const effects = sceneEffects(scene);
  state = { ...state, scene: null };
  const campaign = state.campaign;
  let toast = effects?.line ?? 'Dibattito concluso';
  if (campaign?.status === 'active' && effects) {
    if (effects.declined) {
      const next = deepCopy(campaign);
      next.media = { ...next.media, coverage: Math.max(0, Math.round((next.media.coverage - 2) * 100) / 100) };
      next.candidateStats = { ...next.candidateStats, reputation: Math.max(0, Math.round((next.candidateStats.reputation - 0.8) * 100) / 100) };
      next.history = [{ id: `dibattito-${scene.id}`, day: next.day, date: next.currentDate, type: 'dibattito', text: effects.line, source: 'simulation' }, ...(next.history ?? [])];
      state = { ...state, campaign: next };
    } else {
      store.performCampaignActivity('debate', { topicId: effects.topicId, opponentId: effects.rivalId, sceneEdge: effects.edge });
      toast = `${effects.line} ${state.campaign?.history?.[0]?.text ?? ''}`.trim();
    }
  }
  const game = deepCopy(state.game);
  remember(game, { date: state.clock.currentDate, kind: 'dibattito', text: effects?.line ?? 'Dibattito televisivo', weight: 0.8 });
  state = { ...state, game, ui: { ...state.ui, toast } };
  persist(); emit();
  return state;
}
// the part of a law in force that an amendment proposal can change from the start (the other parts are changed in committee, with the amendments of the iter): the scope and the financing
const STATUTE_SCOPE = ['', 'contenuta', 'media', 'ampia'];
function cleanStatutePatch(patch) {
  const out = {};
  if (patch && [1, 2, 3].includes(Number(patch.intensity))) out.intensity = Number(patch.intensity);
  if (patch && typeof patch.financing === 'string' && patch.financing) out.financing = patch.financing.slice(0, 24);
  return out;
}
function requireOwnLaw(s, lawId) {
  if (s.parliament?.laws.find(item => item.id === lawId)?.auto) throw new Error('È una proposta di altri: puoi intervenire, presentare emendamenti e decidere il tuo voto dalla sua scheda.');
}
function withContactSupport(parliament, contacts, lawId) {
  const law = parliament?.laws.find(item => item.id === lawId);
  if (!law || law.contactSupport || !parliament.relations) return parliament;
  const backers = contacts.filter(item => item.relation >= 65 || (law.cosigners ?? []).some(signer => signer.personId === item.person.id)).filter(item => parliament.relations[item.person.groupId] && item.person.groupId !== parliament.player?.groupId);
  if (!backers.length) return parliament;
  const next = deepCopy(parliament);
  for (const backer of backers) next.relations[backer.person.groupId].value = Math.min(100, next.relations[backer.person.groupId].value + 3);
  next.laws = next.laws.map(item => item.id === lawId ? { ...item, contactSupport: backers.map(backer => ({ personId: backer.person.id, fullName: backer.person.fullName, groupId: backer.person.groupId, identitySource: DATA_SOURCES.REAL, source: DATA_SOURCES.SIMULATION })) } : item);
  return next;
}
const requireCareer = () => { if (!state.game || !store.hasCareer()) throw new Error('Non c’è una partita in corso.'); };
// Moves the player's statistics by the given deltas (reputation, popularity…): the one place for effects that do not come from a week closing.
function applyStatDeltas(current, deltas) {
  let statistics = [...current.dataset.statistics];
  const playerId = current.career.playerId;
  for (const [metric, delta] of Object.entries(deltas)) {
    if (!delta) continue;
    const index = statistics.findIndex(item => item.subjectId === playerId && item.metric === metric);
    if (index < 0) statistics.push({ id: makeId('stat-' + metric), subjectId: playerId, metric, value: roundStat(50 + delta), unit: '100', asOf: current.clock.currentDate, source: DATA_SOURCES.SIMULATION });
    else statistics[index] = { ...statistics[index], value: roundStat(statistics[index].value + delta), asOf: current.clock.currentDate, source: DATA_SOURCES.SIMULATION };
  }
  return { ...current, dataset: { ...current.dataset, statistics } };
}
const requireSecretary = () => { if (!isSecretary(state.game?.party)) throw new Error('Solo il segretario del partito può farlo: si diventa segretari fondando un partito o vincendo un congresso.'); };
const requireFormateur = () => { if (state.parliament?.government?.formedBy !== 'player') throw new Error('Solo chi ha formato il governo può farlo.'); };
// Who conducts the foreign affairs: the Prime Minister of a republic or, where there is no Parliament that gives a Government, the head of the regime (a sovereign, a dictator, the head of the junta); a courtier, an officer or an opponent advises or watches.
const headConductsForeign = s => Boolean(s.regime && !s.regime.ended && !formAllows(formOf(s), 'parliament') && regimeRoleCaps(regimeRoleOf(s.career, s.regime)).includes('regime-head'));
const requirePremier = () => { if (!isPrimeMinister(state.parliament) && !headConductsForeign(state)) throw new Error('Solo il Presidente del Consiglio può farlo.'); };
// What the standing of the player adds to the odds of an amendment (competence in the sector of the law, a role in the group) and of a
// ministry (the institutions' trust, the image in the media, the competence in the sector of the ministry): all neutral at 50.
const lawArea = law => law?.policy?.area ?? POLICY_AREAS.find(item => item.label === law?.category)?.id ?? null;
const amendmentExtras = (s, law) => ({ committeeRole: Boolean(s.parliament?.careerStanding?.committeeRole) || heldOfficesOf(s).includes('capogruppo'), competence: competenceIn(s.game, lawArea(law)) });
const ministryExtras = (s, portfolio) => {
  const factors = standingFactors({ game: s.game, stats: statsOf(s), parliament: s.parliament });
  const areas = POLICY_AREAS.filter(item => item.portfolio === portfolio).map(item => item.id);
  return { institutional: factors.institutional, mediaRep: factors.mediaRep, competence: areas.length ? Math.max(...areas.map(area => competenceIn(s.game, area))) : 50 };
};
// An office just taken (a ministry, the premiership, a seat won in a vote) excludes some of those held: they lapse and the diary says why.
const settleOffices = gained => { const settled = lapseConflicts(state, gained, state.clock.currentDate); if (settled !== state) { state = withObjectives(settled); persist(); emit(); } return state; };
// Government acts cost days of work and political capital.
function withGovernmentCost(action) {
  const capital = GOVERNMENT_CAPITAL_COSTS[action] ?? 0;
  if ((state.game?.resources.politicalCapital ?? 0) < capital) throw new Error(`Servono ${capital} punti di capitale politico.`);
  const next = withTime(PARLIAMENT_TIME_COSTS[action] ?? 1);
  const game = { ...next.game, resources: { ...next.game.resources, politicalCapital: next.game.resources.politicalCapital - capital } };
  return { ...next, game, parliament: withCapital(next.parliament, game) };
}
const rollFor = s => { const value = Math.sin((s.game?.rngState ?? 1) + (s.game?.week.index ?? 1) * 97) * 10000; return value - Math.floor(value); };
const designTitle = design => `${AREA_BY_ID[design.area].instruments[design.instrument]}`;
// A decree needs a real emergency: an open problem in the area, or an emergency event of the last weeks.
function decreeUrgency(s, areaId) {
  const label = AREA_BY_ID[areaId]?.label;
  const issue = (s.society?.issues ?? []).some(item => item.area === areaId || item.topic === label || (areaOf(item.topic)?.id === areaId));
  const emergency = Object.entries(s.game?.flags?.emergencies ?? {}).some(([area, week]) => area === areaId && (s.game.week.index - week) <= 6);
  return issue || emergency;
}
function fulfilMinistryDemand(parliament, portfolio, groupId, date) {
  const partner = parliament?.government?.partners?.[groupId];
  return partner?.demand?.type === 'ministero' && partner.demand.portfolio === portfolio ? settlePartnerDemand(parliament, groupId, true, date) : parliament;
}
// Parliamentary work is paid with the working days of the current week.
function withTime(ap) {
  const game = spendTime(state.game, ap);
  return { ...state, game, parliament: withCapital(state.parliament, game) };
}

// ---------- game bookkeeping ----------
function endMandate(s, reason) {
  const context = s.career.parliamentContext;
  if (!context) return s;
  const player = playerOf(s);
  const endReason = /incompatibil|eletto presidente/i.test(reason) ? 'incompatibilità' : /dimission/i.test(reason) ? 'dimissioni' : /non ricandidat|non confermat/i.test(reason) ? 'non rieletto' : /decad/i.test(reason) ? 'decadenza' : 'scadenza';
  let next = { ...s, dataset: closeTermOffices(s.dataset, player?.id, 'politiche', s.clock.currentDate, endReason), career: { ...s.career, currentLevel: null, parliamentContext: null, pastParliamentContexts: [...(s.career.pastParliamentContexts ?? []), { ...context, endedAt: s.clock.currentDate, reason }] } };
  if (next.parliament?.player) next = computeParliamentUpdate(next, leaveParliament(next.parliament, s.clock.currentDate, reason), next.ui.toast);
  return next;
}
// ---------- the party splits, merges, changes name (what the world, the Parliament and the records do) ----------
const abbreviationOf = label => {
  const words = String(label ?? '').replace(/\(.*?\)/g, '').split(/\s+/).filter(word => word.length > 2 || /^[A-ZÀ-Ý]/.test(word));
  const initials = words.map(word => word[0]).join('').toUpperCase().slice(0, 5);
  return initials.length >= 2 ? initials : String(label ?? 'PART').slice(0, 4).toUpperCase();
};
// The record of a party founded during the career (source: user), with the identity of the one it comes from.
function userPartyRecord(s, { id, label, abbreviation = null, fromPartyId = null, identity = null }) {
  const date = s.clock.currentDate;
  const parent = s.dataset.parties.find(item => item.id === fromPartyId) ?? null;
  // The programme the new party starts with is the one it inherited (the founder's); a record that has none inherits that of the party it comes from.
  const program = identity?.program ? identity.program : s.game?.party?.partyId === id && s.game.party.program?.areas?.length ? s.game.party.program.areas : Array.isArray(parent?.program) ? parent.program : [];
  return {
    id, name: label, officialName: label, abbreviation: String(abbreviation ?? abbreviationOf(label)).toUpperCase().slice(0, 6),
    description: `${label}: partito fondato durante la carriera${parent ? `, nato da ${parent.officialName ?? parent.name}` : ''}.`,
    color: parent?.color ?? '#264d82', color2: null, orientation: parent?.orientation ?? 'centro', program: [...program],
    logo: identity?.logo ?? { kind: 'builder', shape: 'cerchio', symbol: 'freccia' }, politicalPosition: parent?.politicalPosition ?? 'centro', foundedAt: date, status: 'attivo',
    policyPositions: { ...(parent?.policyPositions ?? { economia: 3, welfare: 3, ambiente: 3, europa: 3 }), ...(identity?.policyPositions ?? {}) }, source: DATA_SOURCES.USER, createdAt: date,
    logoUrl: null, logoAsset: null, logoSource: null, logoVerified: null, logoAlt: `Logo di ${label}`,
    ...(identity?.description ? { description: identity.description } : {}), ...(identity?.orientation ? { orientation: identity.orientation } : {}), ...(identity?.position ? { politicalPosition: identity.position } : {}), ...(identity?.color ? { color: identity.color } : {})
  };
}
// Seats follow the split: the group of the party gives a share of its seats to a new group (in both Chambers). The new
// force is in the majority or in the opposition as a whole (one draw on its id, never a fixed pattern); if leaving the
// majority would take a Chamber's majority away from the Government in office, it stays as external support.
function splitParliamentGroups(parliament, { fromPartyId, newPartyId, label, seatShare, date }) {
  if (!parliament?.chambers || !fromPartyId) return parliament;
  let next = parliament;
  const legislature = parliament.legislature?.number ?? 19;
  const joinsMajority = hashText(`${newPartyId}|maggioranza`) % 100 < 55;
  const outside = [];
  for (const chamber of ['camera', 'senato']) {
    const groups = next.chambers[chamber]?.groups ?? [];
    const source = groups.filter(group => group.partyId === fromPartyId).sort((a, b) => b.simulatedSeats - a.simulatedSeats)[0];
    if (!source) continue;
    const moved = Math.min(source.simulatedSeats - 1, Math.round(source.simulatedSeats * seatShare / 100));
    const groupId = `leg${legislature}-${chamber}-${newPartyId}`;
    if (moved < 1 || groups.some(group => group.groupId === groupId)) continue;
    const created = { groupId, officialName: label, chamber, simulatedSeats: moved, partyId: newPartyId, independent: false, component: false, splitFrom: source.groupId, position: null, axis: source.axis ?? 0, color: null, legislature, simulated: true, reference: { memberCount: moved, leaderPoliticianId: null, countAsOf: date, source: DATA_SOURCES.SIMULATION, verified: false, sourceUrl: null, sourceName: 'Composizione simulata dopo la scissione' }, source: DATA_SOURCES.SIMULATION };
    next = { ...next, chambers: { ...next.chambers, [chamber]: { ...next.chambers[chamber], groups: [...groups.map(group => group.groupId === source.groupId ? { ...group, simulatedSeats: group.simulatedSeats - moved } : group), created] } }, relations: { ...next.relations, [groupId]: { value: 55, source: DATA_SOURCES.SIMULATION } } };
    const government = next.government;
    if (government?.coalitionGroupIds?.includes(source.groupId)) {
      if (joinsMajority) next = { ...next, government: { ...government, coalitionGroupIds: [...government.coalitionGroupIds, groupId] } };
      else outside.push(groupId);
    }
  }
  const government = next.government;
  if (outside.length && government && government.status !== 'fallen') {
    const backing = new Set([...(government.coalitionGroupIds ?? []), ...(government.supportingGroupIds ?? [])]);
    const holds = ['camera', 'senato'].every(chamber => {
      const groups = next.chambers[chamber]?.groups ?? [];
      const total = groups.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0);
      return !total || groups.filter(group => backing.has(group.groupId)).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) >= Math.floor(total / 2) + 1;
    });
    if (!holds) next = { ...next, government: { ...government, supportingGroupIds: [...(government.supportingGroupIds ?? []), ...outside] } };
  }
  return next;
}
function applyPartySplit(s, special) {
  const d = special.descriptor;
  let next = s;
  const date = next.clock.currentDate;
  const player = playerOf(next);
  const fromWorldId = next.world?.playerPartyId ?? null;
  const fraction = Math.max(0.03, Math.min(0.6, d.leavingShare / 100 + (special.founded ? 0.03 + playerStat(next, 'notoriety', 20) / 1500 : 0)));
  // Founding a party with no area following is a new party with no history: it starts like any new force (the world's own start), and nobody loses consensus.
  // A split moves the share of consensus the engine gives it.
  const alone = Boolean(special.founded) && !(d.leavingShare > 0);
  let record = null;
  if (special.followed) {
    record = userPartyRecord(next, { id: d.id, label: d.label, abbreviation: special.abbreviation, fromPartyId: next.career.partyId, identity: special.identity ?? null });
    next = { ...next, career: { ...next.career, partyId: d.id }, dataset: { ...next.dataset, parties: [...next.dataset.parties, record], politicians: next.dataset.politicians.map(item => item.id === player?.id ? { ...item, partyId: d.id } : item), offices: next.dataset.offices.map(item => item.politicianId === player?.id && item.level === 'partito' && !item.endDate ? { ...item, endDate: date, endReason: 'dimissioni' } : item) } };
  }
  if (next.world) {
    let world = alone ? next.world : splitPlayerForce(next.world, { id: d.id, label: d.label, abbreviation: record?.abbreviation ?? null, fraction, date, asPlayer: Boolean(special.followed) });
    if (special.followed) world = setPlayerParty(world, worldPartyOf(next, record), date);
    if (special.followed && special.identity?.program?.length && next.game?.party) next = { ...next, game: { ...next.game, party: { ...next.game.party, program: { ...(next.game.party.program ?? {}), areas: [...special.identity.program] } } } };
    if (special.followed && next.game?.party?.program?.areas?.length) world = setPlayerAgenda(world, next.game.party.program.areas);
    next = { ...next, world };
  }
  if (next.parliament && d.seatShare > 0) {
    let parliament = splitParliamentGroups(next.parliament, { fromPartyId: fromWorldId, newPartyId: d.id, label: d.label, seatShare: d.seatShare, date });
    if (special.followed && parliament.player?.groupId) {
      const groupId = `leg${parliament.legislature?.number ?? 19}-${parliament.player.chamber}-${d.id}`;
      try { parliament = assignPlayerGroup(parliament, groupId, date); } catch { /* the player's group had no seats to give */ }
    }
    next = computeParliamentUpdate(next, parliament, next.ui.toast);
  }
  next = addTimeline(next, [{ kind: 'partito', title: special.founded ? `Fondi ${d.label}` : special.followed ? `Segui ${d.label} nella scissione` : `Scissione: ${d.label} lascia il partito`, detail: `${d.members.toLocaleString('it-IT')} iscritti, ${d.committees.length} comitati, ${d.seatShare}% dei seggi del gruppo`, tone: special.followed ? 'good' : 'bad' }]);
  return { ...next, ui: { ...next.ui, toast: special.founded ? `Nasce ${d.label}` : special.followed ? `Guidi ${d.label}` : `${d.label} lascia il partito` } };
}
// The programme of the player's party, wherever the game keeps it: the record of a party of the user (its identity, saved with the game) and the political world
// (the agenda the polls' segments and the campaigns read for it). The programme of a real party is never written anywhere: only the player's own party has one.
function applyPartyProgram(s, { areas }) {
  let next = { ...s, dataset: { ...s.dataset, parties: s.dataset.parties.map(item => item.id === s.career.partyId && item.source === DATA_SOURCES.USER ? { ...item, program: [...areas] } : item) } };
  if (next.world) next = { ...next, world: setPlayerAgenda(next.world, areas) };
  return next;
}
function applyPartyMerge(s, special) {
  const d = special.descriptor;
  let next = s;
  const date = next.clock.currentDate;
  const ownId = next.world?.playerPartyId ?? null;
  const w0 = next.world?.parties ?? [], own0 = w0.find(item => item.id === ownId), p0 = w0.find(item => item.id === d.forceId);
  const groups = Object.values(next.parliament?.chambers ?? {}).flatMap(value => (value.groups ?? []).filter(group => group.partyId === d.forceId).map(group => group.groupId));
  if (next.world) next = { ...next, world: mergeIntoPlayerForce(next.world, { forceId: d.forceId, label: d.newLabel && d.newLabel !== d.previousLabel ? d.newLabel : null, abbreviation: d.identity?.abbreviation ?? null, color: d.identity?.color ?? null, date }) };
  if (next.parliament && ownId) {
    const parliament = { ...next.parliament, chambers: Object.fromEntries(Object.entries(next.parliament.chambers).map(([chamber, value]) => [chamber, { ...value, groups: (value.groups ?? []).map(group => group.partyId === d.forceId ? { ...group, partyId: ownId } : group) }])) };
    next = computeParliamentUpdate(next, parliament, next.ui.toast);
  }
  if (d.newLabel && d.newLabel !== d.previousLabel) next = { ...next, dataset: { ...next.dataset, parties: next.dataset.parties.map(item => item.id === next.career.partyId && item.source === DATA_SOURCES.USER ? { ...item, name: d.newLabel, officialName: d.newLabel, logoAlt: `Logo di ${d.newLabel}` } : item) } };
  // The new identity (name, initials, colours, logo) chosen before the merger, with the history that keeps the previous one: the record of the party is the one every page reads (menus, polls, elections, results).
  if (d.identity) next = { ...next, dataset: { ...next.dataset, parties: next.dataset.parties.map(item => item.id === next.career.partyId && item.source === DATA_SOURCES.USER ? { ...item, name: d.identity.label, officialName: d.identity.label, abbreviation: d.identity.abbreviation, color: d.identity.color, color2: d.identity.color2, logo: d.identity.logo, logoAlt: `Logo di ${d.identity.label}`, mergers: [...(item.mergers ?? []), mergerRecord({ date, week: next.game?.week?.index ?? 0, partner: { id: d.forceId, label: d.label }, previous: { label: d.previousLabel ?? item.name, abbreviation: item.abbreviation, color: item.color, color2: item.color2, logo: item.logo }, identity: d.identity, members: d.members })] } : item) } };
  // snapshot for core/merger-dissolution.js
  if (d.snap && next.game?.party) { const week = next.game.week.index; next = { ...next, game: { ...next.game, party: { ...next.game.party, mergers: [...(next.game.party.mergers ?? []), { id: `fusione-${week}-${d.forceId}`, week, date, forceId: d.forceId, label: d.label, ...d.snap, world: own0 && p0 ? { own: (({ label, abbreviation, brandColor, color, baseline, anchor }) => ({ label, abbreviation, brandColor, color, baseline, anchor }))(own0), partner: { baseline: p0.baseline, anchor: p0.anchor } } : null, groups, status: 'attiva' }].slice(-12) } } }; }
  next = addTimeline(next, [{ kind: 'partito', title: `Fusione con ${d.label}`, detail: `+${d.members.toLocaleString('it-IT')} iscritti, nuova area interna`, tone: 'neutral' }]);
  return { ...next, ui: { ...next.ui, toast: `Fusione con ${d.label}` } };
}
function applyPartyRename(s, special) {
  const d = special.descriptor;
  let next = s;
  next = { ...next, dataset: { ...next.dataset, parties: next.dataset.parties.map(item => item.id === next.career.partyId && item.source === DATA_SOURCES.USER ? { ...item, name: d.label, officialName: d.label, ...(d.abbreviation ? { abbreviation: String(d.abbreviation).toUpperCase().slice(0, 6) } : {}), logoAlt: `Logo di ${d.label}` } : item) } };
  if (next.world) next = { ...next, world: renamePlayerForce(next.world, { label: d.label, abbreviation: d.abbreviation ? String(d.abbreviation).toUpperCase().slice(0, 6) : null, shock: d.shock, renewal: d.renewal, date: next.clock.currentDate }) };
  next = addTimeline(next, [{ kind: 'partito', title: `Il partito diventa ${d.label}`, detail: `Prima: ${d.previous}`, tone: 'neutral' }]);
  return { ...next, ui: { ...next.ui, toast: `Nuovo nome: ${d.label}` } };
}
function handleSpecials(s, specials) {
  let next = s;
  for (const special of specials) {
    const player = playerOf(next);
    if (special.type === 'world-stance') {
      next = { ...next, world: applyWorldSignals(next.world, [{ type: 'stance', delta: special.delta, title: special.title }], next.clock.currentDate) };
    } else if (special.type === 'party-split') {
      next = applyPartySplit(next, special);
      if (special.followed) next = { ...next, game: closePartyPosts(next.game, next.clock.currentDate) };
    } else if (special.type === 'party-merge') {
      next = applyPartyMerge(next, special);
    } else if (special.type === 'party-program') {
      next = applyPartyProgram(next, special);
    } else if (special.type === 'party-rename') {
      next = applyPartyRename(next, special);
    } else if (special.type === 'party-left') {
      next = { ...next, world: next.world ? setPlayerParty(next.world, null, next.clock.currentDate) : next.world };
      next = {
        ...next, career: { ...next.career, partyId: null }, game: closePartyPosts(next.game, next.clock.currentDate),
        dataset: { ...next.dataset, politicians: next.dataset.politicians.map(item => item.id === player?.id ? { ...item, partyId: null } : item), offices: next.dataset.offices.map(item => item.politicianId === player?.id && item.level === 'partito' && !item.endDate ? { ...item, endDate: next.clock.currentDate, endReason: 'dimissioni' } : item) }
      };
    } else if (special.type === 'resign') {
      let parliament = next.parliament;
      if (parliament?.government) parliament = { ...parliament, government: { ...parliament.government, ministers: parliament.government.ministers.map(item => item.playerAppointed && !item.endedAt ? { ...item, endedAt: next.clock.currentDate, endReason: 'Dimissioni' } : item) } };
      if (parliament !== next.parliament) next = computeParliamentUpdate(next, parliament, next.ui.toast);
      next = endMandate(next, 'Dimissioni dagli incarichi');
      // the councils go with the offices: an institution never stays active when the office that seats the player in it has ended
      for (const inst of localOf(next).institutions.filter(item => item.status === 'active')) next = closeInstitution(next, inst.kind, next.clock.currentDate, 'concluso', { id: inst.id });
      next = { ...next, dataset: { ...next.dataset, offices: next.dataset.offices.map(item => item.politicianId === player?.id && !item.endDate && item.level !== 'partito' && !/inizial/i.test(item.title) ? { ...item, endDate: next.clock.currentDate, endReason: 'incompatibilità' } : item) } };
    } else if (special.type === 'world-coalition' && next.world) {
      try {
        const closed = allianceWindow(next);
        if (!closed.open) throw new Error(closed.reason);
        const out = joinCoalition(next.world, special.allianceId, next.clock.currentDate, { terms: special.terms, due: (next.game?.elections ?? []).find(item => item.type === 'politiche' && item.status !== 'held')?.electionDate ?? null });
        next = { ...next, world: out.world };
        if (out.joined && !out.already) next = rememberFact(next, { kind: 'alleanza', text: `In coalizione con ${special.params?.partyLabel ?? next.world.parties.find(item => item.id === special.partyId)?.label ?? 'altre forze'}`, partyId: special.partyId, subject: special.partyId, weight: 1 });
      } catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
    } else if (special.type === 'world-alliance' && next.world) {
      // An offer that arrived weeks ago may no longer stand: the window of the lists, the other force, an intesa the party made in the meantime.
      const closed = allianceWindow(next);
      const block = !closed.open ? closed.reason : allianceBlock(next.world, special.partyId);
      if (block) next = { ...next, ui: { ...next.ui, toast: block } };
      else {
        next = { ...next, world: acceptAlliance(next.world, special.partyId, next.clock.currentDate) };
        next = rememberFact(next, { kind: 'alleanza', text: `Intesa con ${next.world.parties.find(item => item.id === special.partyId)?.label ?? 'un’altra forza'}`, partyId: special.partyId, subject: special.partyId, weight: 1 });
      }
    } else if (special.type === 'world-relation' && next.world) {
      next = { ...next, world: applyWorldSignals(next.world, [{ type: 'relation', partyId: special.partyId, delta: special.delta }], next.clock.currentDate) };
    } else if (special.type === 'local-office' && special.office?.title) {
      next = { ...next, dataset: openOffice(next.dataset, { id: makeId('incarico-locale'), title: special.office.title, institution: special.office.institution ?? 'Ente locale', level: special.office.level ?? 'comunale', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: next.clock.currentDate }) };
      // The delega (or the group lead) is real in the institution, not just a title: its powers and its reviews follow.
      next = grantLocalOffice(next, special.office);
    } else if (special.type === 'group-leader' && next.parliament?.player?.groupId && next.game) {
      next = { ...next, game: { ...next.game, flags: { ...next.game.flags, groupLeader: { groupId: next.parliament.player.groupId, since: next.clock.currentDate, source: DATA_SOURCES.SIMULATION } } } };
    } else if (special.type === 'scenario-office') {
      next = { ...next, dataset: openOffice(next.dataset, { id: makeId('incarico-esecutivo'), title: special.title, institution: 'Esecutivo di scenario (simulazione)', level: 'governo', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: next.clock.currentDate }) };
    } else if ((special.type === 'tv-studio' || special.type === 'tv-sim') && next.game) {
      // An invitation to prime time that the player accepted: the studio (a scene) or the quick way (the same scene played in one go): the same verdict moves the same numbers.
      let scene = { ...buildTalkScene(next, 'evento'), source: 'evento' };
      scene = sceneWithStats(scene, { competence: (playerStat(next, 'experience') + playerStat(next, 'influence')) / 2, charisma: (playerStat(next, 'notoriety') + playerStat(next, 'reputation')) / 2 });
      scene = { ...scene, nodeId: 'preparazione', prevNodeId: 'invito' };
      if (special.type === 'tv-sim') {
        const effects = sceneEffects(autoPlay(scene));
        next = applyStatDeltas(next, effects.deltas);
        next = publicEcho(next, 'prima-serata', effects.performance < 45 ? 'bad' : 'good', { tone: effects.mediaTone });
        next = { ...next, ui: { ...next.ui, toast: effects.line } };
      } else next = { ...next, scene, ui: { ...next.ui, toast: 'Sei in studio: l’ospitata sta per iniziare' } };
    } else if (special.type === 'rival-move' && next.game) {
      const game = deepCopy(next.game);
      const area = special.area ?? null;
      const answer = answerRivalMove(game.rivalRegistry ?? [], special.rivalKey, special.answer, { date: next.clock.currentDate, week: game.week.index, competence: area ? competenceIn(game, area) : 50, reputation: playerStat(next, 'reputation') });
      game.rivalRegistry = answer.registry;
      if (answer.line) remember(game, { date: next.clock.currentDate, kind: 'rivale', text: answer.line, weight: 0.5 });
      next = applyStatDeltas({ ...next, game }, answer.effects);
      if (answer.duel) next = { ...next, ui: { ...next.ui, toast: answer.line } };
    } else if (special.type === 'media-repair' && next.society) {
      next = { ...next, society: { ...next.society, media: { ...next.society.media, sentiment: Math.round((next.society.media.sentiment * 0.5 + 4) * 10) / 10 } } };
    } else if (special.type.startsWith('public-') && next.society) {
      next = { ...next, society: publicBudgetChoice(next.society, special.type) };
    } else if ((special.type === 'seek-alliance' || special.type === 'lean') && next.world) {
      next = { ...next, world: applyWorldSignals(next.world, [special], next.clock.currentDate) };
    } else if (special.type === 'region-attention' && next.society) {
      next = { ...next, society: regionAttention(next.society, special.region, special.delta) };
    } else if (special.type === 'promise' && next.society) {
      const baseline = next.society.regions[special.region]?.indicators?.[special.indicator] ?? null;
      const week = next.game.week.index;
      next = { ...next, game: { ...next.game, promises: [...(next.game.promises ?? []), { id: `promessa-${week}-${special.issueId}`, kind: 'territorio', region: special.region, indicator: special.indicator, area: INDICATOR_AREA[special.indicator] ?? null, topic: special.topic, madeWeek: week, madeDate: next.clock.currentDate, dueWeek: week + 12, baseline, status: 'open', history: [{ week, date: next.clock.currentDate, text: 'Promessa fatta.' }], source: DATA_SOURCES.SIMULATION }] } };
    } else if (special.type === 'issue-law' && canManageParliament(next.parliament)) {
      const result = proposeLaw(next.parliament, { title: `Misure per ${String(indicatorLabel(special.indicator) ?? special.topic ?? 'il territorio').toLowerCase()} in ${special.region}`, category: special.topic, summary: `Proposta nata dal calo di ${String(indicatorLabel(special.indicator) ?? special.topic ?? 'servizi').toLowerCase()} in ${special.region} (scenario simulato).`, currentDate: next.clock.currentDate });
      next = computeParliamentUpdate(next, withCapital(result.parliament, next.game), next.ui.toast, { experience: 0.5 });
    } else if (special.type === 'cosign' && next.parliament && special.person) {
      const parliament = deepCopy(next.parliament);
      const law = parliament.laws.find(item => item.id === special.lawId);
      if (law) {
        law.cosigners = [...(law.cosigners ?? []).filter(item => item.personId !== special.person.id), { personId: special.person.id, fullName: special.person.fullName, groupId: special.person.groupId, groupName: special.person.groupName, sourceUrl: special.person.sourceUrl, identitySource: DATA_SOURCES.REAL, source: DATA_SOURCES.SIMULATION }];
        if (parliament.relations?.[special.person.groupId]) parliament.relations[special.person.groupId] = { ...parliament.relations[special.person.groupId], value: Math.min(100, parliament.relations[special.person.groupId].value + 4) };
        next = { ...next, parliament };
      }
    } else if (special.type.startsWith('project-') && next.society) {
      const projectId = special.params?.projectId;
      const answer = { 'project-integrate': 'integra', 'project-scale': 'ridimensiona', 'project-suspend': 'sospendi', 'project-commissioner': 'commissario', 'project-wait': 'attendi' }[special.type];
      try {
        if (answer) {
          const out = settleProjectIssue(next.society, projectId, answer);
          next = { ...next, society: out.society };
          const note = { integra: ['Fondi integrati', 'Il cantiere riparte con le risorse necessarie.', 'neutral'], ridimensiona: ['Opera ridimensionata', 'Costa meno e darà meno ai cittadini.', 'neutral'], sospendi: ['Opera sospesa', 'I lavori si fermano: la regione protesta.', 'bad'], commissario: ['Commissario straordinario', 'Si accelera, ma se ne risponde.', 'neutral'], attendi: [null] }[answer];
          if (note[0]) next = addTimeline(next, [{ kind: 'governo', title: `${note[0]}: ${out.project.title}`, detail: note[1], tone: note[2] }]);
          if (answer === 'sospendi') { const game = deepCopy(next.game); remember(game, { date: next.clock.currentDate, kind: 'decisione', text: `Sospesa l’opera «${out.project.title}»`, region: out.project.region, weight: 1.2 }); next = { ...next, game }; }
        } else if (special.type.startsWith('project-inaugurate')) {
          const project = (next.society.projects ?? []).find(item => item.id === projectId);
          if (project) {
            next = { ...next, society: regionAttention(next.society, project.region, special.type === 'project-inaugurate' ? 4 : 1) };
            const game = deepCopy(next.game);
            remember(game, { date: next.clock.currentDate, kind: 'legge', text: `Aperta l’opera «${project.title}»${project.result?.late ? ` con ${project.result.late} settimane di ritardo` : ''}`, region: project.region, weight: special.type === 'project-inaugurate' ? 1.4 : 1 });
            next = addTimeline({ ...next, game }, [{ kind: 'governo', title: `Aperta l’opera: ${project.title}`, detail: `Qualità ${Math.round((project.result?.quality ?? 1) * 100)}/100`, tone: 'good' }]);
          }
        }
      } catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
    } else if (special.type.startsWith('dossier-') && next.society && next.parliament?.government) {
      try {
        const id = special.params?.dossierId;
        const date = next.clock.currentDate, week = next.game.week.index;
        let title = null;
        if (special.type === 'dossier-fund') { const out = fundDossier(next.parliament, next.society, id, { week }); next = { ...next, parliament: out.parliament, society: out.society }; title = out.dossier.title; }
        else if (special.type === 'dossier-draft') { const out = draftDossierBill(next.parliament, id, date); next = { ...next, parliament: out.parliament }; title = out.dossier.title; }
        else if (special.type === 'dossier-postpone') { const dossier = openDossiers(next.parliament.government).find(item => item.id === id); next = { ...next, parliament: postponeDossier(next.parliament, id, date) }; title = dossier?.title; }
        else if (special.type === 'dossier-withdraw') { const dossier = openDossiers(next.parliament.government).find(item => item.id === id); next = { ...next, parliament: withdrawDossier(next.parliament, id, date, week) }; title = dossier?.title; }
        const note = { 'dossier-fund': 'Dossier finanziato', 'dossier-draft': 'Testo del ministro presentato', 'dossier-postpone': 'Più tempo al ministro', 'dossier-withdraw': 'Dossier ritirato' }[special.type];
        if (note && title) next = addTimeline(next, [{ kind: 'governo', title: `${note}: ${title}`, detail: 'Decisione del Presidente del Consiglio', tone: special.type === 'dossier-withdraw' ? 'bad' : 'neutral' }]);
      } catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
    } else if ((special.type === 'eu-apply' || special.type === 'eu-report') && next.society) {
      try {
        const out = special.type === 'eu-apply' ? applyCall(next.society, special.params?.callId, { week: next.game.week.index }) : reportCall(next.society, special.params?.callId, { week: next.game.week.index });
        next = addTimeline({ ...next, society: out.society }, [{ kind: 'governo', title: special.type === 'eu-apply' ? `Candidatura al bando europeo «${out.call.title}»` : `Rendicontazione dei fondi europei «${out.call.title}»`, detail: special.type === 'eu-apply' ? `Riforma presentata: ${out.call.reform}` : 'Bruxelles prende atto', tone: 'neutral' }]);
      } catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
    } else if (special.type === 'projects-open') {
      next = { ...next, ui: { ...next.ui, activePage: 'governo', toast: 'Opere e fondi europei: sezione Governo' } };
    } else if (special.type === 'budget-open') {
      next = { ...next, ui: { ...next.ui, activePage: 'governo', toast: 'Prepara la legge di bilancio nella sezione Governo' } };
    } else if (special.type === 'society-shock' && next.society) {
      next = { ...next, society: societyShock(next.society, special.shock) };
    } else if (special.type === 'emergency-decree' && isPrimeMinister(next.parliament)) {
      try {
        const design = measureDesign(special.decree);
        const result = issueDecree(next.parliament, { title: special.title.slice(0, 90), summary: `Decreto-legge d’urgenza: ${AREA_BY_ID[design.area].instruments[design.instrument].toLowerCase()}.`, policy: design, currentDate: next.clock.currentDate });
        next = computeParliamentUpdate(next, withCapital(result.parliament, next.game), next.ui.toast);
      } catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
    } else if ((special.type === 'markets-calm' || special.type === 'markets-worse') && next.society) {
      const delta = special.type === 'markets-calm' ? -25 : 25;
      next = { ...next, society: { ...next.society, publicFinance: { ...next.society.publicFinance, spread: Math.max(40, next.society.publicFinance.spread + delta) } } };
    } else if ((special.type === 'europe-up' || special.type === 'europe-down') && next.society) {
      next = { ...next, society: societyShock(next.society, { area: 'europa', areaDelta: special.type === 'europe-up' ? 5 : -7 }) };
    } else if (special.type === 'society-cost' && next.society) {
      next = { ...next, society: societyShock(segmentAttention(next.society, 'famiglie', 2), { headroom: -4 }) };
    } else if ((special.type === 'minister-defend' || special.type === 'minister-resign') && next.parliament?.government) {
      const government = next.parliament.government;
      const target = activeMinisters(government).find(item => !item.playerAppointed);
      if (target) {
        const partners = { ...(government.partners ?? {}) };
        const partner = partners[target.groupId];
        if (special.type === 'minister-resign') {
          const ministers = government.ministers.map(item => item.id === target.id ? { ...item, endedAt: next.clock.currentDate, endReason: 'Dimissioni chieste dal Presidente del Consiglio' } : item);
          if (partner) partners[target.groupId] = { ...partner, satisfaction: Math.max(0, partner.satisfaction - 10) };
          next = { ...next, parliament: { ...next.parliament, government: { ...government, ministers, partners } } };
        } else if (next.society) next = { ...next, society: mediaEvent(next.society, { outletId: 'quotidiani', tone: -0.6, intensity: 1, headline: `Il governo difende il ministro ${target.portfolio}`, date: next.clock.currentDate, week: next.game.week.index }) };
      }
    } else if (special.type === 'partner-accept' || special.type === 'partner-negotiate' || special.type === 'partner-refuse') {
      const groupId = special.params.groupId;
      const partner = next.parliament?.government?.partners?.[groupId];
      if (partner?.demand) {
        let parliament = next.parliament;
        if (special.type === 'partner-refuse') parliament = settlePartnerDemand(parliament, groupId, false, next.clock.currentDate);
        else if (special.type === 'partner-negotiate') parliament = { ...parliament, government: { ...parliament.government, partners: { ...parliament.government.partners, [groupId]: { ...partner, satisfaction: Math.min(100, partner.satisfaction + 6), demand: { ...partner.demand, deadline: advanceDays(partner.demand.deadline, 28) } } } } };
        else if (partner.demand.type === 'ministero') {
          const holder = activeMinisters(parliament.government).find(item => item.portfolio === partner.demand.portfolio);
          try { parliament = holder ? reshuffleMinister(parliament, partner.demand.portfolio, groupId, next.clock.currentDate) : assignMinister(parliament, partner.demand.portfolio, groupId, next.clock.currentDate); parliament = settlePartnerDemand(parliament, groupId, true, next.clock.currentDate); }
          catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
        }
        // A measure demanded by an ally is fulfilled when a bill or decree on that area is approved.
        next = computeParliamentUpdate(next, withCapital(parliament, next.game), next.ui.toast);
      }
    } else if ((special.type === 'obstruction-add' || special.type === 'obstruction-clear' || special.type === 'snipers') && next.parliament) {
      const lawId = special.params.lawId ?? worldSignalsFor(next).lawId;
      next = { ...next, parliament: { ...next.parliament, laws: next.parliament.laws.map(law => law.id !== lawId ? law : special.type === 'snipers' ? { ...law, snipers: true } : { ...law, obstruction: special.type === 'obstruction-add' ? (law.obstruction ?? 0) + 2 : 0 }) } };
    } else if (special.type === 'election-missed') {
      // (the calendar is the one of the player's own places: a seat won elsewhere follows its own vote)
      const kind = INSTITUTION_OF[special.electionType];
      if (special.electionType === 'politiche') next = endMandate(next, 'Non ricandidato alle elezioni politiche');
      else if (kind) { const place = kind === 'europa' ? null : institutionTarget(kind, homePlace(next)), own = kind === 'europa' ? null : activeOfKind(next, kind).find(item => sameTerritory(item, place)) ?? null; if (kind === 'europa' || own) next = withLocalLevel(closeInstitution({ ...next, dataset: own ? closeLocalTermOffices(next.dataset, player?.id, special.electionType, own.name, next.clock.currentDate, 'non rieletto') : closeTermOffices(next.dataset, player?.id, special.electionType, next.clock.currentDate) }, kind, next.clock.currentDate, 'concluso', own ? { id: own.id } : null)); }
    } else if (special.type.startsWith('confidence-vote-') && next.parliament?.government) {
      const choice = { 'confidence-vote-line': 'linea', 'confidence-vote-yes': 'favorevole', 'confidence-vote-no': 'contrario', 'confidence-vote-abstain': 'astenuto', 'confidence-vote-absent': 'assente' }[special.type];
      try { next = { ...next, parliament: setConfidenceVote(next.parliament, choice, special.params?.governmentId ?? null) }; } catch { /* the vote has already taken place, or the request is for another Government */ }
    } else if ((special.type === 'support-accept' || special.type === 'support-refuse') && next.parliament?.government) {
      const partyId = special.params?.partyId;
      const government = next.parliament.government;
      if (special.type === 'support-accept' && ['active', 'crisis'].includes(government.status)) {
        next = computeParliamentUpdate(next, withCapital(joinAsSupport(next.parliament, partyId, next.clock.currentDate, { world: next.world, text: `${special.params?.party ?? 'Il tuo partito'} accetta: sostegno esterno al governo, senza ministri.` }), next.game), 'Sostegno esterno al governo');
        next = rememberFact(next, { kind: 'lealta', text: `Sostegno esterno al ${government.name}`, weight: 0.8 });
      } else if (special.type === 'support-refuse') {
        const premier = government.premierGroupId;
        let parliament = next.parliament;
        if (premier && parliament.relations?.[premier]) parliament = { ...parliament, relations: { ...parliament.relations, [premier]: { ...parliament.relations[premier], value: Math.max(0, parliament.relations[premier].value - 3) } } };
        next = { ...next, parliament };
      }
    } else if (special.type === 'local-effect') {
      // The institution the decision is about: the one of the named kind; else, for what only an executive or a delega can do, the one the player steers; for what only the opposition does, the one
      // where the player sits in the opposition; else the highest one the player sits in.
      const active = (next.local?.institutions ?? []).filter(item => item.status === 'active' && item.kind !== 'europa');
      const byLevel = list => ['regione', 'provincia', 'comune'].map(kind => list.find(item => item.kind === kind)).find(Boolean);
      const steers = item => item.executive?.leader === 'player' || Boolean(item.playerDelega);
      const local = special.local ?? {};
      const target = active.find(item => item.kind === local.kind) ?? (local.scrutiny || local.motion || local.negotiate ? byLevel(active.filter(item => item.playerSide === 'opposizione' && !steers(item))) : local.workBoost || local.workUnblock || local.service ? byLevel(active.filter(item => steers(item) && (local.service || (item.works ?? []).length))) : null) ?? byLevel(active.filter(item => item.executive?.leader === 'player')) ?? byLevel(active);
      if (target) {
        let updated = applyLocalEffect(target, local);
        // A motion on the weakest service (opposition) and a text shared with the majority (the player's own proposal) are acts of the council.
        if (local.motion) { try { updated = proposeLocalAct(updated, weakCityAreas(updated, 1)[0] ?? localAreas(updated.kind)[0], next.clock.currentDate, { category: 'mozione' }); } catch { /* a proposal is already in discussion */ } }
        if (local.negotiate) { const mineAct = updated.acts.find(act => act.sponsor?.kind === 'player' && !['approvato', 'respinto', 'ritirato', 'risposto'].includes(act.stage) && !act.consensual); if (mineAct) updated = { ...updated, acts: updated.acts.map(act => act.id === mineAct.id ? { ...act, consensual: true, title: `${act.title} (testo condiviso)` } : act) }; }
        next = replaceInstitution(next, updated);
      }
    } else if (special.type.startsWith('work-')) {
      next = workDecision(next, special);
    } else if (special.type.startsWith('local-vote-')) {
      const choice = { 'local-vote-line': 'linea', 'local-vote-yes': 'favorevole', 'local-vote-no': 'contrario', 'local-vote-abstain': 'astenuto', 'local-vote-absent': 'assente' }[special.type];
      try { next = replaceInstitution(next, setLocalVote(findInstitution(next, special.params?.instId), special.params?.actId, choice)); } catch { /* the act was already voted */ }
    } else if (special.type === 'local-concede' || special.type === 'local-hold') {
      try {
        const inst = findInstitution(next, special.params?.instId);
        const group = inst.groups.find(item => item.id === special.params?.groupId);
        let updated = { ...inst, threatFrom: null };
        if (special.type === 'local-concede' && group && inst.executive) {
          const portfolio = inst.executive.members.find(item => item.groupId !== group.id)?.portfolio;
          if (portfolio) updated = reshuffleLocal(updated, portfolio, group.id, next.clock.currentDate);
        } else if (group) updated = { ...updated, groups: updated.groups.map(item => item.id === group.id ? { ...item, cohesion: Math.min(100, item.cohesion + 10) } : item) };
        next = replaceInstitution(next, updated);
      } catch { /* the council is no longer active */ }
    } else if (special.type.startsWith('law-vote-') && next.parliament) {
      const choice = { 'law-vote-line': 'linea', 'law-vote-yes': 'favorevole', 'law-vote-no': 'contrario', 'law-vote-abstain': 'astenuto', 'law-vote-absent': 'assente' }[special.type];
      try { next = { ...next, parliament: setPlayerVote(next.parliament, special.params?.lawId, choice) }; } catch { /* the bill is no longer on the floor of the player's Chamber */ }
    } else if (special.type === 'national-vote') {
      // The country votes without the player (national cycle): new Chambers, or the European Parliament.
      next = holdNationalVote(next, special.electionType, { date: special.date });
    } else if (special.type.startsWith('presidency-')) {
      next = presidencyDecision(next, special);
    } else if (special.type.startsWith('national-')) {
      next = nationalDecision(next, special);
    }
  }
  return next;
}
// The career record keeps one open party office matching the internal rank of a member.
function syncPartyOffice(s) {
  const player = playerOf(s);
  const party = s.game?.party;
  if (!player || party?.affiliation !== 'member') return s;
  const title = party.rank >= 1 ? `${party.rankTitle} (scenario)` : null;
  const open = s.dataset.offices.filter(item => item.politicianId === player.id && item.level === 'partito' && !item.endDate);
  // (the office written when the career starts carries the same title without «(scenario)»: it is the same office, not one that ends while another begins)
  const same = item => item.title === title || (title && `${item.title} (scenario)` === title);
  if (open.every(same) && open.length === (title ? 1 : 0)) return s;
  let dataset = { ...s.dataset, offices: s.dataset.offices.map(item => open.includes(item) && !same(item) ? { ...item, endDate: s.clock.currentDate, endReason: 'incompatibilità' } : item) };
  if (title && !open.some(same)) dataset = openOffice(dataset, { id: makeId('incarico-partito'), title, institution: party.label || 'Partito', level: 'partito', politicianId: player.id, territoryId: player.territoryId ?? null, startDate: s.clock.currentDate });
  return { ...s, dataset };
}
function applyGameResult(base, ctx, toast, specials = []) {
  let next = { ...base, game: ctx.game, dataset: { ...base.dataset, statistics: writeStats(base, ctx.stats) }, ui: { ...base.ui, toast } };
  // what an activity or a decision does to the regime of an alternative career (the meters, 0–100)
  if (ctx.regimeShifts?.length && next.regime && !next.regime.ended) {
    const meters = { ...next.regime.meters };
    for (const shift of ctx.regimeShifts) for (const [key, delta] of Object.entries(shift)) if (key in meters && Number.isFinite(delta)) meters[key] = Math.max(0, Math.min(100, Math.round((meters[key] + delta) * 10) / 10));
    next = { ...next, regime: { ...next.regime, meters } };
  }
  if (ctx.parliament) next = computeParliamentUpdate(next, withCapital(ctx.parliament, ctx.game), toast);
  return withObjectives(syncPartyOffice(handleSpecials(next, specials)));
}
// Who answers to citizens for how things go: local executives for their region, the majority for the country.
function governingRole(s) {
  const player = playerOf(s);
  const open = s.dataset.offices.filter(item => item.politicianId === player?.id && !item.endDate);
  if (open.some(item => /ministr/i.test(item.title)) || (s.parliament?.player?.groupId && playerInMajority(s.parliament))) return 'nazionale';
  if (open.some(item => /sindac|presidente di regione|presidente della provincia/i.test(item.title))) return 'locale';
  return null;
}
const NATIONAL_ISSUES = {
  'nazionale-disoccupazione': ['La disoccupazione torna a salire', 'Il tasso di disoccupazione simulato supera la soglia di guardia: sindacati e imprese chiedono misure.'],
  'nazionale-carovita': ['Carovita: i prezzi corrono', 'L’inflazione simulata erode i redditi: famiglie e pensionati protestano.'],
  'nazionale-conti': ['Conti pubblici sotto pressione', 'Deficit alto e margini di bilancio ridotti: ogni nuova spesa diventa difficile.']
};
function issueText(issue, society) {
  if (issue.scope !== 'regionale') return NATIONAL_ISSUES[issue.id] ?? ['Un problema nazionale', 'Un indicatore nazionale peggiora.'];
  const value = society.regions[issue.region]?.indicators?.[issue.indicator];
  const label = indicatorLabel(issue.indicator);
  const critical = (value ?? 0) < 36;
  return [`${label} ${critical ? 'in crisi' : 'sotto pressione'} in ${issue.region}`, `L’indice di ${label.toLowerCase()} in ${issue.region} è sceso a ${Math.round(value ?? 0)}/100 nello scenario: ${critical ? 'cittadini e amministratori chiedono risposte' : 'se non si interviene, il problema peggiorerà'}.`];
}
// The initiatives of the career (a list kept on the game; saves written before this have none).
const initiativesOf = game => game?.initiatives ?? [];
// How much a theme is felt by citizens: the lower the national indicator of its area, the more people want to sign (a problem that hurts moves more signatures than one that does not).
const initiativeSalience = (society, area) => { const value = area ? areaIndicatorOf(society, area) : null; return Number.isFinite(value) ? clampTo(1.15 - value / 100, 0.25, 1) : 0.5; };
// What the collection of signatures depends on: the weight of the party in the polls, the notoriety, how much the theme is felt, the electorate of each region, how hostile the rivals are and
// how inclined the Chambers are to take a text from a party (the governing forces are less inclined to a citizens' text of the opposition).
function initiativeContext(s, week, date, area = null) {
  const world = s.world ?? null;
  const player = world?.parties?.find(item => item.isPlayer) ?? null;
  const support = world && player ? (world.polls?.at(-1)?.results?.find(row => row.partyId === player.id)?.share ?? 0) : 0;
  const regions = Object.entries(s.society?.regions ?? {}).map(([name, region]) => ({ name, share: region.weight }));
  const totalWeight = regions.reduce((sum, item) => sum + item.share, 0) || 1;
  const home = playerOf(s)?.region ?? null;
  const rivals = world ? Math.max(0, Math.min(1, (world.parties ?? []).filter(item => !item.isPlayer && item.active && item.governing).length ? 0.45 : 0.25)) : 0.3;
  const governing = Boolean(world?.parties?.some(item => item.isPlayer && item.governing));
  return { week, date, support, notoriety: playerStat(s, 'notoriety', 20), partyStrength: Number(s.game?.party?.support ?? 30), salience: initiativeSalience(s.society, area), regions: regions.map(item => ({ ...item, share: item.share / totalWeight })), committees: {}, home, rivals, parliamentSupport: governing ? 0.5 : Math.max(0.12, Math.min(0.45, 0.15 + support / 40)) };
}
// ---------- requests of citizens and associations (citizen-requests-engine.js) ----------
const requestsOf = game => game?.requests ?? [];
// What the offices of the player allow for a request: a question, a motion, a direct action of an executive.
function requestPowers(s) {
  const held = heldOfficesOf(s);
  const roles = playerRoles(s).roles.map(item => item[0]);
  const seat = Boolean(s.parliament?.player?.groupId);
  return {
    questions: seat || holdsPower(held, 'questions'), motions: seat || holdsPower(held, 'motions'),
    executive: roles.some(id => ['esecutivo-locale', 'assessore', 'ministro', 'vicepremier', 'premier'].includes(id)),
    party: Boolean(s.game?.party), funds: s.game?.resources?.funds ?? 0, capital: s.game?.resources?.politicalCapital ?? 0
  };
}
function requestAreas(s) {
  const region = playerOf(s)?.region ?? null;
  return POLICY_AREAS.filter(item => item.regional).map(item => ({ id: item.id, label: item.label, value: areaIndicatorOf(s.society, item.id, region) })).filter(item => Number.isFinite(item.value));
}
// Citizens, territories and media move every week; their mood lands on the career.
function tickSociety(s, date, report) {
  if (!s.society || !s.game || s.game.status === 'ended') return s;
  const before = s.society;
  const out = advanceSociety(before, { date, week: report.week, government: s.parliament?.government ?? null, notoriety: playerStat(s, 'notoriety', 20), legislates: chambersAtWork(s.parliament) });
  let society = out.society;
  const region = playerOf(s)?.region ?? null;
  const deltas = { reputation: clampTo(society.media.sentiment / 400, -0.25, 0.25) };
  const role = governingRole(s);
  const home = society.regions[region];
  if (role === 'locale' && home && before.regions[region]) deltas.popularity = clampTo((home.satisfaction - before.regions[region].satisfaction) * 0.6 + (home.satisfaction - 50) / 200, -1, 1);
  if (role === 'nazionale') deltas.popularity = clampTo((society.satisfaction - before.satisfaction) * 0.6 + (society.satisfaction - 50) / 250, -1, 1);
  let game = deepCopy(s.game);
  const lines = [];
  const promiseNotes = [];
  // The promises made on a local crisis (commitments.js territorialVerdict): checked every week by stable area ids against the laws in force, the decisions of the local executives the player
  // belongs to and the indicator of the territory. Kept as soon as the result is there (also before the deadline); at the deadline partial or broken. Each settled once, with its proof.
  for (const promise of (game.promises ?? []).filter(item => isTerritorialPromise(item) && item.status === 'open')) {
    const since = promise.madeDate ?? new Date(Date.parse(`${date}T12:00:00Z`) - Math.max(0, report.week - (promise.madeWeek ?? report.week)) * 7 * 86400000).toISOString().slice(0, 10);
    const verdict = territorialVerdict(promise, { society, evidence: evidenceOf(s, since), week: report.week });
    if (!verdict) continue;
    const kept = verdict.state === 'mantenuta', partial = verdict.state === 'parziale';
    promise.kind ??= 'territorio';
    promise.status = kept ? 'kept' : partial ? 'partial' : 'broken';
    promise.proof = verdict.proof; promise.settledWeek = report.week; promise.settledDate = date; promise.area ??= verdict.area;
    promise.history = [...(promise.history ?? []), { week: report.week, date, text: `${kept ? (report.week < promise.dueWeek ? 'Mantenuta prima della scadenza' : 'Mantenuta') : partial ? 'Mantenuta in parte' : 'Non mantenuta'}: ${verdict.proof}` }].slice(-8);
    // Citizens remember: every promise broken before makes the next one cost more.
    const broken = (game.promises ?? []).filter(item => isTerritorialPromise(item) && item.status === 'broken' && item !== promise).length;
    const rep = kept ? 1.5 : partial ? 0.5 : -2 - broken * 0.5, pop = kept ? 1 : partial ? 0 : -1;
    deltas.reputation += rep;
    deltas.popularity = (deltas.popularity ?? 0) + pop;
    society = regionAttention(society, promise.region, kept ? 3 : partial ? 1 : -4);
    const subject = String(indicatorLabel(promise.indicator) ?? promise.topic ?? 'la situazione').toLowerCase();
    const text = kept ? `Promessa mantenuta in ${promise.region}: ${subject} in ripresa` : partial ? `Promessa mantenuta in parte in ${promise.region}: ${subject}` : `Promessa mancata in ${promise.region}: i cittadini se ne ricordano`;
    lines.push(text);
    promiseNotes.push({ kind: 'promessa', title: text, tone: kept || partial ? 'good' : 'bad' });
    remember(game, { date, kind: kept || partial ? 'promessa-mantenuta' : 'promessa-tradita', text, region: promise.region, weight: kept ? 1 : partial ? 0.6 : 1.5 });
    const fmt = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${String(Math.abs(value)).replace('.', ',')}`;
    game.log = [{ id: `diario-promessa-${promise.id}`, week: report.week, date, kind: 'territorio', title: text, lines: [verdict.proof, `Reputazione ${fmt(rep)} · popolarità ${fmt(pop)}`], tone: kept || partial ? 'good' : 'bad', source: DATA_SOURCES.SIMULATION }, ...game.log].slice(0, 40);
  }
  // The promises of the programme (program-engine.js): checked every week against the laws in force, the bills in Parliament and the indicators; each one settled has its consequences once.
  let partnerShift = 0;
  {
    const result = tickPromises(game, { power: promisePowerOf(s), week: report.week, date, society, parliament: s.parliament, inMajority: playerInMajority(s.parliament) || isPrimeMinister(s.parliament), instability: (s.parliament?.government?.stability ?? 60) < 35 });
    game.promises = result.promises;
    for (const note of result.notes) {
      lines.push(note.text); promiseNotes.push({ kind: 'promessa', title: note.text, tone: 'bad' });
      deltas.reputation += -0.4;
      remember(game, { date, kind: 'promessa-in-ritardo', text: note.text, weight: 0.5 });
    }
    for (const late of result.ongoing ?? []) deltas.reputation += late.reputation;
    for (const { promise, effects } of result.settled) {
      deltas.reputation += effects.reputation; deltas.popularity = (deltas.popularity ?? 0) + effects.popularity;
      if (promise.region) society = regionAttention(society, promise.region, effects.attention);
      if (effects.party && game.party) game.party.support = Math.max(0, Math.min(100, game.party.support + effects.party));
      partnerShift += effects.partner;
      remember(game, { date, kind: effects.memory.kind, text: effects.memory.text, region: promise.region ?? null, weight: effects.memory.weight });
      lines.push(effects.headline); promiseNotes.push({ kind: 'promessa', title: effects.headline, tone: effects.tone });
      game.log = [{ id: `diario-promessa-${promise.id}`, week: report.week, date, kind: 'programma', title: effects.headline, lines: [promise.outcome ? `Esito: ${promise.outcome}.` : '', `Reputazione ${effects.reputation > 0 ? '+' : '−'}${String(Math.abs(effects.reputation)).replace('.', ',')} · popolarità ${effects.popularity > 0 ? '+' : '−'}${String(Math.abs(effects.popularity)).replace('.', ',')}${effects.partner ? ` · alleati ${effects.partner > 0 ? '+' : '−'}${Math.abs(effects.partner)}` : ''}`].filter(Boolean), tone: effects.tone, source: DATA_SOURCES.SIMULATION }, ...game.log].slice(0, 40);
    }
  }
  // A special challenge (challenge-engine.js): checked every week against its goals, limits and deadline; the verdict (reward or penalty) is applied once and told in a card.
  if (game.challenge?.status === 'attiva') {
    const result = tickChallenge(game, { game, stats: statsOf(s), parliament: s.parliament, week: report.week, inMajority: playerInMajority(s.parliament) || isPrimeMinister(s.parliament), premier: isPrimeMinister(s.parliament) }, gameEnv(s), { week: report.week, date });
    game.challenge = result.challenge;
    if (result.ended) {
      const ended = result.ended, effects = ended.effects ?? {};
      for (const [metric, delta] of Object.entries(effects.stats ?? {})) deltas[metric] = (deltas[metric] ?? 0) + delta;
      if (effects.capital) game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital + effects.capital };
      if (effects.support && game.party) game.party.support = Math.max(0, Math.min(100, game.party.support + effects.support));
      game.challengesDone = recordChallengeVerdict(game, result.challenge);
      remember(game, { date, kind: ended.status === 'riuscita' ? 'sfida-superata' : 'sfida-fallita', text: ended.text, weight: ended.status === 'riuscita' ? 0.9 : 0.7 });
      lines.push(ended.text); promiseNotes.push({ kind: 'sfida', title: ended.text, tone: ended.status === 'riuscita' ? 'good' : 'bad' });
      announceOutcome(game, { id: `esito-sfida-${ended.id}-${report.week}`, kind: 'sfida', tone: ended.tone, title: 'Sfida speciale', headline: ended.headline, lines: ended.lines, date });
      game.log = [{ id: `diario-sfida-${ended.id}-${report.week}`, week: report.week, date, kind: 'carriera', title: ended.text, lines: ended.lines.slice(0, 2), tone: ended.status === 'riuscita' ? 'good' : 'bad', source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])].slice(0, 120);
    }
  }
  // Requests of citizens and associations (citizen-requests-engine.js): a new one now and then, the answers that are due, the ones that expire.
  if (game.status !== 'ended' && playerOf(s)?.region) {
    const region = playerOf(s).region;
    const list = [...requestsOf(game)];
    const fresh = generateRequest(list, { week: report.week, date, region, areas: requestAreas({ ...s, game, society }), seed: s.career?.id ?? 'carriera' });
    if (fresh) { list.unshift(fresh); lines.push(fresh.text); promiseNotes.push({ kind: 'richiesta', title: `Nuova richiesta: ${fresh.requesterLabel} su ${fresh.areaLabel.toLowerCase()}`, tone: 'good' }); }
    game.requests = list.map(item => {
      const link = item.linked ? requestLinkOf(item, { promises: game.promises ?? [], initiatives: game.initiatives ?? [] }) : null;
      const out = advanceRequest(item, { week: report.week, date, influence: playerStat(s, 'influence', 50), seed: s.career?.id ?? 'carriera', link });
      if (link?.id && !out.request.initiativeId) out.request.initiativeId = link.id;
      // a step of the cycle that is not an ending (taken in charge, started): the diary tells it
      if (out.step) { lines.push(out.step); remember(game, { date, kind: 'richiesta-fase', text: `Richiesta su ${item.areaLabel.toLowerCase()} in ${item.region}: ${out.step}`, region: item.region, weight: 0.3 }); }
      if (out.effects) {
        deltas.reputation += out.effects.reputation ?? 0; deltas.popularity = (deltas.popularity ?? 0) + (out.effects.popularity ?? 0); deltas.notoriety = (deltas.notoriety ?? 0) + (out.effects.notoriety ?? 0);
        if (out.effects.attention && item.region) society = regionAttention(society, item.region, out.effects.attention);
        if (out.indicator) { const spec = AREA_BY_ID[item.area]?.regional ?? {}; society = scheduleRegionalEffects(society, { region: item.region, indicators: Object.fromEntries(Object.keys(spec).map(id => [id, out.indicator])), phase: 4, lasting: true, cause: `Intervento diretto: ${item.areaLabel}` }); }
        if (out.headline) { lines.push(out.headline); promiseNotes.push({ kind: 'richiesta', title: out.headline, tone: out.tone === 'bad' ? 'bad' : 'good' }); remember(game, { date, kind: 'richiesta-chiusa', text: out.request.outcome, region: item.region, weight: 0.5 }); game.log = [{ id: `diario-richiesta-${item.id}-${report.week}`, week: report.week, date, kind: 'richiesta', title: out.headline, lines: [out.request.outcome], tone: out.tone === 'bad' ? 'bad' : 'good', source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])].slice(0, 400); }
      }
      return out.request;
    }).slice(0, 40);
  }
  // Popular initiatives (initiative-engine.js): the collection of signatures, the check after the deposit and the parliamentary phase move every week; the weekly cost is paid from the funds.
  if (initiativesOf(game).some(initiativeActive)) {
    const next = [];
    for (const original of game.initiatives) {
      let item = original;
      if (!initiativeActive(item)) { next.push(item); continue; }
      const ctx = initiativeContext({ ...s, game, society }, report.week, date, item.area);
      const cost = initiativeWeeklyCost(item);
      const events = [];
      if (cost > 0) {
        if (game.resources.funds >= cost) game.resources = { ...game.resources, funds: game.resources.funds - cost };
        else {
          // without money the tables are closed: the levers that cost something stop (the volunteers stay)
          item = { ...item, organization: { ...item.organization, banchetti: 0, online: 0, comuni: 0, volontari: 0 }, history: [{ date, text: 'Fondi esauriti: banchetti, piattaforma, comuni amici e volontari rimborsati sospesi: senza fondi non si raccolgono firme a pagamento.' }, ...(item.history ?? [])].slice(0, 40) };
          events.push({ tone: 'bad', text: `Raccolta «${item.title}»: fondi esauriti, banchetti e piattaforma sospesi.` });
        }
      }
      if (item.status === 'raccolta') { const out = advanceCollection(item, ctx); item = out.initiative; events.push(...out.events); }
      if (item.status === 'verifica') { const out = settleVerification(item, { date }); item = out.initiative; events.push(...out.events); }
      if (item.status === 'in-parlamento' && !item.lawId && !chambersAtWork(s.parliament)) { const out = advanceParliamentPhase(item, { date, support: ctx.parliamentSupport }); item = out.initiative; events.push(...out.events); }
      next.push(item);
      for (const event of events) {
        lines.push(event.text); promiseNotes.push({ kind: 'iniziativa', title: event.text, tone: event.tone === 'bad' ? 'bad' : 'good' });
        if (event.ended) {
          const effects = initiativeEnding(item);
          if (effects) {
            deltas.reputation += effects.reputation; deltas.popularity = (deltas.popularity ?? 0) + effects.popularity; deltas.notoriety = (deltas.notoriety ?? 0) + effects.notoriety;
            if (game.party) game.party.support = Math.max(0, Math.min(100, game.party.support + effects.support));
          }
          remember(game, { date, kind: `iniziativa-${event.ended}`, text: event.text, weight: event.tone === 'good' ? 0.9 : 0.6 });
          game.log = [{ id: `diario-iniziativa-${item.id}-${report.week}`, week: report.week, date, kind: 'carriera', title: event.text, lines: [item.outcome ?? ''].filter(Boolean), tone: event.tone === 'bad' ? 'bad' : 'good', source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])].slice(0, 80);
        }
      }
    }
    game.initiatives = next;
  }
  // The rivals met in past campaigns keep acting between one vote and the next (rival-life-engine.js): at most one move every few weeks, by personality and memory; it reaches the desk as an event.
  if (s.campaign?.status !== 'active' && !game.flags?.president) {
    const pulse = rivalPulse(game, { week: report.week });
    if (pulse) {
      game = addSituationEvent(game, pulse.kind, { ...pulse.params, dedupe: `${pulse.rivalKey}-${report.week}` });
      game.rivalLife = pulse.life;
      lines.push(`${pulse.params.rival}: nuova mossa.`);
    }
  }
  // Problems that surface in the player's territory, or nationwide, ask for a response.
  // A service under pressure at home is flagged earlier, at most once every 16 weeks per indicator.
  const watched = home ? Object.entries(home.indicators).filter(([id, value]) => value < 42 && report.week - (game.flags?.watched?.[id] ?? -99) >= 16).sort((a, b) => a[1] - b[1])[0] : null;
  const pressure = watched ? { id: `${region}-${watched[0]}`, scope: 'regionale', region, indicator: watched[0], topic: ISSUE_TOPICS[watched[0]], severity: Math.round(42 - watched[1]), source: DATA_SOURCES.SIMULATION } : null;
  const issue = out.derived.find(item => item.region === region) ?? pressure ?? out.derived.find(item => item.scope === 'nazionale');
  if (issue?.region === region && issue.indicator) game.flags = { ...game.flags, watched: { ...(game.flags?.watched ?? {}), [issue.indicator]: report.week } };
  if (issue) {
    const [issueTitle, issueBody] = issueText(issue, society);
    game = addSituationEvent(game, 'crisi-territoriale', { issueTitle, issueBody, region: issue.region ?? region ?? 'Italia', indicator: issue.indicator, topic: issue.topic, issueId: issue.id, dedupe: issue.id });
  }
  const chronicle = out.derived.map(item => { const [title, body] = issueText(item, society); return { type: 'chronicle', kind: 'territorio', icon: 'pin', scope: item.scope, title, body, tone: 'bad' }; });
  // The works and the European funds: what happened this week to the projects of the Government asks for a decision (or is told in the chronicle).
  const premier = isPrimeMinister(s.parliament);
  const num1 = value => String(Math.round(value * 10) / 10).replace('.', ',');
  const tell = (title, body, tone = 'neutral') => chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'ministry', scope: 'nazionale', title, body, tone });
  for (const alert of out.alerts ?? []) {
    if (alert.kind === 'sforamento' && premier) game = addSituationEvent(game, 'progetto-sforamento', { project: alert.title, amount: num1(alert.amount), cost: num1(alert.cost), region: alert.region, projectId: alert.projectId, dedupe: `${alert.projectId}|${alert.waits}` }, true);
    else if (alert.kind === 'ritardo' && premier) game = addSituationEvent(game, 'progetto-ritardo', { project: alert.title, delay: String(alert.delay), stage: alert.stage.toLowerCase(), region: alert.region, projectId: alert.projectId, dedupe: `${alert.projectId}|${alert.delay}` });
    else if (alert.kind === 'completato') {
      tell(`Aperta l’opera: ${alert.title}`, `Collaudata in ${alert.region}${alert.late ? ` con ${alert.late} settimane di ritardo` : ' nei tempi'}: i cittadini ne sentiranno gli effetti nelle settimane successive.`, 'good');
      if (premier) game = addSituationEvent(game, 'progetto-completato', { project: alert.title, region: alert.region, areaLabel: alert.areaLabel, quality: String(Math.round(alert.quality * 100)), late: alert.late ? `, ${alert.late} settimane di ritardo` : '', projectId: alert.projectId, dedupe: alert.projectId });
    } else if (alert.kind === 'bando' && premier) {
      const template = EU_CALLS[(society.publicFinance.eu?.calls ?? []).find(item => item.id === alert.callId)?.template];
      game = addSituationEvent(game, 'bando-ue', { call: alert.title, amount: num1(alert.amount), billions: num1(alert.amount * BILLION_PER_POINT), areas: (template?.areas ?? []).slice(0, 3).map(id => AREA_BY_ID[id]?.label.toLowerCase()).join(', '), weeks: String(Math.max(1, alert.deadlineWeek - report.week)), callId: alert.callId, dedupe: alert.callId });
    } else if (alert.kind === 'bando-assegnato') { tell(`Assegnati i fondi europei: ${alert.title}`, `Bruxelles accoglie la candidatura: ${num1(alert.amount)} punti da spendere in opere cofinanziate, con rendiconti periodici.`, 'good'); if (premier) remember(game, { date, kind: 'legge', text: `Fondi europei assegnati: «${alert.title}»`, weight: 1 }); }
    else if (alert.kind === 'bando-respinto') tell(`Candidatura respinta: ${alert.title}`, 'La Commissione non assegna i fondi: pesano i rapporti con Bruxelles e lo stato dei conti.', 'bad');
    else if (alert.kind === 'bando-scaduto') tell(`Bando europeo scaduto: ${alert.title}`, 'Nessuna candidatura: l’occasione è persa.', 'bad');
    else if (alert.kind === 'rendiconto' && premier) game = addSituationEvent(game, 'ue-rendiconto', { call: alert.title, weeks: String(alert.due), callId: alert.callId, dedupe: `${alert.callId}|${report.week}` });
    else if (alert.kind === 'rendiconto-mancato') { tell(`Rendiconto mancato: ${alert.title}`, `Bruxelles trattiene ${num1(alert.lost)} punti e i rapporti peggiorano.`, 'bad'); if (premier) remember(game, { date, kind: 'procedura-ue', text: `Rendiconto dei fondi europei «${alert.title}» presentato in ritardo: persi ${num1(alert.lost)} punti`, weight: 1.2 }); }
    else if (alert.kind === 'fondi-in-scadenza' && premier) game = addSituationEvent(game, 'ue-fondi-scadenza', { call: alert.title, left: num1(alert.left), callId: alert.callId, dedupe: alert.callId });
    else if (alert.kind === 'fondi-perduti') { tell(`Fondi europei perduti: ${alert.title}`, `${num1(alert.lost)} punti non impegnati tornano a Bruxelles.`, 'bad'); if (premier) remember(game, { date, kind: 'procedura-ue', text: `Fondi europei non spesi: persi ${num1(alert.lost)} punti di «${alert.title}»`, weight: 1.5 }); }
  }
  // Diplomacy (diplomacy-engine.js): treaties, crises, summits and the standing in the Union live on week after week; what they cost or pay lands on the economy, the trust and the Government.
  let diplomacy = s.diplomacy ?? createDiplomacy({ date, week: report.week, seed: s.career.id ?? '' });
  {
    const dip = advanceDiplomacy(diplomacy, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|esteri`), playerPremier: isPrimeMinister(s.parliament) || headConductsForeign(s), playerPresident: presidentIsPlayer(s), stability: s.parliament?.government?.stability ?? 50 });
    diplomacy = dip.diplomacy;
    society = applyDiplomacyEffects(society, dip.effects);
    for (const line of dip.lines.slice(0, 2)) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'esteri', icon: 'globe', scope: 'nazionale', title: line, body: 'Politica estera e Unione europea.', tone: /Crisi|rifiut|fallisce|veto/.test(line) ? 'bad' : 'neutral' }); }
    var diplomacyStability = dip.effects.stability;
    // the European Union as a managed area (eu-engine.js): programmes and tranches, directives and deadlines, infringements and fines, alliances in the Council
    const eu = advanceEu(diplomacy, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|ue`), democratic: formAllows(formOf(s), 'parliament'), seed: s.career.id ?? '', premier: isPrimeMinister(s.parliament) });
    diplomacy = eu.diplomacy;
    society = applyDiplomacyEffects(society, eu.effects);
    diplomacyStability = (diplomacyStability ?? 0) + (eu.effects.stability ?? 0);
    for (const line of eu.lines.slice(0, 2)) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'esteri', icon: 'globe', scope: 'nazionale', title: line, body: 'Unione europea: programmi, direttive e procedure.', tone: /infrazione|sospende|rinviata|Sanzione/i.test(line) ? 'bad' : 'neutral' }); }
    var euChains = eu.chains.map(chain => ({ week: report.week, date, ...chain }));
  }
  // The edge of the system (radical-change.js): the pressure follows the mood, the trust, work and prices; a rare episode (strikes, then a constitutional crisis) asks for an answer and always costs something.
  let radical = s.radical ?? createRadical({ date, week: report.week });
  let radicalCrisis = false;
  {
    const polls = s.world?.polls?.at(-1)?.government?.approval ?? null;
    const rad = advanceRadical(radical, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|rottura`), playerDecides: isPrimeMinister(s.parliament) || presidentIsPlayer(s), conditions: { satisfaction: society.satisfaction, trust: society.trust, unemployment: society.economy?.unemployment, inflation: society.economy?.inflation, stability: s.parliament?.government?.stability ?? 60, approval: Number.isFinite(polls) ? polls : null } });
    radical = rad.radical;
    society = applyDiplomacyEffects(society, rad.effects);
    for (const line of rad.lines.slice(0, 2)) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'alert', scope: 'nazionale', title: line, body: 'Crisi di sistema · simulazione.', tone: rad.event?.kind === 'esito' && !['mediazione', 'riforma-concordata', 'rientrata'].includes(rad.event.outcome) ? 'bad' : 'neutral' }); }
    radicalCrisis = Boolean(rad.effects.governmentCrisis);
    var radicalStability = rad.effects.stability;
  }
  // The movement (radical-change.js): the weeks of a play the player began; its permanent consequences keep working after the end.
  var movementPoll = 0, movementParty = {}, movementCareer = {};
  {
    const legacy = legacyEffects(radical);
    if (legacy.trust || legacy.satisfaction || legacy.stability) { society = applyDiplomacyEffects(society, legacy); radicalStability = (radicalStability ?? 0) + (legacy.stability ?? 0); }
    if (radical?.movement && !radical.movement.result) {
      const committees = game.party?.org?.committees?.length ?? 0;
      const mv = advanceMovement(radical, { popularity: statsOf(s).popularity ?? 45, partySupport: game.party?.support ?? null, committeeStrength: Math.min(100, committees * 6 + 10), stability: s.parliament?.government?.stability ?? 50 }, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|movimento`) });
      radical = mv.radical;
      society = applyDiplomacyEffects(society, mv.effects);
      radicalStability = (radicalStability ?? 0) + (mv.effects.stability ?? 0);
      if (mv.effects.governmentCrisis) radicalCrisis = true;
      movementPoll = mv.pollDelta; movementParty = mv.party; movementCareer = mv.career ?? {};
      for (const line of mv.lines.slice(0, 2)) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'flag', scope: 'nazionale', title: line, body: 'Il movimento · simulazione.', tone: mv.outcome && !['riforma-concordata', 'transizione-costituzionale'].includes(mv.outcome) ? 'bad' : 'neutral' }); }
    }
  }
  let parliament = s.parliament;
  // The regime of an ALTERNATIVA career (regime-engine.js): monarchy, authoritarian regime, regime crisis. Classic careers have none.
  let regime = s.regime ?? null;
  if (regime && !regime.ended) {
    const rg = advanceRegime(regime, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|regime`), society: { satisfaction: society.satisfaction, trust: society.trust, unemployment: society.economy?.unemployment, inflation: society.economy?.inflation } });
    regime = rg.regime;
    // the organisations of the regime (court, apparatus, commands…): their people move every week, the chronicle tells the two most important lines
    { const og = advanceOrgs(regime, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|organizzazioni`) }); regime = og.regime; for (const line of og.lines) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'flag', scope: 'nazionale', title: line, body: 'Organizzazioni del regime · simulazione.', tone: /contro di te|lascia/i.test(line) ? 'bad' : 'neutral' }); } }
    society = applyDiplomacyEffects(society, gentleEffects(rg.fx));
    for (const line of rg.lines.slice(0, 2)) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'alert', scope: 'nazionale', title: line, body: 'Regime · simulazione.', tone: /deposto|repress|fallisc|sventat|Colpo/i.test(line) ? 'bad' : 'neutral' }); }
    radicalStability = (radicalStability ?? 0) + (rg.fx.stability ?? 0);
    if (rg.fx.governmentCrisis) radicalCrisis = true;
  }
  // The monarchist project of a classic career (regime-rise.js) lives week by week too.
  let rise = s.rise ?? null;
  if (rise) { const step = advanceRise(rise, { date, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|rise`) }); rise = step.rise; for (const line of step.lines) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'alert', scope: 'nazionale', title: line, body: 'Il progetto monarchico · simulazione.', tone: 'bad' }); } }
  // The civic layer (civic-engine.js): pressure groups, public administration, media, justice and controls, wellbeing (BES), participation. It starts at the first advance of a career that has none.
  let civic = s.civic ?? createCivic({ date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|civic|inizio`) });
  {
    const cv = advanceCivic(civic, { date, week: report.week, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|civic`), society: { satisfaction: society.satisfaction, trust: society.trust, unemployment: society.economy?.unemployment, inflation: society.economy?.inflation }, governing: role === 'nazionale' });
    civic = cv.civic;
    society = applyDiplomacyEffects(society, gentleEffects(cv.fx));
    for (const line of cv.lines.slice(0, 1)) { lines.push(line); chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'alert', scope: 'nazionale', title: line, body: 'Società e istituzioni · simulazione.', tone: 'neutral' }); }
    // (the civic layer shows how stable the Government is perceived to be, but never moves it: the Government's own stability stays with the parliamentary engine)
  }
  if (radicalStability && parliament?.government) parliament = { ...parliament, government: { ...parliament.government, stability: Math.max(0, Math.min(100, Math.round((parliament.government.stability ?? 50) + radicalStability))) } };
  if (radicalCrisis && parliament?.government?.status === 'active' && canManageParliament(parliament)) { try { parliament = triggerGovernmentCrisis(parliament, date); } catch { /* no mandate or no Government to bring down */ } }
  if (diplomacyStability && parliament?.government) parliament = { ...parliament, government: { ...parliament.government, stability: Math.max(0, Math.min(100, Math.round((parliament.government.stability ?? 50) + diplomacyStability))) } };
  if (partnerShift && parliament?.government) for (const groupId of Object.keys(parliament.government.partners ?? {})) parliament = changePartner(parliament, groupId, partnerShift);
  // Citizens reward or punish whoever answers for them, territory by territory: that is where elections are won.
  const regional = {};
  for (const [name, item] of Object.entries(society.regions)) {
    const change = item.satisfaction - (before.regions[name]?.satisfaction ?? item.satisfaction);
    if (role === 'nazionale' && Math.abs(change) >= 0.3) regional[name] = round2(clampTo(change * 0.12, -0.4, 0.4));
    if (role === 'locale' && name === region && Math.abs(change) >= 0.2) regional[name] = round2(clampTo(change * 0.25, -0.6, 0.6));
  }
  if (Object.keys(regional).length) chronicle.push({ type: 'territorial', regions: regional });
  if (out.euChange === 'procedura' && isPrimeMinister(s.parliament)) remember(game, { date, kind: 'procedura-ue', text: 'Procedura europea per deficit eccessivo sotto il tuo governo', weight: 2 });
  if (out.euChange === 'procedura') chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'alert', title: 'Procedura europea per deficit eccessivo', body: 'Il deficit resta sopra la soglia di riferimento da mesi: Bruxelles apre la procedura, lo spread sale e ogni spesa costa di più.', tone: 'bad' });
  society = { ...society, lastWhy: { week: report.week, causes: explainMood(before, society), source: DATA_SOURCES.SIMULATION } };
  const style = isSecretary(s.game.party) ? COMMUNICATION_STYLES[s.game.party.communication] : null;
  if (style?.sentiment) society = { ...society, media: { ...society.media, sentiment: Math.max(-100, Math.min(100, society.media.sentiment + style.sentiment)) } };
  if (out.measure) chronicle.push({ type: 'chronicle', kind: 'governo', icon: 'ministry', title: out.measure.title, body: `${out.measure.covered ? 'Misura finanziata' : 'Coperture scarse'}: effetti più visibili in ${out.measure.topRegions.map(item => item.name).join(', ')}.`, tone: 'neutral', chain: lawChain(out.measure, out.measure.title, false) }, ...lawReaction(out.measure, out.measure.title));
  if (game.lastReport) game.lastReport = { ...game.lastReport, lines: [...game.lastReport.lines, ...lines, ...out.lines.slice(0, 2)] };
  let next = { ...s, ...(regime ? { regime } : {}), ...(rise ? { rise } : {}), civic, society, game, parliament, diplomacy, radical, world: s.world && chronicle.length ? applyWorldSignals(s.world, chronicle, date) : s.world };
  // the people of the career (people-engine.js): created at the first week of a career that has none, they advance every week and their small effects reach the player
  {
    const seed = `${s.career.id ?? 'carriera'}|persone`;
    let people = next.people ?? createPeople({ seed, week: report.week, date, rand: seededRandom(`${seed}|inizio`), region: next.game?.place?.region ?? null });
    const step = advancePeople(people, { week: report.week, date, rand: seededRandom(`${seed}|${date}`), region: next.game?.place?.region ?? null });
    people = step.people;
    // the politicians of the other parties: successions, splits, challenges, read from the events of the world of this week
    if (next.world?.parties?.length) {
      const figures = advanceFigures(people, next.world, { week: report.week, date, rand: seededRandom(`${seed}|figure|${date}`) });
      people = figures.people;
      for (const line of figures.lines) lines.push(line);
      if (figures.chains.length) next = { ...next, links: [...figures.chains.map(chain => ({ week: report.week, date, ...chain })), ...(next.links ?? [])].slice(0, 40) };
    }
    // the people in office practise: skills grow a little, the fit with the post is recomputed, a vacant post is reported
    if (next.game?.appointments && Object.keys(next.game.appointments).length) {
      const refreshed = refreshAppointments(people, next.game.appointments, { week: report.week });
      people = refreshed.people; for (const line of refreshed.lines) lines.push(line);
      next = { ...next, game: { ...next.game, appointments: refreshed.appointments } };
      // the posts that hold the party together move its organisation a little every week, up with a good fit and down with a poor one (±0.35 a week at most)
      const org = next.game.party?.org;
      if (org) {
        const nudged = { ...org };
        for (const [positionId, held] of Object.entries(refreshed.appointments)) { const key = PEOPLE_POSITION_BY_ID[positionId]?.org; if (key && Number.isFinite(held.fit)) nudged[key] = Math.max(0, Math.min(100, Math.round(((nudged[key] ?? 55) + (held.fit - 50) / 50 * 0.35) * 100) / 100)); }
        next = { ...next, game: { ...next.game, party: { ...next.game.party, org: nudged } } };
      }
    }
    // the officials of the sections: ends of term, people who left, and the little they move every week (core/party-roles.js)
    if (next.game?.party?.org?.officials) { const territory = refreshOfficials(next.game.party.org, people, { week: report.week }); for (const line of territory.lines) lines.push(line); next = { ...next, game: { ...next.game, party: { ...next.game.party, org: territory.org } } }; }
    next = { ...next, people };
    // who of the people sits in Parliament with a grudge: they vote against the group's line on the bills (lawmaking-engine: peopleDissent)
    if (next.parliament) {
      const angry = people.people.filter(person => person.status === 'attivo' && /deputat|senat/.test(person.post ?? '') && (person.grievance >= 60 || (person.role === 'rivale' && person.grievance >= 45)));
      next = { ...next, parliament: { ...next.parliament, peopleDissent: angry.length ? { count: angry.length, names: angry.map(person => person.name) } : null } };
    }
    for (const line of step.lines) { lines.push(line); next = { ...next, world: next.world ? applyWorldSignals(next.world, [{ type: 'chronicle', kind: 'partito', icon: 'users', scope: 'nazionale', title: line, body: 'Persone · simulazione.', tone: 'neutral' }], date) : next.world }; }
    if (next.game?.party && step.fx.support) next = { ...next, game: { ...next.game, party: { ...next.game.party, support: Math.max(0, Math.min(100, (next.game.party.support ?? 50) + step.fx.support)) } } };
  }
  // the social networks: how far the posts went, who follows, what the others say (social-engine.js)
  if (next.game) { const social = late.social().socialWeek(next); next = applyTalk(next, { game: social.game, stats: social.stats, relation: 0 }, {}); if (social.line) lines.push(social.line); }
  // the negotiations: what nobody answered expires, the agreements at their deadline are judged (talks-engine.js)
  if (next.game?.talks?.open?.length || next.game?.talks?.pacts?.length) {
    const talks = late.talks().talksWeek(next); next = { ...next, game: talks.game };
    for (const out of talks.steps) { next = { ...applyTalk(next, { ...out, game: next.game }, out) }; lines.push(out.toast); if (next.world) next = { ...next, world: applyWorldSignals(next.world, [{ type: 'chronicle', kind: 'partito', icon: 'link', scope: 'nazionale', title: out.toast, body: 'Trattative · simulazione.', tone: out.tone }], date) }; }
  }
  let weekVerdicts = [];
  // after the vote: promulgation, decrees, implementation and results of every law Parliament approved (law-cycle-engine.js); the verdict moves trust and satisfaction a little
  if (next.parliament) {
    const allLaws = [...(next.parliament.laws ?? []), ...(next.parliament.lawArchive ?? [])];
    const cycleStep = advanceLawCycle(next.lawCycle ?? createLawCycle(), { week: report.week, date, laws: allLaws, society: next.society, civicEfficiency: next.civic?.administration?.efficiency ?? 50, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|leggi`), playerGroupIds: next.parliament.player?.groupId ? [next.parliament.player.groupId] : [], playerPremier: isPrimeMinister(next.parliament) });
    if (cycleStep.fx.deficit || cycleStep.fx.growth) next = { ...next, society: applyDiplomacyEffects(next.society, { deficit: cycleStep.fx.deficit, growth: cycleStep.fx.growth }) };
    if (cycleStep.chains?.length) next = { ...next, links: [...cycleStep.chains.map(chain => ({ week: report.week, date, ...chain })), ...(next.links ?? [])].slice(0, 40) };
    next = { ...next, lawCycle: cycleStep.cycle };
    weekVerdicts = cycleStep.verdicts ?? [];
    for (const line of cycleStep.lines) lines.push(line);
    if (next.society && (cycleStep.fx.trust || cycleStep.fx.satisfaction)) next = { ...next, society: { ...next.society, trust: Math.max(0, Math.min(100, (next.society.trust ?? 50) + cycleStep.fx.trust)), satisfaction: Math.max(0, Math.min(100, (next.society.satisfaction ?? 50) + cycleStep.fx.satisfaction)) } };
  }
  // the personal life, only when the player turned it on (personal-engine.js)
  if (next.personal?.enabled) {
    const pressure = Math.max(0, 100 - (next.game?.week?.ap ?? 5) * 12) * 0.6 + (next.game?.resources?.politicalCapital ?? 0 ? 0 : 6);
    const life = advancePersonal(next.personal, { week: report.week, date, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|vita`), pressure });
    next = { ...next, personal: life.personal };
    for (const line of life.lines) lines.push(line);
    if ((life.fx.reputation || life.fx.influence || life.fx.notoriety) && next.dataset) {
      const stats = { ...statsOf(next) };
      for (const key of ['reputation', 'influence', 'notoriety']) if (life.fx[key]) stats[key] = Math.max(0, Math.min(100, (stats[key] ?? 50) + life.fx[key]));
      next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, stats) } };
    }
  }
  // the links between the engines (links-engine.js): a law judged, the people, the regime and a government crisis reach the other systems, each chain with its cause
  { const step = weeklyLinks(next, { verdicts: weekVerdicts, week: report.week, date }); if (step.chains.length) { next = applyLinks(next, step, { addWorldEffects, date }); for (const chain of step.chains.slice(0, 2)) lines.push(chain.text); } }
  if (euChains?.length) next = { ...next, links: [...euChains, ...(next.links ?? [])].slice(0, 40) };
  // what the movement does to the polls of the player's party, to the party itself and to the player's own name
  if (movementPoll && next.world?.playerPartyId) next = { ...next, world: addWorldEffects(next.world, [{ partyId: next.world.playerPartyId, delta: movementPoll, remaining: 3, cause: 'movimento', label: radical.movement?.name ?? 'Movimento' }], date) };
  if ((movementParty.cohesion || movementParty.support) && next.game?.party) {
    const party = { ...next.game.party };
    if (party.org && movementParty.cohesion) party.org = { ...party.org, cohesion: Math.max(0, Math.min(100, (party.org.cohesion ?? 50) + movementParty.cohesion)) };
    if (Number.isFinite(party.support) && movementParty.support) party.support = Math.max(0, Math.min(100, party.support + movementParty.support));
    next = { ...next, game: { ...next.game, party } };
  }
  if (Object.keys(movementCareer).length) { const base = statsOf(next); const moved = { ...base }; for (const [key, delta] of Object.entries(movementCareer)) if (delta) moved[key] = roundStat((base[key] ?? 50) + delta); next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, moved) } }; }
  const stats = statsOf(next);
  const changed = Object.fromEntries(Object.entries(deltas).filter(([, delta]) => Math.abs(delta) >= 0.01).map(([metric, delta]) => [metric, roundStat((stats[metric] ?? 50) + delta)]));
  const journal = { why: deepCopy(next.game.whyLast ?? { week: report.week, entries: [] }), week: next.game.week };
  if (deltas.reputation) recordWhy(journal, 'reputation', deltas.reputation, promiseNotes.length ? 'Tono dei media e promesse verificate' : 'Tono della copertura dei media');
  if (deltas.popularity) recordWhy(journal, 'popularity', deltas.popularity, role ? 'Come stanno i cittadini che governi' : 'Promesse verificate dai cittadini');
  next = { ...next, game: { ...next.game, whyLast: journal.why } };
  if (Object.keys(changed).length) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, ...changed }) } };
  return addTimeline(next, promiseNotes);
}
// Situations that come from the state of the world rather than from chance.
function raiseSituations(s, report) {
  if (!s.game || s.game.status === 'ended') return s;
  let game = s.game;
  const week = report.week;
  const cooldowns = game.flags?.cooldowns ?? {};
  const raised = [];
  const raise = (id, params, weeks) => {
    if (week - (cooldowns[id] ?? -99) < weeks || game.inbox.some(item => item.templateId === id)) return;
    game = addSituationEvent(game, id, params);
    raised.push(id);
  };
  const sentiment = s.society?.media.sentiment ?? 0;
  if (sentiment <= -25) raise('campagna-stampa', { reason: sentiment <= -45 ? 'articoli e servizi ti dipingono come inaffidabile' : 'le tue ultime uscite sono state raccontate male' }, 10);
  const player = s.world?.parties?.find(item => item.isPlayer);
  const polls = s.world?.polls ?? [];
  if (player && polls.length >= 5) {
    const share = poll => poll.results.find(row => row.partyId === player.id)?.share ?? 0;
    const change = Math.round((share(polls.at(-1)) - share(polls.at(-5))) * 10) / 10;
    if (change <= -1.2) raise('sondaggi-crollo', { party: player.label, drop: String(Math.abs(change)).replace('.', ','), event: 'Piano di rilancio del partito' }, 8);
    else if (change >= 1.2) raise('sondaggi-slancio', { party: player.label, gain: String(change).replace('.', ',') }, 8);
  }
  if (governingRole(s) === 'nazionale' && (s.society?.publicFinance.headroom ?? 100) < 15) raise('bilancio-pubblico', {}, 10);
  // The Government's calendar: the budget session every autumn, allies' demands as they come.
  const government = s.parliament?.government;
  if (isPrimeMinister(s.parliament)) {
    const [year, month] = [Number(s.clock.currentDate.slice(0, 4)), Number(s.clock.currentDate.slice(5, 7))];
    const target = year + 1;
    const pendingBudget = s.parliament.laws.some(law => law.kind === 'manovra' && !['approved', 'rejected', 'lapsed'].includes(law.stage));
    if (month >= BUDGET_SESSION.opensMonth && (government.budgetYear ?? 0) < target && !pendingBudget) raise('sessione-bilancio', { year: String(target) }, 6);
    for (const [groupId, partner] of Object.entries(government.partners ?? {})) {
      if (!partner.demand || game.inbox.some(item => item.templateId === 'richiesta-alleato' && item.params?.groupId === groupId)) continue;
      game = addSituationEvent(game, 'richiesta-alleato', { groupId, group: parliamentGroupName(s.parliament, groupId), demand: partner.demand.label, deadlineLabel: formatDate(partner.demand.deadline), demandType: partner.demand.type, portfolio: partner.demand.portfolio ?? null, area: partner.demand.area ?? null, dedupe: `${groupId}|${partner.demand.since}` });
      raised.push(`richiesta-${groupId}`);
    }
  }
  const party = game.party;
  const next = party?.affiliation === 'member' ? nextPartyRank(game) : null;
  if (next && next.level <= 3 && party.support >= 72 && (relationValue(game, 'leadership') ?? 50) >= 60) raise('offerta-incarico', { rank: next.title.toLowerCase() }, 12);
  if (!raised.length) return s;
  return { ...s, game: { ...game, flags: { ...game.flags, cooldowns: { ...cooldowns, ...Object.fromEntries(raised.map(id => [id, week])) } } } };
}
const segmentLabel = id => SEGMENTS.find(item => item.id === id)?.label ?? id;
// The chain of consequences of a measure, step by step, as the player sees it.
function lawChain(summary, title, hasParty = true) {
  return [
    ['money', `Bilancio pubblico: ${summary.covered ? '' : 'senza coperture, '}−${String(summary.cost).replace('.', ',')} punti di margine`],
    ['map', `Territori: effetti più forti in ${summary.topRegions.map(item => item.name).join(', ')}`],
    ['users', `Cittadini: ${summary.pleased.length ? `soddisfatti ${summary.pleased.map(segmentLabel).join(', ')}` : 'nessun gruppo particolarmente favorito'}${summary.displeased.length ? ` · scontenti ${summary.displeased.map(segmentLabel).join(', ')}` : ''}`],
    ['media', `Media: «${title}» nei telegiornali`],
    ...(hasParty && summary.origin !== 'esecutivo' ? [['chart', 'Sondaggi: il tuo partito guadagna nelle settimane successive']] : [])
  ].map(([icon, text]) => ({ icon, text }));
}
// Organised interests answer: those who lose protest, those who gain applaud.
function lawReaction(summary, title) {
  if (summary.displeased.length) return [{ type: 'chronicle', kind: 'reazione', icon: 'megaphone', scope: 'nazionale', title: `Protestano ${segmentLabel(summary.displeased[0]).toLowerCase()}: no a «${title}»`, body: `«${title}» non piace a chi si sente penalizzato: presidi e comunicati contro la misura.`, tone: 'bad' }];
  if (summary.pleased.length) return [{ type: 'chronicle', kind: 'reazione', icon: 'users', scope: 'nazionale', title: `Soddisfazione tra ${segmentLabel(summary.pleased[0]).toLowerCase()} per «${title}»`, body: `Le associazioni accolgono «${title}» come una risposta attesa.`, tone: 'good' }];
  return [];
}
function societySignal(society) {
  if (!society) return null;
  const [previous, latest] = society.history.slice(-2);
  return { mood: societyMood(society), moodDelta: previous && latest ? latest.satisfaction - previous.satisfaction : 0, trust: society.trust, sentiment: society.media.sentiment, executive: society.executive };
}
// The political world moves once a week and answers back: polls, events, majorities, reactions.
function tickWorld(s, date, report) {
  const secretary = isSecretary(s.game?.party);
  // Weeks to the next general election: coalitions form faster as it approaches.
  const politiche = (s.game?.elections ?? []).filter(item => item.type === 'politiche' && item.status !== 'held').map(item => item.electionDate).sort()[0];
  const nationalVoteIn = politiche ? Math.round(elapsedDays(date, politiche) / 7) : null;
  // the rewarded videos of the polls wait while the form of State has no free parties (world-engine applyAdTransfers)
  { const form = formOf(s); const reason = form && !formAllows(form, 'parties') ? 'forma-di-stato' : null; if ((s.world.adHold ?? null) !== reason) s = { ...s, world: { ...s.world, adHold: reason } }; }
  const out = advanceWorld(s.world, { date, week: report.week, stats: statsOf(s), deltas: report.deltas ?? {}, game: s.game, parliament: s.parliament, majorityShift, society: societySignal(s.society), playerIsLeader: secretary, playerStrategy: secretary ? s.game.party.line ?? 'autonoma' : null, nationalVoteIn, observatory: { society: observatorySociety(s.society), lawsApplied: (s.society?.lawsApplied ?? []).map(item => ({ lawId: item.lawId ?? null, title: item.title, category: item.category, area: item.area, week: item.week, date: item.date, origin: item.origin, covered: item.covered, deficit: item.deficit, controversy: item.controversy, winners: (item.winners ?? []).map(row => ({ id: row.id, delta: row.delta })), losers: (item.losers ?? []).map(row => ({ id: row.id, delta: row.delta })) })) } });
  // Political memory weighs on consensus: old promises, ruptures, scandals or victories keep moving the polls.
  const remembered = s.game ? memoryBalance(s.game).net : 0;
  const signalled = Math.abs(remembered) >= 0.5 && out.world.playerPartyId ? applyWorldSignals(out.world, [{ type: 'memory', delta: round2(clampTo(remembered * 0.02, -0.25, 0.12)) }], date) : out.world;
  // The talks of the week: the counter-proposals not answered in time expire, and the commitments of an election that has passed are checked against the coalition registered for it.
  const dueTermsRaw = settleDueTerms(expireNegotiations(signalled, date, s.game?.elections ?? []), { elections: s.game?.elections ?? [], date });
  // the promised offices are checked against the real appointments of the Government (portfolio → group → party), not against the coalition alone
  const officeTerms = settleOfficeTerms(dueTermsRaw.world, { date, government: governmentAppointments(s.parliament) });
  const dueTerms = { world: officeTerms.world, settled: [...dueTermsRaw.settled, ...officeTerms.settled.map(item => ({ ...item, playerInvolved: Boolean(officeTerms.world.playerPartyId && (item.term.partyId === officeTerms.world.playerPartyId || item.promisorId === officeTerms.world.playerPartyId)) }))] };
  const world = dueTerms.world;
  // the weekly cohesion of the player's alliance, for the trend on its page (a reading of the simulation, the last 16 weeks)
  { const own = world.playerPartyId ? (world.alliances ?? []).find(item => item.status === 'active' && item.partyIds.includes(world.playerPartyId)) : null; if (own) own.cohesionTrend = [...(own.cohesionTrend ?? []).filter(item => item.week !== report.week), { week: report.week, value: Math.round(own.cohesion ?? 60) }].slice(-16); }
  let next = { ...s, world };
  if (next.game) for (const item of dueTerms.settled.filter(entry => entry.playerInvolved && entry.outcome !== 'decaduto')) next = rememberFact(next, item.outcome === 'mantenuto' ? { kind: 'alleanza', text: item.text, partyId: item.promisorId, subject: item.promisorId, weight: 1 } : { kind: 'alleato-tradito', text: item.text, partyId: item.promisorId, subject: item.promisorId, weight: 1.5 });
  // The player's party loses its accord in the week (a crisis of cohesion, an accord that ends): it is told, not discovered.
  const heldBefore = s.world?.playerPartyId ? allianceOf(s.world, s.world.playerPartyId) : null;
  if (heldBefore && !allianceOf(world, world.playerPartyId)) {
    const ended = world.alliances.find(item => item.id === heldBefore.id);
    const why = (ended?.history ?? []).at(-1)?.text ?? world.events.find(item => item.kind === 'rottura')?.body ?? 'L’accordo non regge più.';
    next = { ...next, ui: { ...next.ui, toast: `Il tuo partito non è più in «${heldBefore.label}»`, allianceReport: { date, kind: 'uscita', cause: 'crisi', label: heldBefore.label, partyKind: heldBefore.partyIds.length >= 3 ? 'coalizione' : 'intesa', success: false, lines: [why] } } };
  }
  // What the events of the world do to the country: indicators, economy, trust (then problems, decrees, protests).
  if (next.society && out.shocks?.length) next = { ...next, society: out.shocks.reduce((society, shock) => societyShock(society, shock), next.society) };
  if (s.parliament) next = computeParliamentUpdate(next, withCapital(out.parliament, next.game), next.ui.toast);
  let game = next.game;
  // The world asks for a position only on what concerns the player's role (see addWorldReaction).
  if (out.reactions[0] && game) { const sit = situation({ game, stats: statsOf(next), parliament: next.parliament }, { ...gameEnv(next), currentDate: date }); game = addWorldReaction(game, out.reactions[0], sit); }
  // Records in the polls are milestones of the career.
  const own = out.world.polls.at(-1)?.results.find(row => row.partyId === out.world.playerPartyId)?.share;
  const notes = [];
  if (Number.isFinite(own) && out.world.polls.length > 4) {
    const records = game.flags?.pollRecords ?? { max: own, min: own };
    if (own >= records.max + 1) { notes.push({ kind: 'sondaggi', title: `Nuovo massimo nei sondaggi: ${String(own).replace('.', ',')}%`, tone: 'good' }); records.max = own; }
    else if (own <= records.min - 1) { notes.push({ kind: 'sondaggi', title: `Nuovo minimo nei sondaggi: ${String(own).replace('.', ',')}%`, tone: 'bad' }); records.min = own; }
    game = { ...game, flags: { ...game.flags, pollRecords: { max: Math.max(records.max, own), min: Math.min(records.min, own) } } };
  }
  // Other parties act on their own strategies: offers of an alliance, attacks on the player's party.
  for (const offer of out.offers ?? []) game = addSituationEvent(game, offer.templateId, { partyLabel: offer.label, partyId: offer.partyId, strategy: offer.strategy ?? '', allianceId: offer.allianceId ?? null, coalition: offer.coalition ?? '', members: offer.members ?? '', dedupe: `${offer.templateId}|${offer.partyId}` });
  game = { ...game, lastReport: game.lastReport ? { ...game.lastReport, lines: [...game.lastReport.lines, ...out.lines] } : game.lastReport };
  return addTimeline({ ...next, game, parliament: withCapital(next.parliament, game) }, notes);
}
// The week in the news: headlines linked to the career (polls, government, economy, territory, elections, alliances).
function tickNews(s, date, week) {
  if (!s.society?.media) return s;
  const player = playerOf(s);
  const poll = s.world?.polls?.at(-1);
  const pollRow = poll?.source !== 'real' ? poll?.results?.find(row => row.partyId === s.world?.playerPartyId) : null;
  const home = s.society.regions?.[player?.region];
  const worst = home ? Object.entries(home.indicators ?? {}).sort((a, b) => a[1] - b[1])[0] : null;
  const next = (s.game?.elections ?? []).filter(item => item.status !== 'held' && item.windowOpensAt).map(item => Math.round(elapsedDays(date, item.windowOpensAt) / 7)).filter(value => value > 0).sort((a, b) => a - b)[0] ?? null;
  const out = weeklyNews({
    recent: s.society.media.recentHeadlines ?? [], week, party: formAllows(formOf(s), 'parties') ? s.world?.parties?.find(item => item.isPlayer)?.label ?? null : null, pollRow: formAllows(formOf(s), 'parties') ? pollRow : null,
    government: formAllows(formOf(s), 'government') ? s.parliament?.government ?? null : null, finance: s.society.publicFinance ?? null, region: worst && worst[1] < 35 ? player?.region : null, worstIndicator: worst ? indicatorLabel(worst[0]) : null,
    electionWeeks: next, worldEvents: (s.world?.events ?? []).filter(item => item.week === s.world.week && (formAllows(formOf(s), 'parties') || !item.partyId)), macro: MACRO_AREAS[macroAreaOf(player?.region)]?.label ?? null
  });
  let society = { ...s.society, media: { ...s.society.media, recentHeadlines: out.recent } };
  for (const item of out.items) society = mediaEvent(society, { outletId: item.outletId, tone: item.tone === 'good' ? 0.3 : item.tone === 'bad' ? -0.3 : 0, intensity: 0.4, headline: item.headline, date, week });
  // The newsroom: full articles and stories from the facts of the week (the parliamentary record, laws applied, world events, works, public finance).
  society = newsroomWeek(society, newsContext({ ...s, society }, date, week));
  return { ...s, society };
}
// A clear reading of the opinion on a law of the Government has consequences, once: the survey is marked as applied, whatever it says. Against it: the stability and the standing of the
// majority give a little, for a few weeks; for it: they gain a little. The balance two months on counts only if the opinion turned. Nothing accumulates: each survey counts once and the effect fades.
function tickSurveyEffects(s, date) {
  const observatory = s.world?.observatory;
  if (!observatory?.laws?.some(law => law.surveys.some(survey => !survey.applied))) return s;
  const rules = POLL_EXTENSIONS.consequence;
  let world = s.world, parliament = s.parliament;
  const notes = [];
  const laws = observatory.laws.map(law => {
    const governs = ['giocatore', 'governo', 'maggioranza'].includes(law.origin);
    return { ...law, surveys: law.surveys.map((survey, index) => {
      if (survey.applied) return survey;
      const first = law.surveys.find(item => item.stage === 'primo');
      const clear = survey.verdict !== 'divisi';
      const turned = survey.stage === 'bilancio' && first && first.verdict !== survey.verdict && clear;
      const ledByPlayer = isPrimeMinister(parliament) || parliament?.government?.formedBy === 'player';
      const counts = governs && clear && (survey.verdict === 'contrari' || ledByPlayer) && (survey.stage === 'primo' || turned);
      if (counts) {
        const rule = rules[survey.stage] ?? rules.primo;
        const sign = survey.verdict === 'favorevoli' ? 1 : -1;
        // Together the effects of the surveys never move the majority by more than the cap: what is already in the world counts.
        const active = world.effects.filter(effect => effect.strategy === 'governista' && /^Sondaggio su/.test(effect.cause ?? '')).reduce((sum, effect) => sum + effect.delta, 0);
        const room = Math.max(-rules.cap, Math.min(rules.cap, active + sign * rule.effect)) - active;
        if (Math.abs(room) >= 0.05) world = opinionEffect(world, { delta: Math.round(room * 100) / 100, weeks: rule.weeks, cause: `Sondaggio su «${law.title}» (${survey.label.toLowerCase()})` });
        const government = parliament?.government;
        if (rule.stability && government && ['active', 'crisis'].includes(government.status)) parliament = { ...parliament, government: { ...government, stability: Math.max(0, Math.min(100, (government.stability ?? 50) + sign * rule.stability)) } };
        // The allies that had reservations about the matter (their own priorities) lean away when the citizens are against it, and take it as theirs when they are for it.
        const partners = parliament?.government?.partners;
        if (partners && law.area && rule.stability) {
          const shifted = Object.fromEntries(Object.entries(partners).map(([groupId, partner]) => {
            const profile = groupProfile(['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []).find(group => group.groupId === groupId) ?? groupId);
            const delta = sign < 0 ? (profile.dislikes.includes(law.area) ? -2 : 0) : (profile.likes.includes(law.area) ? 1 : 0);
            return [groupId, delta ? { ...partner, satisfaction: Math.max(0, Math.min(100, Math.round((partner.satisfaction + delta) * 10) / 10)) } : partner];
          }));
          parliament = { ...parliament, government: { ...parliament.government, partners: shifted } };
        }
        notes.push({ law, survey, sign });
      }
      return { ...survey, applied: true };
    }) };
  });
  let next = { ...s, parliament, world: { ...world, observatory: { ...observatory, laws } } };
  if (next.game && isPrimeMinister(parliament)) {
    const game = deepCopy(next.game);
    for (const { law, survey, sign } of notes) remember(game, { date, kind: 'legge', text: `Sondaggio su «${law.title}»: ${Math.round(survey.approval)}% favorevoli, ${Math.round(survey.against)}% contrari`, weight: 0.8, tone: sign > 0 ? 'good' : 'bad' });
    next = { ...next, game };
  }
  return notes.length ? addTimeline(next, notes.map(({ law, survey, sign }) => ({ kind: 'sondaggi', title: `${law.title}: ${survey.verdict === 'contrari' ? 'bocciata dai cittadini' : 'promossa dai cittadini'}`, detail: `${Math.round(survey.approval)}% favorevoli, ${Math.round(survey.against)}% contrari (±${survey.margin})`, tone: sign > 0 ? 'good' : 'bad' }))) : next;
}
// What the newsroom reads of the game: the Government as a short description, the side of the premier, the reactions to a law (the allies by their profile, the citizens who gain or lose).
// The elections of the career that closed in the last two weeks, as facts for the newsroom (the result of the vote the player ran in).
function recentElections(s, date) {
  const limit = advanceDays(date, -14);
  return (s.career?.electionHistory ?? []).filter(item => item.date && item.date >= limit && item.date <= date).map(item => ({ key: item.campaignId ?? `${item.electionType}-${item.date}`, type: item.electionType, label: item.electionLabel ?? `Elezioni ${item.electionType}`, percent: item.percent ?? null, seats: item.seats ?? null, personalMandate: Boolean(item.personalMandate), objectiveMet: item.objectiveMet ?? null, outcomeLabel: item.outcomeLabel ?? null, date: item.date }));
}
// The player's party in the last poll and the change since the one before (for the radio column on the polls).
function playerPollLine(s) {
  const polls = s.world?.polls ?? [];
  const me = (s.world?.parties ?? []).find(item => item.isPlayer);
  if (!polls.length || !me) return null;
  const share = poll => (poll?.results ?? []).find(row => row.partyId === me.id)?.share ?? null;
  const last = polls.at(-1), before = polls.at(-2);
  const now = share(last);
  const real = last.real ?? null;
  return Number.isFinite(now) ? { label: me.label, share: now, delta: Number.isFinite(share(before)) ? Math.round((now - share(before)) * 10) / 10 : 0, week: last.week ?? null, date: last.date ?? null, previousDate: before?.date ?? null, period: real?.fieldworkFrom && real?.fieldworkTo ? { from: real.fieldworkFrom, to: real.fieldworkTo } : null } : null;
}
// What the regime did this week becomes news of the palace (the decrees, the court, the apparatus, the squares, the coups): under a form without free parties or a Parliament these
// are the political news, instead of the republican chronicle that the form does not have (game-modes: factFitsForm).
function regimeFacts(s, date, week) {
  const regime = s.regime;
  if (!regime || regime.ended) return [];
  const since = Date.parse(`${date}T12:00:00Z`) - 8 * 86400000;
  return (regime.log ?? []).filter(item => Date.parse(`${item.date}T12:00:00Z`) >= since).slice(0, 3).map((item, index) => {
    const first = String(item.text).split(/(?<=[.:;])\s/)[0].replace(/[.:;]$/, '');
    const title = first.length > 90 ? `${first.slice(0, 87)}…` : first;
    return { key: `regime:${item.date}:${index}:${title.slice(0, 30)}`, kind: 'mondo', category: 'regime', importance: /colpo|golpe|successione|referendum|proteste|rivolta|abdica|transizione/i.test(item.text) ? 5 : 3, tone: 'neutral', week, date: item.date, text: item.text, data: { title, body: item.text, lines: [] } };
  });
}
function newsContext(s, date, week) {
  const parliament = s.parliament;
  const government = parliament?.government;
  const open = government && ['active', 'crisis', 'awaiting-confidence'].includes(government.status);
  const premier = open ? parliamentInternals.getGroup(parliament, premierGroupOf(parliament)) : null;
  const gov = open ? { name: government.name ?? 'Il governo', stability: government.stability ?? 50, margin: (() => { try { return majorityMargin(parliament); } catch { return null; } })(), groups: (government.coalitionGroupIds?.length ?? 0) + (government.supportingGroupIds?.length ?? 0), external: government.supportingGroupIds?.length ?? 0 } : null;
  const reactionsFor = summary => {
    const out = [];
    const area = summary.area;
    for (const groupId of [...(government?.coalitionGroupIds ?? []), ...(government?.supportingGroupIds ?? [])].filter(id => id !== premierGroupOf(parliament)).slice(0, 8)) {
      const group = parliamentInternals.getGroup(parliament, groupId);
      if (!group) continue;
      const profile = groupProfile(group);
      if (profile.dislikes.includes(area)) out.push({ key: summary.lawId ?? summary.title, actor: group.officialName, side: 'maggioranza', stance: 'riserve', text: 'Esprime riserve nel merito: il tema non è tra le sue priorità.' });
      else if (profile.likes.includes(area)) out.push({ key: summary.lawId ?? summary.title, actor: group.officialName, side: 'maggioranza', stance: 'favorevole', text: 'Rivendica il provvedimento come una propria battaglia.' });
    }
    const lead = (summary.losers ?? [])[0];
    if (lead) out.push({ key: summary.lawId ?? summary.title, actor: lead.label, side: 'cittadini', stance: 'contrario', text: lead.reason ? lead.reason.charAt(0).toUpperCase() + lead.reason.slice(1) : 'Si sente penalizzato dalla misura.' });
    const win = (summary.winners ?? [])[0];
    if (win) out.push({ key: summary.lawId ?? summary.title, actor: win.label, side: 'cittadini', stance: 'favorevole', text: win.reason ? win.reason.charAt(0).toUpperCase() + win.reason.slice(1) : 'Ne trae vantaggio.' });
    return out.slice(0, 4);
  };
  const surveys = (s.world?.observatory?.laws ?? []).flatMap(law => (law.surveys ?? []).filter(survey => survey.week >= week - 1).map(survey => ({ law: { key: law.key, lawId: law.lawId, title: law.title }, survey })));
  return { regimeForm: formOf(s), extraFacts: regimeFacts(s, date, week), week, date, year: Number(String(date).slice(0, 4)), parliament, govAxis: premier?.axis ?? 0, gov, surveys, lawsApplied: s.society?.lawsApplied ?? [], worldEvents: s.world?.events ?? [], projects: s.society?.projects ?? [], euCalls: s.society?.publicFinance?.eu?.calls ?? [], finance: s.society?.publicFinance ?? null, elections: recentElections(s, date), pollLine: playerPollLine(s), reactionsFor };
}
// Writes a fact into the career's political memory.
function rememberFact(s, entry) {
  if (!s.game) return s;
  const game = deepCopy(s.game);
  remember(game, { date: s.clock.currentDate, ...entry });
  return { ...s, game };
}
const parliamentGroupName = (parliament, groupId) => ['camera', 'senato'].flatMap(chamber => parliament?.chambers?.[chamber]?.groups ?? []).find(group => group.groupId === groupId)?.officialName ?? 'Un alleato';
// A new year without an approved budget: provisional management, frozen spending, nervous markets.
function checkBudgetDeadline(s) {
  const government = s.parliament?.government;
  if (!s.society || !government || government.primeMinister !== 'player') return s;
  const year = Number(s.clock.currentDate.slice(0, 4));
  const sessionOpened = s.game?.flags?.cooldowns?.['sessione-bilancio'];
  if (!sessionOpened || (government.budgetYear ?? 0) >= year || government.provisionalYear === year) return s;
  if (Number(s.clock.currentDate.slice(5, 7)) > 2) return s;
  let next = { ...s, society: provisionalBudget(s.society), parliament: { ...s.parliament, government: { ...government, provisionalYear: year, stability: Math.max(0, (government.stability ?? 50) - 10) } } };
  next = { ...next, world: next.world ? applyWorldSignals(next.world, [{ type: 'chronicle', kind: 'governo', icon: 'alert', title: 'Esercizio provvisorio', body: 'La legge di bilancio non è stata approvata entro il 31 dicembre: spesa congelata, spread in aumento, maggioranza sotto accusa.', tone: 'bad' }], s.clock.currentDate) : next.world };
  next = rememberFact(next, { kind: 'esercizio-provvisorio', text: `Esercizio provvisorio nel ${year}`, weight: 3, tone: 'bad' });
  return addTimeline(next, [{ kind: 'governo', title: `Esercizio provvisorio nel ${year}`, detail: 'La legge di bilancio non è arrivata in tempo', tone: 'bad' }]);
}
// The dossiers of the ministers and the balance of the programme: what a minister takes on, what is late (a decision for the Prime Minister), what ended (told, remembered).
function tickDossierWeek(s, date, report) {
  const government = s.parliament?.government;
  if (!government || government.status !== 'active' || !s.society || !report) return s;
  const margin = (() => { try { return majorityMargin(s.parliament); } catch { return null; } })();
  const out = tickDossiers(s.parliament, { date, week: report.week, society: s.society, margin });
  const balance = settleProgram(out.parliament, s.society, date);
  if (balance.parliament === s.parliament) return s;
  let next = { ...s, parliament: balance.parliament };
  const premier = isPrimeMinister(next.parliament);
  let game = next.game ? deepCopy(next.game) : next.game;
  const entries = [];
  for (const alarm of out.alarms) if (premier && game) game = addSituationEvent(game, alarm.kind === 'emergenza' ? 'dossier-emergenza' : 'dossier-riforma', { ministry: alarm.portfolio, dossier: alarm.title, progress: String(alarm.progress), goal: String(alarm.goal ?? ''), due: alarm.due, dossierId: alarm.id, dedupe: alarm.id }, false);
  for (const item of out.settled) {
    const ok = item.outcome === 'riuscito';
    entries.push({ kind: 'governo', title: `${ok ? 'Dossier riuscito' : 'Dossier fallito'}: ${item.dossier.title}`, detail: `Ministero ${item.dossier.portfolio}`, tone: ok ? 'good' : 'bad' });
    if (premier && game) remember(game, { date, kind: ok ? 'legge' : 'decisione', text: `${ok ? 'Il ministro' : 'Il ministro'} ${item.dossier.portfolio}: dossier «${item.dossier.title}» ${ok ? 'portato a termine' : 'non riuscito'}`, weight: ok ? 0.8 : 1, tone: ok ? 'good' : 'bad' });
  }
  if (balance.report && premier) entries.push({ kind: 'governo', title: 'Bilancio del programma di governo', detail: `${balance.report.done} priorità su ${balance.report.total} attuate`, tone: balance.report.share >= 0.66 ? 'good' : balance.report.share <= 0.2 ? 'bad' : 'neutral' });
  next = { ...next, game };
  return entries.length ? addTimeline(next, entries) : next;
}
// ---------- the form of State and the rest of the career ----------
// The regime engine moves the form and the role; everything else follows from here, once, whoever moved them (the week, a decision, an action, the Test Lab, an old save):
// the votes in the calendar, the seats and the party the new form does not know, the presidency, the role written in the career.
const ELECTORAL_WORDS = Object.freeze({ sospese: 'Le elezioni sono sospese', controllate: 'Le elezioni libere sono annullate: si vota solo nelle consultazioni del regime' });
// A classic career becomes one of an alternative scenario: the same person, the same history and resources; the form of State, the role and the rules are those of the new mode from today on.
function transformCareer(s, scenario, role, date) {
  const person = playerOf(s), name = `${person?.firstName ?? ''} ${person?.lastName ?? ''}`.trim() || person?.displayName || null, week = s.game.week.index;
  const career = { ...s.career, originMode: s.career.gameMode, modeFamily: 'alternativa', scenario, gameMode: 'sandbox', regimeRole: role, alternativeStart: { scenario, role, transformed: true, date } };
  let regime = createRegime({ scenario, date, week, rand: seededRandom(`${career.id ?? 'carriera'}|${date}|trasformazione|${scenario}`), role, player: { name, age: person?.birthDate ? ageOn(person.birthDate, date) : null, home: homePlace(s) } });
  const form = regime.form, why = scenario === 'crisi-di-regime' ? 'Si apre la crisi di regime' : 'La Repubblica diventa un Regno';
  regime = { ...regime, transitions: [{ date, from: 'repubblica', to: form, why }] };
  if (scenario !== 'crisi-di-regime') {
    regime = { ...regime, house: `Casa ${person?.lastName ?? name ?? ''}`.trim(), lastScene: { kind: 'incoronazione', date, title: `${name ?? 'Il nuovo Sovrano'} sale al trono` }, republicanism: 34 };
  }
  return syncRegime({ ...s, career, regime, rise: null }, date);
}
function syncRegime(input, date) {
  let s = input;
  if (!s.regime || !s.game) return s;
  const form = formOf(s), label = FORMS[s.regime.form]?.label ?? s.regime.form;
  if (s.regime.playerRole && s.career.regimeRole !== s.regime.playerRole) s = { ...s, career: { ...s.career, regimeRole: s.regime.playerRole } };
  const mode = electoralModeOf(form), now = s.game.flags?.electoralMode ?? 'libere';
  const notes = [];
  if (s.game.flags?.president && (!formHasPresident(form) || (form && s.regime.playerRole !== 'capo-stato' && s.regime.playerRole))) {
    s = endPresidency(s, { date, reason: `Il mandato è interrotto: ${label}`, seat: false });
    if (s.presidency?.incumbent?.kind === 'giocatore') s = { ...s, presidency: createPresidency({ date, seed: `${seedOf(s)}|${date}` }) };
  }
  if (!formAllows(form, 'parliament')) {
    if (s.career.parliamentContext) { s = endMandate(s, `Le Camere sono sciolte: ${label}`); notes.push({ kind: 'incarico', title: 'Il tuo seggio in Parlamento non esiste più', detail: `Forma di Stato: ${label}`, tone: 'bad' }); }
    for (const inst of localOf(s).institutions.filter(item => item.status === 'active')) if (localOf(s).institutions.some(item => item.id === inst.id && item.status === 'active')) s = closeInstitution(s, inst.kind, date, 'concluso', { id: inst.id });
  }
  if (!formAllows(form, 'parties') && s.game.party) { const left = leavePartyFor({ game: s.game, stats: statsOf(s), parliament: s.parliament }, gameEnv(s), `I partiti liberi non esistono più: ${label}`); s = applyGameResult(s, left.ctx, s.ui.toast, [{ type: 'party-left' }]); }
  if (mode !== now) {
    if (mode !== 'libere') {
      if (s.campaign?.status === 'active') { s = { ...s, campaign: null }; notes.push({ kind: 'campagna', title: 'La tua campagna si ferma', detail: 'Il voto è annullato dalla nuova forma di Stato', tone: 'bad' }); }
      s = { ...s, game: suspendElections(s.game, { mode, date, reason: label }), races: { ...(s.races ?? { version: 2, archive: [] }), items: [] }, national: s.national ? { ...s.national, campaign: null } : s.national, world: s.world ? { ...s.world, votesHeld: false } : s.world };
      notes.push({ kind: 'elezione', title: ELECTORAL_WORDS[mode], detail: `Forma di Stato: ${label}`, tone: 'neutral' });
    } else {
      s = { ...s, game: resumeElections(s.game, { date, place: homePlace(s), localCalendar: localCalendarFor(s) }), world: s.world ? { ...s.world, votesHeld: 'riprese' } : s.world };
      const first = upcomingElections(s.game).find(item => item.type === 'politiche');
      notes.push({ kind: 'elezione', title: 'Tornano le elezioni libere', detail: first ? `Si vota per le Camere il ${formatDate(first.electionDate)}` : `Forma di Stato: ${label}`, tone: 'good' });
    }
  }
  return notes.length ? addTimeline(s, notes) : s;
}
// ---------- the desk of the player as a minister (ministry-engine.js) ----------
const playerMinisterOf = s => ['active', 'crisis'].includes(s.parliament?.government?.status) ? activeMinisters(s.parliament.government).find(item => item.playerAppointed) ?? null : null;
const ministryOf = s => { const minister = playerMinisterOf(s); const current = s.game?.ministry; return minister ? (current?.portfolio === minister.portfolio ? current : newMinistry(minister.portfolio, s.clock.currentDate)) : null; };
// The other ministers as the Council sees them: bond with the Prime Minister, what their groups like and dislike.
const councilOf = s => activeMinisters(s.parliament.government).filter(item => !item.playerAppointed).map(item => { const group = parliamentInternals.getGroup(s.parliament, item.groupId); const profile = group ? groupProfile(group) : { likes: [], dislikes: [] }; return { id: item.id, portfolio: item.portfolio, bond: item.traits?.bond ?? 55, likes: profile.likes, dislikes: profile.dislikes }; });
const ministryIndicators = s => Object.fromEntries(Object.keys(AREA_BY_ID).map(id => [id, areaIndicatorOf(s.society, id)]).filter(([, value]) => Number.isFinite(value)));
function tickMinistryWeek(s, date, report) {
  const minister = playerMinisterOf(s);
  if (!minister || !s.game || !report) return s;
  let ministry = ministryOf(s);
  const out = tickMinistry(ministry, { week: report.week, date, indicators: ministryIndicators(s) });
  ministry = out.ministry;
  let next = { ...s, parliament: s.parliament };
  const session = holdSession(ministry, { week: report.week, date, ministers: councilOf(s) });
  ministry = session.ministry;
  const entries = out.events.map(event => ({ kind: 'governo', title: event.text, detail: `Ministero ${minister.portfolio}`, tone: event.tone === 'bad' ? 'bad' : 'good' }));
  const game = deepCopy(next.game);
  for (const item of session.decided) {
    entries.push({ kind: 'governo', title: `Consiglio dei ministri: «${item.proposal.title}» ${item.outcome}`, detail: `${item.yes} a favore, ${item.no} contro`, tone: item.outcome === 'approvata' ? 'good' : 'bad' });
    remember(game, { date, kind: `proposta-${item.outcome}`, text: `Consiglio dei ministri: la tua proposta «${item.proposal.title}» è ${item.outcome}.`, weight: 0.7 });
    if (item.outcome === 'approvata') {
      const design = { area: item.proposal.area, instrument: item.proposal.instrument, intensity: item.proposal.intensity, financing: item.proposal.financing, target: 'nazionale', segment: 'tutti', compromise: 0 };
      try {
        const bill = proposeLaw(next.parliament, { title: item.proposal.title, category: AREA_BY_ID[item.proposal.area].label, summary: `Disegno di legge del governo proposto dal ministro ${minister.portfolio} (${AREA_BY_ID[item.proposal.area].label.toLowerCase()}), finanziato con ${MINISTRY_FINANCING[item.proposal.financing]}.`, currentDate: date, policy: design, origin: 'governo' });
        next = { ...next, parliament: bill.parliament };
        ministry = { ...ministry, proposals: ministry.proposals.map(entry => entry.id === item.proposal.id ? { ...entry, lawId: bill.law.id } : entry) };
      } catch { /* the bill cannot be presented now (no seat): the approval stands and the text waits for the Government */ }
    }
  }
  next = { ...next, game: { ...game, ministry } };
  next = applyStatDeltas(next, { reputation: session.decided.reduce((sum, item) => sum + (item.outcome === 'approvata' ? 1.2 : item.outcome === 'respinta' ? -0.4 : 0), 0) });
  return entries.length ? addTimeline(next, entries) : next;
}
// The network built for a candidacy without a party (volunteers, supporters) does not vanish with it: half of it stays for the next one (all of it, `kept` 1, when the campaign it was built for starts).
function keepCandidacyBase(game, kept = 0.5) {
  const prep = game.candidacyPrep, base = game.candidacyBase ?? {};
  if (prep) game.candidacyBase = { volunteers: Math.floor(Math.max(prep.volunteers * kept, base.volunteers ?? 0)), supporters: Math.floor(Math.max(prep.supporters * kept, base.supporters ?? 0)) };
  game.candidacyPrep = null;
  return game;
}
// A preparation whose vote is over (or whose candidacies closed) is over too: said once, in the chronicle.
function tickCandidacy(s, date) {
  const prep = s.game?.candidacyPrep;
  if (!prep) return s;
  const vote = (s.game.elections ?? []).find(item => item.id === prep.electionId);
  if (s.game.party || (prep.electionId && (!vote || ['held', 'missed'].includes(vote.status) || vote.windowClosesAt < date))) {
    const game = keepCandidacyBase({ ...s.game });
    const why = s.game.party ? 'Ora ti candidi con la lista del partito.' : 'Le candidature sono chiuse: metà della rete costruita resta con te.';
    return addTimeline({ ...s, game }, [{ date, title: 'Preparazione della candidatura conclusa', detail: why, kind: 'candidatura', tone: 'neutral' }]);
  }
  return s;
}
function settleWeeks(s) {
  let next = s;
  let report = null;
  for (let guard = 0; next.game && next.game.status !== 'ended' && elapsedDays(next.game.week.startedAt, next.clock.currentDate) >= 7 && guard < 260; guard++) {
    const weekEnd = advanceDays(next.game.week.startedAt, 7);
    // Parliament reads the career's difficulty: discipline of the majority and patience of the allies.
    const difficulty = difficultyId(next.career.difficulty);
    next = tickMembers(next, weekEnd);
    const result = advanceWeek({ game: next.game, stats: statsOf(next), parliament: next.parliament ? { ...next.parliament, difficulty } : next.parliament }, { ...gameEnv(next), currentDate: weekEnd }, advanceGovernmentWeek);
    next = applyGameResult(next, result.ctx, next.ui.toast, result.specials);
    if (result.report) next = tickLegislature(next, weekEnd);
    if (result.report) next = tickAccordWeek(next, weekEnd);
    if (result.report) next = tickDossierWeek(next, weekEnd, result.report);
    if (result.report) next = tickMinistryWeek(next, weekEnd, result.report);
    if (result.report) next = tickLocal(next, weekEnd);
    if (result.report) next = tickRosters(next);
    if (result.report) next = tickSociety(next, weekEnd, result.report);
    next = tickCandidacy(syncRegime(next, weekEnd), weekEnd);
    if (next.world && result.report) next = tickWorld(next, weekEnd, result.report);
    if (next.world && result.report) next = tickSurveyEffects(next, weekEnd);
    if (result.report) next = tickRaces(next, weekEnd);
    if (result.report) next = tickNational(next, weekEnd);
    if (result.report) next = tickPresidency(next, weekEnd);
    if (result.report) next = tickNews(next, weekEnd, result.report.week);
    weekClosed = true;
    if (result.report) next = raiseSituations(checkBudgetDeadline(next), result.report);
    report = result.report ?? report;
  }
  if (report) next = { ...next, ui: { ...next.ui, toast: next.game.status === 'ended' ? 'La carriera si è conclusa' : `Settimana ${report.week} chiusa: ${next.game.inbox.length} decisioni in agenda` } };
  return next;
}
// A general or European campaign follows the political world while it lasts (see followWorld in campaign-engine.js).
function withWorldFollowed(s) {
  if (s.campaign?.status !== 'active' || !NATIONAL_TYPES.includes(s.campaign.electionType) || !s.world?.parties?.length) return s;
  return { ...s, campaign: followWorld(s.campaign, voteForces(s.world).forces) };
}
// ---------- the election night ----------
// Live only when the interface asks for it (store.setElectionNightLive, called by the app) and the player did not turn it off: every other caller (the engines' tests, a script) gets the
// campaign closed at once, as it always was.
let nightLive = false;
const nightEnabled = () => nightLive && !fullDelegation && !globalThis.__noElectionNight && loadSettings().electionNight !== 'off';
// Opens the night for the vote that has just ended (the final result) or for the first round of a runoff; true if it was opened. The night is told once: its key is kept in the state.
function openNightFor(justFinished) {
  if (!nightEnabled() || state.night || !state.campaign) return false;
  const campaign = state.campaign;
  const stage = justFinished ? 'finale' : (campaign.status === 'active' && campaign.stage === 'ballottaggio' && campaign.firstRoundResult ? 'primo-turno' : null);
  if (!stage || (state.nightsHeld ?? []).includes(`${campaign.id}:${stage}`)) return false;
  if (stage === 'finale' && state.career.lastCampaignId === campaign.id) return false;
  const night = createNight(campaign, stage);
  if (!night) return false;
  state = { ...state, night, nightsHeld: [...(state.nightsHeld ?? []), night.key], ui: { ...state.ui, activePage: 'elezioni' } };
  // The player's own vote, before the night: a short scene at the polling station (skippable, it decides nothing: the result is the one of election-engine.js).
  const player = playerOf(state);
  if (player && (state.votesHeld ?? []).indexOf(night.key) < 0) {
    state = { ...state, votesHeld: [...(state.votesHeld ?? []), night.key], scene: createVoteScene({ id: `voto-${night.key}`, seed: `${state.career.id ?? 'carriera'}|${night.key}`, player: { name: player.displayName ?? 'Tu' }, playerAvatar: avatarOf(player), electionLabel: campaign.electionLabel ?? 'Elezioni', place: { municipality: player.municipality ?? null, region: player.region ?? null }, date: state.clock.currentDate }) };
  }
  return true;
}
// What a step of a negotiation (talks-engine.js) moves in the engines that own it: the relation with a party, a group or a politician, the vote of the groups on a bill, a politician who changes party.
function applyTalk(base, out, { kind, withId, partyId }) {
  const week = base.game.week.index, date = base.clock.currentDate, fx = out.effects ?? {}, clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let next = { ...base, game: out.game };
  const partyMove = (id, delta) => { if (next.world && id && delta) next = { ...next, world: { ...next.world, parties: next.world.parties.map(item => item.id === id && !item.isPlayer ? { ...item, playerRelation: Math.round(clamp((item.playerRelation ?? 0) + delta, -100, 100) * 10) / 10 } : item) } }; };
  const groupMove = (id, delta) => { if (next.parliament && id && delta) next = { ...next, parliament: { ...next.parliament, relations: { ...next.parliament.relations, [id]: { ...(next.parliament.relations?.[id] ?? { source: DATA_SOURCES.SIMULATION }), value: clamp((next.parliament.relations?.[id]?.value ?? 50) + delta, 0, 100) } } } }; };
  if (out.relation) {
    if (kind === 'partito') partyMove(withId, out.relation * 1.6);
    else if (kind === 'gruppo') groupMove(withId, out.relation);
    else if (next.people) next = { ...next, people: { ...next.people, figures: (next.people.figures ?? []).map(item => item.id === withId ? { ...item, bond: clamp(item.bond + out.relation, 0, 100), grievance: clamp(item.grievance + (out.relation < 0 ? -out.relation : -2), 0, 100), memory: [{ week, date, text: out.toast, tone: out.relation < 0 ? 'bad' : 'good' }, ...(item.memory ?? [])].slice(0, 8) } : item) } };
  }
  if (fx.party) partyMove(fx.party.id, fx.party.delta);
  if (fx.group) groupMove(fx.group.id, fx.group.delta);
  if (fx.law && next.parliament) {
    const ids = fx.law.groupId ? [fx.law.groupId] : late.talks().allGroups(next).filter(item => item.partyId === fx.law.partyId).map(item => item.groupId);
    next = { ...next, parliament: { ...next.parliament, laws: next.parliament.laws.map(law => law.id === fx.law.id ? { ...law, negotiatedGroupIds: [...new Set([...(law.negotiatedGroupIds ?? []), ...ids])], demands: { ...(law.demands ?? {}), ...Object.fromEntries(ids.map(id => [id, { ...(law.demands?.[id] ?? { label: 'accordo politico', patch: {} }), accepted: true, date, source: DATA_SOURCES.SIMULATION }])) } } : law) } };
  }
  if (fx.join && next.people && next.world?.playerPartyId) {
    const figure = next.people.figures.find(item => item.id === fx.join.figureId);
    next = { ...next, people: { ...next.people, figures: next.people.figures.map(item => item.id === fx.join.figureId ? { ...item, partyId: next.world.playerPartyId, role: 'aspirante', loyalty: 66, since: week } : item) }, world: addWorldEffects(next.world, [{ partyId: next.world.playerPartyId, delta: Math.round((figure?.popularity ?? 40) / 25) / 10, remaining: 4, cause: 'adesione' }, { partyId: fx.join.from, delta: -Math.round((figure?.popularity ?? 40) / 25) / 10, remaining: 4, cause: 'adesione' }], date) };
    partyMove(fx.join.from, -26);
  }
  if (out.visibility) { partyMove(partyId, 3); }
  if (out.grudge && next.world?.playerPartyId) next = { ...next, world: { ...next.world, grudges: { ...(next.world.grudges ?? {}), [[out.grudge, next.world.playerPartyId].sort().join('|')]: 30 } } };
  const stats = { ...(fx.stats ?? {}) }; for (const [key, delta] of Object.entries(out.stats ?? {})) stats[key] = (stats[key] ?? 0) + delta; if (out.visibility) stats.notoriety = (stats.notoriety ?? 0) + 0.6;
  if (Object.keys(stats).length) { const now = statsOf(next); next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...now, ...Object.fromEntries(Object.entries(stats).map(([key, delta]) => [key, Math.round(clamp((now[key] ?? 0) + delta, 0, 100) * 100) / 100])) }) } }; }
  if (next.parliament && next.game?.resources) next = { ...next, parliament: withCapital(next.parliament, next.game) };
  return next;
}
function talkStep(run) {
  const out = run(late.talks()), target = out.pact ?? out.talk;
  const next = applyTalk(state, out, { kind: target.kind, withId: target.withId, partyId: target.partyId });
  if (out.pact || out.ended) remember(next.game, { date: next.clock.currentDate, kind: 'trattativa', text: out.toast, weight: 0.7 });
  state = { ...next, ui: { ...next.ui, toast: out.toast } };
  persist(); emit();
  return out;
}
// A step on the social networks (social-engine.js): the small effects it has on the figures, the relation with who was answered, the volunteers a group offers.
function socialStep(run) {
  const out = run(late.social()), relation = out.relation, volunteers = out.volunteers ?? 0;
  let next = applyTalk(state, { game: out.game, stats: out.stats, relation: 0, effects: relation?.partyId ? { party: { id: relation.partyId, delta: relation.delta } } : {} }, {});
  if (relation?.figureId && next.people) next = { ...next, people: { ...next.people, figures: (next.people.figures ?? []).map(item => item.id === relation.figureId ? { ...item, bond: Math.max(0, Math.min(100, item.bond + relation.delta)) } : item) } };
  if (volunteers) next = next.campaign?.status === 'active' ? { ...next, campaign: { ...next.campaign, resources: { ...next.campaign.resources, volunteers: next.campaign.resources.volunteers + volunteers } } } : { ...next, game: { ...next.game, party: { ...next.game.party, support: Math.min(100, (next.game.party.support ?? 50) + Math.min(1, volunteers / 8)) } } };
  state = { ...next, ui: { ...next.ui, toast: out.toast } };
  persist(); emit();
  return out;
}
function campaignRoomStep(run, toast) {
  if (state.campaign?.status !== 'active') throw new Error('Nessuna campagna in corso.');
  const campaign = run(state.campaign);
  state = { ...state, campaign, ui: { ...state.ui, toast } };
  persist(); emit();
  return campaign.plan;
}
function stepTime(days) {
  let campaign = state.campaign;
  const wasActive = campaign?.status === 'active';
  let currentDate = advanceDays(state.clock.currentDate, days);
  if (wasActive) {
    campaign = late.plan().runDays(campaign, days, advanceCampaign);
    currentDate = campaign.currentDate;
  }
  const weekBefore = state.game?.week.index;
  state = { ...state, campaign, clock: { ...state.clock, currentDate } };
  if (wasActive && campaign.status === 'excluded') { state = closeExcludedCampaign(state, campaign); campaign = state.campaign; }
  const justFinished = wasActive && campaign?.status === 'finished';
  // The election night (night-engine.js): the end of a vote opens it instead of closing the campaign at once; the career is touched when the night is concluded.
  const nightOpened = openNightFor(justFinished);
  if (justFinished && !nightOpened && state.career.lastCampaignId !== campaign.id) state = closeCampaign(state, campaign);
  if (!(nightOpened && state.night?.stage === 'finale')) { state = settleWeeks(state); state = withWorldFollowed(state); }
  const week = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' }).format(new Date(`${state.clock.currentDate}T12:00:00`));
  if (nightOpened) state = { ...state, ui: { ...state.ui, toast: 'Notte elettorale: lo scrutinio sta per iniziare' } };
  else if (justFinished) state = { ...state, ui: { ...state.ui, toast: 'Voto concluso: risultati disponibili' } };
  else if (state.game?.week.index === weekBefore) state = { ...state, ui: { ...state.ui, toast: `Tempo avanzato al ${week}` } };
  const inParliament = Boolean(state.parliament?.player) && campaign?.status !== 'active' && campaign?.status !== 'finished';
  state = { ...state, dataset: { ...state.dataset, events: [...state.dataset.events, { id: makeId('evento'), title: campaign?.status === 'active' ? 'Giornata di campagna' : campaign?.status === 'finished' ? 'Campagna conclusa' : inParliament ? 'Settimana di lavori parlamentari' : 'Agenda aggiornata', date: state.clock.currentDate, category: campaign?.status === 'active' ? 'campagna' : inParliament ? 'parlamento' : 'agenda', status: 'da pianificare', source: DATA_SOURCES.SIMULATION }].slice(-EVENTS_LIMIT) } };
}
// What only the player can settle before time goes on: a campaign under way, or an urgent matter or a situation that the week about to close would settle with its default
// (the ones put on hold wait for their day, as in advanceWeek). days: how far the next step goes.
function awaitedFromPlayer(s, days) {
  if (s.campaign?.status === 'active') return { kind: 'campagna', title: 'La campagna in corso' };
  const game = s.game;
  if (!game || elapsedDays(game.week.startedAt, advanceDays(s.clock.currentDate, days)) < 7) return null;
  const closesAt = advanceDays(game.week.startedAt, 7);
  const item = game.inbox.find(entry => ['urgente', 'situazione'].includes(entry.kind) && !((entry.holdUntilWeek ?? 0) > game.week.index || (entry.holdUntilDate && entry.holdUntilDate > closesAt)));
  return item ? { kind: item.kind, title: item.title } : null;
}
const isIsoDate = value => { try { return /^\d{4}-\d{2}-\d{2}$/.test(String(value)) && advanceDays(value, 0) === value; } catch { return false; } };
function commitGame(result, toast) {
  state = applyGameResult(state, result.ctx, toast, result.specials ?? []);
  persist(); emit();
  return result;
}
// What the player does is seen: channels pick it up, territories notice, the party's polls move.
// Headlines come from the newsroom (news-engine): varied structures, never the same template twice in a row.
function publicEcho(s, activityId, tone, extra = {}) {
  if (!s.society) return s;
  const player = playerOf(s);
  const name = player?.displayName ?? 'Il politico';
  const outletId = extra.outlet ?? ACTIVITY_MEDIA[activityId];
  const week = s.game?.week.index ?? 1;
  let society = s.society;
  if (outletId) {
    const value = tone === 'bad' ? -1 : extra.tone ?? 1;
    const topic = (s.society.issues ?? [])[0]?.topic?.toLowerCase() ?? 'lavoro';
    const composed = composeHeadline(society.media.recentHeadlines ?? [], late.news().NEWS_TEMPLATES[activityId] ? activityId : 'social', { name, week, region: player?.region ?? 'il territorio', municipality: player?.municipality ?? 'il comune', party: s.game?.party?.label ?? name, topic }, value < 0 ? 'bad' : 'good');
    society = mediaEvent(society, { outletId, tone: value, intensity: extra.intensity ?? 1, headline: composed.text, date: s.clock.currentDate, week });
    society = { ...society, media: { ...society.media, recentHeadlines: composed.recent } };
    // The activities that are told in full: an interview, a press conference, a talk show.
    if (['intervista', 'conferenza', 'talk', 'prima-serata', 'interrogazione'].includes(activityId)) {
      const priorities = s.parliament?.government?.program?.priorities ?? [];
      society = activityArticle(society, { activity: activityId, name, topic, region: extra.region ?? player?.region ?? null, tone: tone === 'bad' ? 'bad' : tone === 'good' ? 'good' : 'neutral', party: s.game?.party?.name ?? null, week, date: s.clock.currentDate, outletId, priority: priorities.some(id => AREA_BY_ID[id]?.label?.toLowerCase() === topic) }, newsContext(s, s.clock.currentDate, week));
    }
  }
  if (extra.region && society.regions[extra.region]) society = regionAttention(society, extra.region, tone === 'bad' ? -0.4 : extra.regionDelta ?? 0.6);
  return { ...s, society };
}

// What a force weighs when the player asks for an intesa: memories of past agreements and ruptures with it,
// programme overlap (areas of the player's party against the force's collocazione), difficulty.
// The window of the alliances between forces, from the calendar of the votes: once the lists of a general or European election are filed (the candidacy window
// is closed) and until the vote, intese and coalitions do not change (the filed ones are the ones that run).
function allianceWindow(s) {
  const today = s.clock.currentDate;
  const filed = (s.game?.elections ?? []).find(item => NATIONAL_TYPES.includes(item.type) && item.status !== 'held' && item.windowClosesAt && today > item.windowClosesAt && today <= item.electionDate);
  return filed ? { open: false, type: filed.type, until: filed.electionDate, reason: `Le liste per le ${filed.type === 'europee' ? 'europee' : 'politiche'} sono depositate: fino al voto del ${formatDate(filed.electionDate)} intese e coalizioni non cambiano.` } : { open: true };
}
// How much of the player's programme another force also has on its agenda: none in common is a small minus, all of the shorter list a plus.
function programOverlapWith(s, forceId) {
  const own = s.game?.party?.program?.areas ?? [];
  const theirs = s.world ? forceProfiles(s.world)[forceId]?.agenda ?? [] : [];
  return own.length && theirs.length ? own.filter(id => theirs.includes(id)).length / Math.min(own.length, theirs.length) : null;
}
function allianceContext(s, forceId) {
  const game = s.game;
  const good = memoryAbout(game, forceId, 'good');
  const bad = memoryWeight(game, item => item.kind === 'alleanza-rotta' && (item.partyId === forceId || item.subject === forceId)) + memoryAbout(game, forceId, 'bad');
  return { partySupport: game.party?.support ?? 50, influence: playerStat(s, 'influence'), memory: { good, bad }, difficulty: difficultyOf(game.difficulty).allianceChance, programOverlap: programOverlapWith(s, forceId) };
}

// ---------- the national cycle ----------
// General and European elections on the real map of 2022 (legislature-engine): coalitions and national campaign, the
// vote, the new Chambers and their groups, the formation of the Government. The map is loaded by main.js; without it
// the vote uses the simplified count of the engine.
let electoralGeography = null;
let projectionCache = { key: null, value: null };
const NATIONAL_TYPES = ['politiche', 'europee'];
const EU_AREA_LABELS = { 'nord-occidentale': 'Italia nord-occidentale', 'nord-orientale': 'Italia nord-orientale', centrale: 'Italia centrale', meridionale: 'Italia meridionale', insulare: 'Italia insulare' };
const SEAT_RULE_2022 = 'Seggi assegnati sulla mappa reale delle politiche 2022 (Eligendo): 147 collegi uninominali alla Camera e 74 al Senato, proporzionale con soglia del 3% per le liste e del 10% per le coalizioni, eletti all’estero per ripartizione. Il voto, le coalizioni e i seggi sono simulati.';
const SEAT_RULE_EU = 'Europee: 76 seggi, soglia nazionale del 4% (dato reale verificato), riparto nazionale e circoscrizioni in proporzione agli elettori; nelle circoscrizioni contano le preferenze. Voto e seggi simulati.';
const nationalOf = s => normalizeNationalState(s.national, { currentDate: s.clock.currentDate, legislature: s.national ? null : s.game?.legislature ?? null });
const pct1 = value => `${String(Math.round((value ?? 0) * 10) / 10).replace('.', ',')}%`;
const nationalLabel = (s, vote = null) => id => s.world?.parties?.find(item => item.id === id)?.label ?? vote?.coalitions?.find(item => item.id === id)?.label ?? vote?.camera?.parties?.find(row => row.id === id)?.label ?? vote?.national?.find(row => row.id === id)?.label ?? id;
// ---------- the local and European institutions (local-engine) ----------
// The consiglio comunale, the consiglio regionale, the European Parliament where the player sits: built from the result
// of the vote (or, for a local career at its start, a council simulated from the local polls), then alive every week.
const INSTITUTION_OF = Object.freeze({ comunale: 'comune', provinciale: 'provincia', regionale: 'regione', europee: 'europa' });
const ELECTION_OF = Object.freeze({ comune: 'comunale', provincia: 'provinciale', regione: 'regionale', europa: 'europee' });
const EP_MAJORITY = new Set(['epp', 'sd', 'renew']);
const DEFAULT_CANDIDACY_ROLE = Object.freeze({ comunale: 'sindaco', provinciale: 'consigliere', regionale: 'presidente', politiche: 'deputato', europee: 'eurodeputato' });
const localOf = s => s.local ?? { institutions: [] };
const nextVoteOf = (s, type) => (s.game?.elections ?? []).filter(item => item.type === type && item.status === 'upcoming').map(item => item.electionDate).sort()[0] ?? null;
// One institution is told from another by kind AND place: the council of a comune is not replaced by the council of another comune just because both are councils of a comune. A new term in the
// same place ends the previous one there (the seat of the vote that was held); the mandates held in other territories stay, and are closed only by the rules of the game (lapseConflicts).
const activeOfKind = (s, kind) => localOf(s).institutions.filter(item => item.kind === kind && item.status === 'active');
const institutionPlaceKey = item => { const place = territoryOf(item); return `${item.kind}:${place.code ?? place.name}`; };
function withInstitution(s, inst) {
  const list = localOf(s).institutions;
  const same = item => item.status === 'active' && sameTerritory(item, inst);
  const replaced = list.find(same) ?? null;
  // The territory keeps what it has (the services, the budget, the works, the effects): see carryOverTerm. A return after a pause takes it from the last term of the place that is closed.
  const lastClosed = replaced ? null : [...list].reverse().find(item => item.status !== 'active' && !item.carriedTo && sameTerritory(item, inst)) ?? null;
  // The years between the two terms are played once, here, with another administration in office (yearsAway): the place is found as it has become, not as it was left.
  const away = lastClosed ? yearsAway(lastClosed, inst.since) : null;
  const handed = carryOverTerm(replaced ?? away?.meanwhile ?? lastClosed, inst);
  if (away?.meanwhile) handed.prev = { ...away.prev, carriedTo: inst.id };
  inst = handed.next;
  const others = list.filter(item => item.id !== inst.id).map(item => same(item) ? compactClosedInstitution({ ...handed.prev, status: 'concluso', until: inst.since, roster: null }) : item.id === lastClosed?.id ? compactClosedInstitution(handed.prev) : item);
  // The record of the past keeps the last three terms of each place (not three in all: a term elsewhere does not push another's out).
  const seen = new Map();
  const closed = others.filter(item => item.status !== 'active').reverse().filter(item => { const key = institutionPlaceKey(item), n = (seen.get(key) ?? 0) + 1; seen.set(key, n); return n <= 3; }).reverse();
  return seatInstitution({ ...s, local: { institutions: [...others.filter(item => item.status === 'active'), ...closed, inst] } }, inst.id, replaced);
}
// Ends the active institution(s) of a kind: only the one of `target` (an institution with an id, or a place {place, name, region}) when it is given.
function closeInstitution(s, kind, date, status = 'concluso', target = null) {
  const match = item => item.kind === kind && item.status === 'active' && (!target || (target.id ? item.id === target.id : sameTerritory(item, { kind, ...target })));
  if (!localOf(s).institutions.some(match)) return s;
  let closed = pruneSeatPersons({ ...s, local: { institutions: localOf(s).institutions.map(item => match(item) ? compactClosedInstitution({ ...item, status, until: date, roster: null }) : item) } });
  if (kind !== 'comune') return closed;
  // A provincial seat is held by a mayor or a municipal councillor of the province: without a seat in a comune of that province it lapses (a seat in another comune of the province keeps it).
  const sameProvince = (comune, province) => { const own = comune.place ?? {}, other = province.place ?? {}; if (own.provinceCode && other.provinceCode) return own.provinceCode === other.provinceCode; const name = territoryOf({ kind: 'provincia', place: { provinceName: own.provinceName }, name: '' }).name; return name ? name === territoryOf(province).name : true; };
  for (const province of activeOfKind(closed, 'provincia')) if (!activeOfKind(closed, 'comune').some(comune => sameProvince(comune, province))) closed = closeInstitution(closed, 'provincia', date, status, { id: province.id });
  return closed;
}
// ---------- the seats with people (seat-roster) ----------
// Every seat of an assembly the game simulates (the Chambers born from a vote, the player's councils, the European Parliament) has a person: the player where he sits, a
// person the game already knows, or a person of the simulation kept in dataset.politicians (origin 'seggio'). The roster follows the groups, so a seat never stays empty and a
// person never sits twice; a person whose seat ended and whom nothing else refers to leaves the registry. Real Chambers and their parliamentarians are never touched.
const liveRosters = s => [...['camera', 'senato'].map(chamber => s.parliament?.chambers?.[chamber]?.roster), ...localOf(s).institutions.filter(item => item.status === 'active').map(item => item.roster)].filter(Boolean);
function withSeatPersons(dataset, out) {
  let politicians = dataset.politicians;
  if (out.updated.length) { const patches = new Map(out.updated.map(item => [item.id, item.patch])); politicians = politicians.map(item => patches.has(item.id) ? { ...item, ...patches.get(item.id) } : item); }
  if (out.created.length) { const known = new Set(politicians.map(item => item.id)); politicians = [...politicians, ...out.created.filter(item => !known.has(item.id))]; }
  return politicians === dataset.politicians ? dataset : { ...dataset, politicians };
}
function pruneSeatPersons(s) {
  if (!s.dataset?.politicians?.some(isSeatPerson)) return s;
  const keep = new Set([s.career?.playerId, ...liveRosters(s).flatMap(rosterPeople), ...racesOf(s).map(race => race.candidacy?.personId), ...(s.races?.archive ?? []).map(race => race.candidacy?.personId), ...(s.dataset.offices ?? []).map(office => office.politicianId)]);
  // The members who resigned or lost the seat keep their identity and history (the latest ones): they may be named again, never seated twice.
  for (const gone of s.dataset.politicians.filter(item => isSeatPerson(item) && item.member && !inOffice(item.member) && !keep.has(item.id)).sort((a, b) => String(b.member.until ?? '').localeCompare(String(a.member.until ?? ''))).slice(0, EX_MEMBERS_KEPT)) keep.add(gone.id);
  const politicians = s.dataset.politicians.filter(item => !isSeatPerson(item) || keep.has(item.id));
  return politicians.length === s.dataset.politicians.length ? s : { ...s, dataset: { ...s.dataset, politicians } };
}
// The persons that can take a seat of their party: the ones sent back by the assembly that closes, then the persons of the simulation the party already has.
function rosterPool(s, closing = []) {
  const known = s.dataset.politicians.filter(item => item.source === DATA_SOURCES.SIMULATION && item.partyId && !isSeatPerson(item) && item.id !== s.career.playerId && !/^persona-quadro-/.test(item.id)).map(item => ({ id: item.id, partyId: item.partyId }));
  const back = closing.flatMap(roster => rosterSeats(roster).filter(seat => seat.origin !== 'player' && seat.partyId).map(seat => ({ id: seat.personId, partyId: seat.partyId, previous: { assembly: roster.label, since: roster.date } })));
  return [...back, ...known];
}
const rosterContext = (s, assembly) => ({ busy: new Set(liveRosters(s).filter(roster => roster.assembly !== assembly).flatMap(rosterPeople)), people: new Map(s.dataset.politicians.map(item => [item.id, item])) });
// (the members who sit in a group under another party or list than its own are part of its spec: a new sync keeps them where they are)
const chamberGroupSpec = (group, roster) => { const spec = { id: group.groupId, label: group.officialName, partyId: group.partyId ?? null, seats: group.simulatedSeats ?? 0, parts: (group.components ?? []).filter(item => item.listId).map(item => ({ partyId: null, listId: item.listId, label: item.label, seats: item.seats })) }; return { ...spec, parts: partsWithGuests(roster, spec) }; };
// The Chambers born from a vote of the game: their seats follow the groups (a new legislature, a split, the player's entering or leaving).
function withChamberRosters(before, after) {
  const legislature = after.parliament?.legislature;
  if (!after.parliament?.chambers || legislature?.reference !== DATA_SOURCES.SIMULATION || !after.career?.playerId) return after;
  let next = after;
  for (const chamber of ['camera', 'senato']) {
    const current = next.parliament.chambers[chamber];
    const groups = (current?.groups ?? []).map(group => chamberGroupSpec(group, current.roster));
    if (!groups.length) continue;
    const assembly = current.id ?? `legislatura-${legislature.number ?? 0}-${chamber}`;
    const mine = next.parliament.player?.chamber === chamber && next.parliament.player.groupId ? { personId: next.parliament.player.politicianId ?? next.career.playerId, groupId: next.parliament.player.groupId, partyId: next.career.partyId ?? null } : null;
    if (rosterInSync(current.roster, groups, mine)) continue;
    const closing = before?.parliament?.chambers?.[chamber]?.roster;
    const out = syncRoster({
      assembly, kind: chamber, label: `${current.label} · ${legislature.label}`, groups, previous: current.roster ?? null, player: mine, pool: rosterPool(next, !current.roster && closing && closing.assembly !== assembly ? [closing] : []), numberFrom: !current.roster && closing && closing.assembly !== assembly ? closing.counter ?? 0 : 0, ...rosterContext(next, assembly),
      splitFrom: Object.fromEntries((current.groups ?? []).filter(group => group.splitFrom).map(group => [group.groupId, group.splitFrom])), date: legislature.since ?? next.clock.currentDate, resultId: legislature.resultId ?? null
    });
    next = { ...next, parliament: { ...next.parliament, chambers: { ...next.parliament.chambers, [chamber]: { ...current, roster: out.roster } } }, dataset: withSeatPersons(next.dataset, out) };
  }
  return next === after ? after : stampMembers(pruneSeatPersons(next));
}
// The Italian delegation of a European group: the seats the parties of the game won at the last European vote, by the group their collocazione gives them.
function europeanParts(s, inst, groupId) {
  const vote = s.national?.lastEuropee;
  if (!vote?.national?.length || (vote.date ?? '') > inst.since) return [];
  return vote.national.filter(row => row.seats > 0 && epGroupFor(s.world?.parties?.find(item => item.id === row.id)?.axis ?? 0) === groupId).map(row => ({ partyId: row.id, label: row.label, seats: row.seats }));
}
// A council (or the European Parliament) seated with people: at its creation, or later for a saved game that had none.
function seatInstitution(s, instId, replaced = null) {
  const inst = localOf(s).institutions.find(item => item.id === instId);
  if (!inst || inst.status !== 'active' || !s.career?.playerId) return s;
  const groups = inst.groups.map(group => ({ id: group.id, label: group.label, partyId: group.partyId ?? null, seats: group.seats, ...(inst.kind === 'europa' ? { parts: europeanParts(s, inst, group.id) } : {}) }));
  const mine = inst.playerGroupId && groups.some(group => group.id === inst.playerGroupId) ? { personId: s.career.playerId, groupId: inst.playerGroupId, partyId: s.career.partyId ?? null } : null;
  const executive = inst.executive;
  const leader = executive?.groupId ? { groupId: executive.groupId, player: executive.leader === 'player', label: executive.leader === 'player' ? null : executive.label } : null;
  const closing = replaced?.roster && replaced.name === inst.name ? [replaced.roster] : [];
  const out = syncRoster({
    assembly: inst.id, kind: inst.kind, label: inst.name, groups, previous: inst.roster ?? null, player: mine, pool: rosterPool(s, closing), numberFrom: replaced?.roster?.counter ?? 0, ...rosterContext(s, inst.id), date: inst.since, resultId: inst.electionId ?? null,
    place: { name: inst.name, region: inst.region ?? null, municipality: inst.kind === 'comune' ? String(inst.name).replace(/^Comune di\s+/, '') : null }, leader
  });
  const dataset = withSeatPersons(s.dataset, out);
  // The simulated head of the executive is the person on the leading seat: the executive carries his name.
  const head = executive && executive.leader !== 'player' && out.roster.leader ? dataset.politicians.find(item => item.id === out.roster.leader)?.displayName : null;
  const next = { ...s, dataset, local: { institutions: localOf(s).institutions.map(item => item.id === instId ? { ...item, roster: out.roster, ...(executive ? { leaderPersonId: executive.leader === 'player' ? null : out.roster.leader ?? null } : {}), ...(head && head !== executive.label ? { executive: { ...executive, label: head } } : {}) } : item) } };
  return pruneSeatPersons(next);
}
// The end of a term is the next vote of its place: when the calendar moves (the real calendar read after the career began, a vote put off) the end moves with it. Only while no vote has been held there since the term began.
function alignTerms(s) {
  const institutions = localOf(s).institutions; let changed = false;
  const list = institutions.map(inst => {
    const type = ELECTION_OF[inst.kind]; if (inst.status !== 'active' || !type || inst.kind === 'europa' || !inst.until) return inst;
    if (!sameTerritory(inst, institutionTarget(inst.kind, homePlace(s)))) return inst;
    if ((s.game?.elections ?? []).some(item => item.type === type && ((item.status === 'held' && item.electionDate > inst.since) || (item.lastVote ?? '') > inst.since))) return inst;
    const vote = (s.game?.elections ?? []).filter(item => item.type === type && item.status !== 'held').map(item => item.electionDate).sort()[0];
    if (!vote || vote === inst.until) return inst;
    changed = true; return { ...inst, until: vote };
  });
  return changed ? { ...s, local: { ...localOf(s), institutions: list } } : s;
}
// A term cannot outlive its vote: a council still open two months after its end, with no vote to come for it soon, is closed (saves of before the rule of `election-missed`, where a candidacy the party had not confirmed left the seat open for ever).
function expireTerms(input) {
  const s = alignTerms(input), date = s.clock.currentDate; if (s.campaign) return s;
  let next = s;
  for (const inst of localOf(s).institutions.filter(item => item.status === 'active' && item.until && advanceDays(item.until, 60) < date)) {
    const type = Object.keys(INSTITUTION_OF).find(key => INSTITUTION_OF[key] === inst.kind);
    if ((s.game?.elections ?? []).some(item => item.type === type && item.status !== 'held' && item.electionDate < advanceDays(inst.until, 400)) || !localOf(next).institutions.some(item => item.id === inst.id && item.status === 'active')) continue;
    next = { ...next, dataset: inst.kind === 'europa' ? closeTermOffices(next.dataset, playerOf(next)?.id, 'europee', date) : closeLocalTermOffices(next.dataset, playerOf(next)?.id, type, inst.name, date) };
    next = withLocalLevel(closeInstitution(next, inst.kind, date, 'concluso', { id: inst.id }));
  }
  return next;
}
// Every week: the councils of a saved game that had no seats with people get them, and the Chambers follow their groups.
function tickRosters(s) {
  let next = expireTerms(s);
  for (const inst of localOf(s).institutions.filter(item => item.status === 'active' && !item.roster)) next = seatInstitution(next, inst.id);
  return withChamberRosters(next, next);
}
// ---------- the members of the simulated Chambers: each one a person with a seat that can change (seat-roster) ----------
// Group, party and list of a seat are separate things: a member changes any of them on his own (to another group with its party, to the Misto keeping the party, out of the party but not the group),
// resigns or loses the seat (the next of the list takes it a few weeks later) or goes back where he was elected. Every change moves the person in the roster and the seat in the counts of the groups
// together, so the majority, the opposition and the Government read it as they read any seat (a majority that falls goes to the verifica); the person keeps his history, the player what concerns him.
const MEMBER_RULES = LEGISLATURE_RULES.members;
const EX_MEMBERS_KEPT = 40;
const simulatedChambers = s => s.parliament?.legislature?.reference === DATA_SOURCES.SIMULATION && chambersAtWork(s.parliament) && Boolean(s.career?.playerId);
const memberGroupSpec = group => ({ id: group.groupId, partyId: group.partyId ?? null, seats: group.simulatedSeats ?? 0, axis: group.axis ?? 0, component: Boolean(group.component), independent: Boolean(group.independent), lists: (group.components ?? []).some(item => item.listId), listIds: (group.components ?? []).filter(item => item.listId).map(item => item.listId) });
// Every person on a seat of the Chambers is a member (a game saved before this, or a new vote, gives the seats persons that get their state here); who comes back in a new assembly starts a new mandate.
function stampMembers(s) {
  if (!simulatedChambers(s)) return s;
  const people = new Map(s.dataset.politicians.map(item => [item.id, item]));
  const patches = new Map();
  for (const chamber of ['camera', 'senato']) {
    const roster = s.parliament.chambers[chamber].roster;
    for (const seat of rosterSeats(roster)) {
      const person = people.get(seat.personId);
      if (!person || seat.origin === 'player' || person.source !== DATA_SOURCES.SIMULATION || (inOffice(person.member) && person.member.since >= (roster.date ?? ''))) continue;
      const fresh = newMember({ personId: person.id, date: roster.date ?? s.clock.currentDate, relation: s.parliament.relations?.[seat.groupId]?.value ?? 50, loyalty: MEMBER_RULES.loyalty });
      // (who sat in an earlier assembly and is back keeps his story, and has a new mandate)
      patches.set(person.id, { member: person.member?.history?.length ? { ...fresh, history: [...person.member.history, { date: fresh.since, type: 'rieletto', text: `${roster.label}: rieletto` }].slice(-MEMBER_HISTORY_LIMIT) } : fresh });
    }
  }
  return patches.size ? { ...s, dataset: { ...s.dataset, politicians: s.dataset.politicians.map(item => patches.has(item.id) ? { ...item, ...patches.get(item.id) } : item) } } : s;
}
// The Misto of the independents of a Chamber (made when the first member goes there).
function independentsGroup(parliament, chamber, date) {
  const groupId = `leg${parliament.legislature.number}-${chamber}-misto-indipendenti`;
  const found = parliament.chambers[chamber].groups.find(item => item.groupId === groupId);
  if (found) return { parliament, group: found };
  const group = { groupId, officialName: 'Misto – indipendenti', chamber, simulatedSeats: 0, partyId: null, independent: true, component: true, position: null, axis: 0, color: null, legislature: parliament.legislature.number, simulated: true, reference: { memberCount: 0, leaderPoliticianId: null, countAsOf: date, source: DATA_SOURCES.SIMULATION, verified: false, sourceUrl: null, sourceName: 'Composizione simulata dopo il voto' }, source: DATA_SOURCES.SIMULATION };
  return { group, parliament: { ...parliament, chambers: { ...parliament.chambers, [chamber]: { ...parliament.chambers[chamber], groups: [...parliament.chambers[chamber].groups, group] } }, relations: { ...parliament.relations, [groupId]: parliament.relations?.[groupId] ?? { value: 55, source: DATA_SOURCES.SIMULATION } } } };
}
// A party group with fewer members than the minimum for a group sits in the Misto as a political component (its seats, persons and place in the majority stay as they are).
function foldSmallGroups(parliament, chamber, date) {
  const minimum = chamber === 'camera' ? LEGISLATURE_RULES.groups.cameraWaiver : LEGISLATURE_RULES.groups.senato;
  let next = parliament;
  for (const group of parliament.chambers[chamber].groups) {
    if (group.component || group.independent || !group.partyId || group.simulatedSeats >= minimum) continue;
    const groups = next.chambers[chamber].groups.map(item => item.groupId === group.groupId ? { ...item, component: true, officialName: `Misto – ${group.officialName}` } : item);
    next = { ...next, chambers: { ...next.chambers, [chamber]: { ...next.chambers[chamber], groups } } };
    next = recordParliament(next, date, 'membro-gruppo-misto', `${group.officialName} scende a ${group.simulatedSeats} ${group.simulatedSeats === 1 ? 'componente' : 'componenti'}, sotto il minimo di ${minimum}: passa al Misto come componente politica.`, { auto: true, groupId: group.groupId, chamber, seats: group.simulatedSeats, minimum, source: DATA_SOURCES.SIMULATION });
  }
  return next;
}
// The seats of the named components of a group (the territorial lists of the Misto) follow the members who change list or leave the group.
const listLabel = (group, listId) => group.components?.find(item => item.listId === listId)?.label ?? 'un’altra lista';
function withComponentSeats(parliament, chamber, from, to) {
  const groups = parliament.chambers[chamber].groups.map(group => {
    const delta = group.groupId === from.groupId && from.listId ? [from.listId, -1] : null;
    const gain = group.groupId === to.groupId && to.listId ? [to.listId, 1] : null;
    if ((!delta && !gain) || !group.components) return group;
    return { ...group, components: group.components.map(item => item.listId && delta && item.listId === delta[0] ? { ...item, seats: Math.max(0, (item.seats ?? 0) + delta[1]) } : item.listId && gain && item.listId === gain[0] ? { ...item, seats: (item.seats ?? 0) + gain[1] } : item) };
  });
  return { ...parliament, chambers: { ...parliament.chambers, [chamber]: { ...parliament.chambers[chamber], groups } } };
}
const MEMBER_LOSS_TEXT = { dimissioni: name => `${name} si dimette: il seggio resta vacante in attesa del subentro.`, incompatibilita: name => `${name} lascia il seggio per un incarico incompatibile: si attende il subentro.`, decadenza: name => `${name} decade dal seggio: si attende il subentro.`, decesso: name => `${name} muore: il seggio resta vacante in attesa del subentro.` };
const MEMBER_LOSS_STATUS = { dimissioni: 'dimesso', incompatibilita: 'decaduto', decadenza: 'decaduto', decesso: 'deceduto' };
const MEMBER_NEWS = { 'membro-componente': 'Un parlamentare cambia componente', 'membro-gruppo': 'Cambio di gruppo in Parlamento', 'membro-misto': 'Un parlamentare passa al Misto', 'membro-partito': 'Un parlamentare lascia il suo partito', 'membro-ritorno': 'Un parlamentare torna nel suo gruppo', 'membro-perdita': 'Seggio lasciato in Parlamento', 'membro-subentro': 'Subentro in Parlamento', 'membro-gruppo-misto': 'Un gruppo passa al Misto' };
// One change of one member of a Chamber (a draw of the week, or a command): the person, the roster, the counts of the groups, the history, the memory of the player, the Government.
function applyMemberChange(s, chamber, change, date) {
  let parliament = s.parliament;
  const current = parliament.chambers[chamber];
  const person = s.dataset.politicians.find(item => item.id === change.personId);
  const from = current?.roster ? seatOf(current.roster, change.personId) : null;
  if (!inOffice(person?.member) || person.source !== DATA_SOURCES.SIMULATION || person.id === s.career.playerId || !from) return s;
  if (change.type === 'perdita' ? false : !change.to || !['defezione', 'ritorno'].includes(change.type)) return s;
  const name = person.displayName ?? 'Un parlamentare';
  const mine = parliament.player?.chamber === chamber ? parliament.player.groupId : null;
  const fromGroup = current.groups.find(group => group.groupId === from.groupId);
  let roster = current.roster, patch, text, type, toGroupId = null;
  if (change.type === 'perdita') {
    const left = leaveSeat(roster, person.id);
    roster = openVacancy(left.roster, { id: `vacante-${person.id}-${date}`, ...from, label: fromGroup?.officialName ?? null, since: date, fillAt: advanceDays(date, MEMBER_RULES.replaceAfterDays), reason: change.reason, formerPersonId: person.id });
    parliament = changeSeats(parliament, chamber, from.groupId, -1);
    if (from.listId) parliament = withComponentSeats(parliament, chamber, from, {});
    type = 'membro-perdita'; text = (MEMBER_LOSS_TEXT[change.reason] ?? MEMBER_LOSS_TEXT.dimissioni)(name);
    patch = { member: withMemberEntry(person.member, { date, type: change.reason, text, groupId: from.groupId, partyId: from.partyId }, { status: MEMBER_LOSS_STATUS[change.reason] ?? 'dimesso', until: date }) };
  } else {
    let target = change.to;
    if (target.groupId === null) { const made = independentsGroup(parliament, chamber, date); parliament = made.parliament; target = { ...target, groupId: made.group.groupId }; }
    const dest = parliament.chambers[chamber].groups.find(group => group.groupId === target.groupId);
    if (!dest || (target.groupId === from.groupId && (target.partyId ?? null) === (from.partyId ?? null) && (target.listId ?? null) === (from.listId ?? null))) return s;
    roster = moveSeat(roster, person.id, { groupId: target.groupId, partyId: target.partyId ?? null, ...(target.listId ? { listId: target.listId } : {}) });
    if (target.groupId !== from.groupId) { parliament = changeSeats(parliament, chamber, from.groupId, -1); parliament = changeSeats(parliament, chamber, target.groupId, 1); }
    // The named components of a group (its territorial lists) keep their seats in line with where the members sit.
    if ((from.listId ?? null) !== (target.listId ?? null)) parliament = withComponentSeats(parliament, chamber, from, target);
    toGroupId = target.groupId;
    const party = id => id ? s.world?.parties?.find(item => item.id === id)?.label ?? 'il partito' : null;
    if (change.type === 'ritorno') { type = 'membro-ritorno'; text = `${name} torna in ${dest.officialName}, il gruppo con cui era stato eletto.`; }
    else if (change.kind === 'component') { type = 'membro-componente'; text = `${name} passa, nel ${dest.officialName}, da ${listLabel(dest, from.listId)} a ${listLabel(dest, target.listId)}.`; }
    else if (change.kind === 'party') { type = 'membro-partito'; text = `${name} lascia ${party(from.partyId) ?? 'il partito'} ma resta nel gruppo ${dest.officialName}.`; }
    else if (change.kind === 'misto') { type = 'membro-misto'; text = `${name} lascia ${fromGroup?.officialName ?? 'il gruppo'} per ${dest.officialName}${target.partyId ? ` e resta in ${party(target.partyId)}` : ''}.`; }
    else { type = 'membro-gruppo'; text = `${name} lascia ${fromGroup?.officialName ?? 'il gruppo'} e passa a ${dest.officialName}${target.partyId ? ` (${party(target.partyId)})` : ''}.`; }
    const rel = id => parliament.relations?.[id]?.value ?? 50;
    let relation = target.groupId === from.groupId ? person.member.relation : Math.round(person.member.relation * 0.5 + rel(target.groupId) * 0.5);
    if (mine && from.groupId === mine && target.groupId !== mine) relation -= 12;
    if (mine && target.groupId === mine && from.groupId !== mine) relation += 10;
    patch = { partyId: target.partyId ?? null, member: withMemberEntry(person.member, { date, type: change.type === 'ritorno' ? 'ritorno' : `defezione-${change.kind ?? 'group'}`, text, groupId: target.groupId, partyId: target.partyId ?? null }, { since: date, electedFor: person.member.electedFor ?? from, relation: Math.max(0, Math.min(100, relation)), loyalty: Math.round((person.member.loyalty + (change.type === 'ritorno' ? 80 : 60)) / 2) }) };
  }
  parliament = { ...parliament, chambers: { ...parliament.chambers, [chamber]: { ...parliament.chambers[chamber], roster } } };
  parliament = recordParliament(parliament, date, type, text, { auto: true, personId: person.id, chamber, fromGroupId: from.groupId, toGroupId, fromPartyId: from.partyId ?? null, toPartyId: patch.partyId ?? null, reason: change.reason ?? change.kind ?? null, source: DATA_SOURCES.SIMULATION });
  parliament = foldSmallGroups(parliament, chamber, date);
  parliament = checkMajority(parliament, date, change.type === 'perdita' ? 'Con un seggio lasciato vacante' : `Dopo il passaggio di ${name}`);
  let game = s.game;
  if (game && mine && (from.groupId === mine || toGroupId === mine) && from.groupId !== toGroupId) {
    game = deepCopy(game);
    const leaving = from.groupId === mine;
    remember(game, { date, kind: leaving ? 'alleato-tradito' : 'lealta', text, subject: person.id, subjects: [mine], weight: 0.6 });
  }
  const dataset = { ...s.dataset, politicians: s.dataset.politicians.map(item => item.id === person.id ? { ...item, ...patch } : item) };
  return computeParliamentUpdate({ ...s, dataset, game }, parliament, s.ui.toast);
}
// The seats left empty are taken, after a few weeks, by the next of the list: a person of the simulation the party has, or a new one.
function fillVacancies(s, chamber, date) {
  let next = s;
  for (const vacancy of vacanciesOf(s.parliament.chambers[chamber].roster).filter(item => item.fillAt <= date)) {
    let parliament = next.parliament;
    const current = parliament.chambers[chamber];
    const group = current.groups.find(item => item.groupId === vacancy.groupId);
    // (a seat of a group that is no longer there has nobody to wait for it)
    if (!group) { next = { ...next, parliament: { ...parliament, chambers: { ...parliament.chambers, [chamber]: { ...current, roster: closeVacancy(current.roster, vacancy.id) } } } }; continue; }
    const out = fillSeat({ roster: current.roster, vacancy, pool: rosterPool(next), busy: rosterContext(next, current.roster.assembly).busy, date });
    const former = next.dataset.politicians.find(item => item.id === vacancy.formerPersonId)?.displayName ?? 'un parlamentare';
    const taken = out.created ?? next.dataset.politicians.find(item => item.id === out.personId);
    const text = `${taken?.displayName ?? 'Il nuovo eletto'} subentra a ${former} in ${group.officialName}.`;
    const member = newMember({ personId: out.personId, date, relation: parliament.relations?.[vacancy.groupId]?.value ?? 50, loyalty: MEMBER_RULES.loyalty, history: [{ date, type: 'subentro', text }] });
    const dataset = { ...next.dataset, politicians: [...next.dataset.politicians.map(item => item.id === out.personId ? { ...item, member } : item), ...(out.created ? [{ ...out.created, member }] : [])] };
    parliament = changeSeats(parliament, chamber, vacancy.groupId, 1);
    if (vacancy.listId) parliament = withComponentSeats(parliament, chamber, {}, vacancy);
    parliament = { ...parliament, chambers: { ...parliament.chambers, [chamber]: { ...parliament.chambers[chamber], roster: out.roster } } };
    parliament = recordParliament(parliament, date, 'membro-subentro', text, { auto: true, personId: out.personId, formerPersonId: vacancy.formerPersonId, chamber, toGroupId: vacancy.groupId, toPartyId: vacancy.partyId ?? null, source: DATA_SOURCES.SIMULATION });
    next = computeParliamentUpdate({ ...next, dataset }, parliament, next.ui.toast);
  }
  return next;
}
// Every week, before the Government reads the numbers: the empty seats are filled, and in each Chamber one member may change (or leave, or come back).
function tickMembers(s, date) {
  if (!simulatedChambers(s) || nationalFormationOpen(s) || date < (s.parliament.legislature.firstSitting ?? date)) return s;
  let next = stampMembers(s);
  const government = next.parliament.government;
  const pressure = government && ['crisis', 'awaiting-confidence'].includes(government.status) ? MEMBER_RULES.shaky : 1;
  for (const chamber of ['camera', 'senato']) {
    next = fillVacancies(next, chamber, date);
    const current = next.parliament.chambers[chamber];
    if (!current.roster) continue;
    const people = new Map(next.dataset.politicians.map(item => [item.id, item]));
    const change = drawMemberChange({ roster: current.roster, groups: current.groups.map(memberGroupSpec), people, rand: seededRandom(`${next.career.id ?? 'carriera'}|${date}|membri|${chamber}`), rules: MEMBER_RULES, pressure, playerId: next.career.playerId, date });
    if (change) next = applyMemberChange(next, chamber, change, date);
  }
  return next;
}
// ---------- the offices: what is granted, what lapses (office-engine says which; here the state changes) ----------
const ELECTION_OF_SCOPE = Object.freeze({ comune: 'comunale', provincia: 'provinciale', regione: 'regionale', europa: 'europee' });
// The delega or the group lead the player receives lands in the institution where it was granted.
function grantLocalOffice(s, office) {
  const kind = INSTITUTION_OF[office?.level];
  // Where it was granted: the institution that carries the name of the office's institution (several of the same kind can be active in different places), else the latest of the kind.
  const ofKind = kind ? activeOfKind(s, kind) : [];
  const inst = ofKind.find(item => item.name === office.institution) ?? ofKind.at(-1) ?? null;
  if (!inst) return s;
  const title = String(office.title ?? '');
  const date = s.clock.currentDate;
  const territory = ['regione', 'provincia'].includes(inst.kind) ? s.society?.regions?.[inst.region]?.indicators ?? null : null;
  try {
    if (/^assessore/i.test(title)) return replaceInstitution(s, grantDelega(inst, { kind: 'assessore', date, territory }));
    if (/^consigliere delegato/i.test(title)) return replaceInstitution(s, grantDelega(inst, { kind: 'delegato', date, territory }));
    if (/^capogruppo/i.test(title)) return replaceInstitution(s, { ...inst, playerGroupLead: true, history: [...inst.history, { date, text: 'Sei il capogruppo: il tuo voto orienta quello del gruppo.', type: 'incarico' }].slice(-40) });
  } catch { /* the delega is already the player's */ }
  return s;
}
// An office the player leaves because the one just won excludes it: the seat in a council is closed (a comune takes the
// provincial seat with it), a delega goes back, a seat in Parliament ends.
function lapseOffice(s, office, date, why, gained = null, target = null) {
  const scope = officeScope(office);
  const player = playerOf(s);
  if (['comune', 'provincia', 'regione', 'europa'].includes(scope)) {
    // Every mandate of that office lapses (the rule is about the office, wherever it is held); the ones of other offices in other places are not touched.
    const ofKind = activeOfKind(s, scope);
    // only the mandates the rule really excludes: each one is judged by its own place and size (a mayor of up to 15.000 inhabitants, or a seat in another Region, stays)
    const incompatibleInstance = item => !gained || incompatibleWith([office], gained, { details: officeFactsDetailOf([item]), target }).length > 0;
    const lapsing = ofKind.filter(item => institutionOffice(item) === office && incompatibleInstance(item));
    const targets = lapsing;
    if (!targets.length) return s;
    if (office.startsWith('assessore')) { let next = s; for (const inst of targets) next = replaceInstitution(next, revokeDelega(inst, date, why)); return next; }
    let closed = s;
    for (const inst of targets) closed = closeInstitution(closed, scope, date, 'concluso', { id: inst.id });
    // the offices of the mandates that ended, each in its own place (the seat of a province that fell with its comune too)
    let dataset = closed.dataset;
    const ended = localOf(s).institutions.filter(item => item.status === 'active' && !localOf(closed).institutions.some(other => other.id === item.id && other.status === 'active'));
    for (const inst of ended) dataset = inst.kind === 'europa' ? closeTermOffices(dataset, player?.id, ELECTION_OF_SCOPE.europa, date) : closeLocalTermOffices(dataset, player?.id, ELECTION_OF_SCOPE[inst.kind], inst.name, date);
    const level = localCareerLevel(dataset.offices, player?.id);
    return { ...closed, dataset, career: closed.career.parliamentContext ? closed.career : { ...closed.career, currentLevel: level } };
  }
  if ((office === 'deputato' || office === 'senatore') && s.parliament?.player) {
    const previous = s.career.parliamentContext ?? null;
    const dataset = closeTermOffices(s.dataset, player?.id, 'politiche', date);
    const career = { ...s.career, currentLevel: localCareerLevel(dataset.offices, player?.id), parliamentContext: null, ...(previous ? { pastParliamentContexts: [...(s.career.pastParliamentContexts ?? []), { ...previous, endedAt: date, reason: why }] } : {}) };
    return computeParliamentUpdate({ ...s, dataset, career }, withCapital(leaveParliament(s.parliament, date, why), s.game), s.ui?.toast);
  }
  return s;
}
// Winning (or being appointed to) an office: those it excludes lapse, and the diary says which rule applied. The chamber change
// of a parliamentarian is the Parliament's own business, the derived offices (capogruppo, vicepremier) vanish by themselves.
function lapseConflicts(s, gained, date, where = null) {
  if (!gained || !s.game) return s;
  const target = where ? officeTargetOf(where) : null;
  const lapsing = lostOffices(heldOfficesOf(s), gained, { details: officeFactsDetail(s), target });
  if (!lapsing.length) return s;
  let next = s;
  for (const item of lapsing) next = lapseOffice(next, item.office, date, `${officeLabel(gained)}: ${item.rule}`, gained, target);
  return { ...next, game: addDiary(next.game, { kind: 'cariche', date, title: `${officeLabel(gained)}: incompatibilità`, lines: lapsing.map(item => `Lasci ${officeLabel(item.office).toLowerCase()}: ${item.rule}`) }) };
}
// A council at the start of a local career: the lists of the local polls, the camp that leads them governs (with the
// majority bonus), the player sits with the own party (or a civic list).
// The name of the institution where the player sits: the comune, the province (or metropolitan city, or free consortium) or the region.
function institutionName(kind, place) {
  if (kind === 'comune') return `Comune di ${place.municipality ?? 'il tuo comune'}`;
  if (kind === 'provincia') return `${{ 'Città metropolitana': 'Città metropolitana di', 'Libero consorzio di comuni': 'Libero consorzio comunale di' }[place.provinceType] ?? 'Provincia di'} ${place.provinceName ?? 'la tua provincia'}`;
  return `Regione ${place.region ?? ''}`.trim();
}
function simulatedInstitution(s, kind, date) {
  const world = s.world;
  const place = homePlace(s);
  const rows = (['comune', 'provincia'].includes(kind) ? localShares(world) : regionalShares(world, place.region)).filter(row => row.share >= 2).sort((a, b) => b.share - a.share).slice(0, 6);
  const partyOf = id => world.parties.find(item => item.id === id);
  const campOf = axis => (axis ?? 0) >= 1 ? 'destra' : (axis ?? 0) <= -1 ? 'sinistra' : 'centro';
  const lean = world.localCalendar?.leans?.[place.region] ?? {};
  const camps = {};
  for (const row of rows) { const camp = campOf(partyOf(row.partyId)?.axis); camps[camp] = (camps[camp] ?? 0) + row.share + (lean[camp] ?? 0) / 3; }
  const governingCamp = Object.entries(camps).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'centro';
  const seats = kind === 'comune' ? 24 : kind === 'provincia' ? 12 : 30;
  const groups = rows.map(row => ({ id: `lista-${row.partyId}`, label: partyOf(row.partyId)?.label ?? row.partyId, partyId: row.partyId, axis: partyOf(row.partyId)?.axis ?? 0, share: row.share, side: campOf(partyOf(row.partyId)?.axis) === governingCamp ? 'maggioranza' : 'opposizione' }));
  groups.push({ id: 'lista-civica', label: 'Liste civiche', partyId: null, axis: 0, share: kind === 'provincia' ? 14 : 8, side: governingCamp === 'centro' ? 'maggioranza' : 'opposizione' });
  // Majority bonus: the governing camp holds 60% of the seats (58% in a province).
  const bySide = side => groups.filter(group => group.side === side);
  const share = list => list.reduce((sum, group) => sum + group.share, 0) || 1;
  for (const [side, total] of [['maggioranza', Math.round(seats * (kind === 'provincia' ? 0.58 : 0.6))], ['opposizione', seats - Math.round(seats * (kind === 'provincia' ? 0.58 : 0.6))]]) for (const group of bySide(side)) group.seats = Math.max(1, Math.round(total * group.share / share(bySide(side))));
  const own = s.world.playerPartyId ? groups.find(group => group.partyId === s.world.playerPartyId) : null;
  const playerGroup = own ?? groups.find(group => group.id === 'lista-civica');
  playerGroup.seats += 1;
  // The winning camp always holds a majority of the seats (that is what the bonus is for): neither the rounding of the small groups nor the seat of the player (who may sit on the other side)
  // takes it away. Seats move from the biggest groups of the other side (never the player's), and only if even that is not enough does the majority grow.
  const seatTotal = () => groups.reduce((sum, group) => sum + group.seats, 0), held = () => bySide('maggioranza').reduce((sum, group) => sum + group.seats, 0);
  const lead = [...bySide('maggioranza')].sort((a, b) => b.seats - a.seats)[0];
  if (lead) {
    for (const donor of [...bySide('opposizione')].filter(group => group !== playerGroup).sort((a, b) => b.seats - a.seats)) while (held() < Math.floor(seatTotal() / 2) + 1 && donor.seats > 1) { donor.seats -= 1; lead.seats += 1; }
    while (held() < Math.floor(seatTotal() / 2) + 1) lead.seats += 1;
  }
  const leader = [...bySide('maggioranza')].sort((a, b) => b.seats - a.seats)[0];
  return createInstitution({ kind, name: institutionName(kind, place), place: placeIds(place), region: place.region, territory: s.society?.regions?.[place.region]?.indicators ?? null, date, until: nextVoteOf(s, ELECTION_OF[kind]), role: 'consigliere', side: playerGroup.side, playerGroupId: playerGroup.id, leaderGroupId: leader?.id, groups: groups.map(({ share, ...group }) => group) });
}
// The European Parliament as the player sits in it: the group of the own party's collocazione, or non-attached.
function europeanInstitution(s, date, until = nextVoteOf(s, 'europee')) {
  const partyAxis = s.world?.parties?.find(item => item.isPlayer)?.axis ?? 0;
  const own = s.world?.playerPartyId ? epGroupFor(partyAxis) : 'ni';
  return createInstitution({ kind: 'europa', name: 'Parlamento europeo', date, until, role: 'eurodeputato', side: EP_MAJORITY.has(own) ? 'maggioranza' : 'opposizione', playerGroupId: own, groups: EP_GROUPS_2024.groups.map(group => ({ ...group, side: EP_MAJORITY.has(group.id) ? 'maggioranza' : 'opposizione' })) });
}
function institutionFromResult(s, campaign, result) {
  const kind = INSTITUTION_OF[campaign.electionType];
  const player = playerOf(s);
  const date = campaign.currentDate;
  const until = nextVoteOf(s, campaign.electionType);
  if (kind === 'europa') return europeanInstitution(s, date, until);
  const axisOf = partyIds => s.world?.parties?.find(item => (partyIds ?? []).includes(item.id))?.axis ?? 0;
  const rows = (result.groups ?? []).filter(row => row.seats > 0);
  const winner = result.winnerGroupId;
  const role = campaign.candidacy?.role;
  const playerRow = rows.find(row => row.id === campaign.playerCandidateId);
  const partyLabel = id => s.world?.parties?.find(item => item.id === id)?.label ?? s.dataset.parties.find(item => item.id === id)?.name ?? campaign.candidates.find(item => item.partyId === id || item.partyIds?.includes(id))?.partyLabel ?? null;
  const weightOf = id => Math.max(0.5, s.world?.parties?.find(item => item.id === id)?.baseline ?? 1);
  // The council sits by lists: the winning coalition as its party lists and the civic list of its candidate (a
  // giunta shared among allies), the others as the lists of their candidates.
  const groups = rows.flatMap(row => {
    const side = row.id === winner ? 'maggioranza' : 'opposizione';
    const parties = (row.partyIds ?? []).filter(Boolean);
    const label = parties.length ? parties.slice(0, 2).map(id => partyLabel(id) ?? row.label).join(' · ') + (parties.length > 2 ? ` +${parties.length - 2}` : '') : row.label;
    if (side !== 'maggioranza' || row.seats < 3) return [{ id: row.id, label, partyId: parties[0] ?? null, axis: axisOf(parties), seats: row.seats, side }];
    const lists = [...parties.map(id => ({ id: `${row.id}-${id}`, partyId: id, label: partyLabel(id) ?? row.label, weight: weightOf(id) })), { id: `${row.id}-civica`, partyId: null, label: `Lista civica · ${row.label}`, weight: 0 }];
    const total = lists.reduce((sum, list) => sum + list.weight, 0);
    lists.at(-1).weight = parties.length ? total * 0.4 : 1;
    const sum = lists.reduce((acc, list) => acc + list.weight, 0);
    const exact = lists.map(list => row.seats * list.weight / sum);
    const seats = exact.map(Math.floor);
    exact.map((value, index) => [value - seats[index], index]).sort((a, b) => b[0] - a[0]).slice(0, row.seats - seats.reduce((acc, value) => acc + value, 0)).forEach(([, index]) => { seats[index] += 1; });
    return lists.map((list, index) => ({ id: list.id, label: list.label, partyId: list.partyId, axis: list.partyId ? axisOf([list.partyId]) : axisOf(parties), seats: seats[index], side })).filter(group => group.seats > 0);
  });
  const leads = ['sindaco', 'presidente'].includes(role) && playerRow?.id === winner;
  const ownParty = s.world?.playerPartyId ?? null;
  const rowGroups = row => groups.filter(group => group.id === row?.id || group.id.startsWith(`${row?.id}-`));
  const playerGroup = rowGroups(playerRow).find(group => ownParty && group.partyId === ownParty) ?? rowGroups(playerRow).sort((a, b) => b.seats - a.seats)[0] ?? null;
  const leaderGroup = leads ? playerGroup : rowGroups(rows.find(row => row.id === winner)).sort((a, b) => b.seats - a.seats)[0] ?? null;
  const site = campaign.racePlace ?? null;
  return { ...createInstitution({ kind, name: institutionName(kind, site ?? { ...homePlace(s), municipality: player?.municipality ?? homePlace(s).municipality }), place: placeIds(site ?? homePlace(s)), region: site?.region ?? player?.region ?? null, territory: s.society?.regions?.[site?.region ?? player?.region]?.indicators ?? null, date, until, role: leads ? role : 'consigliere', side: playerRow?.id === winner ? 'maggioranza' : 'opposizione', playerGroupId: playerGroup?.id ?? null, leaderGroupId: leaderGroup?.id ?? winner, leaderIsPlayer: leads, groups }), electionId: campaign.id };
}
// The stable territorial identifiers of the place an institution answers for (ISTAT codes where the game has them).
// An institution-like description of a place, to tell which council of the player is the one of that place (sameTerritory).
const institutionTarget = (kind, place) => ({ kind, place: placeIds(place), name: institutionName(kind, place), region: place?.region ?? null });
// The place a campaign is held for: the territory of its race, else the player's own.
const campaignPlaceOf = (s, campaign) => campaign.racePlace ?? { ...homePlace(s), municipality: playerOf(s)?.municipality ?? homePlace(s).municipality };
const placeIds = place => ({ region: place?.region ?? null, municipalityCode: place?.municipalityCode ?? null, municipality: place?.municipality ?? null, provinceCode: place?.provinceCode ?? null, provinceName: place?.provinceName ?? null });
// INDICATOR_AREA: one map, in commitments.js (the territorial promises use it too)
const LOCAL_LINE_WORDS = Object.freeze({ favorevole: 'a favore', contrario: 'contro', astenuto: 'per l’astensione' });
// A career saved before the councils existed: the player is seated in the councils of the local offices still open.
function seatSavedCareer(s) {
  if (s.local || !s.world || !s.game) return s;
  const player = playerOf(s);
  const open = new Set((s.dataset?.offices ?? []).filter(item => item.politicianId === player?.id && !item.endDate).map(item => item.level));
  let next = { ...s, local: { institutions: [] } };
  for (const [level, kind] of [['comunale', 'comune'], ['provinciale', 'provincia'], ['regionale', 'regione']]) if (open.has(level)) next = withInstitution(next, simulatedInstitution(next, kind, s.clock.currentDate));
  return next;
}
const fmt1 = value => String(Math.round(value * 10) / 10).replace('.', ',');
// The political capital the head of an executive spends on a decision about a work (a working day each).
const LOCAL_WORK_CAPITAL = Object.freeze({ fund: 1, funding: 0, resize: 1, suspend: 1, resume: 2, upkeep: 0 });
// `only` ({ instId, actId, ballot }): the player casts the vote on an open floor — only that act of that institution is voted, with that ballot, and what follows from the vote is applied by the same code of the week.
function tickLocal(input, date, only = null) {
  let s = seatSavedCareer(input);
  // A closed term keeps only its record (local-engine compactClosedInstitution): whatever way it was closed, the live state is the same as the one a save reloads (the export/import of a long career is faithful).
  { const list = localOf(s).institutions; if (list.some(item => item.status !== 'active' && compactClosedInstitution(item) !== item)) s = { ...s, local: { ...s.local, institutions: list.map(item => item.status === 'active' ? item : compactClosedInstitution(item)) } }; }
  const active = localOf(s).institutions.filter(item => item.status === 'active' && (!only || item.id === only.instId));
  if (!active.length || !s.game || s.game.status === 'ended') return s;
  let next = s;
  let game = deepCopy(s.game);
  const deltas = {};
  const add = (metric, value) => { deltas[metric] = (deltas[metric] ?? 0) + value; };
  const lines = [];
  const chronicle = [];
  for (const inst of active) {
    const rules = INSTITUTIONS[inst.kind];
    // The problems and the indicators are those of the territory this institution answers for (its own region), not the player's home region.
    const region = inst.region ?? inst.place?.region ?? homePlace(s).region;
    const issues = (s.society?.issues ?? []).filter(issue => issue.region === region).map(issue => INDICATOR_AREA[issue.indicator]).filter(Boolean);
    const territory = ['regione', 'provincia'].includes(inst.kind) ? next.society?.regions?.[region]?.indicators ?? null : null;
    const out = only ? castLocalFloorVote(inst, only.actId, only.ballot, { date, rand: seededRandom(`${s.career.id}|${inst.id}|${only.actId}|aula`), issues, territory }) : advanceInstitutionWeek(inst, { date, rand: seededRandom(`${s.career.id}|${inst.id}|${date}`), issues, territory });
    let updated = out.inst;
    lines.push(...out.lines);
    // A vote of the council opens and waits for the player's own ballot: the week says which measure, and where.
    for (const event of out.events.filter(item => item.type === 'votazione-aperta')) lines.push(`${rules.label}${inst.name ? ` (${inst.name})` : ''}: si apre la votazione su “${event.title}”. L’aula attende il tuo voto.`);
    // A delega keeps its sector alive week after week.
    if (updated.playerDelega && !only) for (const area of updated.playerDelega.areas ?? []) gainSector(game, area, SECTOR_GAINS.delegaWeek / Math.max(1, updated.playerDelega.areas.length), { cause: `Delega ${updated.playerDelega.portfolio}` });
    const leads = inst.executive?.leader === 'player';
    for (const event of out.events) {
      if (event.type === 'voto-locale') {
        const against = event.against ?? event.needed - 1;
        const forecast = `${event.yes > against ? 'passa' : 'non passa'}, circa ${event.yes} sì contro ${against} no`;
        game = addSituationEvent(game, 'voto-consiglio', { instId: inst.id, actId: event.actId, actTitle: event.title, actLabel: event.label, institution: rules.label, when: formatDate(event.date), lineLabel: LOCAL_LINE_WORDS[event.line] ?? event.line, forecast, dedupe: event.actId }, Boolean(event.budget), { holdUntil: event.date });
      } else if (event.type === 'atto-votato') {
        const dissent = event.playerChoice && event.decided && event.playerChoice !== event.playerLine && event.playerChoice !== 'assente';
        if (dissent) { if (game.party) game.party.support = Math.max(0, game.party.support - 1.5); add('notoriety', 0.4); remember(game, { date, kind: 'dissenso', text: `${rules.label}: voto ${LOCAL_LINE_WORDS[event.playerChoice] ?? event.playerChoice} su “${event.title}” contro il tuo gruppo`, weight: 0.4 }); }
        if (event.sponsor?.kind === 'player' || event.delega || (leads && ['executive', 'budget'].includes(event.sponsor?.kind))) {
          // The player's act: taxes raised cost popularity, taxes cut win it; the others show an executive at work.
          // The vote is a political fact (influence, attention); the satisfaction of the citizens follows the measure carried out ('attuazione'), except for the taxes, which are felt at once.
          const tax = event.measure?.tax;
          if (event.passed) { if (tax) add('popularity', tax === 'su' ? -2 : 2); add('influence', event.category === 'mozione' ? 0.3 : 0.5); if (event.category === 'mozione') add('notoriety', 0.4); if (!tax && next.society && region) next = { ...next, society: regionAttention(next.society, region, 0.6) }; }
          else add('reputation', event.budget ? -2 : -1);
          // The influence in the sector of the act: more for the act of a delega, a little even when it fails (you tried).
          gainSector(game, event.area, event.passed ? (event.delega ? SECTOR_GAINS.delegaAct : SECTOR_GAINS.localAct) : SECTOR_GAINS.localActRejected, { cause: event.title });
          lines.push(`${rules.label}: “${event.title}” ${event.passed ? (event.organ === 'giunta' ? 'adottato dalla Giunta' : 'approvato') : 'respinto'}.`);
        } else if (inst.kind !== 'europa' && inst.playerSide !== 'maggioranza' && !event.passed && event.organ === 'consiglio' && ['executive', 'budget'].includes(event.sponsor?.kind)) {
          // The opposition beats the executive on the floor.
          add('notoriety', 0.4);
          lines.push(`${rules.label}: la giunta battuta in aula su “${event.title}”.`);
        }
        if (event.decisive) { add('notoriety', 1); lines.push(`${rules.label}: il tuo voto è decisivo su “${event.title}”.`); }
      } else if (event.type === 'effetti') {
        // The approved acts reach the territory: the region's indicators (all of a regione's act, a share of a comune's)
        // and the citizens who gain or pay, where they live.
        if (next.society && event.region) {
          next = { ...next, society: scheduleRegionalEffects(next.society, { region: event.region, indicators: event.indicators, phase: event.phase, lasting: event.lasting, cause: event.title, immediate: Boolean(event.immediate) }) };
          for (const [segment, delta] of Object.entries(event.segments ?? {})) if (Math.abs(delta) >= 0.3) next = { ...next, society: segmentAttention(next.society, segment, delta * (inst.kind === 'comune' ? 0.3 : 0.6), event.region) };
        }
      } else if (event.type === 'attuazione') {
        // The measure carried out (or late, or never): what the citizens meet. Only here the satisfaction of the one who answers for it moves.
        const mine = event.player || leads;
        if (event.status === 'attuato') { if (mine) { add('popularity', Math.round(0.8 * (event.efficacy ?? 0.6) * 10) / 10); add('reputation', 0.4); } lines.push(`${rules.label}: attuata la misura “${event.title}”.`); }
        else if (event.status === 'inefficace') { if (mine) add('reputation', -0.4); lines.push(`${rules.label}: la misura “${event.title}” è attuata ma non produce risultati.`); }
        else if (event.status === 'in-ritardo') { if (mine) add('reputation', -0.3); lines.push(`${rules.label}: la misura “${event.title}” è in ritardo.`); }
        else if (event.status === 'non-attuato') { if (mine) { add('reputation', -1); add('popularity', -0.4); } lines.push(`${rules.label}: la misura “${event.title}” non è stata attuata.`); }
      } else if (event.type === 'interrogazione-risposta') {
        if (event.player) { add('notoriety', event.answer === 'insufficiente' ? 0.6 : 0.2); if (event.answer === 'insufficiente') add('reputation', 0.4); lines.push(`${rules.label}: risposta ${event.answer} alla tua interrogazione.`); }
        else if (leads && event.answer === 'insufficiente') { add('reputation', -0.5); lines.push(`${rules.label}: la tua giunta risponde male a un’interrogazione dell’opposizione.`); }
      } else if (event.type === 'delega-valutata') {
        // The service of the delega is judged: the results are the player's own.
        if (event.verdict === 'buona') { add('reputation', 1.2); add('notoriety', 0.6); add('influence', 0.6); lines.push(`${rules.label}: la tua delega (${event.portfolio}) funziona: servizio a ${Math.round(event.score)}/100.`); remember(game, { date, kind: 'decisione', text: `${rules.label}: buona valutazione della delega ${event.portfolio}`, weight: 0.5 }); }
        else if (event.verdict === 'critica') { add('reputation', -1.4); add('popularity', -0.6); lines.push(`${rules.label}: la tua delega (${event.portfolio}) è sotto accusa: servizio a ${Math.round(event.score)}/100.`); remember(game, { date, kind: 'crisi-governo', text: `${rules.label}: delega ${event.portfolio} sotto accusa`, weight: 0.5 }); }
      } else if (event.type === 'delega-revocata') {
        add('reputation', -1.5); add('influence', -1);
        lines.push(`${rules.label}: ti viene tolta la delega ${event.portfolio}.`);
        game = addSituationEvent(game, 'delega-revocata', { instId: inst.id, institution: rules.label.toLowerCase(), portfolio: event.portfolio, dedupe: `${inst.id}|delega|${date}` }, false);
        chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: tolta la delega ${event.portfolio}`, body: 'Il servizio non ha convinto: la delega torna all’esecutivo (simulazione).', tone: 'bad' });
      } else if (event.type.startsWith('opera-')) {
        // The public works of the institution (local-works-engine): what the player decides, what the opposition profits from, what the citizens and the memory keep.
        const mine = leads || event.byPlayer;
        const opposition = inst.playerSide === 'opposizione' && !leads && !inst.playerDelega;
        const raise = (id, params, urgent = false) => { game = addSituationEvent(game, id, { work: event.title, place: inst.name, workId: event.workId, instId: inst.id, ...params }, urgent); };
        if (event.type === 'opera-avviata') {
          if (mine) { add('influence', 0.4); remember(game, { date, kind: 'decisione', text: `${inst.name}: avviata l’opera «${event.label}»`, weight: 0.6 }); }
          lines.push(`${rules.label}: via libera all’opera «${event.label}» (${fmt1(event.cost)} punti di margine).`);
          chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'town', title: `${inst.name}: via libera all’opera «${event.label}»`, body: `Autorizzazioni, progetto, gara e cantiere: circa ${event.weeks} settimane (simulazione).`, tone: 'neutral' });
        } else if (event.type === 'opera-completata') {
          const waste = event.late >= 12 || event.cost > event.budget * 1.15;
          const fine = event.onTime && event.quality >= 0.95;
          if (mine) { add('reputation', fine ? 1.2 : waste ? -1.2 : 0.4); add('influence', 0.5); gainSector(game, event.area, SECTOR_GAINS.localAct, { cause: event.title }); remember(game, { date, kind: waste ? 'crisi-governo' : 'decisione', text: `${inst.name}: aperta l’opera «${event.label}»${event.late ? ` con ${event.late} settimane di ritardo` : ' nei tempi'}, costo ${fmt1(event.cost)} contro ${fmt1(event.budget)} previsti`, weight: waste ? 1 : 0.9 }); }
          else if (opposition && waste) add('notoriety', 0.5);
          lines.push(`${rules.label}: aperta l’opera «${event.label}»${event.late ? ` (${event.late} settimane di ritardo)` : ''}.`);
          chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'town', title: `${inst.name}: aperta l’opera «${event.label}»`, body: `${event.benefit} Costo ${fmt1(event.cost)} punti contro ${fmt1(event.budget)} previsti${event.late ? `, ${event.late} settimane di ritardo` : ''} (simulazione).`, tone: waste ? 'bad' : 'good' });
          if (leads) raise('opera-inaugurazione', { benefit: event.benefit, quality: String(Math.round(event.quality * 100)), cost: fmt1(event.cost), budget: fmt1(event.budget), late: event.late ? `, con ${event.late} settimane di ritardo` : '', dedupe: event.workId });
        } else if (event.type === 'opera-sforamento') {
          if (event.leads) raise('opera-sforamento', { amount: fmt1(event.amount), cost: fmt1(event.cost), dedupe: `${event.workId}|${event.waits}` }, true);
        } else if (event.type === 'opera-sforamento-risolto') {
          if (opposition) add('notoriety', 0.3);
          lines.push(`${rules.label}: l’opera «${event.title}» sfora il preventivo e l’esecutivo corre ai ripari.`);
        } else if (event.type === 'opera-ritardo') {
          if (event.leads) raise('opera-ritardo', { delay: String(event.delay), stage: String(event.stage ?? '').toLowerCase(), dedupe: `${event.workId}|${event.delay}` });
          else if (opposition) { add('notoriety', 0.3); lines.push(`${rules.label}: ritardi all’opera «${event.title}».`); }
        } else if (event.type === 'opera-fondi') {
          if (event.leads) raise('opera-fondi', { need: fmt1(event.need), margin: fmt1(event.margin), dedupe: `${event.workId}|fondi` }, true);
          else if (opposition) add('notoriety', 0.3);
        } else if (event.type === 'opera-protesta') {
          if (event.leads) raise('opera-protesta', { label: event.label, delay: String(event.delay), dedupe: `${event.workId}|${date}` });
          else if (opposition) { add('notoriety', 0.4); lines.push(`${rules.label}: protesta al cantiere «${event.title}».`); }
        } else if (event.type === 'opera-manutenzione') {
          if (event.leads) raise('opera-manutenzione', { condition: String(Math.round(event.condition)), due: fmt1(event.due), dedupe: `${event.workId}|${date}` });
        } else if (event.type === 'opera-tensione') {
          // A work in trouble shakes the groups of the majority (their cohesion, already taken in the council): the line and the memory of it, nothing national.
          const names = event.groups.map(item => item.label).join(', ');
          if (leads || mine) remember(game, { date, kind: 'crisi-governo', text: `${inst.name}: «${event.title}» (${event.why}) scuote la maggioranza`, weight: 0.5 });
          lines.push(`${rules.label}: «${event.title}», ${event.why}: la maggioranza si incrina${names ? ` (${names})` : ''}.`);
          chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: tensioni in maggioranza per «${event.title}»`, body: `${event.why[0].toUpperCase() + event.why.slice(1)}: nella maggioranza cresce il malumore (simulazione).`, tone: 'bad' });
        } else if (event.type === 'opera-degrado') {
          if (leads) { add('reputation', -0.8); remember(game, { date, kind: 'crisi-governo', text: `${inst.name}: l’opera «${event.title}» si degrada per mancata manutenzione`, weight: 0.8 }); }
          chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: «${event.title}» si degrada`, body: 'Senza manutenzione l’opera perde parte dei benefici (simulazione).', tone: 'bad' });
        }
      } else if (event.type === 'cofin-approvato') {
        lines.push(`${rules.label}: via libera al cofinanziamento di «${event.title}» (${event.ownerName}).`);
      } else if (event.type === 'impegno-disatteso') {
        if (leads) { add('reputation', -1.5); lines.push(`${rules.label}: non hai dato seguito alla mozione “${event.title}”.`); }
        else if (event.player) { add('notoriety', 0.6); lines.push(`${rules.label}: la giunta ignora la tua mozione “${event.title}”.`); }
      } else if (event.type === 'impegno-rispettato') {
        if (event.player) { add('influence', 0.8); lines.push(`${rules.label}: la giunta dà seguito alla tua mozione “${event.title}”.`); }
      } else if (event.type === 'bilancio-respinto') {
        if (leads) { add('reputation', -3); remember(game, { date, kind: 'crisi-governo', text: `${rules.label}: bilancio respinto, esercizio provvisorio`, weight: 1 }); }
        lines.push(`${rules.label}: bilancio respinto, esercizio provvisorio.`);
        chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: bilancio respinto`, body: 'Esercizio provvisorio: solo le spese obbligatorie finché il consiglio non approva il bilancio (simulazione).', tone: 'bad' });
      } else if (event.type === 'atto-ritirato') {
        if (event.player) { add('reputation', -0.3); lines.push(`${rules.label}: la tua proposta “${event.title}” è ritirata (${event.reason}).`); }
      } else if (event.type === 'seduta-deserta') {
        lines.push(`${rules.label}: manca il numero legale su “${event.title}”, seduta rinviata.`);
      } else if (event.type === 'commissione-votata') {
        if (event.rapporteur) lines.push(`Commissione ${event.committee}: la tua relazione su “${event.title}” ${event.passed ? 'passa e va in plenaria' : 'è respinta'}.`);
        else if (event.decisive) { add('notoriety', 0.5); lines.push(`Commissione ${event.committee}: il tuo voto è decisivo su “${event.title}”.`); }
      } else if (event.type === 'relazione-votata') {
        // A report of the player judged in plenary (the own-initiative ones are rewarded as the player's proposals).
        if (!event.own) { if (event.passed) { add('influence', 2); add('reputation', 1.5); add('notoriety', 1); } else { add('reputation', -1); add('notoriety', 0.3); } }
        if (event.passed) { remember(game, { date, kind: 'legge', text: `Parlamento europeo: approvata la tua relazione su “${event.title}”`, weight: 0.8 }); gainSector(game, event.area, SECTOR_GAINS.report, { cause: event.title }); }
        lines.push(`Parlamento europeo: la tua relazione “${event.title}” ${event.passed ? 'è approvata in plenaria' : 'è respinta in plenaria'}.`);
      } else if (event.type === 'uscita-maggioranza' && inst.kind !== 'europa') {
        chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: ${event.group} lascia la maggioranza`, body: event.margin < 0 ? 'La giunta non ha più i numeri: l’opposizione prepara la sfiducia.' : 'La maggioranza si assottiglia (simulazione).', tone: 'bad' });
      } else if (event.type === 'minaccia-gruppo') {
        game = addSituationEvent(game, 'crisi-giunta', { instId: inst.id, groupId: event.groupId, group: event.group, institution: rules.label.toLowerCase(), dedupe: `${inst.id}|${event.groupId}|${date}` }, true);
      } else if (event.type === 'scioglimento') {
        const type = ELECTION_OF[inst.kind];
        game = scheduleEarlyLocalElection(game, type, date);
        const why = event.reason === 'bilancio' ? 'dopo il bilancio non approvato' : 'dopo la sfiducia';
        remember(game, { date, kind: inst.executive?.leader === 'player' ? 'crisi-governo' : 'decisione', text: `${rules.label} sciolto ${why}`, weight: inst.executive?.leader === 'player' ? 1.5 : 0.6 });
        if (inst.playerRole || inst.executive?.leader === 'player') { const act = event.reason === 'bilancio' ? null : (inst.acts ?? []).find(item => item.kind === 'sfiducia' && item.stage === 'approvato'), vote = act?.votes?.at?.(-1) ?? null; announceOutcome(game, { id: `esito-scioglimento-${inst.id}-${date}`, kind: 'territorio', tone: inst.playerSide === 'opposizione' && inst.executive?.leader !== 'player' ? 'partial' : 'loss', verdict: event.reason === 'bilancio' ? 'perdita-maggioranza' : 'sfiducia', title: inst.name, headline: event.reason === 'bilancio' ? 'Il bilancio non passa: consiglio sciolto' : 'La sfiducia è approvata', lines: [vote?.yes != null ? `Risultato: ${vote.yes} sì alla sfiducia` : null, 'Arriva un commissario e si torna al voto.', inst.executive?.leader === 'player' ? 'Il tuo mandato alla guida dell’ente finisce oggi.' : 'Il tuo mandato in consiglio finisce oggi.'].filter(Boolean), date, data: vote?.yes != null ? { yes: vote.yes, no: vote.no ?? vote.against ?? null, needed: vote.needed ?? null, total: vote.total ?? null } : null }); }
        game = addDiary(game, { kind: 'territorio', date, title: `${inst.name}: consiglio sciolto, si torna al voto`, lines: [`Elezioni anticipate: ${formatDate(game.elections.find(item => item.type === type && item.status === 'upcoming')?.electionDate ?? date)}.`], tone: 'bad' });
        next = withLocalLevel({ ...next, dataset: closeTermOffices(next.dataset, playerOf(next)?.id, type, date, 'decadenza') });
        if (inst.executive?.leader === 'player') add('reputation', -3);
        chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: consiglio sciolto ${why}`, body: 'Arriva un commissario; si torna al voto in anticipo (simulazione).', tone: 'bad' });
      }
    }
    // The life of the mandate (core/local-life-engine.js): objectives achieved or missed, protests of the territory, initiatives of the opposition.
    for (const event of out.events) {
      if (event.type === 'obiettivo-esito') {
        updated = applyObjectiveOutcome(updated, event);
        const effect = (event.status === 'raggiunto' ? event.reward : event.penalty) ?? {};
        for (const key of ['reputation', 'influence', 'notoriety']) if (effect[key]) add(key, effect[key]);
        lines.push(`${rules.label}${inst.name ? ` (${inst.name})` : ''}: obiettivo ${event.status === 'raggiunto' ? 'raggiunto' : 'mancato'}: ${event.title}.`);
        remember(game, { date, kind: 'decisione', text: `${inst.name}: obiettivo del mandato ${event.status === 'raggiunto' ? 'raggiunto' : 'mancato'}: ${event.title}`, weight: 0.6 });
        chronicle.push({ type: 'chronicle', kind: 'territorio', icon: event.status === 'raggiunto' ? 'trophy' : 'alert', title: `${inst.name}: obiettivo ${event.status === 'raggiunto' ? 'raggiunto' : 'mancato'}`, body: event.title, tone: event.status === 'raggiunto' ? 'good' : 'bad' });
      } else if (event.type === 'protesta-territoriale') {
        lines.push(`${inst.name}: protesta «${event.title}» ${event.where}.`);
        chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'alert', title: `${inst.name}: protesta, ${event.title.toLowerCase()}`, body: `Una manifestazione ${event.where} (simulazione).`, tone: 'bad' });
      } else if (event.type === 'protesta-ignorata') {
        for (const [metric, value] of Object.entries(event.effects?.deltas ?? {})) add(metric, value);
        lines.push(`${inst.name}: la protesta «${event.title}» resta senza risposta.`);
      } else if (event.type === 'iniziativa-opposizione') lines.push(`${inst.name}: ${event.title}.`);
    }
    // The citizens ask for a work where a service of the territory is weak (the start of the chain of the works): at most when the desk has room, and not often.
    if (!only && updated.status === 'active' && updated.kind !== 'europa' && (game.inbox ?? []).length < 4) {
      const asked = workRequestFor(updated, { date, valueOf: area => territoryValue(updated, area, territory) });
      if (asked && seededRandom(`${inst.id}|richiesta|${date}`)() < 0.3) {
        updated = { ...updated, worksRecord: { ...updated.worksRecord, requestAt: date } };
        const own = leads || (updated.playerDelega?.areas ?? []).includes(asked.area);
        game = addSituationEvent(game, own ? 'opera-richiesta' : 'opera-richiesta-consigliere', { area: asked.area, areaLabel: AREA_BY_ID[asked.area]?.label.toLowerCase() ?? asked.area, value: String(asked.value), who: { comune: 'Cittadini e associazioni', provincia: 'Sindaci, scuole e imprese del territorio', regione: 'Cittadini, aziende sanitarie e imprese' }[inst.kind] ?? 'I cittadini', weeks: String(WORK_RULES.requestDueWeeks), place: inst.name, institution: rules.label.toLowerCase(), instId: inst.id, dedupe: `${inst.id}|${asked.area}|${date}` });
      }
    }
    // A council that is dissolved no longer sits: its seats go with it.
    next = { ...next, local: { institutions: localOf(next).institutions.map(item => item.id === inst.id ? (updated.status === 'active' ? updated : { ...updated, roster: null }) : item) } };
  }
  // The co-financing agreements settle once the week of every institution is done: the money crosses two institutions, so it moves here and once.
  const settled = only ? { events: [] } : settleCofinance(localOf(next).institutions, date);
  // The requests of a vote of the old agenda (a default could answer them) are gone: a vote is cast on the open floor.
  game = { ...game, inbox: (game.inbox ?? []).filter(item => item.templateId !== 'voto-consiglio') };
  if (settled.events.length) {
    next = { ...next, local: { institutions: settled.institutions } };
    for (const event of settled.events) {
      const asked = settled.institutions.find(item => item.id === event.ownerId);
      const fine = event.outcome === 'erogato';
      const outcome = fine ? 'versato' : event.outcome === 'rifiutato' ? 'rifiutato' : 'decaduto';
      const detail = fine ? `${event.partnerName} versa ${fmt1(event.partnerPts)} punti del suo margine; a ${event.ownerName} arrivano ${fmt1(event.ownerPts)} punti per l’opera${event.refund ? ` e ${fmt1(event.refund)} tornano al bilancio` : ''} (simulazione).` : `${event.partnerName} non finanzia l’opera: ${event.reason}.`;
      lines.push(`Cofinanziamento di «${event.title}»: ${event.partnerName} ${fine ? 'versa la sua quota' : `non finanzia (${event.reason})`}.`);
      if (asked?.executive?.leader === 'player') {
        if (fine) { add('influence', 0.4); remember(game, { date, kind: 'decisione', text: `${event.ownerName}: cofinanziamento di ${event.partnerName} per «${event.title}»`, weight: 0.5 }); }
        game = addSituationEvent(game, 'cofin-esito', { partner: event.partnerName, work: event.title, outcome, detail, dedupe: `${event.workId}|${event.partnerId}|${outcome}` }, false);
      }
      chronicle.push({ type: 'chronicle', kind: 'territorio', icon: 'town', title: `${event.ownerName}: cofinanziamento ${outcome} per «${event.title}»`, body: `${detail[0].toUpperCase() + detail.slice(1)}`, tone: fine ? 'good' : 'bad' });
    }
  }
  next = pruneSeatPersons(next);
  if (lines.length && game.lastReport) game = { ...game, lastReport: { ...game.lastReport, lines: [...game.lastReport.lines, ...lines.slice(0, 3)] } };
  next = { ...next, game };
  if (chronicle.length && next.world) next = { ...next, world: applyWorldSignals(next.world, chronicle, date) };
  const stats = statsOf(next);
  const changed = Object.fromEntries(Object.entries(deltas).filter(([, value]) => Math.abs(value) >= 0.01).map(([metric, value]) => [metric, roundStat((stats[metric] ?? 50) + value)]));
  if (Object.keys(changed).length) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, ...changed }) } };
  return next;
}
// The decisions of the chain of the public works (the inbox items and the buttons of the works page): the engine changes the institution, the state of the career keeps what it means.
const WORK_ANSWERS = Object.freeze({ 'work-integrate': 'integra', 'work-scale': 'ridimensiona', 'work-suspend': 'sospendi', 'work-commissioner': 'commissario', 'work-wait': 'attendi' });
function workDecision(s, special) {
  const { instId, workId } = special.params ?? {};
  try {
    const inst = findInstitution(s, instId);
    const date = s.clock.currentDate;
    let next = s;
    if (special.type === 'work-request-promise') {
      const area = special.params.area;
      const open = (inst.commitments ?? []).some(item => item.status === 'aperto' && item.area === area);
      if (!open) next = replaceInstitution(next, { ...inst, commitments: [...(inst.commitments ?? []), { id: uniqueId(inst.commitments ?? [], `${inst.id}-impegno-opera-${(inst.commitments ?? []).length + 1}`), actId: null, area, title: `Un’opera su ${special.params.areaLabel ?? area}`, player: true, from: null, since: date, dueAt: advanceDays(date, WORK_RULES.requestDueWeeks * 7), status: 'aperto' }].slice(-12), history: [...inst.history, { date, text: `Impegno con i cittadini: un’opera su ${special.params.areaLabel ?? area} entro ${WORK_RULES.requestDueWeeks} settimane.`, type: 'impegno' }].slice(-40) });
      return next;
    }
    if (special.type === 'work-request-motion') {
      try { next = replaceInstitution(next, proposeLocalAct(inst, special.params.area, date, { category: 'mozione' })); } catch (error) { next = { ...next, ui: { ...next.ui, toast: error.message } }; }
      return next;
    }
    if (special.type.startsWith('work-inaugurate')) {
      const big = special.type === 'work-inaugurate';
      if (next.society && inst.region) next = { ...next, society: regionAttention(next.society, inst.region, big ? 4 : 1.5) };
      const game = deepCopy(next.game);
      remember(game, { date, kind: 'decisione', text: `${inst.name}: ${big ? 'inaugurazione' : 'apertura sobria'} dell’opera «${special.params.work}»`, weight: big ? 0.8 : 0.4 });
      return { ...next, game };
    }
    let out;
    if (WORK_ANSWERS[special.type]) out = settleWorkIssue(inst, workId, WORK_ANSWERS[special.type], date);
    else if (special.type === 'work-refund') out = refundWork(inst, workId);
    else if (special.type === 'work-upkeep-pay') out = payUpkeep(inst, workId);
    else if (special.type.startsWith('work-protest-')) out = answerProtest(inst, workId, { 'work-protest-dialog': 'dialoga', 'work-protest-compensate': 'compensa', 'work-protest-ignore': 'ignora' }[special.type]);
    if (!out) return next;
    next = replaceInstitution(next, out.inst);
    if (special.type === 'work-suspend') { const game = deepCopy(next.game); remember(game, { date, kind: 'decisione', text: `${inst.name}: sospesa l’opera «${out.work.title}»`, weight: 1 }); next = { ...next, game }; }
    return next;
  } catch (error) { return { ...s, ui: { ...s.ui, toast: error.message } }; }
}
// A move of the MEP: a working day and some capital; the result moves the stats, opens or closes an office of the
// committee (level europee: it ends with the European term) and can stay in the political memory.
function europeanMove(instId, key, capital, run, describe) {
  if ((state.game?.resources.politicalCapital ?? 0) < capital) throw new Error(`Servono ${capital} punti di capitale politico.`);
  findInstitution(state, instId);
  let next = withTime(1);
  const date = next.clock.currentDate;
  // Every move of the MEP draws its own chance (the count of the moves made keeps two tries from being the same).
  const moves = findInstitution(next, instId).ep?.moves ?? 0;
  const context = { state: next, influence: statsOf(next).influence ?? 30, date, rand: seededRandom(`${next.career.id}|${instId}|${key}|${date}|${moves}`) };
  const result = run(context);
  const effects = describe(result);
  next = replaceInstitution(next, { ...result.inst, ep: { ...result.inst.ep, moves: moves + 1 } });
  const game = { ...next.game, resources: { ...next.game.resources, politicalCapital: Math.max(0, next.game.resources.politicalCapital - capital) } };
  if (effects.memory) remember(game, { date, ...effects.memory });
  let dataset = next.dataset;
  const player = playerOf(next);
  const roleOffices = item => item.politicianId === player?.id && !item.endDate && item.level === 'europee' && /commissione/i.test(item.title ?? '');
  if (effects.openRole || effects.closeRole) dataset = { ...dataset, offices: dataset.offices.map(item => roleOffices(item) ? { ...item, endDate: date, endReason: 'decadenza' } : item) };
  if (effects.openRole) dataset = { ...dataset, offices: [...dataset.offices, { id: makeId('incarico-simulato'), title: effects.openRole, institution: 'Parlamento europeo', level: 'europee', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: date, endDate: null, source: DATA_SOURCES.SIMULATION }] };
  next = { ...next, dataset, game, parliament: withCapital(next.parliament, game) };
  const stats = statsOf(next);
  const changed = Object.fromEntries(Object.entries(effects.stats ?? {}).map(([metric, value]) => [metric, roundStat((stats[metric] ?? 50) + value)]));
  if (Object.keys(changed).length) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, ...changed }) } };
  state = { ...next, ui: { ...next.ui, toast: effects.toast } };
  persist(); emit();
  return result;
}
// A move of the life of the mandate: spends the days, runs the engine on the institution with the capital of the player, then applies what it asks of the game (the capital, the statistics, the regional effects).
function localLifeMove(instId, days, key, run) {
  findInstitution(state, instId);
  const base = days ? withTime(days) : state;
  const inst = findInstitution(base, instId);
  const capital = base.game?.resources?.politicalCapital ?? 0;
  const date = base.clock.currentDate;
  const out = run(inst, { date, capital, rand: seededRandom(`${base.career.id}|${instId}|${key}|${date}`) });
  let next = replaceInstitution(base, out.inst);
  const game = deepCopy(next.game);
  game.resources.politicalCapital = Math.max(0, capital + (out.effects?.capital ?? 0));
  next = { ...next, game, parliament: withCapital(next.parliament, game) };
  if (out.effects?.regional && next.society && inst.region) next = { ...next, society: scheduleRegionalEffects(next.society, { region: inst.region, indicators: out.effects.regional.indicators, phase: out.effects.regional.phase, lasting: out.effects.regional.lasting, cause: out.effects.regional.cause }) };
  const stats = statsOf(next);
  const changed = Object.fromEntries(Object.entries(out.effects?.deltas ?? {}).filter(([, value]) => Math.abs(value) >= 0.01).map(([metric, value]) => [metric, roundStat((stats[metric] ?? 50) + value)]));
  if (Object.keys(changed).length) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, ...changed }) } };
  state = { ...next, ui: { ...next.ui, toast: out.text ?? 'Fatto' } };
  persist(); emit();
  return { ...out, inst: findInstitution(state, instId) };
}
const findInstitution = (s, instId) => { const inst = localOf(s).institutions.find(item => item.id === instId && item.status === 'active'); if (!inst) throw new Error('L’istituzione non è più attiva.'); return inst; };
const replaceInstitution = (s, inst) => ({ ...s, local: { institutions: localOf(s).institutions.map(item => item.id === inst.id ? inst : item) } });

// ---------- the Chambers at work (lawmaking-engine) ----------
// Every week the Government, the groups and the committees move their bills; approved laws reach the country through
// computeParliamentUpdate; the parties behind them gain or lose visibility; the player is asked how to vote on the
// bills of the own Chamber and answers for the votes cast.
const chambersAtWork = parliament => Boolean(parliament?.chambers?.camera?.groups?.length && parliament?.chambers?.senato?.groups?.length);
const VOTE_WORDS = Object.freeze({ favorevole: 'a favore', contrario: 'contro', astenuto: 'con l’astensione', assente: 'senza partecipare al voto' });
const LINE_WORDS = Object.freeze({ favorevole: 'a favore', contrario: 'contro', astenuto: 'per l’astensione' });
function legislativeEffects(world, before, parliament, date) {
  if (!world) return world;
  const known = new Set((before?.history ?? []).map(entry => entry.id));
  const effects = [];
  for (const entry of (parliament?.history ?? []).filter(item => !known.has(item.id) && item.details?.auto)) {
    const law = parliament.laws.find(item => item.id === entry.details.lawId);
    if (!law?.sponsor || lawCredit(law, parliament) !== 'others') continue;
    // A law approved is visibility for the party that proposed it (the Prime Minister's party for the Government).
    if (entry.type === 'iter-approved' && law.sponsor.partyId) effects.push({ partyId: law.sponsor.partyId, delta: law.kind === 'ddl' ? 0.25 : 0.15, remaining: 4, label: `Approvata la legge “${law.title}”` });
    // A Government text rejected costs the parties of the majority.
    if (entry.type === 'iter-rejected' && law.sponsor.kind === 'governo') for (const partyId of new Set(governingGroups(parliament).map(group => group.partyId).filter(Boolean))) effects.push({ partyId, delta: -0.15, remaining: 3, label: `Il governo battuto su “${law.title}”` });
  }
  return effects.length ? addWorldEffects(world, effects.slice(0, 8), date) : world;
}
const governingGroups = parliament => { const ids = new Set([...(parliament?.government?.coalitionGroupIds ?? []), ...(parliament?.government?.supportingGroupIds ?? [])]); return ['camera', 'senato'].flatMap(chamber => parliament?.chambers?.[chamber]?.groups ?? []).filter(group => ids.has(group.groupId)); };
// What the player's vote costs or earns: the group and the party keep count of dissent, the media of decisive votes.
function playerVoteOutcome(s, event) {
  const dissent = event.choice !== event.line && event.choice !== 'assente';
  const tight = Math.abs(event.yes - event.needed) <= 3;
  const betrayal = dissent && event.confidence && (event.inMajority ?? playerInMajority(s.parliament)) && event.choice !== 'favorevole';
  const partyDelta = betrayal ? -6 : dissent ? -2.5 : event.choice === 'assente' ? (tight ? -1.5 : -0.3) : 0.3;
  const groupDelta = betrayal ? -8 : dissent ? -3 : event.choice === 'assente' ? -1 : 0.8;
  const deltas = {};
  if (dissent) deltas.notoriety = 0.8;
  if (event.decisive) { deltas.notoriety = (deltas.notoriety ?? 0) + 1.5; deltas.influence = 1; }
  let parliament = s.parliament;
  if (parliament?.careerStanding) parliament = { ...parliament, careerStanding: { ...parliament.careerStanding, partySupport: clampTo(parliament.careerStanding.partySupport + groupDelta, 0, 100) } };
  // A deal broken (an amendment obtained in exchange for the vote) is not forgotten by the sponsor.
  const relationDelta = event.dealBroken ? -10 : event.choice === 'favorevole' ? 2 : event.choice === 'contrario' ? -2 : 0;
  if (relationDelta && event.sponsor?.groupId && event.sponsor.groupId !== parliament?.player?.groupId && parliament?.relations?.[event.sponsor.groupId]) parliament = { ...parliament, relations: { ...parliament.relations, [event.sponsor.groupId]: { ...parliament.relations[event.sponsor.groupId], value: clampTo(parliament.relations[event.sponsor.groupId].value + relationDelta, 0, 100) } } };
  let game = deepCopy(s.game);
  if (game.party) game.party.support = clampTo(game.party.support + partyDelta, 0, 100);
  const outcome = event.kind === 'fiducia' ? (event.passed ? 'ottenuta' : 'negata') : event.passed ? (event.finalVote ? 'approvata definitivamente' : 'approvata e trasmessa all’altra Camera') : 'respinta';
  const subject = event.kind === 'fiducia' ? `Fiducia al ${event.title}` : `“${event.title}”`;
  const text = `${event.decisive ? 'Il tuo voto decide: ' : ''}${subject} ${outcome} (${event.yes} sì, soglia ${event.needed}). Hai votato ${VOTE_WORDS[event.choice] ?? event.choice}${dissent ? `, contro la linea del gruppo (${LINE_WORDS[event.line] ?? event.line})` : ''}.`;
  if (dissent || event.decisive || betrayal) remember(game, { date: s.clock.currentDate, kind: dissent ? 'dissenso' : 'voto', text, weight: betrayal ? 1.5 : event.decisive ? 1.2 : 0.6, subject: event.sponsor?.partyId ?? null });
  if (event.dealBroken) remember(game, { date: s.clock.currentDate, kind: 'alleato-tradito', text: `Accordo non rispettato su “${event.title}”`, subject: event.sponsor?.partyId ?? null, weight: 1 });
  if (betrayal || event.decisive || (dissent && event.fromGovernment)) game = addDiary(game, { kind: 'parlamento', date: s.clock.currentDate, title: betrayal ? 'Voti contro la fiducia al governo che sostieni' : event.decisive ? 'Il tuo voto è decisivo' : 'Voti in dissenso dal tuo gruppo', lines: [text], tone: betrayal ? 'bad' : event.decisive ? 'good' : 'neutral' });
  let next = { ...s, parliament, game };
  if (event.decisive || betrayal) next = addTimeline(next, [{ kind: 'legge', title: text, tone: betrayal ? 'bad' : 'good' }]);
  if (next.society && (dissent || event.decisive)) next = { ...next, society: mediaEvent(next.society, { outletId: 'quotidiani', tone: event.decisive ? 0.6 : 0.2, intensity: event.decisive ? 1.2 : 0.6, headline: event.decisive ? `Decisivo il voto di ${playerOf(s)?.displayName ?? 'un parlamentare'} ${event.kind === 'fiducia' ? 'sulla fiducia' : `su “${event.title}”`}` : `${playerOf(s)?.displayName ?? 'Un parlamentare'} vota in dissenso ${event.kind === 'fiducia' ? 'sulla fiducia al governo' : `su “${event.title}”`}`, date: s.clock.currentDate, week: s.game.week.index }) };
  const stats = statsOf(next);
  const changed = Object.fromEntries(Object.entries(deltas).map(([metric, delta]) => [metric, roundStat((stats[metric] ?? 50) + delta)]));
  if (Object.keys(changed).length) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, ...changed }) } };
  return { state: next, line: text };
}
function tickLegislature(input, date) {
  let s = input;
  // no Chambers at work under a form of State without a Parliament (absolute monarchy, dictatorship, junta)
  if (!formAllows(formOf(s), 'parliament')) return s;
  // A career outside Parliament finds the Chambers (and the Government in office) at work all the same.
  if (!s.parliament && realParliamentaryGroups.length && s.game && s.career.status !== 'demo') {
    const created = createParliamentState({ career: { ...s.career, parliamentContext: null }, player: playerOf(s), groups: realParliamentaryGroups, currentDate: date, politicalCapital: s.game.resources.politicalCapital, referenceGovernment });
    s = computeParliamentUpdate(s, withCapital(created, s.game), s.ui.toast);
  }
  const before = s.parliament;
  if (!chambersAtWork(before) || !s.game || s.game.status === 'ended') return s;
  // The Government of a simulated Prime Minister acts first (programme, reshuffles, support, verifica), then the Chambers.
  const cabinet = advanceCabinetWeek(before, { date, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|governo`), world: s.world, society: s.society, playerSecretaryOf: isSecretary(s.game.party) ? s.world?.playerPartyId ?? null : null });
  // The life of the cabinet (cabinet-life-engine.js): evaluations, requests, conflicts, the meeting, the minister who walks out; the Prime Minister decides when it is the player.
  const life = advanceCabinetLife(cabinet.parliament, { date, week: s.game?.week?.index ?? 0, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|squadra`), society: s.society, playerPremier: isPrimeMinister(cabinet.parliament) });
  cabinet.parliament = life.parliament; cabinet.lines = [...cabinet.lines, ...life.lines];
  // The popular initiatives that passed the check of the signatures become real bills (art. 71 Cost.): they follow the iter of every bill (assignment, committee, floor, amendments, votes) and end as the Chambers decide.
  let iniList = s.game?.initiatives ?? [], iniMoved = false;
  for (const item of iniList.filter(entry => entry.status === 'in-parlamento' && !entry.lawId)) {
    const text = (item.articles ?? []).map(entry => `Art. ${entry.n} — ${entry.text}`).join(' ').slice(0, 600);
    const made = introduceInitiativeBill(cabinet.parliament, { id: item.id, title: item.title, summary: text.length >= 12 ? text : `Testo dell’iniziativa popolare «${item.title}».`, area: item.area, date, chamber: item.parliament?.chamber ?? 'camera' });
    cabinet.parliament = made.parliament; iniList = iniList.map(entry => entry.id === item.id ? { ...entry, lawId: made.law.id, iter: 'reale' } : entry); iniMoved = true;
  }
  if (iniMoved) s = { ...s, game: { ...s.game, initiatives: iniList } };
  const out = advanceLegislativeWeek(cabinet.parliament, { date, rand: seededRandom(`${s.career.id ?? 'carriera'}|${date}|camere`), world: s.world, society: s.society });
  let next = out.parliament === before ? s : computeParliamentUpdate(s, withCapital(out.parliament, s.game), s.ui.toast);
  if (next !== s) next = { ...next, world: legislativeEffects(next.world, before, next.parliament, date) };
  const lines = [...cabinet.lines, ...out.lines];
  for (const event of out.events.filter(item => item.type === 'voto-giocatore')) {
    const result = playerVoteOutcome(next, event);
    next = result.state;
    lines.push(result.line);
  }
  { const sync = syncInitiativeBills(next.game, next.parliament, date); if (sync.changed) { next = { ...next, game: sync.game }; lines.push(...sync.lines); if (sync.effects) next = applyStatDeltas(next, sync.effects); } }
  { const week = referendumWeek(next, date); if (week.changed) { next = week.state; lines.push(...week.lines); } }
  { const week = allyActivitiesWeek(next, date); if (week.changed) { next = week.state; lines.push(...week.lines); } }
  let game = next.game;
  // A vote of the player's Chamber opens and waits for the player's own ballot (floor-votes.js): the week says which measure, and where. The requests of the old agenda (a default could answer them) are gone.
  for (const event of out.events.filter(item => item.type === 'votazione-aperta')) lines.unshift(`${event.chamber === 'camera' ? 'Camera dei deputati' : 'Senato della Repubblica'}: si apre la votazione su “${event.title}”. L’Aula attende il tuo voto.`);
  game = { ...game, inbox: (game.inbox ?? []).filter(item => !['voto-aula', 'voto-fiducia'].includes(item.templateId)) };
  for (const event of cabinet.events.filter(item => item.id === 'richiesta-sostegno')) game = addSituationEvent(game, 'richiesta-sostegno', { ...event.params, dedupe: `${next.parliament.government?.id}|${date}` }, true);
  // A confidence vote ahead (a crisis, a new Government): the player decides how to vote.
  const government = next.parliament.government;
  const seat = next.parliament.player;
  // The date the request reached the player: the vote waits for a later close (legislature-engine, parliament-engine).
  let outParliament = next.parliament;
  if (seat?.groupId && government && ['crisis', 'awaiting-confidence'].includes(government.status) && government.primeMinister !== 'player' && government.formedBy !== 'player' && !government.confidenceRequestedAt) outParliament = { ...outParliament, government: { ...outParliament.government, confidenceRequestedAt: date } };
  next = { ...next, parliament: outParliament };
  if (lines.length && game.lastReport) game = { ...game, lastReport: { ...game.lastReport, lines: [...game.lastReport.lines, ...lines.slice(0, 5)] } };
  return { ...next, game, parliament: withCapital(next.parliament, game) };
}
// ---------- activities with the allies (alliance-activities.js) ----------
const allyActivitiesOf = game => game?.allyActivities ?? [];
function allyContext(s, activity) {
  const world = s.world;
  const alliance = world?.alliances?.find(item => item.id === activity.allianceId);
  const partner = activity.partnerId ? world?.parties?.find(item => item.id === activity.partnerId) : null;
  const player = world?.parties?.find(item => item.isPlayer);
  const members = (alliance?.partyIds ?? []).map(id => world.parties.find(item => item.id === id)).filter(item => item && !item.isPlayer);
  const targets = partner ? [partner] : members;
  const relation = targets.length ? targets.reduce((sum, item) => sum + (item.playerRelation ?? 0), 0) / targets.length : 0;
  const compat = player && targets.length ? targets.reduce((sum, item) => sum + (programAnalysisOf(world, player.id, item.id)?.score ?? 0.5), 0) / targets.length : 0.5;
  return { alliance, partner, targets, cohesion: alliance?.cohesion ?? 60, relation, compatibility: compat, partnerLabel: partner?.label ?? null };
}
function allyActivitiesWeek(s, date) {
  const game0 = s.game;
  const open = allyActivitiesOf(game0).filter(allyActivityOpen);
  if (!game0 || !open.length || !s.world) return { state: s, lines: [], changed: false };
  const week = game0.week.index;
  const world = deepCopy(s.world);
  const game = { ...game0 };
  const lines = []; const deltas = {}; let changed = false;
  const list = allyActivitiesOf(game0).map(item => {
    if (!allyActivityOpen(item)) return item;
    const ctx = allyContext({ ...s, world }, item);
    if (!ctx.alliance || ctx.alliance.status !== 'active') { changed = true; const lost = { ...item, status: 'annullata', closedAt: date, text: 'L’alleanza non c’è più: l’attività è annullata.', effects: {} }; lines.push(`${item.label}: l’alleanza non c’è più, l’attività è annullata.`); return lost; }
    const out = resolveAllyActivity(item, { week, date, cohesion: ctx.cohesion, relation: ctx.relation, compatibility: ctx.compatibility, partnerLabel: ctx.partnerLabel });
    if (!out) return item;
    changed = true;
    const e = out.effects;
    if (e.cohesion) ctx.alliance.cohesion = Math.max(0, Math.min(100, Math.round(ctx.alliance.cohesion + e.cohesion)));
    if (e.relation) for (const partner of ctx.targets) { const live = world.parties.find(entry => entry.id === partner.id); if (live) live.playerRelation = Math.max(-100, Math.min(100, Math.round((live.playerRelation ?? 0) + e.relation))); }
    ctx.alliance.history = [...(ctx.alliance.history ?? []), { date, text: out.text }].slice(-12);
    for (const key of ['popularity', 'notoriety', 'reputation']) if (e[key]) deltas[key] = (deltas[key] ?? 0) + e[key];
    lines.push(out.text);
    remember(game, { date, kind: `alleati-${out.activity.status}`, text: out.text, weight: out.tone === 'bad' ? 0.8 : 0.5 });
    game.log = [{ id: `diario-alleati-${item.id}`, week, date, kind: 'carriera', title: out.text, lines: [Object.entries(e).filter(([, value]) => value).map(([key, value]) => `${{ cohesion: 'Coesione', relation: 'Rapporti', popularity: 'Consenso', notoriety: 'Notorietà', reputation: 'Reputazione' }[key]} ${value > 0 ? '+' : ''}${value}`).join(' · ')].filter(Boolean), tone: out.tone, source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])].slice(0, 400);
    return out.activity;
  });
  if (!changed) return { state: s, lines, changed: false };
  game.allyActivities = list.slice(0, 40);
  let state = { ...s, world, game };
  if (Object.keys(deltas).length) state = applyStatDeltas(state, deltas);
  return { state, lines, changed: true };
}
// ---------- referendums (referendum-engine.js) ----------
// The two referendums of the Constitution live in game.referendums: the abrogative one (art. 75) starts from a law in force and, by the signatures route, from a collection of the initiatives page; the
// confirmatory constitutional one (art. 138) is born from a revision approved by the Chambers. Each week this step moves the records, applies what a closed one leaves (the law repealed, the reform in force)
// and tells it once in the diary.
const referendumsOf = game => game?.referendums ?? [];
const REFERENDUM_ELECTORATE = 51000000;
// What every parliamentary group does in the campaign: the majority defends the law it passed (NO) and the opposition asks to repeal it (SÌ); for a constitutional reform, the other way round; some groups choose freely.
// The ten programme themes a law of an area (or a constitutional revision) touches: the position of every party on the theme (alliance-rules.js, from its documented collocazione and the player's compromises) is what decides its stance.
const THEME_OF_AREA = { economia: 'economia', finanze: 'economia', fisco: 'economia', industria: 'economia', commercio: 'economia', pensioni: 'economia', casa: 'economia', welfare: 'economia', lavoro: 'lavoro', sanita: 'sanita', immigrazione: 'immigrazione', cittadinanza: 'diritti', famiglia: 'diritti', giovani: 'diritti', demografia: 'diritti', sicurezza: 'sicurezza', giustizia: 'sicurezza', difesa: 'esteri', esteri: 'esteri', europa: 'europa', energia: 'ambiente', ambiente: 'ambiente', agricoltura: 'ambiente', autonomie: 'istituzioni', pa: 'istituzioni' };
export function referendumTheme(ref, s) {
  if (ref.kind === 'costituzionale') return /giudiziari/i.test(ref.title) ? 'sicurezza' : 'istituzioni';
  const statute = statutesOfParliament(s.parliament).find(item => item.id === ref.target?.statuteId);
  return THEME_OF_AREA[ref.target?.area ?? statute?.area] ?? null;
}
// What every parliamentary group does in the campaign, from the PROGRAMME of its party on the theme of the law: far from the position of the governing parties (who made the law) → YES to the repeal; close → NO; in between → free.
// For a constitutional reform, the other way round (the reform is the governing parties'). A group whose party has no documented position on the theme follows the majority/opposition rule, and the reason is recorded in `basis`.
function referendumStances(s, ref) {
  const parliament = s.parliament;
  const government = parliament?.government;
  const governing = new Set(government && ['active', 'crisis'].includes(government.status) ? [...(government.coalitionGroupIds ?? []), ...(government.supportingGroupIds ?? [])] : []);
  const groups = parliament?.chambers?.camera?.groups ?? [];
  const total = groups.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) || 1;
  const stances = { si: [], no: [], free: [], basis: {} }, weights = { si: 0, no: 0 };
  const theme = referendumTheme(ref, s);
  const world = s.world;
  const partyOf = group => world?.parties?.find(item => item.id === group.partyId) ?? null;
  const governingParties = [...governing].map(id => groups.find(group => group.groupId === id)).filter(Boolean).map(partyOf).filter(Boolean);
  const known = governingParties.map(party => theme ? programPositionOf(world, party, theme) : null).filter(Number.isFinite);
  const reference = known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
  for (const group of groups) {
    const rand = seededRandom(`${ref.id}|${group.groupId}|posizione`);
    const share = (group.simulatedSeats ?? 0) / total;
    const position = theme && world && partyOf(group) ? programPositionOf(world, partyOf(group), theme) : null;
    let side;
    if (Number.isFinite(position) && reference !== null) {
      const distance = Math.abs(position - reference) - (governing.has(group.groupId) ? 1 : 0);   // who governs defends its law unless the programme is far from it
      const far = distance >= 1.5, near = distance <= 0.75;
      side = ref.kind === 'abrogativo' ? (far ? 'si' : near ? 'no' : 'free') : (near ? 'si' : far ? 'no' : 'free');
      stances.basis[group.groupId] = 'programma';
    } else {
      side = rand() < 0.12 ? 'free' : (ref.kind === 'abrogativo' ? !governing.has(group.groupId) : governing.has(group.groupId)) ? 'si' : 'no';
      stances.basis[group.groupId] = 'maggioranza';
    }
    stances[side].push(group.groupId);
    if (side !== 'free') weights[side] += share;
  }
  const own = parliament?.player?.groupId;
  if (own && ref.side && !stances[ref.side].includes(own)) { for (const key of ['si', 'no', 'free']) stances[key] = stances[key].filter(id => id !== own); stances[ref.side].push(own); }
  return { stances, weights };
}
export const referendumStancesOf = referendumStances;
// A revision proposed by the player: the group of the proposer brings its seats (when it is not already in the majority) and the player's influence adds a little.
function referendumBackingFor(s, item) {
  const base = referendumBacking(s);
  if (item?.proposedBy !== 'giocatore') return base;
  const seat = s.parliament?.player;
  const bonus = chamber => { const rows = s.parliament?.chambers?.[chamber]?.groups ?? []; const total = rows.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) || 1; const own = rows.find(group => group.groupId === seat?.groupId); const governing = s.parliament?.government ? [...(s.parliament.government.coalitionGroupIds ?? []), ...(s.parliament.government.supportingGroupIds ?? [])].includes(seat?.groupId) : false; return (own && !governing ? (own.simulatedSeats ?? 0) / total : 0) + playerStat(s, 'influence', 50) / 1000; };
  return { camera: Math.min(0.95, base.camera + bonus('camera')), senato: Math.min(0.95, base.senato + bonus('senato')) };
}
function referendumBacking(s) {
  const parliament = s.parliament;
  const government = parliament?.government;
  const governing = new Set(government && ['active', 'crisis'].includes(government.status) ? [...(government.coalitionGroupIds ?? []), ...(government.supportingGroupIds ?? [])] : []);
  const share = chamber => { const rows = parliament?.chambers?.[chamber]?.groups ?? []; const total = rows.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) || 1; return rows.filter(group => governing.has(group.groupId)).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) / total; };
  return { camera: share('camera') || 0.52, senato: share('senato') || 0.52 };
}
function referendumWeek(s, date) {
  const game0 = s.game;
  if (!game0 || game0.status === 'ended') return { state: s, lines: [], changed: false };
  let list = referendumsOf(game0);
  const lines = []; let changed = false;
  const week = game0.week.index;
  // a new constitutional revision of the Chambers (rare, one at a time)
  const born = maybeRevision({ ...game0, referendums: list }, { date, week, id: s.career.id ?? 'carriera', backing: referendumBacking(s) });
  if (born) { list = [born, ...list]; changed = true; lines.push(`Il Parlamento avvia la revisione costituzionale «${born.title}» (art. 138 Cost.).`); }
  if (!list.some(referendumActive)) return changed ? { state: { ...s, game: { ...game0, referendums: list } }, lines, changed } : { state: s, lines, changed };
  let state = s;
  const deltas = {}; const statuteChanges = []; const reforms = [];
  list = list.map(original => {
    let item = original;
    if (!referendumActive(item)) return item;
    // the signatures route of the abrogative request: the collection of the initiatives page closes with the deposit
    if (item.kind === 'abrogativo' && item.phase === 'raccolta') {
      const ini = (game0.initiatives ?? []).find(entry => entry.id === item.initiativeId);
      if (ini?.status === 'depositata') { const called = (state.game.elections ?? []).filter(e => e.type === 'politiche' && e.windowOpensAt && e.windowOpensAt <= date).map(e => e.windowOpensAt).sort().at(-1) ?? null; item = fileReferendumRequest(item, { date, valid: ini.verification?.valid ?? ini.signatures?.total ?? 0, chambersEnd: state.national?.legislature?.naturalEnd ?? null, electionsCalled: called }); changed = true; lines.push(`Referendum «${item.target.title}»: ${item.status === 'respinto' ? item.outcome : item.steps?.[0]?.text ?? ''}`); }
      else if (ini && ['respinta', 'fallita', 'ritirata'].includes(ini.status)) { item = { ...item, status: 'fallito', phase: 'concluso', closedAt: date, outcome: ini.status === 'respinta' ? 'Le firme valide non bastano: il deposito è respinto e il referendum non si fa.' : ini.status === 'fallita' ? 'La raccolta delle 500.000 firme non è riuscita nei tempi.' : 'La raccolta è stata ritirata.', steps: [{ date, text: 'La raccolta si è chiusa senza il deposito.', phase: 'concluso' }, ...(item.steps ?? [])] }; changed = true; lines.push(`Referendum «${item.target.title}»: ${item.outcome}`); return item; }
      else return item;
    }
    if (item.kind === 'costituzionale' && item.phase === 'richiesta' && !item.request) {
      const ini = (game0.initiatives ?? []).find(entry => entry.constitutionalFor === item.id && entry.status === 'depositata');
      if (ini) { try { item = requestConstitutional(item, { route: 'firme', date, week, valid: ini.verification?.valid ?? ini.signatures?.total ?? 0 }).referendum; changed = true; lines.push(`Referendum sulla riforma «${item.title}»: depositate le 500.000 firme.`); } catch { /* the term is over: the engine tells it */ }
      }
    }
    const picked = item.phase === 'prima' || item.phase === 'pausa' || item.phase === 'richiesta' || item.phase === 'campagna' || item.phase === 'deposito' || item.phase === 'cassazione' || item.phase === 'corte';
    if (!picked) return item;
    const { stances, weights } = referendumStances(state, item);
    const salience = Math.min(0.95, 0.3 + seededRandom(`${item.id}|salienza`)() * 0.4 + playerStat(state, 'notoriety', 20) / 400);
    const out = advanceReferendum(item, { date, week, salience, stances, weights, electorate: REFERENDUM_ELECTORATE, backing: referendumBackingFor(state, item) });
    if (out.changed || out.lines.length) changed = true;
    lines.push(...out.lines);
    item = out.referendum;
    if (out.effects) {
      for (const key of ['reputation', 'popularity', 'notoriety']) if (out.effects[key]) deltas[key] = (deltas[key] ?? 0) + out.effects[key];
      if (out.effects.statute) statuteChanges.push({ ...out.effects.statute, date, title: item.target?.title });
      if (out.effects.constitutional) reforms.push({ id: item.id, title: item.title, date, carried: out.effects.constitutional.carried, noReferendum: Boolean(out.effects.constitutional.noReferendum), result: item.result ?? null });
    }
    return item;
  });
  if (!changed) return { state: s, lines, changed: false };
  list = [...list.filter(referendumActive), ...list.filter(item => !referendumActive(item)).slice(0, 30)];   // the concluded ones are kept (a history), the oldest go after thirty
  let game = { ...game0, referendums: list };
  game.log = [...list.filter(item => item.closedAt === date).map(item => ({ id: `diario-referendum-${item.id}-${date}`, week, date, kind: 'carriera', title: `Referendum${item.kind === 'costituzionale' ? ' costituzionale' : ' abrogativo'}: ${item.kind === 'abrogativo' ? item.target.title : item.title}`, lines: [item.outcome], tone: item.carried ? 'good' : 'neutral', source: DATA_SOURCES.SIMULATION })), ...(game.log ?? [])].slice(0, 400);
  for (const item of list.filter(entry => entry.closedAt === date)) {
    remember(game, { date, kind: `referendum-${item.status}`, text: item.outcome, weight: item.side ? 1 : 0.5 });
    const r = item.result; if (!r) continue;
    const quorum = item.kind === 'abrogativo', side = item.side === 'si' || item.side === 'favorevole' ? true : item.side === 'no' || item.side === 'contrario' ? false : null, title = item.kind === 'abrogativo' ? item.target.title : item.title, pct = value => `${String(value).replace('.', ',')}%`;
    announceOutcome(game, { id: `esito-referendum-${item.id}`, kind: 'referendum', tone: side == null ? 'partial' : side === item.carried ? 'win' : 'loss', verdict: item.carried ? 'approvazione' : 'bocciatura', title: quorum ? 'Referendum abrogativo' : 'Referendum costituzionale', headline: item.carried ? `Vince il Sì: «${title}»` : quorum && !r.quorumReached ? `Quorum mancato: «${title}»` : `Vince il No: «${title}»`,
      lines: [`Risultato: ${pct(r.yes)} Sì, ${pct(r.no)} No`, `Affluenza: ${pct(r.turnout)}${quorum ? (r.quorumReached ? ', quorum raggiunto' : ', sotto il quorum del 50%') : ''}`, side == null ? 'Non avevi preso posizione.' : side === item.carried ? 'È la posizione che hai sostenuto.' : 'Avevi sostenuto la posizione opposta.'], date, data: { rows: [{ label: 'Sì', value: r.yes, mine: side === true }, { label: 'No', value: r.no, mine: side === false }], unit: '%', turnout: r.turnout, quorum: quorum ? 50 : null } });
  }
  state = { ...s, game };
  let parliament = state.parliament;
  if (parliament && statuteChanges.length) {
    let statutes = statutesOfParliament(parliament);
    for (const change of statuteChanges) statutes = statutes.map(item => item.id === change.id ? (change.status === 'abrogata' ? { ...item, status: 'abrogata', repealedAt: date, repealedBy: 'referendum abrogativo' } : { ...item, amendedAt: date, amendments: [...(item.amendments ?? []), { date, title: 'Referendum abrogativo (parziale)', text: change.by }] }) : item);
    parliament = { ...parliament, statutes };
    for (const change of statuteChanges) parliament = recordParliament(parliament, date, 'legge-abrogata', `Referendum abrogativo: «${change.title}» è ${change.status === 'abrogata' ? 'abrogata' : 'abrogata in parte'}.`, { source: DATA_SOURCES.SIMULATION });
  }
  if (state.society && statuteChanges.length) for (const change of statuteChanges) state = { ...state, society: repealMeasure(state.society, change.title, change.status === 'abrogata' ? 1 : 0.5) };
  if (parliament && reforms.length) parliament = { ...parliament, constitutionalReforms: [...reforms.map(item => ({ ...item, source: DATA_SOURCES.SIMULATION })), ...(parliament.constitutionalReforms ?? [])].slice(0, 30) };
  state = { ...state, parliament: parliament ?? state.parliament };
  if (Object.keys(deltas).length) state = applyStatDeltas(state, deltas);
  return { state, lines, changed: true };
}
// The laws a referendum could repeal (those in force) and what the Constitution excludes; the player-facing page asks the store for these.
function referendumTargets(s) {
  const taken = new Set(referendumsOf(s.game).filter(item => item.kind === 'abrogativo' && referendumActive(item)).map(item => item.target?.statuteId));
  return statutesOfParliament(s.parliament).filter(item => item.status === 'vigente').map(item => ({ statuteId: item.id, title: item.title, area: item.area, instrument: item.instrument, kind: item.kind, approvedAt: item.approvedAt, taken: taken.has(item.id), excluded: late.referendum().EXCLUDED.filter(rule => rule.test({ title: item.title, area: item.area, kind: item.kind })).map(rule => rule.label) }));
}
// What happens to an initiative whose text is a bill of the Chambers: the stage of the bill is the stage of the initiative, and its end (approved, rejected, lapsed) is the end of the initiative, told once.
const INITIATIVE_STAGE_OF_LAW = { proposal: 'assegnata', commission: 'commissione', amendments: 'commissione', 'other-chamber': 'aula', 'final-vote': 'aula' };
function syncInitiativeBills(game, parliament, date) {
  const list = game?.initiatives ?? [];
  if (!list.some(item => item.status === 'in-parlamento' && item.lawId)) return { game, changed: false, lines: [], effects: null };
  const lines = []; let effects = null; let changed = false;
  const initiatives = list.map(item => {
    if (item.status !== 'in-parlamento' || !item.lawId) return item;
    const st = lawState(parliament, item.lawId);
    if (!st) return item;
    if (st.open) {
      const stage = INITIATIVE_STAGE_OF_LAW[st.stage] ?? item.parliament?.stage;
      if (stage === item.parliament?.stage) return item;
      changed = true; lines.push(`«${item.title}»: ${st.stage === 'proposal' ? 'assegnata alla commissione' : stage === 'aula' ? 'in Aula' : 'esame in commissione'}.`);
      return { ...item, parliament: { ...item.parliament, stage, chamber: st.chamber ?? item.parliament?.chamber }, history: [{ date, text: `Il disegno di legge è ${stage === 'aula' ? 'in Aula' : 'in esame in commissione'}.` }, ...(item.history ?? [])].slice(0, 40) };
    }
    changed = true;
    const approved = st.stage === 'approved';
    const done = { ...item, status: approved ? 'approvata' : 'archiviata', closedAt: date, outcome: approved ? 'Il Parlamento ha approvato il testo (anche con modifiche): è una vittoria della raccolta, e la legge entra nell’ordinamento.' : st.stage === 'rejected' ? 'Il Parlamento ha respinto il testo in votazione: l’iniziativa è archiviata. Si può ripresentare.' : 'Il testo è decaduto in commissione senza arrivare al voto: l’iniziativa è archiviata. Si può ripresentare.' };
    done.history = [{ date, text: done.outcome }, ...(done.history ?? [])].slice(0, 40);
    const ending = initiativeEnding(done);
    if (ending) effects = { reputation: (effects?.reputation ?? 0) + ending.reputation, popularity: (effects?.popularity ?? 0) + ending.popularity, notoriety: (effects?.notoriety ?? 0) + ending.notoriety };
    lines.push(approved ? `Il Parlamento ha approvato il testo di «${item.title}»: è una vittoria della raccolta.` : `«${item.title}»: ${done.outcome}`);
    return done;
  });
  if (!changed) return { game, changed: false, lines: [], effects: null };
  const next = { ...game, initiatives };
  for (const item of initiatives) if (item.closedAt === date && item.lawId) { remember(next, { date, kind: `iniziativa-${item.status}`, text: item.outcome, weight: item.status === 'approvata' ? 0.9 : 0.6 }); next.log = [{ id: `diario-iniziativa-${item.id}-${date}`, week: next.week.index, date, kind: 'carriera', title: `Iniziativa «${item.title}»: ${item.status === 'approvata' ? 'approvata dal Parlamento' : 'archiviata'}`, lines: [item.outcome], tone: item.status === 'approvata' ? 'good' : 'bad', source: DATA_SOURCES.SIMULATION }, ...(next.log ?? [])].slice(0, 400); }
  return { game: next, changed: true, lines, effects };
}
function nationalFormationOpen(s) {
  const formation = s.national?.formation;
  return Boolean(formation && !['completata', 'fallita'].includes(formation.phase));
}
function addDiary(game, entry) {
  return { ...game, log: [{ id: uniqueId(game.log ?? [], `diario-${entry.kind}-${entry.date}-${(game.log ?? []).length}`), week: game.week.index, tone: 'neutral', lines: [], source: DATA_SOURCES.SIMULATION, ...entry }, ...(game.log ?? [])].slice(0, 40) };
}
// Seats of the coalitions (or lists) in one chamber, as a short line.
function seatsLine(result, chamber, labelOf) {
  const data = result?.[chamber];
  if (!data) return '';
  const blocs = [...data.coalitions.map(row => ({ label: labelOf(row.id), seats: row.seats })), ...data.parties.filter(row => !row.coalitionId).map(row => ({ label: labelOf(row.id), seats: row.seats }))].filter(row => row.seats > 0).sort((a, b) => b.seats - a.seats);
  return `${chamber === 'camera' ? 'Camera' : 'Senato'}: ${blocs.map(row => `${row.label} ${row.seats}`).join(' · ')} (maggioranza ${data.majority})`;
}
// The short record of a vote kept in the history of the national state.
function voteSummary(result, labelOf) {
  if (result.type === 'europee') return { id: result.id, type: 'europee', date: result.date, turnout: result.turnout, model: result.model, lists: result.national.filter(row => row.seats > 0).map(row => ({ id: row.id, label: row.label, share: row.share, seats: row.seats })), source: DATA_SOURCES.SIMULATION };
  return {
    id: result.id, type: 'politiche', date: result.date, turnout: result.turnout, model: result.model, winner: result.winner, winnerLabel: result.winner ? labelOf(result.winner) : null, largest: result.largest, hung: result.hung,
    coalitions: ['camera', 'senato'].reduce((out, chamber) => ({ ...out, [chamber]: result[chamber].coalitions.map(row => ({ id: row.id, label: labelOf(row.id), seats: row.seats, share: row.share })) }), {}),
    lists: result.national.slice(0, 12).map(row => ({ id: row.id, label: row.label, share: row.share, seats: (result.camera.parties.find(item => item.id === row.id)?.seats ?? 0) + (result.senato.parties.find(item => item.id === row.id)?.seats ?? 0) })),
    source: DATA_SOURCES.SIMULATION
  };
}

// The votes of the lists: the valid ballots of the electorate of the map shared by percentage in whole numbers that add up to them (a row «Altre liste» holds the lists not shown); without the map, a declared scale of 100,000.
// The line under a national count: valid votes, voters, electors and residents (four different numbers); without the map, the declared scale.
const ballotLabelOf = vote => vote?.electorate && !vote.electorate.normalized
  ? `Voti validi: ${vote.electorate.valid.toLocaleString('it-IT')} su ${vote.electorate.voters.toLocaleString('it-IT')} votanti (affluenza ${(vote.electorate.turnoutActual ?? vote.turnout).toLocaleString('it-IT')}%${Number.isFinite(vote.electorate.turnoutActual) && Math.abs(vote.electorate.turnoutActual - vote.turnout) >= 0.05 ? `, richiesta ${vote.turnout.toLocaleString('it-IT')}%` : ''}; iscritti ${vote.electorate.electors.toLocaleString('it-IT')}${vote.electorate.residents ? `; residenti ${vote.electorate.residents.toLocaleString('it-IT')}` : ''})`
  : 'Dati della mappa elettorale non disponibili: percentuali su una scala di 100.000 schede, non sono elettori';
// The player's campaign in the general election: the seats come from the vote on the real map, so the campaign's own
// count is replaced by the national one (lists, regions, the player's district and constituency). null: keep it.
function politicheCampaignResult(campaign, vote, { outcome, regions, forceId, chamber, labelOf }) {
  const data = vote[chamber] ?? vote.camera;
  if (!outcome || !forceId || !(forceId in (data.shares ?? {}))) return null;
  const result = deepCopy(campaign.result);
  const player = campaign.playerCandidateId;
  const idOf = id => id === forceId ? player : id;
  const ids = [...new Set([...Object.keys(data.shares).filter(id => id !== 'altri'), ...data.parties.map(row => row.id)])];
  const rows = ids.map(id => ({ id, share: data.shares[id] ?? 0, row: data.parties.find(item => item.id === id) ?? null }))
    .filter(item => item.id === forceId || item.row?.seats || item.share >= 0.5).sort((a, b) => b.share - a.share || (b.row?.seats ?? 0) - (a.row?.seats ?? 0));
  result.groups = rows.map(item => ({ id: idOf(item.id), candidateId: item.id === forceId ? player : null, label: labelOf(item.id), percent: item.share, votes: 0, seats: item.row?.seats ?? 0, districtSeats: item.row?.uni ?? 0, proportionalSeats: (item.row?.prop ?? 0) + (item.row?.estero ?? 0), partyIds: [item.id], coalitionId: vote.coalitions.find(coalition => coalition.partyIds.includes(item.id))?.id ?? null }));
  result.groups = withVotes(result.groups, vote?.electorate?.valid ?? 100000);
  result.territories = regions.map(region => {
    const groups = region.ranking.slice(0, 5).map(([id, share]) => ({ id: idOf(id), candidateId: id === forceId ? player : null, label: labelOf(id), percent: share }));
    if (!groups.some(item => item.candidateId === player)) groups.push({ id: player, candidateId: player, label: labelOf(forceId), percent: region.shares[forceId] ?? 0 });
    const position = region.ranking.findIndex(([id]) => id === forceId) + 1;
    return { territoryId: `regione-${region.region}`, name: region.region, weight: region.weight, groups, winnerId: idOf(region.ranking[0]?.[0] ?? null), playerPosition: position || null };
  });
  const own = result.groups.find(item => item.id === player);
  const share = data.shares[forceId] ?? 0;
  const uninominale = campaign.candidacy?.role === 'uninominale' && outcome.district;
  Object.assign(result, {
    playerShare: share, playerVotes: own.votes, playerSeats: own.seats, winnerGroupId: result.groups[0]?.id ?? null, turnout: vote.turnout, electorate: vote.electorate ?? null, totalBallots: vote.electorate?.valid ?? 100000, ballotLabel: ballotLabelOf(vote), model: vote.model, seatRule: SEAT_RULE_2022, runoffResults: null, firstRound: null,
    personal: {
      code: outcome.code, mandate: outcome.mandate, via: outcome.via ?? null, side: null, position: uninominale ? outcome.district.position : rows.findIndex(item => item.id === forceId) + 1,
      threshold: outcome.threshold, belowThreshold: outcome.belowThreshold, constituency: outcome.constituency ? { seats: outcome.constituency.seats, name: outcome.constituency.name, localShare: null } : null,
      district: uninominale ? { name: `${outcome.district.name} (${outcome.district.code})`, position: outcome.district.position, share: outcome.district.share ?? 0, winnerId: outcome.district.winner, margin: outcome.district.margin, winner2022: outcome.district.winner2022 } : null
    },
    personalMandate: outcome.mandate,
    national: { resultId: vote.id, winner: vote.winner, winnerLabel: vote.winner ? labelOf(vote.winner) : null, hung: vote.hung, camera: seatsLine(vote, 'camera', labelOf), senato: seatsLine(vote, 'senato', labelOf), forceId, source: DATA_SOURCES.SIMULATION }
  });
  result.objectiveMet = campaign.objective === 'win' ? outcome.mandate : campaign.objective === 'threshold' ? own.seats > 0 || share >= 10 : share >= 12 || outcome.mandate;
  result.description = result.objectiveMet ? 'Obiettivo raggiunto.' : 'Obiettivo non raggiunto.';
  result.outcome = classifyOutcome(campaign, result);
  return result;
}
// The same for the European election: national seats, the player's circoscrizione and the preferences inside the list.
function europeanCampaignResult(campaign, vote, { forceId, region, labelOf }) {
  const row = vote.national.find(item => item.id === forceId);
  if (!row || campaign.candidacy?.role !== 'eurodeputato' || campaign.nomination?.status === 'excluded') return null;
  const result = deepCopy(campaign.result);
  const player = campaign.playerCandidateId;
  const idOf = id => id === forceId ? player : id;
  result.groups = vote.national.filter(item => item.id === forceId || item.seats || item.share >= 0.5).map(item => ({ id: idOf(item.id), candidateId: item.id === forceId ? player : null, label: item.label, percent: item.share, votes: 0, seats: item.seats, partyIds: [item.id] }));
  result.groups = withVotes(result.groups, vote?.electorate?.valid ?? 100000);
  result.territories = vote.areas.map(area => {
    const shares = area.shares ?? Object.fromEntries(vote.national.map(item => [item.id, item.share]));
    const ranking = Object.entries(shares).sort((a, b) => b[1] - a[1]);
    const groups = ranking.slice(0, 5).map(([id, share]) => ({ id: idOf(id), candidateId: id === forceId ? player : null, label: labelOf(id), percent: share }));
    if (!groups.some(item => item.candidateId === player)) groups.push({ id: player, candidateId: player, label: row.label, percent: shares[forceId] ?? 0 });
    return { territoryId: `circoscrizione-${area.id}`, name: EU_AREA_LABELS[area.id] ?? area.id, weight: area.seats, groups, winnerId: idOf(ranking[0]?.[0] ?? null), playerPosition: ranking.findIndex(([id]) => id === forceId) + 1 || null };
  });
  const home = europeanListSeats(vote, { forceId, region });
  const threshold = LEGISLATURE_RULES.european.threshold;
  const belowThreshold = row.share < threshold;
  const preference = preferenceStanding(campaign, home.seats);
  const code = belowThreshold ? 'sotto-soglia' : home.seats > 0 && preference.rank <= home.seats ? 'eletto-lista' : home.seats > 0 && preference.rank === home.seats + 1 ? 'primo-non-eletto' : home.seats > 0 ? 'non-eletto' : 'sconfitta';
  const mandate = code === 'eletto-lista';
  const own = result.groups.find(item => item.id === player);
  Object.assign(result, {
    playerShare: row.share, playerVotes: own.votes, playerSeats: row.seats, winnerGroupId: result.groups[0]?.id ?? null, turnout: vote.turnout, electorate: vote.electorate ?? null, totalBallots: vote.electorate?.valid ?? 100000, ballotLabel: ballotLabelOf(vote), model: vote.model, seatRule: SEAT_RULE_EU, runoffResults: null, firstRound: null,
    personal: { code, mandate, via: mandate ? 'lista' : null, side: null, position: vote.national.findIndex(item => item.id === forceId) + 1, threshold, belowThreshold, preference: { ...preference, area: EU_AREA_LABELS[home.area] ?? home.area } },
    personalMandate: mandate,
    national: { resultId: vote.id, forceId, source: DATA_SOURCES.SIMULATION }
  });
  result.objectiveMet = campaign.objective === 'win' ? mandate : campaign.objective === 'threshold' ? row.share >= threshold : row.share >= 12 || mandate;
  result.description = result.objectiveMet ? 'Obiettivo raggiunto.' : 'Obiettivo non raggiunto.';
  result.outcome = classifyOutcome(campaign, result);
  return result;
}
// The campaign closed by a national vote carries the national result and the link to it.
function withNationalResult(campaign, result, link) {
  if (!result) return { ...campaign, national: link };
  const opening = campaign.partyImpact?.openingConsensus ?? campaign.expectation?.share ?? result.playerShare;
  const history = campaign.history?.[0]?.type === 'risultato' ? [{ ...campaign.history[0], text: result.outcome?.label ?? campaign.history[0].text }, ...campaign.history.slice(1)] : campaign.history;
  return { ...campaign, result, history, national: link, partyImpact: { ...campaign.partyImpact, electionResult: result.playerShare, consensusChange: round2(result.playerShare - opening), outcome: result.objectiveMet ? 'obiettivo-raggiunto' : 'obiettivo-non-raggiunto' } };
}

// The lists of the player's own campaign as the national count reads them (the vote of a campaign is that campaign's, on the same base as its projection and its polls); null when the
// player does not run. The player's list is the force of the world he stands for, whatever the id the campaign gave to his party.
function campaignLists(campaign, forceId) {
  if (!campaign || campaign.status !== 'finished' || !NATIONAL_TYPES.includes(campaign.electionType)) return null;
  const lists = nationalListShares(campaign);
  if (!lists) return null;
  if (forceId && !(forceId in lists.shares) && Number.isFinite(lists.player)) { lists.shares[forceId] = lists.player; lists.others = round2(Math.max(0, lists.others - lists.player)); }
  return lists;
}
// The general election: the country votes on the real map, the new Chambers open, the formation of the Government
// starts. campaign: the player's own campaign (its performance moves the player's district and, for the leader, the
// party), null when the player does not run. number: the legislature the vote opens.
// The force the player's campaign stands for in a national vote: his party, or the one that took him on its lists without its card (candidacy-routes.js, «alleanza»).
const campaignForce = (s, campaign) => (campaign?.candidacyRoute?.route === 'alleanza' ? campaign.candidacyRoute.deal?.partnerId : null) ?? s.world?.playerPartyId ?? null;
// The movement of the player has no force in the world: its own count keeps the shares, the seats of every list are the ones of the vote of the country (one count, one Chamber).
function withVoteSeats(campaign, data) {
  const seatsOf = id => data?.parties?.find(item => item.id === id)?.seats ?? 0, groups = campaign.result.groups.map(row => { const own = row.candidateId === campaign.playerCandidateId || row.id === campaign.playerCandidateId; const seats = own ? seatsOf('lista:giocatore') : seatsOf(row.partyIds?.[0]); return { ...row, seats }; });
  return { ...campaign.result, groups, playerSeats: seatsOf('lista:giocatore') };
}
const outsiderLabel = (s, campaign) => campaign.solo ? `${playerOf(s)?.displayName ?? 'Candidato'} (indipendente)` : `Movimento ${String(playerOf(s)?.displayName ?? '').split(' ').at(-1)}`.trim();
function holdPolitiche(s, national, { campaign, date, number }) {
  const geography = electoralGeography;
  const forceId = campaignForce(s, campaign);
  const force = forceId ? voteForces(s.world).forces.find(item => item.id === forceId) : null;
  const lists = campaignLists(campaign, forceId);
  const home = homePlace(s);
  const districts = homeDistricts(geography, { municipalityCode: home.municipalityCode, region: home.region, seed: s.career.id ?? seedOf(s) });
  const role = campaign?.candidacy?.role ?? null;
  const chamber = PARLIAMENTARY_CAMPAIGN_ROLES[role] ?? null;
  const secretary = isSecretary(s.game?.party);
  let next = s;
  let world = s.world;
  let votePlayer = null;
  if (force) {
    // How the campaign went against the expectations: it moves the own district and, for the party leader, the party.
    // (when the vote is the one of that campaign the national shares already contain how it went: it is not added to the party a second time, and the own district keeps only the personal pull)
    const expected = campaign?.expectation?.share ?? campaign?.preparation?.pollShare ?? null;
    const performance = campaign?.result && expected !== null && !lists ? campaign.result.playerShare - expected : 0;
    const stats = statsOf(s);
    const pull = round2(clampTo(performance * (secretary ? 0.15 : 0.04), secretary ? -1.5 : -0.4, secretary ? 1.5 : 0.4));
    if (pull) world = addWorldEffects(world, [{ partyId: forceId, delta: pull, remaining: 1, label: 'La campagna elettorale del partito', unscaled: true }], date);
    const candidate = Boolean(chamber && campaign.nomination?.status !== 'excluded' && campaign.candidates?.find(item => item.isPlayer)?.status !== 'eliminated');
    votePlayer = {
      forceId, region: home.region, districts: { camera: districts?.camera?.id ?? null, senato: districts?.senato?.id ?? null }, uninominale: role === 'uninominale' ? 'camera' : null,
      chamber: chamber ?? 'camera', candidate, listPosition: campaign?.candidacy?.listPosition ?? 1, leader: secretary,
      boost: candidate ? round2(clampTo(performance * 0.3 + ((stats.notoriety ?? 20) - 40) / 40 + ((stats.popularity ?? 45) - 45) / 50, -3, 4)) : 0
    };
  }
  const coalitions = national.campaign?.coalitions?.length ? national.campaign.coalitions : buildCoalitions(world, { playerChoice: national.campaign?.playerChoice ?? null, election: nationalElectionOf(s, national.campaign) });
  const vote = runNationalVote({ geography, world, coalitions, date, seed: s.career.id ?? seedOf(s), player: votePlayer, line: national.campaign?.line ?? null, participation: s.society?.participation ?? 60, lists });
  const labelOf = nationalLabel({ world }, vote);
  const outcome = votePlayer?.candidate ? politicheOutcome(vote, votePlayer, { geography }) : null;
  // Who won a seat outside every list of the vote (alone in the district, or with a movement of his own) takes it in the Chambers too: the totals do not change.
  if (!forceId && campaign?.result?.personalMandate) seatOutsider(vote, { chamber: chamber ?? 'camera', label: outsiderLabel(s, campaign), seats: campaign.solo ? 1 : Math.max(1, campaign.result.playerSeats ?? 1), share: campaign.result.playerShare ?? 0, districtId: campaign.solo?.districtId ?? null, geography });
  // The terms the player's party obtained entering a coalition are read against what the vote shows (leadership, programme, candidacies, vetoes).
  const quotas = Object.assign({}, ...coalitions.map(coalition => candidacyQuotas(coalition, vote.camera.shares, vote.camera.collegi?.length ?? 0)));
  const terms = settleElectoralTerms(world, { coalitions, quotas, date, election: nationalElectionOf(s, national.campaign) });
  world = terms.world;
  const regions = regionalBreakdown(vote, geography, chamber ?? 'camera');
  // A seat held by a player who did not run ends with the legislature.
  next = { ...next, world };
  for (const item of terms.settled.filter(entry => entry.term.partyId === world.playerPartyId && entry.outcome !== 'decaduto')) next = rememberFact(next, item.outcome === 'mantenuto' ? { kind: 'alleanza', text: item.text, partyId: item.promisorId, subject: item.promisorId, weight: 1 } : { kind: 'alleato-tradito', text: item.text, partyId: item.promisorId, subject: item.promisorId, weight: 1.5 });
  if (!campaign && next.career.parliamentContext) next = endMandate(next, 'Fine della legislatura');
  // The new Chambers and their groups; the outgoing Government stays for current business.
  const groups = legislatureGroups(vote, { number, date, world });
  const parliament = openLegislature(normalizeParliamentState(next.parliament ?? {}), { result: vote, number, date, groups, world });
  next = computeParliamentUpdate(next, withCapital(parliament, next.game), next.ui.toast);
  const compact = compactResult(vote);
  const headline = vote.winner ? `vince ${labelOf(vote.winner)}` : `nessuna maggioranza, primo ${labelOf(vote.largest)}`;
  const lines = [seatsLine(vote, 'camera', labelOf), seatsLine(vote, 'senato', labelOf), `Affluenza ${pct1(vote.turnout)}`];
  next = { ...next, world: alignWorldToVote(next.world, vote.national.map(row => ({ partyId: row.id, share: row.share })), date, { title: `Elezioni politiche: ${headline}`, body: lines.join('. ') + '. Risultato simulato sulla mappa reale del 2022.' }) };
  const term = legislatureTerm({ number, firstSitting: advanceDays(date, LEGISLATURE_RULES.firstSittingDays) });
  let nextNational = {
    ...national, campaign: null,
    legislature: { number, label: term.label, reference: 'simulation', firstSitting: term.firstSitting, naturalEnd: term.naturalEnd, since: date },
    lastPolitiche: { ...compact, forceId, player: outcome ? { code: outcome.code, mandate: outcome.mandate, chamber: votePlayer.chamber, share: outcome.share, listSeats: outcome.listSeats, constituency: outcome.constituency, district: votePlayer.uninominale ? outcome.district : null } : null, homeDistricts: districts ? { camera: districts.camera?.id ?? null, senato: districts.senato?.id ?? null, approximate: districts.approximate } : null },
    votes: [voteSummary(compact, labelOf), ...national.votes].slice(0, 12),
    formation: startFormation(compact, { date, number })
  };
  nextNational = nationalHistory(nextNational, date, 'politiche', `Elezioni politiche del ${formatDate(date)}: ${headline}. ${lines.join('. ')}.`);
  if (next.game) next = { ...next, game: addDiary(next.game, { kind: 'elezioni', date, title: `Elezioni politiche: ${headline}`, lines: [...lines, 'Le nuove Camere si riuniscono entro tre settimane; poi consultazioni e fiducia.'] }) };
  next = addTimeline(next, [{ kind: 'elezione', title: `Elezioni politiche: ${headline}`, detail: lines[0], tone: 'neutral' }]);
  next = { ...next, national: nextNational };
  if (campaign?.result && !forceId && !campaign.solo) campaign = { ...campaign, result: withVoteSeats(campaign, vote[chamber ?? 'camera']) };
  if (campaign) next = { ...next, campaign: withNationalResult(campaign, politicheCampaignResult(campaign, vote, { outcome, regions, forceId, chamber: chamber ?? 'camera', labelOf }), { resultId: vote.id, type: 'politiche', forceId, legislature: number }) };
  return next;
}
// The European election: 76 seats, the momentum it gives (or takes) to every force, the player's own campaign.
function holdEuropee(s, national, { campaign, date }) {
  const before = new Map(voteForces(s.world).forces.map(force => [force.id, force.share]));
  const vote = runEuropeanVote({ geography: electoralGeography, world: s.world, date, seed: s.career.id ?? seedOf(s), participation: s.society?.participation ?? 60, lists: campaignLists(campaign, campaignForce(s, campaign)) });
  const labelOf = nationalLabel(s, vote);
  const first = vote.national[0];
  const lists = vote.national.filter(row => row.seats > 0).map(row => `${row.label} ${pct1(row.share)} (${row.seats})`);
  // A national test: who does better than the polls gains momentum for a few weeks, who does worse loses it.
  const effects = vote.national.map(row => ({ partyId: row.id, delta: round2(clampTo((row.share - (before.get(row.id) ?? row.share)) * 0.25, -0.4, 0.4)), remaining: 3, label: 'Dopo le europee', unscaled: true })).filter(effect => Math.abs(effect.delta) >= 0.05);
  let next = { ...s, world: addWorldEffects(s.world, effects, date, { title: `Elezioni europee: primo ${first?.label ?? ''}`.trim(), body: `${lists.join(', ')}. Affluenza ${pct1(vote.turnout)} (risultato simulato).`, icon: 'ballot' }) };
  let nextNational = { ...national, lastEuropee: vote, votes: [voteSummary(vote, labelOf), ...national.votes].slice(0, 12) };
  nextNational = nationalHistory(nextNational, date, 'europee', `Elezioni europee del ${formatDate(date)}: ${lists.slice(0, 5).join(', ')}.`);
  if (next.game) next = { ...next, game: addDiary(next.game, { kind: 'elezioni', date, title: `Elezioni europee: primo ${first?.label ?? ''}`.trim(), lines: [lists.slice(0, 6).join(' · '), `Affluenza ${pct1(vote.turnout)} · soglia del ${LEGISLATURE_RULES.european.threshold}%`] }) };
  next = { ...next, national: nextNational };
  if (campaign) next = { ...next, campaign: withNationalResult(campaign, europeanCampaignResult(campaign, vote, { forceId: campaignForce(s, campaign), region: homePlace(s).region, labelOf }), { resultId: vote.id, type: 'europee', forceId: campaignForce(s, campaign) }) };
  return next;
}
// A national vote (general or European): with the player's campaign when there is one. number: the legislature a
// general election opens (the career's calendar already moved to it when the vote comes from the calendar).
function holdNationalVote(s, type, { campaign = null, date = s.clock.currentDate, number = null } = {}) {
  const national = nationalOf(s);
  if (national.votes.some(vote => vote.type === type && vote.date === date)) return s;
  const legislature = number ?? (campaign ? (s.game?.legislature?.number ?? 19) + 1 : s.game?.legislature?.number ?? national.legislature.number + 1);
  // Without the forces of the political world (an empty world) the campaign keeps its own result. Forces founded by the
  // simulation alone do not make a political world: whether one is born before the vote must not change who decides.
  const origins = new Map((s.world?.parties ?? []).map(party => [party.id, party.origin]));
  if (!s.world || !voteForces(s.world).forces.some(force => origins.get(force.id) !== 'evoluzione')) {
    if (type !== 'politiche') return s;
    return { ...s, national: normalizeNationalState({ ...national, legislature: { number: legislature, since: date, firstSitting: advanceDays(date, LEGISLATURE_RULES.firstSittingDays) } }, { currentDate: date }) };
  }
  return type === 'politiche' ? holdPolitiche(s, national, { campaign, date, number: legislature }) : holdEuropee(s, national, { campaign, date });
}

// The lists of a general election, once the candidacies are closed, are the ones filed: this fixes them as they are when something is about to change the accords (the week would otherwise
// compute them again from the accords of that moment). The coalitions of the vote are the ones registered in `national.campaign`.
function freezeNationalLists(s) {
  if (!s.world || allianceWindow(s).open) return s;
  const national = nationalOf(s);
  const campaign = national.campaign;
  if (!campaign || campaign.fixed) return s;
  const coalitions = buildCoalitions(s.world, { playerChoice: campaign.playerChoice, election: nationalElectionOf(s, campaign) });
  const labelOf = nationalLabel(s);
  return { ...s, national: nationalHistory({ ...national, campaign: { ...campaign, coalitions, fixed: true } }, s.clock.currentDate, 'liste', `Depositate le liste: ${coalitions.map(item => `${item.label} (${item.partyIds.map(labelOf).join(', ')})`).join('; ')}.`) };
}
// The coalition the secretary asks to join: its leader accepts with the estimated chance, otherwise the party runs alone.
function requestCoalition(s, coalitionId) {
  const national = nationalOf(s);
  const campaign = national.campaign;
  if (!campaign) throw new Error('La campagna per le politiche non è ancora aperta.');
  if (campaign.fixed) throw new Error('Le liste sono già state depositate: le coalizioni non cambiano più.');
  const option = coalitionOptions(s.world, campaign.coalitions).find(item => item.id === coalitionId);
  if (!option?.compatible) throw new Error('Quella coalizione non è compatibile con la collocazione del tuo partito.');
  const date = s.clock.currentDate;
  const accepted = (hashText(`${s.career.id}|${coalitionId}|${date}|coalizione`) % 1000) / 1000 < option.chance;
  const playerChoice = accepted ? coalitionId : 'alone';
  const party = s.world.parties.find(item => item.isPlayer)?.label ?? 'Il tuo partito';
  const text = accepted ? `${option.leaderLabel} accoglie ${party}: correte insieme in ${option.label}.` : `${option.leaderLabel} respinge la richiesta: ${party} corre da solo.`;
  let next = { ...s, world: applyWorldSignals(s.world, [{ type: 'relation', partyId: option.leaderId, delta: accepted ? 4 : -3 }], date) };
  next = { ...next, national: nationalHistory({ ...national, campaign: { ...campaign, playerChoice, coalitions: buildCoalitions(next.world, { playerChoice, election: nationalElectionOf(s, campaign) }), requests: [...(campaign.requests ?? []), { coalitionId, date, accepted, chance: option.chance, source: DATA_SOURCES.SIMULATION }] } }, date, 'coalizione', text) };
  if (accepted) next = rememberFact(next, { kind: 'alleanza', text: `In coalizione con ${option.label} alle politiche`, partyId: option.leaderId, subject: option.leaderId, weight: 1 });
  return { state: next, accepted, option, text };
}
function setCoalitionChoice(s, playerChoice) {
  const national = nationalOf(s);
  const campaign = national.campaign;
  if (!campaign) throw new Error('La campagna per le politiche non è ancora aperta.');
  if (campaign.fixed) throw new Error('Le liste sono già state depositate: le coalizioni non cambiano più.');
  const party = s.world.parties.find(item => item.isPlayer)?.label ?? 'Il tuo partito';
  const text = playerChoice === 'alone' ? `${party} decide di correre da solo alle politiche.` : `${party} lascia decidere la direzione: si corre con chi è più vicino.`;
  return { ...s, national: nationalHistory({ ...national, campaign: { ...campaign, playerChoice, coalitions: buildCoalitions(s.world, { playerChoice, election: nationalElectionOf(s, campaign) }) } }, s.clock.currentDate, 'coalizione', text) };
}
// Decisions of the agenda about the national cycle (events raised by tickNational).
function nationalDecision(s, special) {
  const national = nationalOf(s);
  const forceId = s.world?.playerPartyId ?? null;
  const date = s.clock.currentDate;
  const formation = national.formation;
  try {
    if (special.type === 'national-coalition') return requestCoalition(s, special.params?.coalitionId).state;
    if (special.type === 'national-alone') return setCoalitionChoice(s, 'alone');
    if (special.type === 'national-auto') return national.campaign && !national.campaign.fixed ? setCoalitionChoice(s, null) : s;
  } catch (error) { return { ...s, ui: { ...s.ui, toast: error.message } }; }
  if (!formation || !forceId || ['completata', 'fallita'].includes(formation.phase)) return s;
  if (['national-support', 'national-join', 'national-external', 'national-opposition', 'national-wait'].includes(special.type)) {
    // The consent of the secretary is explicit and kept apart: joining the coalition (ministers, common programme), an outside support (the confidence without ministers), a refusal, or no answer (the party stays out).
    const kind = { 'national-support': 'coalizione', 'national-join': 'coalizione', 'national-external': 'esterno', 'national-opposition': 'rifiuto', 'national-wait': 'rinviato' }[special.type];
    const without = list => (list ?? []).filter(id => id !== forceId);
    const yes = kind === 'coalizione' || kind === 'esterno';
    const next = {
      ...formation,
      included: yes ? [...new Set([...(formation.included ?? []), forceId])] : without(formation.included),
      excluded: yes ? without(formation.excluded) : kind === 'rifiuto' ? [...new Set([...(formation.excluded ?? []), forceId])] : without(formation.excluded),
      externalSupport: kind === 'esterno' ? [...new Set([...(formation.externalSupport ?? []), forceId])] : without(formation.externalSupport),
      consentRequests: (formation.consentRequests ?? []).map(item => item.partyId === forceId && item.status === 'pending' ? { ...item, status: kind === 'coalizione' ? 'coalizione' : kind === 'esterno' ? 'esterno' : kind === 'rifiuto' ? 'rifiutato' : 'rinviato', answeredAt: date } : item),
      consent: { ...(formation.consent ?? {}), [forceId]: { choice: kind, date } }
    };
    const text = { coalizione: 'Alle consultazioni il tuo partito entra nella coalizione di governo.', esterno: 'Alle consultazioni il tuo partito dà solo un sostegno esterno al nuovo governo, senza ministri.', rifiuto: 'Alle consultazioni il tuo partito annuncia che resterà all’opposizione.', rinviato: 'Alle consultazioni il tuo partito rinvia: nessun consenso, resta fuori dalla maggioranza.' }[kind];
    return { ...s, national: nationalHistory({ ...national, formation: next }, date, 'consultazioni', text) };
  }
  if (special.type === 'national-mandate-decline') return { ...s, national: nationalHistory({ ...national, formation: { ...formation, playerDeclined: true } }, date, 'incarico', crownText('Rinunci all’incarico: il Presidente della Repubblica lo affida a un’altra figura della coalizione.', formOf(s))) };
  if (special.type === 'national-mandate-accept' && s.parliament) {
    const out = acceptMandate({ formation, parliament: s.parliament, date, labelOf: nationalLabel(s, national.lastPolitiche) });
    if (out.parliament === s.parliament) return s;
    const next = computeParliamentUpdate({ ...s, national: nationalHistory({ ...national, formation: out.formation }, date, 'incarico', 'Accetti l’incarico di formare il governo: scegli i ministri e chiedi la fiducia (sezione Governo).') }, withCapital(out.parliament, s.game), 'Incarico accettato: forma il governo');
    return { ...next, ui: { ...next.ui, toast: 'Incarico accettato: scegli i ministri e chiedi la fiducia nella sezione Governo' } };
  }
  return s;
}
// The player's own Government wins the confidence: the player becomes Prime Minister (office and standing).
function crownPremier(s) {
  const government = s.parliament?.government;
  if (!government || government.status !== 'active' || government.formedBy !== 'player' || government.primeMinister === 'player') return s;
  const player = playerOf(s);
  const open = [{ id: `incarico-premier-${government.id}`, title: 'Presidente del Consiglio (scenario)', institution: 'Governo della Repubblica (scenario di gioco)', level: 'governo', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: s.clock.currentDate }];
  return computeParliamentUpdate(s, withCapital({ ...s.parliament, government: { ...government, primeMinister: 'player' } }, s.game), 'Fiducia ottenuta: sei Presidente del Consiglio', { notoriety: 4, influence: 3 }, { open });
}
// Every week: the national campaign between the opening of the candidacies and the vote, then the formation of the
// Government after it.
function tickNational(s, date) {
  if (!s.game || s.game.status === 'ended' || !s.world || electoralModeOf(formOf(s)) !== 'libere') return s;
  let national = nationalOf(s);
  let next = s;
  const forces = voteForces(s.world).forces;
  const politiche = s.game.elections.find(item => item.type === 'politiche' && ['open', 'running', 'missed'].includes(item.status));
  if (politiche && forces.length) {
    const secretary = isSecretary(next.game.party);
    if (national.campaign?.electionId !== politiche.id) {
      const coalitions = buildCoalitions(next.world, { playerChoice: null, election: politiche });
      const labelOf = nationalLabel(next);
      national = nationalHistory({ ...national, campaign: { electionId: politiche.id, electionDate: politiche.electionDate, openedAt: date, filingDate: politiche.windowClosesAt, coalitions, playerChoice: null, line: null, lineSince: null, fixed: false, requests: [], source: DATA_SOURCES.SIMULATION } }, date, 'campagna', `Si aprono le candidature per le politiche del ${formatDate(politiche.electionDate)}: ${coalitions.map(item => `${item.label} (${item.partyIds.map(labelOf).join(', ')})`).join('; ')}.`);
      // The secretary decides with whom the party runs, until the lists are filed.
      const option = coalitionOptions(next.world, coalitions).find(item => item.compatible);
      if (secretary && forces.some(force => force.isPlayer) && option) next = { ...next, game: addSituationEvent(next.game, 'coalizioni-politiche', { coalition: option.label, coalitionId: option.id, chance: `${Math.round(option.chance * 100)}%`, deadlineLabel: formatDate(politiche.windowClosesAt), dedupe: politiche.id }, true, { holdUntil: politiche.windowClosesAt }) };
      next = { ...next, world: addWorldEffects(next.world, [], date, { title: 'Al via la campagna per le politiche', body: `Si vota il ${formatDate(politiche.electionDate)}. In corsa ${coalitions.map(item => item.label).join(', ')}${forces.some(force => !coalitions.some(item => item.partyIds.includes(force.id))) ? ' e le liste che corrono da sole' : ''}.`, icon: 'ballot' }) };
    } else if (!national.campaign.fixed) {
      const fixed = date >= national.campaign.filingDate;
      const coalitions = buildCoalitions(next.world, { playerChoice: national.campaign.playerChoice, election: politiche });
      national = { ...national, campaign: { ...national.campaign, coalitions, fixed } };
      if (fixed) { const labelOf = nationalLabel(next); national = nationalHistory(national, date, 'liste', `Depositate le liste: ${coalitions.map(item => `${item.label} (${item.partyIds.map(labelOf).join(', ')})`).join('; ')}.`); }
    }
    // The weeks of the campaign: useful vote, coalitions, the line of the player's party (and its risks).
    const week = campaignWeekEffects({ world: next.world, campaign: national.campaign });
    const line = NATIONAL_LINES[national.campaign.line];
    if (line?.risk && (hashText(`${s.career.id}|${date}|linea`) % 1000) / 1000 < line.risk * 0.3 && next.world.playerPartyId) {
      week.effects.push({ partyId: next.world.playerPartyId, delta: -0.12, remaining: 2, label: 'I toni duri della campagna si ritorcono contro', unscaled: true });
      week.lines.push('I toni duri della campagna nazionale si ritorcono contro il partito.');
    }
    if (week.effects.length) next = { ...next, world: addWorldEffects(next.world, week.effects, date) };
    if (week.lines.length && next.game.lastReport) next = { ...next, game: { ...next.game, lastReport: { ...next.game.lastReport, lines: [...next.game.lastReport.lines, ...week.lines] } } };
  }
  // A Government falls — in a legislature born from a vote of the game or in the one in office at the start of the
  // career: consultations in the same Chambers, from the result of that vote or from the seats of the forces as they
  // are now. A new majority, the same one with a new cabinet, a Government of the President, or the dissolution.
  const fallen = next.parliament?.government;
  if (fallen?.status === 'fallen' && chambersAtWork(next.parliament) && !['insediamento', 'consultazioni', 'incarico', 'fiducia'].includes(national.formation?.phase) && national.formation?.fallenGovernmentId !== fallen.id) {
    const linked = linkGroupsToParties(next.parliament, next.world);
    if (linked !== next.parliament) next = { ...next, parliament: linked };
    const ownVote = Boolean(national.lastPolitiche && linked.legislature?.resultId === national.lastPolitiche.id);
    const result = ownVote ? national.lastPolitiche : seatResult(linked, { date });
    const partiesOf = ids => new Set(['camera', 'senato'].flatMap(chamber => (linked.chambers?.[chamber]?.groups ?? []).filter(group => ids.includes(group.groupId) && group.partyId).map(group => group.partyId)));
    // The forces whose groups left the majority are not counted in the next one.
    const stayed = partiesOf([...(fallen.coalitionGroupIds ?? []), ...(fallen.supportingGroupIds ?? [])]);
    const left = [...new Set([...(fallen.majorityPartyIds ?? []), ...partiesOf(fallen.leftGroupIds ?? [])])].filter(id => !stayed.has(id));
    const labelOf = nationalLabel(next, result);
    national = nationalHistory({ ...national, formation: { ...crisisFormation(result, { date, number: national.legislature.number, governmentName: fallen.name, previous: { partyIds: [...stayed] } }), excluded: left, departed: left, fallenGovernmentId: fallen.id, ...(ownVote ? {} : { seatResult: result }) } }, date, 'crisi', `${fallen.name} ha perso la fiducia${left.length ? ` dopo l’uscita di ${left.map(labelOf).join(', ')} dalla maggioranza` : ''}: si aprono le consultazioni.`);
  }
  // After the vote: first sitting, consultations, mandate, confidence (or dissolution). While the Government is being
  // formed a failed vote of confidence leads to a new round, not to the early elections of a fallen Government.
  const formation = national.formation;
  if (formation && !['completata', 'fallita'].includes(formation.phase) && (formation.seatResult || national.lastPolitiche) && next.parliament) {
    if (next.game.fallenWeeks) next = { ...next, game: { ...next.game, fallenWeeks: 0 } };
    const result = formation.seatResult ?? national.lastPolitiche;
    const labelOf = nationalLabel(next, result);
    const seatsOf = id => ['camera', 'senato'].reduce((sum, chamber) => sum + (result[chamber]?.parties?.find(row => row.id === id)?.seats ?? 0), 0);
    const presidential = presidentIsPlayer(next) ? { player: true, canDissolve: !whiteSemester(presidencyOf(next).incumbent, date, next.national?.legislature?.naturalEnd ?? null).active } : null;
    let out = formationStep({ formation, parliament: next.parliament, result, world: next.world, date, playerRole: { secretaryOf: isSecretary(next.game.party) ? next.world.playerPartyId : null, seated: Boolean(next.parliament.player?.groupId), seatsOf }, labelOf, presidential });
    // The Chambers are not dissolved when the calendar cannot give the country a vote soon (a round just held or under way keeps the distance): the President goes on with the consultations,
    // with a Government of the President if need be, instead of leaving a Government for the current affairs in office for months.
    if (out.dissolve && dissolutionWait(next.game, date) > CALENDAR_RULES.dissolveWithinDays) {
      const text = crownText('Le Camere non possono essere sciolte ora, perché il calendario elettorale non consente di votare a breve: il Presidente della Repubblica prosegue le consultazioni e tenta un governo di scopo.', formOf(next));
      out = { ...out, dissolve: false, formed: false, events: [], lines: formation.presidentChoice === 'tech' ? [] : [text], parliament: next.parliament, formation: { ...formation, phase: 'consultazioni', attempts: 0, presidentChoice: 'tech', offeredToPlayer: true, playerAccepted: false, consultationsEnd: advanceDays(date, LEGISLATURE_RULES.consultationDays), deadline: advanceDays(date, 8 * 7), steps: [...(formation.steps ?? []), { date, phase: 'consultazioni', text }] } };
    }
    const crowned = formOf(next) === 'monarchia-costituzionale' ? text => crownText(text, formOf(next)) : null;
    if (crowned) out = { ...out, lines: out.lines.map(crowned), formation: { ...out.formation, steps: (out.formation.steps ?? []).map(item => ({ ...item, text: crowned(item.text) })) } };
    national = { ...national, formation: out.formation };
    for (const line of out.lines) national = nationalHistory(national, date, 'formazione', line);
    if (out.parliament !== next.parliament) next = computeParliamentUpdate(next, withCapital(out.parliament, next.game), next.ui.toast);
    let game = next.game;
    for (const event of out.events) game = addSituationEvent(game, event.id, { ...event.params, dedupe: `${formation.resultId}|${event.id}` }, true, { holdUntil: event.params.holdUntil ?? null });
    if (crowned && out.events.length) game = { ...game, inbox: game.inbox.map(item => out.events.some(event => event.id === item.templateId) ? { ...item, title: crowned(item.title), body: crowned(item.body) } : item) };
    if (out.lines.length && game.lastReport) game = { ...game, lastReport: { ...game.lastReport, lines: [...game.lastReport.lines, ...out.lines] } };
    next = { ...next, game };
    if (out.formed) {
      if (out.playerPremier) next = crownPremier(next);
      next = { ...next, world: setGoverningForces(next.world, out.formation.majority?.partyIds ?? [], date, { label: next.parliament.government?.name ?? 'un nuovo governo', log: false }) };
    }
    if (out.dissolve) {
      next = { ...next, game: scheduleEarlyElection(next.game, date), world: addWorldEffects(next.world, [], date, { title: 'Sciolte le Camere: si torna al voto', body: crownText('Nessuna maggioranza ottiene la fiducia: il Presidente della Repubblica scioglie le Camere e indice elezioni anticipate (simulazione).', formOf(next)), icon: 'alert', tone: 'bad' }) };
      next = addTimeline(next, [{ kind: 'governo', title: 'Camere sciolte: elezioni anticipate', detail: 'Nessuna maggioranza dopo il voto', tone: 'bad' }]);
    }
  }
  return { ...next, national };
}
// What the national view shows: calendar, coalitions, projection on the real map, the last votes, the formation.
function nationalProjectionFor(s, coalitions) {
  const home = homePlace(s);
  const forceId = s.world?.playerPartyId ?? null;
  const key = [s.career.id, s.clock.currentDate, s.world?.week, s.world?.polls?.length, electoralGeography ? 1 : 0, JSON.stringify(coalitions.map(item => [item.id, item.partyIds])), home.municipalityCode].join('|');
  if (projectionCache.key === key) return projectionCache.value;
  const districts = homeDistricts(electoralGeography, { municipalityCode: home.municipalityCode, region: home.region, seed: s.career.id ?? seedOf(s) });
  const player = forceId ? { forceId, region: home.region, districts: { camera: districts?.camera?.id ?? null, senato: districts?.senato?.id ?? null }, uninominale: null, boost: 0 } : null;
  const value = voteForces(s.world).forces.length ? nationalProjection({ geography: electoralGeography, world: s.world, coalitions, date: s.clock.currentDate, player, participation: s.society?.participation ?? 60 }) : null;
  projectionCache = { key, value: value ? { ...value, homeDistricts: districts ? { camera: districts.camera, senato: districts.senato, approximate: districts.approximate } : null, contested: { camera: contestedDistricts(value, 'camera').slice(0, 12), senato: contestedDistricts(value, 'senato').slice(0, 8) } } : null };
  return projectionCache.value;
}

// ---------- the President of the Republic (presidency-engine) ----------
// The office above the parties: elected by the Parliament in joint session with the regional delegates, a seven-year term,
// incompatible with every other office. The engine plays the election; here its consequences reach the career, the
// Government, the Parliament and the world, and the player's decisions as elector, leader, candidate or President.
const presidencyOf = s => normalizePresidency(s.presidency, { date: s.clock.currentDate, seed: seedOf(s) });
const presidentIsPlayer = s => s.presidency?.incumbent?.kind === 'giocatore';
const shortName = label => String(label ?? '').replace(/\s*\(figura simulata\)$/, '').replace(/\s*\(tu\)$/, ' (tu)');
const weeksTo = (from, to) => Math.max(0, Math.ceil((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 604800000));
// The regional council can send the player to the joint session: the President of the Region always goes, a councillor
// by chance (drawn from the career's own seed, the same at every reading).
function presidentialDelegate(s, number) {
  const regional = (s.local?.institutions ?? []).find(item => item.kind === 'regione' && item.status === 'active');
  if (!regional) return null;
  const leads = regional.executive?.leader === 'player';
  if (!leads && seededRandom(`${s.career.id}|delegato|${number}`)() >= 0.35) return null;
  return { region: regional.region ?? homePlace(s).region, side: leads || regional.playerSide === 'maggioranza' ? 'maggioranza' : 'minoranza' };
}
// What the player is in this election: elector (a seat), regional delegate, leader of a force (its secretary), none.
function presidentialRole(s, number, assembly = null, delegate = null) {
  const game = s.game;
  const parliament = linkGroupsToParties(s.parliament, s.world) ?? s.parliament;
  const seat = parliament?.player?.groupId ? parliament.player : null;
  const group = seat ? ['camera', 'senato'].flatMap(chamber => parliament.chambers?.[chamber]?.groups ?? []).find(item => item.groupId === seat.groupId) : null;
  const ownParty = s.world?.playerPartyId ?? null;
  const partyBloc = ownParty && (!assembly || assembly.blocs.some(bloc => bloc.id === ownParty)) ? ownParty : null;
  const leader = Boolean(game?.party && isSecretary(game.party) && partyBloc);
  const blocId = leader ? partyBloc : seat ? (group?.partyId ?? 'misto') : delegate ? (partyBloc ?? 'misto') : null;
  return { elector: Boolean(seat), delegate: Boolean(delegate), leader, blocId, seat: Boolean(seat) };
}
// How the player stands as a candidate (prestige, breadth, partisanship): from the statistics, the offices and the past.
function presidentialStanding(s, presidency) {
  const government = s.parliament?.government;
  const incumbent = presidency.incumbent.kind === 'giocatore';
  const roles = {
    secretary: isSecretary(s.game.party), rank: s.game.party?.rank ?? 0, independent: !s.game.party, parliamentary: Boolean(s.parliament?.player?.groupId),
    minister: ['active', 'crisis'].includes(government?.status) && activeMinisters(government).some(item => item.playerAppointed), premier: isPrimeMinister(s.parliament),
    formerPremier: (s.parliament?.pastGovernments ?? []).some(item => item.primeMinister === 'player'), exPresident: Boolean(s.game.flags?.exPresident),
    regionalPresident: (s.local?.institutions ?? []).some(item => item.kind === 'regione' && item.executive?.leader === 'player'), memoryBad: memoryBalance(s.game).bad
  };
  return playerStanding({ stats: statsOf(s), roles, credit: incumbent ? presidency.incumbent.credit : null, incumbent });
}
// The operations on the councils of the player, exposed so that the checks can walk them on a state of their own (the game itself uses them through the store).
export const institutionOps = Object.freeze({ withInstitution: (s, inst) => withInstitution(s, inst), closeInstitution: (s, kind, date, status, target) => closeInstitution(s, kind, date, status, target), lapseConflicts: (s, gained, date) => lapseConflicts(s, gained, date) });
export const presidentialEligibilityOf = s => presidentialEligibility({ birthDate: playerOf(s)?.birthDate, date: s.clock.currentDate, sandbox: s.career?.gameMode === 'sandbox' });

// The election is put off while the Chambers are dissolved or about to end (art. 85): it takes place within fifteen days
// of the meeting of the new ones. Returns the reason, or null.
function presidentialPostponement(s, date) {
  const politics = (s.game.elections ?? []).find(item => item.type === 'politiche' && item.status !== 'held');
  const end = s.national?.legislature?.naturalEnd ?? null;
  if (politics?.early && ['upcoming', 'open', 'running', 'missed'].includes(politics.status)) return 'Le Camere sono state sciolte: si vota dopo l’insediamento delle nuove.';
  if (politics && ['open', 'running'].includes(politics.status)) return 'Siamo in campagna per le politiche: si vota dopo l’insediamento delle nuove Camere.';
  if (end && end >= date && advanceDays(date, PRESIDENCY_RULES.chambersEndingDays) >= end) return 'Le Camere scadono entro tre mesi: si vota dopo l’insediamento delle nuove.';
  const formation = s.national?.formation;
  if (formation?.firstSitting && formation.phase === 'insediamento' && date < advanceDays(formation.firstSitting, PRESIDENCY_RULES.afterNewChambersDays)) return 'Le nuove Camere non si sono ancora riunite.';
  return null;
}
const raisePresidential = (game, id, params, { urgent = false, holdUntil = null } = {}) => addSituationEvent(game, id, { ...params, dedupe: `${params.dedupe ?? id}|${game.week.index}` }, urgent, holdUntil ? { holdUntil } : {});
// A move made by hand answers the decision waiting in the agenda: it is not asked again (nor decided by default).
const withoutPresidentialAsks = (game, ids) => ({ ...game, inbox: game.inbox.filter(item => !ids.includes(item.templateId)) });
const candidateName = election => id => shortName(election.candidates.find(item => item.id === id)?.label ?? 'un candidato');

// What the player is asked about the election this week (events of the agenda): the line of the force, the own paper in
// the secret ballot, the candidacy offered, the availability for a second term.
function presidentialAgenda(s, presidency, role, { opened = false, date }) {
  let game = s.game;
  const election = presidency.election;
  if (!election || election.phase === 'conclusa') return game;
  const proj = projection(election);
  const rows = (proj?.rows ?? []).filter(row => !election.candidates.find(item => item.id === row.id)?.withdrawn);
  const bloc = election.blocs.find(item => item.id === election.player.blocId) ?? null;
  const weeks = weeksTo(date, election.firstBallot);
  const names = rows.slice(0, 3).map(row => `${shortName(row.label)} (${row.votes})`);
  const field = names.length ? `Tra i nomi che circolano: ${names.join(', ')}.` : 'Nessun nome è ancora in campo.';
  if (opened) {
    if (presidency.incumbent.kind === 'giocatore') game = raisePresidential(game, 'quirinale-rielezione', { weeks: weeks + 1, credit: Math.round(presidency.incumbent.credit ?? 0) }, { urgent: true });
    else {
      if (role.leader && !election.player.declared) game = raisePresidential(game, 'quirinale-trattative', { weeks: Math.max(1, weeks), twoThirds: election.assembly.twoThirds, absolute: election.assembly.absolute, electors: bloc?.electors ?? 0, field }, { urgent: true });
      const eligibility = presidentialEligibility({ birthDate: playerOf(s)?.birthDate, date, sandbox: s.career?.gameMode === 'sandbox' });
      const standing = presidentialStanding(s, presidency);
      if (eligibility.eligible && standing.prestige >= 62 && standing.breadth >= 48 && !election.player.declared && !election.player.declined && seededRandom(`${s.career.id}|offerta|${election.id}`)() < 0.6) {
        const sponsor = [...election.blocs].filter(item => !item.free).sort((a, b) => affinity(b, { ...standing, camp: bloc?.camp ?? 'centro', axis: bloc?.axis ?? 0, sponsors: [], id: 'player' }) - affinity(a, { ...standing, camp: bloc?.camp ?? 'centro', axis: bloc?.axis ?? 0, sponsors: [], id: 'player' }))[0];
        game = raisePresidential(game, 'quirinale-candidatura', { sponsor: sponsor?.label ?? 'un gruppo parlamentare', age: eligibility.age });
      }
    }
  }
  // The weeks of the ballots: the paper of the elector, the line of the leader (the votes already cast are known).
  const ballotsNext = election.phase === 'scrutini' || weeksTo(date, election.firstBallot) <= 1;
  if (ballotsNext && presidency.incumbent.kind !== 'giocatore' || ballotsNext && election.player.declared) {
    const next = election.ballots.length + 1;
    const rule = quorumFor(next, election.assembly);
    const lineNow = bloc && election.ballots.length ? lineText(bloc.line, election) : 'aspetta le indicazioni dei capigruppo';
    const top = rows.filter(row => row.id !== bloc?.line?.candidateId);
    const standingText = election.ballots.length ? `Finora ${election.ballots.length} ${election.ballots.length === 1 ? 'scrutinio' : 'scrutini'} senza un eletto.` : 'È il primo scrutinio.';
    const common = { cand1: shortName(top[0]?.label ?? rows[0]?.label ?? 'il candidato in testa'), cand1Id: top[0]?.id ?? rows[0]?.id ?? null, cand2: shortName(top[1]?.label ?? rows[1]?.label ?? 'un altro candidato'), cand2Id: top[1]?.id ?? rows[1]?.id ?? null };
    if ((role.elector || role.delegate) && !role.leader) game = raisePresidential(game, 'quirinale-scrutinio', { ...common, rule: rule.label, needed: rule.needed, total: election.assembly.total, line: lineNow, standing: standingText });
    if (role.leader && election.ballots.length) {
      const last = election.ballots.at(-1);
      game = raisePresidential(game, 'quirinale-linea', { ...common, ballots: election.ballots.length, leader: shortName(candidateName(election)(last.leaderId)), leaderVotes: last.leaderVotes, needed: rule.needed, electors: bloc?.electors ?? 0, standing: `Il tuo gruppo oggi ${lineNow}.` });
    }
    if (role.leader && !election.ballots.length) game = raisePresidential(game, 'quirinale-scrutinio', { ...common, rule: rule.label, needed: rule.needed, total: election.assembly.total, line: 'segue la tua linea', standing: standingText });
  }
  return game;
}

// ---------- the term of the President that is the player ----------
const CONFLICTS = Object.freeze({
  decreto: 'Un decreto-legge dai profili dubbi ha spaccato maggioranza e opposizione sul rispetto delle regole parlamentari.',
  fiducia: 'Le opposizioni accusano il governo di forzare le procedure con la fiducia e chiedono al Quirinale di intervenire.',
  magistratura: 'Il governo e una parte della magistratura sono ai ferri corti: dichiarazioni incrociate, accuse di invasione di campo.',
  crisi: 'La maggioranza si sfarina e i leader si accusano a vicenda: serve una voce che richiami tutti alle regole.'
});
// What the Quirinale has on the desk this week, from the state of the Chambers and of the Government: a decree-law just adopted, a law just approved, a judge to name, a visit, a clash between powers.
function presidentDilemma(s, incumbent, week, date, rand) {
  const parliament = s.parliament;
  const government = parliament?.government;
  const open = Boolean(government && ['active', 'crisis'].includes(government.status));
  const actions = incumbent.actions ?? {};
  const seen = new Set(actions.seenLaws ?? []);
  const lawOf = id => parliament?.laws?.find(item => item.id === id);
  const since = key => week - (actions[key] ?? 0);
  if (open) {
    const adopted = (parliament.history ?? []).filter(entry => entry.type === 'decreto-adottato' && elapsedDays(entry.date, date) <= 21).map(entry => lawOf(entry.details?.lawId)).find(law => law && !seen.has(law.id) && !['rejected', 'lapsed', 'withdrawn'].includes(law.stage));
    if (adopted) return { id: 'presidente-decreto', params: { title: adopted.title, lawId: adopted.id }, law: adopted.id };
    const approved = parliament.laws.find(law => law.stage === 'approved' && law.auto && law.origin === 'governo' && !law.returned && !law.annulled && !seen.has(law.id) && law.updatedAt && elapsedDays(law.updatedAt, date) <= 14 && (law.confidence || law.kind === 'manovra'));
    if (approved) return { id: 'presidente-legge', params: { title: approved.title, lawId: approved.id, doubt: approved.confidence ? 'Il governo ha posto la fiducia: il testo non è stato emendato in Aula.' : 'È la legge di bilancio: gli equilibri dei conti sono delicati.' }, law: approved.id };
  }
  if (since('dilemmaWeek') < 5 || rand() >= 0.3) return null;
  const named = incumbent.court ?? [];
  const lately = (incumbent.verified ?? []).slice(0, 3).some(item => !item.success);
  const pool = [
    { id: 'presidente-grazia', weight: 1 },
    { id: 'presidente-difesa', weight: (s.society?.areas?.esteri?.value ?? 50) < 48 ? 2 : 0.8 },
    { id: 'presidente-csm', weight: since('csmWeek') > 20 ? 1 : 0.3 },
    ...(named.length < PRESIDENCY_RULES.lifeSenatorLimit && since('courtWeek') >= 52 ? [{ id: 'presidente-corte', weight: 3, params: { named: named.length ? named.map(item => ({ accademico: 'un costituzionalista', magistrato: 'un magistrato', avvocato: 'un avvocato dello Stato' }[item.profile])).join(', ') : 'nessuno' } }] : []),
    ...(since('diplomacyWeek') >= 14 ? [{ id: 'presidente-diplomazia', weight: 2, params: { europa: Math.round(s.society?.areas?.europa?.value ?? 50), esteri: Math.round(s.society?.areas?.esteri?.value ?? 50) } }] : []),
    ...(open && since('guaranteeWeek') >= 16 && ((government.stability ?? 60) < 45 || lately) ? [{ id: 'presidente-garanzia', weight: 3, params: { conflict: (government.stability ?? 60) < 35 ? CONFLICTS.crisi : lately ? CONFLICTS.decreto : (parliament.laws ?? []).some(law => law.confidence && !['approved', 'rejected', 'lapsed'].includes(law.stage)) ? CONFLICTS.fiducia : CONFLICTS.magistratura } }] : [])
  ];
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = rand() * total;
  return pool.find(item => (roll -= item.weight) < 0) ?? pool[0];
}
const DILEMMA_CLOCK = Object.freeze({ 'presidente-csm': 'csmWeek', 'presidente-corte': 'courtWeek', 'presidente-diplomazia': 'diplomacyWeek', 'presidente-garanzia': 'guaranteeWeek' });
// The commitments that come due: each is checked against what really happened, and moves credit, stability and the country.
function settleTermLedger(input, date) {
  let s = input;
  const week = s.game.week.index;
  const out = settleLedger(presidencyOf(s), { week, date, parliament: s.parliament, society: s.society });
  if (!out.results.length) return s;
  let presidency = out.presidency;
  const lines = [];
  for (const result of out.results) {
    presidency = applyPresidentCredit(presidency, result.credit, { date, act: `impegno-${result.entry.kind}`, text: result.text });
    presidency = { ...presidency, log: [{ id: uniqueId(presidency.log, `${date}-impegno-${presidency.log.length}`), date, kind: 'impegno', text: result.text }, ...presidency.log].slice(0, 40) };
    lines.push(result.text);
  }
  s = { ...s, presidency };
  let game = deepCopy(s.game);
  for (const result of out.results) {
    const government = s.parliament?.government;
    if (government && ['active', 'crisis'].includes(government.status) && result.stability) s = { ...s, parliament: { ...s.parliament, government: { ...government, stability: clampTo((government.stability ?? 50) + result.stability, 0, 100) } } };
    if (result.shock && s.society) s = { ...s, society: societyShock(s.society, result.shock) };
    if (result.annul) {
      const law = s.parliament.laws.find(item => item.id === result.annul);
      if (law) {
        const parliament = recordParliament({ ...s.parliament, laws: s.parliament.laws.map(item => item.id === law.id ? { ...item, annulled: date } : item) }, date, 'legge-annullata', `La Corte costituzionale dichiara illegittima “${law.title}”.`, { lawId: law.id, source: DATA_SOURCES.SIMULATION });
        s = computeParliamentUpdate(s, parliament, s.ui.toast);
        if (s.society) s = { ...s, society: mediaEvent(revokeMeasure(s.society, law.title), { outletId: 'quotidiani', tone: -0.6, intensity: 1.2, headline: `La Corte costituzionale dichiara illegittima “${law.title}”`, date, week }) };
      }
    }
    remember(game, { date, kind: result.success ? 'lealta' : 'decisione', text: `${result.entry.label ?? ledgerLabel(result.entry)}: ${result.text}`, weight: 0.8 });
  }
  const reported = s.game.lastReport;
  return { ...s, game: { ...game, ...(reported ? { lastReport: { ...reported, lines: [...reported.lines, ...lines.slice(0, 2)] } } : {}) } };
}
function presidentialTerm(s, presidency, date) {
  let next = s;
  const incumbent = presidency.incumbent;
  const week = s.game.week.index;
  const weekly = presidentWeek(presidency, { week });
  let updated = weekly.presidency;
  // A President the Chambers trust calms them; one that has lost credit adds friction.
  const government = next.parliament?.government;
  if (government && ['active', 'crisis'].includes(government.status) && weekly.stability) next = { ...next, parliament: { ...next.parliament, government: { ...government, stability: clampTo(Math.round(((government.stability ?? 50) + weekly.stability) * 10) / 10, 0, 100) } } };
  next = { ...next, presidency: updated };
  // The commitments of the term that come due (letters, messages, judges, visits) are checked first.
  next = settleTermLedger(next, date);
  updated = presidencyOf(next);
  // The decisions only the President takes: they come from the state of the Chambers and of the Government, not only from the calendar; the message of the year is the one fixed date.
  const rand = seededRandom(`${s.career.id}|${date}|quirinale-giorni`);
  let game = deepCopy(next.game);
  const actions = { ...(updated.incumbent.actions ?? {}) };
  const year = Number(date.slice(0, 4));
  if (Number(date.slice(5, 7)) === 12 && Number(date.slice(8, 10)) >= 24 && actions.messageYear !== year) { game = raisePresidential(game, 'presidente-fine-anno', {}, { urgent: false }); actions.messageYear = year; }
  else {
    const dilemma = presidentDilemma(next, { ...updated.incumbent, actions }, week, date, rand);
    if (dilemma) {
      game = raisePresidential(game, dilemma.id, { ...(dilemma.params ?? {}), dedupe: dilemma.law ?? dilemma.id }, { urgent: Boolean(dilemma.law) });
      actions.dilemmaWeek = week;
      if (DILEMMA_CLOCK[dilemma.id]) actions[DILEMMA_CLOCK[dilemma.id]] = week;
      if (dilemma.law) actions.seenLaws = [...(actions.seenLaws ?? []), dilemma.law].slice(-12);
    }
  }
  updated = { ...updated, incumbent: { ...updated.incumbent, actions } };
  return { ...next, game, presidency: updated };
}

// ---------- opening, playing and closing the election ----------
function tickPresidency(input, date) {
  let s = input;
  if (!s.game || s.game.status === 'ended' || s.career.status === 'demo' || !chambersAtWork(s.parliament) || !formHasPresident(formOf(s))) return s;
  let presidency = presidencyOf(s);
  let opened = false;
  const lines = [];
  if (presidency.incumbent.kind === 'giocatore') { s = presidentialTerm(s, presidency, date); presidency = s.presidency; }
  const schedule = presidencySchedule(presidency.incumbent);
  const number = (presidency.incumbent.number ?? 1) + 1;
  let role = { elector: false, delegate: false, leader: false, blocId: null };
  if (!presidency.election && date >= schedule.opensAt) {
    const reason = presidentialPostponement(s, date);
    if (reason) {
      if (presidency.postponed?.reason !== reason) presidency = { ...presidency, postponed: { since: date, reason }, log: [{ id: uniqueId(presidency.log, `${date}-rinvio`), date, kind: 'rinvio', text: `L’elezione del Presidente è rinviata: ${reason}` }, ...presidency.log].slice(0, 40) };
    } else {
      const delegate = presidentialDelegate(s, number);
      const world = s.world;
      const cohesion = world?.playerPartyId && s.game.party?.org ? { [world.playerPartyId]: s.game.party.org.cohesion } : {};
      const assembly = composeAssembly({ parliament: s.parliament, world, seed: `${presidency.seed}|${number}`, cohesion, playerPartyId: world?.playerPartyId ?? null, playerDelegate: delegate });
      role = presidentialRole(s, number, assembly, delegate);
      const delayed = Boolean(presidency.postponed);
      const result = openPresidentialElection(presidency, { date, assembly, player: role, reason: delayed ? presidency.postponed.reason : null, firstBallot: delayed ? advanceDays(date, 14) : null });
      presidency = { ...result.presidency, postponed: null };
      lines.push(...result.lines);
      opened = true;
      if (s.world) s = { ...s, world: applyWorldSignals(s.world, [{ type: 'chronicle', kind: 'governo', icon: 'dome', title: 'Si apre la corsa al Quirinale', body: result.lines[0], tone: 'neutral' }], date) };
    }
  }
  if (presidency.election) {
    role = presidentialRole(s, number, presidency.election.assembly ? { blocs: presidency.election.blocs } : null, presidentialDelegate(s, number));
    if (!presidency.election.player.blocId && role.blocId) presidency = { ...presidency, election: { ...presidency.election, player: { ...presidency.election.player, blocId: role.blocId, role: role.leader ? 'leader' : role.delegate ? 'delegato' : role.elector ? 'elettore' : 'osservatore' } } };
    const election = presidency.election;
    const out = advanceElection(presidency, { date });
    presidency = out.presidency;
    lines.push(...out.lines.slice(-3));
    if (presidency.election && presidency.election.player.vote) presidency = { ...presidency, election: { ...presidency.election, player: { ...presidency.election.player, voted: presidency.election.player.vote, vote: null } } };
    if (out.elected) {
      const proclaimed = proclaim(presidency, { elected: out.elected, politician: playerOf(s), date: out.elected.date });
      s = { ...s, presidency: proclaimed.presidency };
      s = concludePresidentialElection(s, proclaimed, { election: presidency.election, role, date });
      if (lines.length && s.game.lastReport) s = { ...s, game: { ...s.game, lastReport: { ...s.game.lastReport, lines: [...s.game.lastReport.lines, ...lines.slice(-3)] } } };
      return s;
    }
  }
  s = { ...s, presidency };
  if (presidency.election) s = { ...s, game: presidentialAgenda(s, presidency, role, { opened, date }) };
  if (lines.length && s.game.lastReport) s = { ...s, game: { ...s.game, lastReport: { ...s.game.lastReport, lines: [...s.game.lastReport.lines, ...lines.slice(-3)] } } };
  return s;
}

// The election is over: the government feels it, the force of the player too; the player becomes President, or stops being one.
function concludePresidentialElection(input, proclaimed, { election, role, date }) {
  let s = input;
  const { candidate, isPlayer, former, incumbent } = proclaimed;
  const elected = proclaimed.presidency.last?.outcome ?? {};
  const governing = election.blocs.filter(bloc => bloc.governing);
  const governingElectors = governing.reduce((sum, bloc) => sum + bloc.electors, 0) || 1;
  const backing = governing.filter(bloc => (candidate?.sponsors ?? []).includes(bloc.id)).reduce((sum, bloc) => sum + bloc.electors, 0) / governingElectors;
  // The Government: broad agreement calms it, a President chosen against part of the majority shakes it.
  const government = s.parliament?.government;
  let note = null;
  if (government && ['active', 'crisis', 'awaiting-confidence'].includes(government.status)) {
    const broad = elected.rule === 'due-terzi';
    const delta = broad ? 3 : backing >= 0.75 ? 2 : backing < 0.5 ? -6 : 0;
    const partners = { ...(government.partners ?? {}) };
    if (backing < 0.5) for (const bloc of governing.filter(item => !(candidate?.sponsors ?? []).includes(item.id))) for (const group of ['camera', 'senato'].flatMap(chamber => s.parliament.chambers?.[chamber]?.groups ?? []).filter(item => item.partyId === bloc.partyId)) if (partners[group.groupId]) partners[group.groupId] = { ...partners[group.groupId], satisfaction: clampTo((partners[group.groupId].satisfaction ?? 60) - 5, 0, 100) };
    s = { ...s, parliament: { ...s.parliament, government: { ...government, stability: clampTo((government.stability ?? 50) + delta, 0, 100), partners } } };
    note = broad ? 'Larghe intese sul Quirinale: la maggioranza ne esce più solida.' : backing < 0.5 ? 'Il Quirinale divide la maggioranza: il governo ne esce indebolito.' : backing >= 0.75 ? 'La maggioranza elegge il suo candidato.' : null;
  }
  if (s.world) s = { ...s, world: applyWorldSignals(s.world, [{ type: 'chronicle', kind: 'governo', icon: 'dome', title: `Eletto il Presidente della Repubblica`, body: `${proclaimed.lines[0]}${note ? ` ${note}` : ''} (simulazione).`, tone: 'good' }], date) };
  s = addTimeline(s, [{ kind: 'governo', title: `Quirinale: ${shortName(candidate?.label ?? 'nuovo Presidente')} eletto al ${elected.ballot}º scrutinio`, detail: `${elected.votes} voti su ${elected.total}`, tone: 'neutral' }]);
  // What it leaves the player: the force that backed the winner gains, the one that lost its man pays.
  let game = deepCopy(s.game);
  const ownBloc = role.blocId;
  const sponsoredByOwn = Boolean(ownBloc && (candidate?.sponsors ?? []).includes(ownBloc));
  const playerCandidate = election.candidates.find(item => item.isPlayer);
  if (!isPlayer) {
    if (role.leader && sponsoredByOwn) { if (game.party) game.party.support = clampTo(game.party.support + 4, 0, 100); game.resources.politicalCapital = clampTo(game.resources.politicalCapital + 3, 0, 100); remember(game, { date, kind: 'alleanza', text: `Il candidato del tuo gruppo è eletto al Quirinale (${shortName(candidate?.label)})`, weight: 1, tone: 'good' }); }
    else if (role.leader && election.candidates.some(item => (item.sponsors ?? []).includes(ownBloc) && item.withdrawn)) { if (game.party) game.party.support = clampTo(game.party.support - 3, 0, 100); remember(game, { date, kind: 'sconfitta-elettorale', text: 'Il tuo candidato al Quirinale è stato bruciato', weight: 0.8 }); }
    if (playerCandidate && playerCandidate.id !== candidate?.id) { remember(game, { date, kind: 'sconfitta-elettorale', text: 'Candidato al Quirinale senza successo', weight: 1.2 }); game.resources.politicalCapital = clampTo(game.resources.politicalCapital - 2, 0, 100); }
    // A paper that did not follow the line of the force is secret, but not always: the suspicion has a price.
    if (election.player.voted && election.player.voted !== 'linea' && seededRandom(`${s.career.id}|sospetto|${election.id}`)() < 0.15 && game.party) { game.party.support = clampTo(game.party.support - 3, 0, 100); remember(game, { date, kind: 'dissenso', text: 'Si sospetta che tu sia stato un franco tiratore al Quirinale', weight: 0.8 }); }
    // The deals made are paid later: an ally comes to collect.
    let next = { ...s, game };
    for (const deal of election.player.deals ?? []) {
      const bloc = election.blocs.find(item => item.id === deal.blocId);
      const group = bloc?.partyId ? ['camera', 'senato'].flatMap(chamber => s.parliament.chambers?.[chamber]?.groups ?? []).find(item => item.partyId === bloc.partyId) : null;
      next = { ...next, game: scheduleFollowUp(next.game, { weeks: 8, chance: 0.8, label: `${bloc?.label ?? 'Un alleato'} chiede il conto del voto al Quirinale`, hint: `${bloc?.label ?? 'Un alleato'} potrebbe chiedere il conto del suo voto per il Quirinale`, effects: { stats: { reputation: -0.5 }, ...(group ? { groups: { [group.groupId]: -6 } } : {}), party: { support: -1 } }, memory: { kind: 'alleato-tradito', text: `${bloc?.label ?? 'Un alleato'} ti rinfaccia l’accordo sul Quirinale`, subject: bloc?.partyId ?? null, weight: 0.8 } }, 'Accordo sul Quirinale') };
    }
    s = next;
    if (former?.kind === 'giocatore') s = endPresidency(s, { date, reason: 'Il successore è stato eletto' });
  } else {
    s = { ...s, game };
    s = becomePresident(s, proclaimed, { date });
  }
  return s;
}

// ---------- incompatibility: the President holds no other office ----------
function becomePresident(input, proclaimed, { date }) {
  let s = input;
  const player = playerOf(s);
  const incumbent = proclaimed.incumbent;
  const reelected = Boolean(incumbent.reelected);
  if (reelected) {
    s = { ...s, game: { ...s.game, flags: { ...s.game.flags, president: { since: incumbent.since, termEnds: termEndOf(incumbent) } } } };
    s = addTimeline(s, [{ kind: 'incarico', title: 'Rieletto Presidente della Repubblica', detail: `${incumbent.votes} voti su ${proclaimed.record.total}`, tone: 'good' }]);
    return { ...s, ui: { ...s.ui, toast: 'Rieletto Presidente della Repubblica' } };
  }
  // Ministers and the premier resign; the seat in Parliament, the councils and the European seat end.
  let parliament = s.parliament;
  if (parliament?.government) parliament = { ...parliament, government: { ...parliament.government, ministers: parliament.government.ministers.map(item => item.playerAppointed && !item.endedAt ? { ...item, endedAt: date, endReason: 'Eletto Presidente della Repubblica' } : item), ...(parliament.government.primeMinister === 'player' && ['active', 'crisis'].includes(parliament.government.status) ? { status: 'fallen', primeMinister: null, fallenAt: date, fallenReason: 'Il Presidente del Consiglio è eletto Presidente della Repubblica' } : {}) } };
  if (parliament !== s.parliament) s = computeParliamentUpdate(s, parliament, s.ui.toast);
  s = endMandate(s, 'Eletto Presidente della Repubblica');
  for (const kind of ['comune', 'provincia', 'regione', 'europa']) s = closeInstitution(s, kind, date);
  const closing = new Set(s.dataset.offices.filter(item => item.politicianId === player?.id && !item.endDate && !/inizial/i.test(item.title)).map(item => item.id));
  s = { ...s, dataset: closeOffices(s.dataset, [...closing], date, 'incompatibilità') };
  // The party is left (the force goes on without the player), the campaign in progress is withdrawn.
  if (s.game.party) {
    const left = leavePartyFor({ game: s.game, stats: statsOf(s), parliament: s.parliament }, gameEnv(s), 'Eletto Presidente della Repubblica: ogni carica di partito è incompatibile');
    s = applyGameResult(s, left.ctx, s.ui.toast, [{ type: 'party-left' }]);
  }
  if (s.campaign?.status === 'active') s = { ...s, campaign: null, game: { ...s.game, elections: s.game.elections.map(item => item.status === 'running' ? { ...item, status: 'missed', campaignId: null } : item) } };
  // The office, the flag and the memory.
  const game = deepCopy(s.game);
  game.flags = { ...game.flags, president: { since: incumbent.since, termEnds: termEndOf(incumbent) } };
  game.inbox = game.inbox.filter(item => /^(quirinale|presidente)-/.test(item.templateId ?? ''));
  game.week = { ...game.week, categoriesUsed: [], activityUses: {} };
  remember(game, { date, kind: 'vittoria-elettorale', text: `Eletto Presidente della Repubblica al ${incumbent.ballot}º scrutinio (${incumbent.votes} voti)`, weight: 3 });
  const office = { id: `incarico-presidente-${incumbent.number}`, title: 'Presidente della Repubblica (scenario)', institution: 'Quirinale (scenario di gioco)', level: 'presidente', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: date, endDate: null };
  s = { ...s, game, dataset: openOffice(s.dataset, office) };
  s = { ...s, dataset: { ...s.dataset, politicians: s.dataset.politicians.map(item => item.id === player?.id ? { ...item, roleId: office.id } : item) }, career: { ...s.career, currentLevel: 'presidente', status: 'elected' } };
  // A crisis already under way when the player takes office: the consultations were led by the President who is leaving; from today they are the player's (art. 92), so they start
  // again at this date and end with the player's decision (legislature-engine askPresident), instead of going on to a dissolution decided without the player.
  const formation = s.national?.formation;
  if (formation && !['completata', 'fallita'].includes(formation.phase)) s = { ...s, national: nationalHistory({ ...s.national, formation: { ...formation, phase: 'insediamento', firstSitting: date, consultationsEnd: null, exploratory: false, attempts: 0, presidentAsked: null, presidentChoice: null } }, date, 'formazione', 'Il nuovo Presidente della Repubblica riapre le consultazioni.') };
  s = addTimeline(s, [{ kind: 'incarico', title: 'Eletto Presidente della Repubblica', detail: `${incumbent.votes} voti su ${proclaimed.record.total}: lasci ogni altra carica`, tone: 'good' }]);
  return { ...s, ui: { ...s.ui, toast: 'Sei il Presidente della Repubblica: lasci ogni altra carica' } };
}
// The seven years end (a successor is elected, or the President resigns): the office closes, the former President is
// a senator for life by right (art. 59) and no longer has a party.
function endPresidency(input, { date, reason, seat = true }) {
  let s = input;
  const player = playerOf(s);
  if (!s.game.flags?.president && !s.game.flags?.exPresident) return s;
  const game = deepCopy(s.game);
  const term = game.flags.president ?? {};
  game.flags = { ...game.flags, president: null, exPresident: { since: date, term, reason } };
  remember(game, { date, kind: 'decisione', text: `Finisce il tuo mandato di Presidente della Repubblica: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`, weight: 1.5 });
  s = { ...s, game, dataset: closeOffices(s.dataset, s.dataset.offices.filter(item => item.politicianId === player?.id && item.level === 'presidente' && !item.endDate).map(item => item.id), date) };
  // A seat in the Senate by right: the group of the Misto, or a group of the senators for life made for the purpose.
  let parliament = s.parliament;
  if (seat && parliament?.chambers?.senato) {
    let group = (parliament.chambers.senato.groups ?? []).find(item => /misto/i.test(item.officialName ?? '') && !item.partyId) ?? (parliament.chambers.senato.groups ?? []).find(item => !item.partyId);
    if (!group) {
      group = { groupId: 'senato-senatori-a-vita', officialName: 'Misto – senatori a vita', chamber: 'senato', simulatedSeats: 0, partyId: null, component: true, independent: true, axis: 0, color: null, simulated: true, reference: { memberCount: 0, leaderPoliticianId: null, countAsOf: date, source: DATA_SOURCES.SIMULATION, verified: false, sourceUrl: null, sourceName: 'Senatori a vita (simulazione)' }, source: DATA_SOURCES.SIMULATION };
      parliament = { ...parliament, chambers: { ...parliament.chambers, senato: { ...parliament.chambers.senato, groups: [...parliament.chambers.senato.groups, group] } }, relations: { ...parliament.relations, [group.groupId]: { value: 60, source: DATA_SOURCES.SIMULATION } } };
    }
    parliament = enterParliament(parliament, { politicianId: player?.id ?? null, chamber: 'senato', groupId: group.groupId, territoryName: playerOf(s)?.region ?? null, currentDate: date });
    s = computeParliamentUpdate({ ...s, career: { ...s.career, currentLevel: 'senatore', parliamentContext: { mode: 'real-context', chamber: 'senato', groupId: group.groupId, territoryName: player?.region ?? null, via: 'diritto', since: date, source: DATA_SOURCES.SIMULATION } } }, withCapital(parliament, s.game), s.ui.toast);
    s = { ...s, dataset: openOffice(s.dataset, { id: makeId('incarico-senatore-a-vita'), title: 'Senatore a vita di diritto (ex Presidente della Repubblica)', institution: 'Senato della Repubblica', level: 'senatore', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: date }) };
  }
  s = addTimeline(s, [{ kind: 'incarico', title: 'Finisce il mandato da Presidente della Repubblica', detail: reason, tone: seat ? 'neutral' : 'bad' }]);
  if (!seat) return { ...s, career: { ...s.career, currentLevel: null }, game: { ...s.game, flags: { ...s.game.flags, exPresident: null } } };
  return { ...s, ui: { ...s.ui, toast: 'Il mandato è finito: sei senatore a vita di diritto' } };
}

// ---------- the decisions of the agenda about the Quirinale ----------
// A law approved by the Chambers that can still be sent back (art. 74): once, within the window, only the laws of the Chambers' own calendar.
function returnableLaw(s, lawId) {
  const law = s.parliament?.laws?.find(item => item.id === lawId);
  if (!law || law.stage !== 'approved' || !law.auto) throw new Error('Si può rinviare solo una legge approvata dalle Camere e non ancora promulgata.');
  if (law.returned) throw new Error('Una legge si può rinviare una volta sola (art. 74).');
  if (elapsedDays(law.updatedAt ?? s.clock.currentDate, s.clock.currentDate) > PRESIDENCY_RULES.returnWindowDays) throw new Error(`Sono passati più di ${PRESIDENCY_RULES.returnWindowDays} giorni dall’approvazione: la legge è stata promulgata.`);
  return law;
}
// The law goes back to the Chambers: its effects stop, the sponsor's group cools down, the Government feels it, the press tells it.
function returnLawTo(next, lawId, date) {
  const law = next.parliament.laws.find(item => item.id === lawId);
  let parliament = next.parliament;
  parliament = { ...parliament, laws: parliament.laws.map(item => item.id === lawId ? { ...item, stage: 'final-vote', status: 'final-vote', returned: { at: date, by: 'presidente' }, nextStepAt: advanceDays(date, 14), updatedAt: date, stageSince: date } : item), history: [...(parliament.history ?? []), { id: makeId('attivita-parlamentare'), date, type: 'legge-rinviata', text: `Il Presidente della Repubblica rinvia alle Camere “${law.title}” (art. 74).`, details: { lawId }, source: DATA_SOURCES.SIMULATION }] };
  const government = parliament.government;
  if (government && ['active', 'crisis'].includes(government.status)) {
    const partners = { ...(government.partners ?? {}) };
    const sponsor = law.sponsor?.groupId;
    if (sponsor && partners[sponsor]) partners[sponsor] = { ...partners[sponsor], satisfaction: clampTo((partners[sponsor].satisfaction ?? 60) - 4, 0, 100) };
    parliament = { ...parliament, government: { ...government, stability: clampTo((government.stability ?? 50) - 3, 0, 100), partners } };
  }
  let s = computeParliamentUpdate(next, parliament, 'Legge rinviata alle Camere');
  if (s.society) s = { ...s, society: mediaEvent(revokeMeasure(s.society, law.title), { outletId: 'quotidiani', tone: 0.4, intensity: 1, headline: `Il Presidente della Repubblica rinvia alle Camere “${law.title}”`, date, week: s.game.week.index }) };
  const presidency = presidencyOf(s);
  return { ...s, presidency: { ...presidency, incumbent: { ...presidency.incumbent, returned: [...(presidency.incumbent.returned ?? []), { lawId, title: law.title, date }] } } };
}
// A decree-law the President does not emanate lapses at once: its effects are undone and the Government is the weaker for it.
function refuseDecreeTo(s, lawId, date) {
  const law = s.parliament?.laws?.find(item => item.id === lawId);
  if (!law || !['decreto'].includes(law.kind)) return s;
  const parliament = recordParliament({ ...s.parliament, laws: s.parliament.laws.map(item => item.id === lawId ? { ...item, stage: 'lapsed', status: 'lapsed', lapsedReason: 'Rifiuto di emanazione del Presidente della Repubblica', updatedAt: date } : item) }, date, 'decreto-decaduto', `Il Presidente della Repubblica rifiuta di emanare il decreto “${law.title}”: decade.`, { lawId, source: DATA_SOURCES.SIMULATION });
  let next = computeParliamentUpdate(s, parliament, 'Decreto non emanato');
  if (next.society) next = { ...next, society: revokeMeasure(next.society, law.title) };
  return next;
}
function applyPresidentAct(input, actId, date, params = {}) {
  const act = PRESIDENT_ACTS[actId];
  if (!act) return input;
  let s = input;
  const presidency = presidencyOf(s);
  s = { ...s, presidency: applyPresidentCredit(presidency, act.credit, { date, act: actId, text: act.line }) };
  const government = s.parliament?.government;
  if (government && ['active', 'crisis'].includes(government.status) && act.stability) s = { ...s, parliament: { ...s.parliament, government: { ...government, stability: clampTo((government.stability ?? 50) + act.stability, 0, 100) } } };
  if (s.society && act.mood) s = { ...s, society: mediaEvent(s.society, { outletId: 'tv-nazionale', tone: act.mood > 0 ? 1 : -0.6, intensity: Math.min(1.5, 0.6 + Math.abs(act.mood)), headline: `Il Presidente della Repubblica: ${act.label.toLowerCase()}`, date, week: s.game.week.index }) };
  const stats = statsOf(s);
  const changed = Object.fromEntries(Object.entries(act.stats ?? {}).map(([metric, value]) => [metric, roundStat((stats[metric] ?? 50) + value)]));
  if (Object.keys(changed).length) s = { ...s, dataset: { ...s.dataset, statistics: writeStats(s, { ...stats, ...changed }) } };
  if (act.memory) { const game = deepCopy(s.game); remember(game, { date, ...act.memory }); s = { ...s, game }; }
  const week = s.game.week.index;
  const lawBefore = params.lawId ? s.parliament?.laws?.find(item => item.id === params.lawId) : null;
  // What the decision also does to the laws and the country, and the commitment it leaves to be checked.
  if (act.law === 'return' && params.lawId) { try { returnableLaw(s, params.lawId); s = returnLawTo(s, params.lawId, date); } catch (error) { s = { ...s, ui: { ...s.ui, toast: error.message } }; } }
  if (act.law === 'refuse' && params.lawId) s = refuseDecreeTo(s, params.lawId, date);
  if (act.shock && s.society) s = { ...s, society: societyShock(s.society, act.shock) };
  if (act.court) { const presidency = presidencyOf(s); s = { ...s, presidency: { ...presidency, incumbent: { ...presidency.incumbent, court: [...(presidency.incumbent.court ?? []), { profile: act.court, date, week }] } } }; }
  if (act.ledger) {
    const government = s.parliament?.government;
    const baseline = act.ledger.kind === 'garanzia' ? (government?.stability ?? 50) - (act.stability ?? 0) : null;
    const base = ['rilievi', 'rinvio'].includes(act.ledger.kind) ? (lawBefore?.amendments ?? []).length : null;
    s = { ...s, presidency: addLedger(presidencyOf(s), { kind: act.ledger.kind, act: actId, date, week, dueWeek: week + act.ledger.weeks, lawId: params.lawId ?? null, area: act.ledger.area ?? params.area ?? (act.ledger.kind === 'messaggio' ? areaOf(s.society?.issues?.[0]?.topic)?.id ?? 'pa' : null), partner: act.ledger.partner ?? null, profile: act.court ?? null, baseline, base }) };
  }
  return s;
}
function presidencyDecision(s, special) {
  const date = s.clock.currentDate;
  const type = special.type;
  const params = special.params ?? {};
  let presidency = presidencyOf(s);
  try {
    if (type.startsWith('presidency-act-')) return applyPresidentAct(s, type.slice('presidency-act-'.length), date, params);
    if (type.startsWith('presidency-formation-')) {
      const formation = s.national?.formation;
      const choice = type.slice('presidency-formation-'.length);
      if (!formation || ['completata', 'fallita'].includes(formation.phase)) return s;
      const semester = whiteSemester(presidency.incumbent, date, s.national?.legislature?.naturalEnd ?? null);
      const presidentChoice = choice === 'dissolve' && semester.active ? 'main' : choice === 'dissolve' ? 'dissolve' : choice;
      const text = presidentChoice === 'dissolve' ? 'Decidi di sciogliere le Camere.' : presidentChoice === 'tech' ? 'Decidi di tentare un governo del Presidente.' : presidentChoice === 'alt' ? 'Decidi di affidare l’incarico all’alternativa.' : 'Decidi di affidare l’incarico alla maggioranza più solida.';
      const incumbent = { ...presidency.incumbent, formations: (presidency.incumbent.formations ?? 0) + 1 };
      // The choice of the consultations is checked weeks later: does the Government it produced have the confidence and hold?
      const week = s.game.week.index;
      const noted = addLedger({ ...presidency, incumbent }, { kind: presidentChoice === 'dissolve' ? 'scioglimento' : 'incarico', act: `consultazioni-${presidentChoice}`, date, week, dueWeek: week + (presidentChoice === 'dissolve' ? 20 : 14), choice: presidentChoice });
      const next = { ...s, presidency: noted, national: nationalHistory({ ...s.national, formation: { ...formation, presidentChoice } }, date, 'consultazioni', text) };
      return choice === 'dissolve' && semester.active ? { ...next, ui: { ...next.ui, toast: 'Sei nel semestre bianco: non puoi sciogliere le Camere' } } : next;
    }
    const election = presidency.election;
    if (!election || election.phase === 'conclusa') return s;
    const rand = seededRandom(`${s.career.id}|${type}|${date}|${election.ballots.length}`);
    if (type === 'presidency-vote-linea') presidency = setPresidentialVote(presidency, 'linea');
    else if (type === 'presidency-vote-bianca') presidency = setPresidentialVote(presidency, 'bianca');
    else if (type === 'presidency-vote-c1' || type === 'presidency-vote-c2') presidency = setPresidentialVote(presidency, params[type.endsWith('c1') ? 'cand1Id' : 'cand2Id'] ?? 'linea');
    else if (type === 'presidency-line-c1' || type === 'presidency-line-c2') presidency = sponsorCandidate(presidency, { date, candidateId: params[type.endsWith('c1') ? 'cand1Id' : 'cand2Id'], rand }).presidency;
    else if (type === 'presidency-line-bianca') presidency = setPlayerLine(presidency, { kind: 'bianca' });
    // Waiting does not undo a line the player has already given to the force.
    else if (type === 'presidency-wait') { if (!election.blocs.find(item => item.id === election.player.blocId)?.playerLine) presidency = setPlayerLine(presidency, { kind: 'bianca' }); }
    else if (type === 'presidency-propose' || type === 'presidency-shared') {
      const bloc = election.blocs.find(item => item.id === election.player.blocId);
      const proj = projection(election);
      const viab = Object.fromEntries((proj?.rows ?? []).map(row => [row.id, row.viability]));
      const field = election.candidates.filter(item => !item.withdrawn && !item.isPlayer);
      const target = type === 'presidency-propose'
        ? field.filter(item => item.camp === bloc?.camp).sort((a, b) => (['bandiera', 'leader'].includes(b.type) ? 1 : 0) - (['bandiera', 'leader'].includes(a.type) ? 1 : 0) || (viab[b.id] ?? 0) - (viab[a.id] ?? 0))[0]
        : field.filter(item => item.breadth >= 60 && !item.reserve).sort((a, b) => (viab[b.id] ?? 0) - (viab[a.id] ?? 0))[0];
      if (!target) return { ...s, ui: { ...s.ui, toast: 'Nessun candidato adatto è in campo' } };
      presidency = sponsorCandidate(presidency, { date, candidateId: target.id, rand }).presidency;
    }
    else if (type === 'presidency-accept' || type === 'presidency-reelect') {
      const standing = presidentialStanding(s, presidency);
      const role = presidentialRole(s, election.number, { blocs: election.blocs }, null);
      presidency = declareCandidacy(presidency, { date, standing, label: playerOf(s)?.displayName ?? 'Il tuo nome', sponsored: role.leader || (s.game.party?.rank ?? 0) >= 4, acclaim: presidency.incumbent.kind === 'giocatore' ? Math.max(0, ((presidency.incumbent.credit ?? 0) - 50) * 0.55) : 0 });
    }
    else if (type === 'presidency-decline' || type === 'presidency-step-down') presidency = { ...presidency, election: { ...presidency.election, player: { ...presidency.election.player, declined: true } } };
    else return s;
  } catch (error) { return { ...s, ui: { ...s.ui, toast: error.message } }; }
  return { ...s, presidency };
}

// ---------- the plan of the week (see planPreview / executePlan in the store) ----------
const PLAN_MAX = 12;
const planKey = op => [op.kind, op.id ?? '', op.action ?? '', op.target ?? '', op.cadreId ?? '', op.committeeId ?? ''].join('|');
function normalizePlan(operations) {
  if (!Array.isArray(operations)) throw new Error('Il piano non è valido.');
  const seen = new Set();
  const ops = [];
  for (const raw of operations) {
    if (!raw || typeof raw !== 'object' || !['activity', 'committee', 'cadre', 'treasury'].includes(raw.kind)) throw new Error('Operazione non riconosciuta.');
    const op = { kind: raw.kind, id: raw.id ?? null, action: raw.action ?? null, target: raw.target ?? null, cadreId: raw.cadreId ?? null, committeeId: raw.committeeId ?? null };
    const key = planKey(op);
    if (seen.has(key)) throw new Error(`«${planLabel(op)}» compare due volte nel piano: ogni operazione si fa una volta.`);
    seen.add(key);
    ops.push(op);
  }
  if (ops.length > PLAN_MAX) throw new Error(`Un piano può avere al massimo ${PLAN_MAX} operazioni.`);
  return ops;
}
const planLabel = op => op.kind === 'activity' ? (WEEKLY_ACTIVITIES.find(item => item.id === op.id)?.label ?? op.id) : op.kind === 'committee' ? `${COMMITTEE_ACTIONS[op.action]?.label ?? op.action}${op.id ? ` (${state.game?.party?.org?.committees?.find(item => item.id === op.id)?.name ?? op.id})` : ''}` : op.kind === 'cadre' ? `${CADRE_ACTIONS[op.action]?.label ?? op.action}` : (TREASURY_OPERATIONS.find(item => item.id === op.id)?.label ?? op.id);
const costDelta = (before, after) => ({ ap: before.ap - after.ap, funds: before.funds - after.funds, capital: before.capital - after.capital, treasury: before.treasury - after.treasury });
function runPlanOperation(op) {
  if (op.kind === 'activity') return store.performWeeklyActivity(op.id, op.target);
  if (op.kind === 'committee') return store.committeeAction(op.action, { committeeId: op.id });
  if (op.kind === 'cadre') return store.partyCadreAction({ action: op.action, cadreId: op.cadreId, committeeId: op.committeeId });
  return store.startTreasuryOperation(op.id);
}
// ---------- the open votes (floor-votes.js) ----------
// A vote in an assembly where the player sits is counted only when the player casts the ballot: here, once, with the same deterministic resolution whether the sitting is followed live or simulated.
// In the browser nothing can cast it for the player. The scripts that play whole careers without a page (Node, no document) register a voter of their own, which casts an explicit ballot for every
// open vote (by default the line of the player's group): it is never used by the game on a device.
let headlessVoter = typeof document === 'undefined' || globalThis.__testVoter ? vote => vote.intention ?? vote.line ?? 'astenuto' : null;
function castOpenVoteIn(voteId, choice, { mode = 'simulata' } = {}) {
  if (!BALLOTS[choice]) throw new Error('Scegli come votare: Favorevole, Contrario o Astenuto.');
  const vote = openVotesOf(state).find(item => item.id === voteId);
  if (!vote) throw new Error('Questa votazione non è più aperta.');
  const date = state.clock.currentDate;
  let next = state, result = null;
  if (vote.scope === 'fiducia') {
    next = { ...state, parliament: setConfidenceVote(state.parliament, choice, vote.governmentId) };
  } else if (vote.scope === 'nazionale' && vote.own) {
    // The player's own bill: the vote the player opened (advanceLaw) is counted now, with the ballot.
    const law = state.parliament.laws.find(item => item.id === vote.lawId);
    const ready = { ...state.parliament, laws: state.parliament.laws.map(item => item.id === law.id ? { ...item, pendingPlayerVote: choice, floor: null } : item) };
    const out = advanceLaw(withContactSupport(ready, state.game?.contacts ?? [], law.id), law.id, law.floor.action ?? 'vote', date);
    const finished = ['approved', 'rejected'].includes(out.law.stage);
    const delta = finished ? (out.law.stage === 'approved' ? { reputation: 1, influence: 1, experience: 1, notoriety: 0.5 } : { reputation: -0.5, experience: 0.5 }) : { influence: 0.25 };
    next = computeParliamentUpdate(state, out.parliament, state.ui.toast, delta);
    result = out.law.votes.at(-1);
  } else if (vote.scope === 'nazionale') {
    const before = state.parliament;
    const out = castFloorVote(before, vote.lawId, choice, { date, rand: seededRandom(`${state.career.id ?? 'carriera'}|${vote.floorKey}|aula`), world: state.world, society: state.society });
    next = computeParliamentUpdate(state, withCapital(out.parliament, state.game), state.ui.toast);
    next = { ...next, world: legislativeEffects(next.world, before, next.parliament, date) };
    for (const event of out.events.filter(item => item.type === 'voto-giocatore')) next = playerVoteOutcome(next, event).state;
    next = { ...next, parliament: withCapital(next.parliament, next.game) };
    result = out.vote;
  } else {
    next = tickLocal(state, date, { instId: vote.instId, actId: vote.actId, ballot: choice });
    const act = localOf(next).institutions.find(item => item.id === vote.instId)?.acts.find(item => item.id === vote.actId);
    result = act?.votes?.at(-1)?.floorKey === vote.floorKey ? act.votes.at(-1) : act?.committeeVote?.floorKey === vote.floorKey ? act.committeeVote : null;
  }
  // What the Aula remembers: a live sitting can be left and resumed from where it was (aulaLive, then aulaProgress); a simulated one has told its result and is not offered again.
  const game = { ...next.game, flags: { ...next.game.flags } };
  if (game.flags.floorMode?.id === voteId) delete game.flags.floorMode;
  if (vote.voteId && result) {
    if (mode === 'diretta') game.flags.aulaLive = vote.voteId;
    else game.flags.aulaSeen = [...new Set([...(game.flags.aulaSeen ?? []), vote.voteId])].slice(-60);
  }
  state = withObjectives({ ...next, game, ui: { ...next.ui, toast: `Hai votato: ${BALLOTS[choice]}` } });
  return { vote, choice, mode, result, deferred: Boolean(vote.deferred), voteId: vote.voteId };
}
// Before a week is closed: null when nothing waits (or the headless voter cast every ballot), otherwise the votes that stop the close.
// What the player's role lets him do about a promise (program-engine.js: promiseFeasibility). From the offices actually held, never from a label or from the party: a mayor without a party governs, a councillor of the
// opposition does not. executive = head or member of a local executive, minister, Prime Minister; seat = a seat in a council or in Parliament; majority = in or supporting the majority (a council: the majority list).
function promisePowerOf(s) {
  try {
    const roles = playerRoles(s);
    const kinds = new Set(roles.roles.map(item => item[0]));
    const executive = ['esecutivo-locale', 'assessore', 'ministro', 'vicepremier', 'premier', 'sottosegretario', 'presidente'].some(id => kinds.has(id));
    const localSeats = (s.local?.institutions ?? []).filter(item => item.status === 'active');
    const seat = Boolean(s.parliament?.player?.groupId) || localSeats.length > 0;
    const majority = playerInMajority(s.parliament) || isPrimeMinister(s.parliament) || localSeats.some(item => item.executive?.leader === 'player' || item.playerInMajority === true || item.side === 'maggioranza');
    const alliance = s.world?.parties && s.game?.party ? (s.world.alliances ?? []).find(item => item.withPlayer && (item.partyIds?.length ?? 0) >= 2) : null;
    const profile = powerProfile(s);
    return { executive: executive && (profile.premier || profile.executiveAreas.length > 0), areas: profile.executiveAreas, seat, majority, independent: !s.game?.party, allies: Boolean(alliance) };
  } catch { return null; }
}
// The staff that takes the ballots when the player delegates (the setting «Votazioni delegate allo staff»): only the votes that do not decide anything big. A confidence vote, a bill of the player's own and
// the budget always wait for the player; the others are cast by the line of the player's group (or as an abstention) and written in the diary.
let staffDelegating = false;
// advanceMode 'decisioni' | 'delega' (docs/qa/ciclo-finale-2026-11-24.md)
let fullDelegation = false, staffMode = null;
const essentialVote = vote => vote.scope === 'fiducia' || Boolean(vote.own) || /bilancio|manovra/i.test(`${vote.kindLabel ?? ''} ${vote.title ?? ''}`);
const staffVotesMode = () => staffMode ?? loadSettings().staffVotes ?? 'ferma';
const staffTakesBallots = () => fullDelegation || staffVotesMode() !== 'ferma';
const essentialChoice = vote => vote.own ? ['favorevole', 'proposta tua: lo staff la sostiene'] : BALLOTS[vote.line] ? [vote.line, vote.scope === 'fiducia' ? (vote.line === 'favorevole' ? 'il tuo gruppo sostiene il governo' : 'il tuo gruppo è all’opposizione') : 'linea del gruppo'] : [null, null];
function castByStaff(open) {
  const chosen = staffVotesMode();
  const mode = fullDelegation && chosen === 'ferma' ? 'linea' : chosen;
  if (!staffDelegating || mode === 'ferma') return open;
  for (const vote of open) {
    let choice, why;
    if (essentialVote(vote)) { if (!fullDelegation) continue; [choice, why] = essentialChoice(vote); if (!choice) continue; }
    else { choice = mode === 'astensione' ? 'astenuto' : (BALLOTS[vote.line] ? vote.line : 'astenuto'); why = mode === 'linea' ? 'linea del gruppo' : 'astensione'; }
    try {
      castOpenVoteIn(vote.id, choice);
      const game = deepCopy(state.game);
      const text = `Lo staff ha votato per te «${vote.title}»: ${BALLOTS[choice] ?? choice} (${why}).`;
      remember(game, { date: state.clock.currentDate, kind: 'voto-staff', text, weight: essentialVote(vote) ? 0.6 : 0.3 });
      game.log = [{ id: `diario-${game.week.index}-staff-${String(vote.id).replace(/[^\w-]/g, '').slice(-40)}-${(game.log ?? []).length}`, week: game.week.index, date: state.clock.currentDate, kind: 'staff', title: essentialVote(vote) ? 'Delega totale: lo staff ha votato per te' : 'Lo staff ha votato per te', lines: [text], tone: 'neutral', source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])].slice(0, 40);
      state = { ...state, game, ui: { ...state.ui, staffDecisions: (state.ui?.staffDecisions ?? 0) + 1 } };
    } catch { /* the vote closed meanwhile */ }
  }
  const left = openVotesOf(state);
  return left.length ? left : null;
}
function openVotesBlocking() {
  let open = openVotesOf(state);
  if (!open.length) return null;
  if (!headlessVoter) return castByStaff(open);
  for (const vote of open) { const choice = headlessVoter(vote); if (BALLOTS[choice]) castOpenVoteIn(vote.id, choice); }
  open = openVotesOf(state);
  return open.length ? castByStaff(open) : null;
}
function stopForOpenVotes(open) {
  state = { ...state, ui: { ...state.ui, toast: openVotesNotice(open) } };
  emit();
  return { blocked: 'voto', votes: open };
}
// What the player brings to a radical change: the consensus, the party behind, the capital and the stability of the institutions.
function radicalContext(current) {
  if (!current.game) return null;
  const stats = statsOf(current);
  return { week: current.game.week.index, popularity: stats.popularity ?? 0, partySupport: current.game.party?.support ?? null, capital: current.game.resources?.politicalCapital ?? 0, funds: current.game.resources?.funds ?? 0, stability: current.parliament?.government?.stability ?? 50 };
}

// One step of the movement chosen by the player (found / act / decide): the engine answers with the new state of the movement and what it cost; the store pays, remembers and tells.
function applyMovement(kind, arg) {
  requireCareer();
  const week = state.game.week.index, date = state.clock.currentDate;
  const base = state.radical ?? createRadical({ date, week });
  const context = radicalContext(state);
  const rand = seededRandom(`${state.career.id ?? 'carriera'}|${date}|movimento-azione|${kind}|${typeof arg === 'string' ? arg : arg?.manifesto ?? ''}|${base.movement?.log?.length ?? 0}`);
  const result = kind === 'found' ? foundMovement(base, arg, context, { date, week }) : kind === 'act' ? movementAct(base, arg, context, { date, week, rand }) : movementDecide(base, arg, context, { date, week });
  const game = deepCopy(state.game);
  game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - (result.cost?.capital ?? 0)), funds: Math.max(0, game.resources.funds - (result.cost?.funds ?? 0)) };
  remember(game, { date, kind: 'cambio-radicale', text: result.line, weight: 1.5 });
  let next = { ...state, radical: result.radical, game, society: applyDiplomacyEffects(state.society, result.effects ?? {}) };
  if (result.effects?.stability && next.parliament?.government) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: Math.max(0, Math.min(100, Math.round((next.parliament.government.stability ?? 50) + result.effects.stability))) } } };
  if (result.groups) next = applyCountryScene(next, { fx: Object.fromEntries(Object.entries(result.groups).map(([id, value]) => [`group:${id}`, value])) });
  const stats = statsOf(next); const moved = { ...stats }; let any = false;
  for (const [key, delta] of Object.entries(result.career ?? {})) if (delta) { moved[key] = roundStat((stats[key] ?? 50) + delta); any = true; }
  if (any) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, moved) } };
  state = { ...next, ui: { ...next.ui, toast: result.line } };
  persist(); emit();
  return result;
}


// The credit of the rewarded video of the party treasury / of the electoral preparation (see claimTreasuryAdReward).
async function claimExtraAd(kind, id, at) {
  const { creditTreasuryAd, creditPrepAd } = await import('./funds-credit.js?v=20261228-2');
  if (!state.game || state.game.status === 'ended' || !state.career?.id || !id) return { ok: false, reason: 'senza-carriera' };
  const game = { ...state.game, resources: { ...state.game.resources }, party: state.game.party ? { ...state.game.party, org: state.game.party.org ? deepCopy(state.game.party.org) : state.game.party.org } : state.game.party, rewards: normalizeRewards(state.game.rewards) };
  if (kind === 'tesoreria' && !game.party?.org) return { ok: false, reason: 'senza-partito' };
  const entry = kind === 'tesoreria' ? creditTreasuryAd(game, { id, at }) : creditPrepAd(game, { id, at });
  if (!entry) return { ok: false, reason: 'duplicato' };
  state = { ...state, game }; persist(); announceCredit([entry], state.career.id); emit();
  return { ok: true, entry };
}


// The task of the secretariat somebody in office is working on (it suffers if the post changes hands: core/party-office.js dueTasks).
const officeTaskOf = positionId => { const task = state.game?.party?.org?.office?.tasks?.find(item => item.postId === positionId); return task ? { id: task.id, chance: task.chance, dueWeek: task.dueWeek } : null; };
// The cost and the effects of a nomination, as the page shows them and the store enforces them (core/appointment-economics.js).
function nominationPreview(positionId, personId, fit) {
  if (!state.game) return null;
  const party = state.game.party, org = party?.org;
  return appointmentPreview({ positionId, fit, noParty: !party, leader: Boolean(org && isPartyLeader(party)), hasOrg: Boolean(org), replacing: Boolean(state.game.appointments?.[positionId]), resources: state.game.resources, treasury: org?.treasury?.balance ?? 0, log: state.game.appointmentLog ?? [], personId, week: state.game.week.index, current: state.game.appointments?.[positionId] ?? null, posts: personId ? postsHeld(state.game.appointments ?? {}, org, personId, { exceptPosition: positionId }) : 0 });
}

export const store = {
  getState: () => state,
  // The votes that wait for the player's ballot (Home, the bill's card, the council's page).
  openVotes: () => openVotesOf(state),
  // The open votes that stop the week from closing (none when a test voter casts the ballots: only scripts and test pages have one).
  // With the setting «Votazioni delegate allo staff» on «linea» or «astensione» only the essential ballots (confidence, the player's own bills, the budget) stop the week: the others are cast by the staff.
  votesStoppingTheWeek: () => headlessVoter ? [] : staffTakesBallots() ? openVotesOf(state).filter(essentialVote) : openVotesOf(state),
  // The way the player chose to attend an open vote ('diretta' | 'simulata'): kept in the save, so a sitting left before voting reopens as it was.
  setFloorMode(voteId, mode) {
    if (!state.game || !openVotesOf(state).some(item => item.id === voteId)) return null;
    state = { ...state, game: { ...state.game, flags: { ...state.game.flags, floorMode: { id: String(voteId), mode: mode === 'diretta' ? 'diretta' : 'simulata', week: state.game.week.index } } } };
    persist(); emit();
    return state.game.flags.floorMode;
  },
  // The player's ballot on an open vote: Favorevole, Contrario or Astenuto. The vote is counted now and once; the result is the same whether the sitting is followed live or simulated.
  castOpenVote(voteId, choice, options = {}) {
    const out = castOpenVoteIn(voteId, choice, options);
    persist(); emit();
    return out;
  },
  // Only for the scripts that play careers without a page: the function that casts the ballots (null: nothing votes for the player, as in the browser).
  setHeadlessVoter(voter) { headlessVoter = typeof voter === 'function' ? voter : null; },
  getLastSaved: () => lastSaved,
  subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  // the old «Cruscotto delle conseguenze» page is now the summary of the Home and the register of «Società e istituzioni»: links and saves that point to it land there
  navigate(page) { state = { ...state, ui: { ...state.ui, activePage: page === 'cruscotto' ? 'societa' : page } }; emit(); },
  advance(days = 7) {
    if (state.game?.status === 'ended') { state = { ...state, ui: { ...state.ui, toast: 'La carriera è conclusa: inizia una nuova partita.' } }; emit(); return; }
    // An open vote of an assembly where the player sits stops the week: the ballot is the player's own, nothing casts it by default.
    const open = openVotesBlocking();
    if (open) return stopForOpenVotes(open);
    stepTime(days);
    persist(); emit();
  },
  // Skips whole weeks (open decisions take their default outcome) until the candidacy window opens.
  fastForwardToElection(type) {
    const target = upcomingElections(state.game).find(item => item.type === type);
    if (!target) throw new Error('Nessuna elezione di questo tipo in calendario.');
    if (state.campaign?.status === 'active') throw new Error('Concludi prima la campagna in corso.');
    // As many weeks as it takes to reach the window (a regional vote can be up to five years away). The window followed is the one the calendar plans NOW for this same vote: if the planner
    // moves it on the way (a vote put off for early general elections, calendar-planner.js), the advance goes on to the new window instead of stopping at the old count (same bounds as before:
    // at least 160 weeks, never more than 330 in all).
    const weeksTo = date => Math.ceil((Date.parse(date) - Date.parse(state.clock.currentDate)) / (7 * 86400000)) + 4;
    const planned = () => (state.game.elections ?? []).find(item => item.id === target.id) ?? target;
    let waitingVotes = null;
    for (let guard = 0; !openElection(state.game, type, state.clock.currentDate) && state.game.status !== 'ended' && guard < Math.max(160, Math.min(330, guard + weeksTo(planned().windowOpensAt))); guard++) { if ((waitingVotes = openVotesBlocking())) break; stepTime(7); }
    const open = openElection(state.game, type, state.clock.currentDate);
    state = { ...state, ui: { ...state.ui, toast: open ? `Candidature aperte: ${open.label}` : waitingVotes ? openVotesNotice(waitingVotes) : state.game.status === 'ended' ? 'La carriera si è conclusa' : 'Finestra non raggiunta' } };
    persist(); emit();
    return open;
  },
  // Advances to a precise future date through the ordinary weeks (stepTime, settleWeeks): no week, event, vote or election is skipped, however far the date. It stops before
  // what only the player can settle (a campaign under way, an urgent matter, a situation) unless the staff takes over (delegate: the week closes it with its default, as it always does).
  // maxWeeks ends the call early (the state is always at the end of a week, the page goes on in pieces). reason: 'data' reached, 'decisione', 'campagna' under way, 'fine' of the career, 'continua' (maxWeeks), 'bloccato' (no progress).
  advanceToDate(target, options = {}) {
    staffDelegating = Boolean(options.delegate);
    try { return store.advanceToDateInner(target, options); } finally { staffDelegating = false; }
  },
  advanceToDateInner(target, { delegate = false, maxWeeks = Infinity } = {}) {
    if (!store.hasCareer()) throw new Error('Non c’è una partita in corso.');
    if (state.game.status === 'ended') throw new Error('La carriera è conclusa: inizia una nuova partita.');
    const from = state.clock.currentDate;
    if (!isIsoDate(target)) throw new Error('Data non valida.');
    if (target <= from) throw new Error(`La data deve essere futura: oggi è il ${formatDate(from)}.`);
    if (target > advanceDays(from, Math.round(365.25 * ADVANCE_RULES.maxYears))) throw new Error(`Si può avanzare al massimo di ${ADVANCE_RULES.maxYears} anni alla volta.`);
    // The weeks it takes, with room for the days that do not line up: a real ceiling for the loop, besides the check that every step moves the clock.
    const ceiling = Math.ceil(elapsedDays(from, target) / 7) * 2 + 8;
    let steps = 0, reason = null, waiting = null, votes = null;
    for (let guard = 0; !reason; guard++) {
      const today = state.clock.currentDate;
      const days = Math.min(7, elapsedDays(today, target));
      if (!state.game || state.game.status === 'ended') reason = 'fine';
      else if (today >= target) reason = 'data';
      else if (guard >= ceiling) reason = 'bloccato';
      // a vote in an assembly where the player sits is never delegated: the advance stops until the ballot is cast
      else if ((votes = openVotesBlocking())) { reason = 'voto'; waiting = { kind: 'voto', title: votes[0].title }; }
      else if (!delegate && (waiting = awaitedFromPlayer(state, days))) reason = waiting.kind === 'campagna' ? 'campagna' : 'decisione';
      else if (steps >= maxWeeks) reason = 'continua';
      else { stepTime(days); recordTimeline(); steps++; if (state.clock.currentDate <= today) reason = 'bloccato'; }
    }
    const reached = state.clock.currentDate;
    const toast = { data: `Avanzato al ${formatDate(reached)}`, decisione: `Mi fermo prima di una decisione: ${waiting?.title}`, voto: votes ? openVotesNotice(votes) : 'Mi fermo: c’è una votazione aperta in Aula', campagna: 'Mi fermo: c’è una campagna in corso', fine: 'La carriera si è conclusa', bloccato: 'Avanzamento interrotto: il tempo non scorre', continua: state.ui.toast }[reason];
    state = { ...state, ui: { ...state.ui, toast } };
    if (steps) persist();
    emit();
    return { reason, from, target, reached, steps, waiting };
  },
  save() {
    const outcome = persist({ force: true });
    state = { ...state, ui: { ...state.ui, toast: outcome.ok ? 'Carriera salvata' : `Salvataggio non riuscito: ${outcome.error}` } };
    emit();
    return outcome;
  },
  // One change of one member of a simulated Chamber, as the weeks draw them (defezione, perdita, ritorno): the same function the weekly step uses. Refused for the player, a real person or
  // a member who is no longer in office.
  changeMember(chamber, change) {
    if (!simulatedChambers(state)) throw new Error('Le Camere non sono ancora nate da un voto della partita.');
    const stamped = stampMembers(state);
    const next = applyMemberChange(stamped, chamber, change, state.clock.currentDate);
    if (next === stamped) throw new Error('Questo cambiamento non è possibile.');
    state = next;
    persist(); emit();
    return state;
  },
  // How saving stands, as facts: seq goes up at every write that succeeded; dirty = changes not saved here; error = why the last write failed.
  saveStatus: () => ({ seq: saveSeq, ok: !saveFailure, dirty: unsaved, error: saveFailure, pending: durablePending }),
  // Waits (a few seconds at most) for a write the browser has not confirmed yet.
  whenSaved: () => new Promise(resolve => { const start = Date.now(), look = () => (!durablePending || Date.now() - start > 8000 ? resolve(!durablePending) : setTimeout(look, 60)); look(); }),
  slotConfirmed: async id => { const safety = storage.slotDurability(id); return Boolean(safety.durable || await safety.confirm); },
  // What may go online: the career as it was last saved here, never a game with changes that were not saved (or a save that failed).
  cloudSnapshot: () => store.hasCareer() && !unsaved && !saveFailure ? state : null,
  // ---------- games and save slots ----------
  hasCareer: () => state.career.status !== 'demo' && Boolean(state.game),
  // The day a new career starts: the scenario date of the real data (or the clock, when there is none loaded).
  startDate: () => realStartDate ?? state.clock.currentDate,
  hasUnsavedChanges: () => unsaved,
  currentMeta: () => slotMeta(state),
  listSlots: () => storage.listSlots().map(entry => ({ ...entry, careerId: storage.slotCareerId(entry.id) })),
  slotCareerId: id => storage.slotCareerId(id),
  // Can the career in progress be kept before another one takes its place? It can if it already has its automatic slot (which is rewritten) or if a slot is free.
  preserveCheck() {
    if (!store.hasCareer()) return { ok: true };
    let slots = [];
    try { slots = storage.listSlots(); } catch (error) { return { ok: false, reason: 'unreadable', message: `Gli slot di questo browser non si leggono (${error.message}): la carriera in corso non può essere conservata.` }; }
    const own = slots.some(entry => { if (!entry.autoPreserve) return false; try { return storage.loadSlot(entry.id)?.career?.id === state.career.id; } catch { return false; } });
    // The automatic copy of the running career has an allowance of its own (storage.js MAX_AUTO_SLOTS: the oldest automatic copy gives its place and goes to the safety copies), so the player's five
    // slots never stop a career from being kept: only a browser that cannot write does, and then the save itself says why.
    return { ok: true, automatic: own ? 'own' : slots.filter(entry => entry.autoPreserve).length < MAX_AUTO_SLOTS ? 'free' : 'rotate', manualFull: slots.filter(entry => !entry.autoPreserve).length >= slotLimit() };
  },
  // Before another career takes the place of the running one: its copy is written and waited for until the browser has confirmed it. Resolves true; throws (and nothing is replaced) when it cannot be kept.
  async preserveCurrent(name = 'Partita precedente (salvataggio automatico)') {
    if (!store.hasCareer()) return true;
    let slotId;
    try { slotId = keepCurrent(name, { requireDurable: false }); }
    catch (error) { throw error; }
    const safety = storage.slotDurability(slotId);
    if (!safety.durable && !(await safety.confirm)) throw new Error('La partita in corso non può essere conservata e resta intatta: il browser non ha confermato la copia. Esporta la carriera su file, poi libera spazio dal menu Carica partita.');
    return true;
  },
  // The name and the note of the running career (they travel with its save, also online). Written by the next save.
  labelSave(label) { state = { ...state, saveMeta: { ...(state.saveMeta ?? {}), label: cleanLabel(label) } }; },
  saveToSlot(name = null, id = null, extraMeta = {}) {
    if (!store.hasCareer()) throw new Error('Non c’è una partita da salvare.');
    const meta = slotMeta(state);
    const slotId = storage.saveSlot(state, { ...meta, ...extraMeta, name: name?.trim() || `${meta.player} · settimana ${meta.week}` }, id);
    state = { ...state, saveMeta: { ...(state.saveMeta ?? {}), careerId: state.career.id, revision: storage.latestRevision(state.career.id) } };
    const safety = storage.slotDurability(slotId);
    state = { ...state, ui: { ...state.ui, toast: safety.durable ? 'Partita salvata nello slot' : 'Salvataggio dello slot in corso…' } };
    emit();
    if (!safety.durable) safety.confirm.then(ok => { state = { ...state, ui: { ...state.ui, toast: ok ? 'Partita salvata nello slot' : 'Lo slot NON è stato salvato: il browser non ha confermato la scrittura.' } }; emit(); });
    return slotId;
  },
  // A slot behind the career's most advanced copy comes back as a career of its own (the game never takes a career back); a slot that is the latest loads as it is.
  // The name and the note of the slot become the ones of the career that is opened (an automatic copy keeps the career's own).
  loadSlot(id) {
    const entry = storage.listSlots().find(item => item.id === id), payload = storage.loadSlot(id);
    return restoreOlderOrSame(entry && !entry.autoPreserve && (entry.named || entry.note) ? { ...payload, saveMeta: { ...(payload.saveMeta ?? {}), label: { name: entry.named ? entry.name : null, note: entry.note ?? null } } } : payload, 'Partita caricata');
  },
  // The text of a slot as a file (the same format as the export of the running game).
  exportSlot(id) { return JSON.stringify({ ...storage.loadSlot(id), exportedAt: new Date().toISOString(), exportedBy: 'POLITICANDO 2026' }); },
  slotInfo: id => storage.slotInfo(id),
  localVersions: () => storage.localVersions(),
  // A copy kept aside by the game comes back as the running game (the running one is kept in a slot first, or nothing happens). A copy that is behind another one of the same career
  // (which the game would always prefer: a save never goes back) comes back as a career of its own, with a new identity; the more advanced one is not touched.
  restoreLocalVersion(id) { return restoreOlderOrSame(storage.localVersion(id), 'Versione precedente ripristinata'); },
  exportLocalVersion(id) { return JSON.stringify({ ...storage.localVersion(id), exportedAt: new Date().toISOString(), exportedBy: 'POLITICANDO 2026' }); },
  deleteSlot(id) {
    const removed = storage.deleteSlot(id);
    emit();
    // if the copy in the browser's database could not be removed, the slot could come back: the player is told
    removed.confirm.then(ok => { if (!ok) { state = { ...state, ui: { ...state.ui, toast: 'Slot eliminato, ma la copia nel database del browser non è stata rimossa: potrebbe ricomparire.' } }; emit(); } });
  },
  // A game from a slot or a file replaces the running one (which is kept in a slot first).
  loadGame(payload, toast = 'Partita caricata', { exact = false } = {}) {
    let saved = typeof payload === 'string' ? JSON.parse(payload) : payload;
    if (!isRestorableSave(saved)) throw new Error('Il file non contiene una partita di POLITICANDO 2026.');
    // A game of a newer version is refused as it is: this one would have to read it down, and lose what it does not know.
    if (isFutureSave(saved)) throw new Error(`Questa partita è di una versione più recente del gioco (versione ${saved.version}, questa è la ${STATE_VERSION}): non può essere caricata qui. Aggiorna il gioco.`);
    // «exact»: the copy asked for is the one loaded (the Test Lab restores an earlier scenario on purpose); otherwise the most advanced copy of the career wins.
    if (!exact) saved = storage.bestForCareer(saved.career.id, saved, { preferFallbackOnProgressTie: true }) ?? saved;
    if (store.hasCareer()) keepCurrent('Partita precedente (salvataggio automatico)');
    state = migrateDemoParty(prepareState(hydrateState(saved)));
    state = reconcileRewardsState(state);
    if (realForces.length && state.world && isLegacyWorld(state.world)) state = { ...state, world: buildWorld(state) };
    if (latentOutOfDate(state.world)) state = { ...state, world: withLatentForces(state.world, realLatent) };
    if (state.world) state = { ...state, world: alignWorld(state.world) };
    timelineBase = state;
    const previousCareerId = storage.load()?.career?.id ?? null;
    state = { ...state, saveMeta: { ...(state.saveMeta ?? {}), switchFromCareerId: previousCareerId && previousCareerId !== state.career.id ? previousCareerId : null, switchIntent: Boolean(previousCareerId && previousCareerId !== state.career.id) }, ui: { ...state.ui, activePage: 'panoramica', toast } };
    persist({ force: true }); emit();
    return state;
  },
  // ---------- a Multiplayer career (core/mp-engine.js on the server, core/mp-career-client.js in the browser) ----------
  // The state of a match takes the place of whatever is here: nothing is kept in a slot and nothing is written (the server holds it; in the browser the page is a guest, core/match-guest.js).
  openMatch(payload) {
    if (!isRestorableSave(payload)) throw new Error('La carriera della partita non si può aprire.');
    state = migrateDemoParty(prepareState(hydrateState(payload)));
    if (latentOutOfDate(state.world)) state = { ...state, world: withLatentForces(state.world, realLatent) };
    if (state.world) state = { ...state, world: alignWorld(state.world) };
    timelineBase = state; unsaved = false; saveFailure = null; saveLock = null; careerAway = false; weekClosed = false; lastSaved = 'Salvata sul server';
    emit();
    return state;
  },
  // What another player of the match did reaches this career: small, bounded effects on the figures everybody has, with their line in the story of the career. Only the server calls it.
  matchEvent({ stats = {}, capital = 0, support = 0, title, detail = null, tone = 'neutral' } = {}) {
    requireCareer();
    const bound = (value, max) => Math.max(-max, Math.min(max, Number(value) || 0));
    const deltas = Object.fromEntries(Object.entries(stats).filter(([metric]) => ['popularity', 'reputation', 'influence', 'notoriety', 'experience'].includes(metric)).map(([metric, value]) => { const now = playerStat(state, metric); return [metric, Math.max(-now, Math.min(100 - now, bound(value, 4)))]; }));
    let next = applyStatDeltas(state, deltas);
    const game = deepCopy(next.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital + bound(capital, 6)) };
    if (game.party && Number.isFinite(game.party.support)) game.party = { ...game.party, support: Math.max(0, Math.min(100, round2(game.party.support + bound(support, 1)))) };
    next = { ...next, game, parliament: withCapital(next.parliament, game) };
    state = title ? addTimeline(next, [{ kind: 'sfida', title: String(title).slice(0, 160), detail: detail ? String(detail).slice(0, 240) : null, tone }]) : next;
    timelineBase = state;
    persist(); emit();
    return true;
  },
  // A file chosen by the player: like a slot, a copy older than a more advanced one of the same career never replaces it (a save never goes back): it comes in as a career of its own, and the
  // message says so. A file that is not a save throws with a clear message and nothing changes.
  importGame(payload, toast = 'Partita importata') {
    const saved = typeof payload === 'string' ? JSON.parse(payload) : payload;
    if (!isRestorableSave(saved)) throw new Error('Il file non contiene una partita di POLITICANDO 2026.');
    return restoreOlderOrSame(saved, toast);
  },
  // True when this payload (text or object) is a save that importGame can open: checked without touching anything.
  canImport(payload) {
    try { const saved = typeof payload === 'string' ? JSON.parse(payload) : payload; return Boolean(isRestorableSave(saved) && !isFutureSave(saved) && typeof saved.career.id === 'string' && saved.career.id); } catch { return false; }
  },
  exportSave() { return JSON.stringify({ ...state, exportedAt: new Date().toISOString(), exportedBy: 'POLITICANDO 2026' }); },
  // The thank-you reward of the update (core/welcome-reward.js): 2,500 € to the funds of the career, once, with its entry in the books and the flag of the promotion, in one state change. Returns
  // null (nothing changes) without a career or when this career already had it.
  creditWelcomeReward(key) {
    if (!store.hasCareer() || !state.game || state.game.status === 'ended') return null;
    const game = creditWelcomeGame(state.game, { key, date: state.clock.currentDate, book });
    if (!game) return null;
    state = { ...state, game, parliament: withCapital(state.parliament, game) };
    persist({ force: true }); emit();
    return { amount: WELCOME_PROMO.amount, careerId: state.career.id };
  },
  // ---------- leaving an account: the career in progress is put away, never deleted ----------
  // Every career this device holds (the running one, the slots, the kept versions, the last save): what a logout reserves to the account that leaves.
  careerIdsOnDevice() {
    const ids = new Set();
    if (store.hasCareer()) ids.add(state.career.id);
    try { for (const entry of storage.listSlots()) ids.add(storage.slotCareerId(entry.id)); } catch { /* the slots are read as they are */ }
    try { for (const item of storage.localVersions()) ids.add(item.careerId); } catch { /* idem */ }
    const last = storage.load();
    if (last?.career?.id) ids.add(last.career.id);
    return [...ids].filter(Boolean);
  },
  // The running career leaves the screen: it is saved and a copy is kept in a slot first, and only when the browser has confirmed both the game goes back to the empty start (slots,
  // versions and the last save stay where they are). Throws, with the game untouched, when the career cannot be kept safely.
  async detachCareer() {
    if (!store.hasCareer()) return { detached: false };
    if (saveLock) throw new Error(`La partita in corso non può essere salvata (${saveLock}) e resta dov’è. Esportala su file prima di uscire.`);
    const outcome = persist({ force: true });
    if (!outcome.ok) throw new Error(`Le modifiche non salvate non si possono scrivere in questo browser (${outcome.error}): la partita resta aperta. Esportala su file, poi riprova.`);
    await store.preserveCurrent('Partita prima dell’uscita (salvataggio automatico)');
    if (durablePending) { await new Promise(resolve => { const timer = setInterval(() => { if (!durablePending) { clearInterval(timer); resolve(); } }, 50); setTimeout(() => { clearInterval(timer); resolve(); }, 8000); }); }
    if (unsaved || saveFailure) throw new Error('Il browser non ha confermato il salvataggio: la partita resta aperta. Esportala su file, poi riprova.');
    const career = state.career.id;
    careerAway = true;
    state = prepareState(makeDemoState());
    timelineBase = state;
    unsaved = false; saveFailure = null; weekClosed = false;
    lastSaved = 'Nessuna partita in corso';
    emit();
    return { detached: true, careerId: career };
  },
  // After a sign-in: the last career of this device comes back as the running one if the account may see it and nothing else is running. Returns the state or null.
  resumeLastCareer(visible = () => true) {
    if (store.hasCareer()) return null;
    const last = storage.load();
    if (!isRestorableSave(last) || isFutureSave(last) || !visible(last.career.id)) return null;
    return store.loadGame(last, 'Carriera ritrovata');
  },
  clearAllSaves() {
    const removed = storage.clearAll();
    // a copy that stays in the browser's database would come back at the next opening: the player is told
    removed.confirm.then(ok => { if (!ok) { state = { ...state, ui: { ...state.ui, toast: 'Salvataggi eliminati, ma una copia nel database del browser non è stata rimossa: potrebbe ricomparire.' } }; emit(); } });
    // Everything is gone (also a save of a newer version that stopped the saving): the game saves again.
    saveLock = null; unsaved = false; saveFailure = null;
    state = prepareState(makeDemoState());
    timelineBase = state;
    lastSaved = 'Nessuna partita salvata'; emit();
  },
  // One turn of play: one or more weeks, stopping early when something needs the player.
  // «Chiudi settimana» (1, 2 or 4 weeks, the setting weeksPerTurn). The first week always closes (it is what the player asked for: the open matters take their default); the next ones go on while nothing needs the
  // player, and the call says how many weeks really went by and why it stopped when it is fewer than asked: { requested, weeks, reason, title } with reason 'completato', 'decisione' (an urgent matter or a situation),
  // 'campagna' (the campaign needs the player: the nomination, or the last week before the vote), 'voto' (an open ballot in an assembly where the player sits), 'fine' (the career is over), 'bloccato'.
  advanceTurn(weeks = Number(loadSettings().weeksPerTurn) || 1, { delegate = false, mode = null, staffVotes = null } = {}) {
    fullDelegation = (mode ?? loadSettings().advanceMode) === 'delega';
    staffMode = staffVotes;
    staffDelegating = delegate || fullDelegation || staffTakesBallots();
    try { return store.advanceTurnInner(weeks, { delegate: delegate || fullDelegation }); } finally { staffDelegating = false; fullDelegation = false; staffMode = null; }
  },
  advanceTurnInner(weeks = 1, { delegate = false } = {}) {
    const requested = Math.max(1, Math.floor(Number(weeks)) || 1);
    let done = 0, reason = 'completato', waiting = null;
    const full = fullDelegation;
    state = { ...state, ui: { ...state.ui, staffDecisions: 0 } };
    const startSnap = state;
    for (let index = 0; index < requested; index++) {
      const game = state.game;
      if (!game || game.status === 'ended') { reason = 'fine'; break; }
      // a night or a polling scene opened by the previous week: stop (it used to throw)
      if (state.night || state.scene) { reason = 'notte'; waiting = { kind: 'notte', title: state.night ? 'la Notte Elettorale è iniziata' : 'sei al seggio per votare' }; break; }
      if (index > 0 && !delegate) {
        const campaign = state.campaign;
        if (campaign?.status === 'active' && (campaign.nomination?.status === 'pending' || campaign.day + 14 > campaign.totalDays)) { reason = 'campagna'; waiting = { kind: 'campagna', title: campaign.nomination?.status === 'pending' ? 'la candidatura del partito è da ottenere' : 'manca meno di una settimana al voto' }; break; }
        const pending = game.inbox.find(entry => ['urgente', 'situazione'].includes(entry.kind) && !((entry.holdUntilWeek ?? 0) > game.week.index));
        if (pending) { reason = 'decisione'; waiting = { kind: pending.kind, title: pending.title }; break; }
      }
      const before = state.clock.currentDate;
      const out = store.advance(7);
      if (out?.blocked) { reason = 'voto'; waiting = { kind: 'voto', title: out.votes?.[0]?.title ?? null }; break; }
      if (state.clock.currentDate <= before) { reason = 'bloccato'; break; }
      done++;
    }
    // a coronation, a succession, an oath, an inauguration happened in these weeks: a cinematic waits on screen (civic-scenes.js; skippable, it changes nothing)
    { const shots = cinematicsBetween(startSnap, state, state.clock.currentDate); if (shots.length) state = { ...state, cinematics: [...(state.cinematics ?? []), ...shots].slice(-3) }; }
    const text = { notte: waiting?.title ?? 'la Notte Elettorale è iniziata', completato: '', decisione: `una decisione ti aspetta${waiting?.title ? `: ${waiting.title}` : ''}`, campagna: `la campagna ti richiede${waiting?.title ? `: ${waiting.title}` : ''}`, voto: `c’è una votazione aperta in Aula${waiting?.title ? `: ${waiting.title}` : ''}`, fine: 'la carriera è conclusa', bloccato: 'il tempo non è avanzato' }[reason];
    if (requested > 1 || reason !== 'completato') {
      const staff = state.ui?.staffDecisions ? ` Lo staff ha deciso ${state.ui.staffDecisions} ${state.ui.staffDecisions === 1 ? 'votazione' : 'votazioni'} (nel diario).` : '';
      const toast = `${reason === 'completato' ? `Avanzate ${done} settimane${full ? ' con la delega totale allo staff' : ''}.` : `Avanzate ${done} ${done === 1 ? 'settimana' : 'settimane'} su ${requested}: mi sono fermato perché ${text}.`}${staff}`;
      state = { ...state, ui: { ...state.ui, toast, advanceNote: toast } }; emit();
    } else if (state.ui?.advanceNote) { state = { ...state, ui: { ...state.ui, advanceNote: null } }; }
    return { requested, weeks: done, reason, title: waiting?.title ?? null, mode: full ? 'delega' : 'decisioni', staffDecisions: state.ui?.staffDecisions ?? 0 };
  },
  // Real reference data the simulation builds on (2x1000 and party catalogue). Older saves are brought in line:
  // worlds with invented forces are rebuilt with real parties, a demo party of the player becomes the player's own.
  setRealReference(reference = {}) {
    realForces = forcesFrom(reference);
    let next = migrateDemoParty(state);
    if (next.world && (isLegacyWorld(next.world) || !next.world.parties.some(party => !party.isPlayer)) && realForces.length) next = { ...next, world: buildWorld(next) };
    // Saves made before the collocazione was documented receive it without rebuilding their world.
    else if (next.world && next.world.parties.some(party => !party.position && realPositions.has(party.id))) next = { ...next, world: withPositions(next.world, Object.fromEntries(realPositions)) };
    // Worlds saved before the presence in the polls receive the forces of the database outside the polls.
    if (latentOutOfDate(next.world)) next = { ...next, world: withLatentForces(next.world, realLatent) };
    // One force per party (AVS, aliases) and the owner's corrections to names, abbreviations and colours.
    if (next.world) { const aligned = alignWorld(next.world); if (aligned !== next.world) next = { ...next, world: aligned }; }
    if (next === state) return;
    state = next;
    if (state.career.status !== 'demo') persist();
    emit();
  },
  // ---------- interactive scenes (scene-engine.js): the television debate ----------
  sceneView() { return state.scene ?? null; },
  startDebateScene({ opponentId = null, topicId = null } = {}) {
    requireCareer();
    const campaign = state.campaign;
    if (campaign?.status !== 'active') throw new Error('Il dibattito televisivo si fa durante una campagna.');
    if (campaign.nomination?.status === 'pending') throw new Error('Prima devi ottenere la candidatura del partito.');
    if (campaign.day + 1 > campaign.totalDays) throw new Error('Non ci sono abbastanza giorni prima del voto per un dibattito.');
    const debate = CAMPAIGN_ACTIVITIES.find(item => item.id === 'debate');
    const availability = activityAvailability(campaign, debate);
    if (!availability.ok) throw new Error(availability.reason);
    if (campaign.resources.money < debate.cost.money) throw new Error('Risorse insufficienti per questa attività.');
    const rivals = campaign.candidates.filter(item => !item.isPlayer && item.status === 'active');
    const rival = rivals.find(item => item.id === opponentId) ?? [...rivals].sort((a, b) => (b.campaignStats?.reputation ?? 0) - (a.campaignStats?.reputation ?? 0))[0];
    if (!rival) throw new Error('Non ci sono avversari con cui confrontarsi.');
    const topics = ['lavoro', 'servizi', 'ambiente', 'istituzioni', 'sanita', 'sicurezza', 'costo-vita', 'giovani'];
    const topicList = [{ id: campaign.nationalContext?.salientTopic ?? topics[0] }, ...topics.map(id => ({ id }))];
    const topicOf = id => (DEBATE_TOPICS_BY_ID[id] ?? { id, label: id });
    const main = topicOf(topicId ?? campaign.strategy?.topicId ?? topicList[0].id);
    const second = topicOf(topics.find(id => id !== main.id && promisesOf(state.game).some(item => !['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata'].includes(item.status) && topicOfArea(item.area) === id)) ?? topics.find(id => id !== main.id));
    const player = playerOf(state);
    const quality = programCredibility(state.game, { society: state.society, reputation: playerStat(state, 'reputation') });
    const week = state.game.week.index;
    const id = `dibattito-${campaign.id}-${campaign.day}`;
    const hosts = ['Marco Valenti', 'Giulia Ferri', 'Paolo Conti', 'Elena Mariani'];
    const label = rival.displayName ?? rival.displayLabel ?? 'L’avversario';
    const rivalAreas = rivalProgram(state.world, rival.partyId).map(areaId => AREA_BY_ID[areaId]?.label ?? areaId);
    const show = showFor(hashSeed(`${id}|show`) % 2 ? 'tribuna' : 'faccia-a-faccia');
    const { events, ticker } = studioTicker(state, { topic: main.label, rivalName: label, rivalProgramLabels: rivalAreas });
    const tags = studioTags(state, { rivalTag: `${genderOf({ name: label }) === FEMALE_FACE ? 'Candidata' : 'Candidato'} · ${rival.partyLabel ?? state.world?.parties?.find(item => item.id === rival.partyId)?.label ?? 'Indipendente'}`, hostTag: genderOf({ name: hosts[hashSeed(id) % hosts.length] }) === FEMALE_FACE ? 'Moderatrice' : 'Moderatore' });
    const scene = sceneWithStats(createDebateScene({
      id, seed: `${campaign.seed}|${id}`, show: show.id, ticker, events, rivalProgramLabels: rivalAreas, weakProposal: proposalContext(state.game, { society: state.society }).weak?.title ?? null, player: { name: player?.displayName ?? 'Tu', tag: tags.player }, playerAvatar: avatarOf(player), rival: { id: rival.id, name: label, gender: rival.gender ?? null, partyId: rival.partyId ?? null, tag: tags.rival }, host: { id: `conduttore-${hosts[hashSeed(id) % hosts.length]}`, name: hosts[hashSeed(id) % hosts.length], tag: tags.host },
      topic: main, secondTopic: second, salientTopic: campaign.nationalContext?.salientTopic ?? null, promises: promisesOf(state.game).filter(item => !['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata'].includes(item.status) || item.status === 'non-mantenuta').map(item => ({ id: item.id, label: item.label, topic: topicOfArea(item.area), status: item.status, intervention: item.intervention, cost: item.cost })),
      credibility: quality.score, prep: campaign.preparationByTopic?.[main.id] ?? 0, rivalProgram: rivalProgram(state.world, rival.partyId), rivalReadiness: rival.campaignStats?.debateReadiness ?? 50, rivalAggression: 30 + hashSeed(`${rival.id}|aggressivita`) % 50, crisis: Boolean(campaign.crisis), campaignId: campaign.id, date: state.clock.currentDate
    }), { competence: (playerStat(state, 'experience') + playerStat(state, 'influence')) / 2, charisma: (playerStat(state, 'notoriety') + playerStat(state, 'reputation')) / 2 });
    state = { ...state, scene, ui: { ...state.ui, activePage: 'elezioni', toast: 'Sei in studio: il dibattito sta per iniziare' } };
    persist(); emit();
    return scene;
  },
  sceneChoose(choiceId) {
    if (!state.scene) throw new Error('Nessuna scena in corso.');
    if (state.scene.status === 'done' && choiceId === 'fine') return finishScene();
    const scene = chooseInScene(state.scene, choiceId);
    state = { ...state, scene, ui: { ...state.ui, toast: null } };   // (the notice of the entrance is over: it never stays on the lines that follow)
    if (scene.status === 'declined') return finishScene();
    if (scene.kind === 'voto' && scene.status === 'done') return finishScene();
    persist(); emit();
    return state.scene;
  },
  // The beat played on the stage is remembered in the scene (saved with it) without redrawing: a scene resumed does not play it again.
  sceneMarkSeen(nodeId) {
    if (!state.scene || state.scene.nodeId !== nodeId || state.scene.stageSeen === nodeId) return;
    state.scene.stageSeen = nodeId;
    persist();
  },
  sceneAbandon() {
    if (!state.scene) return null;
    const scene = state.scene;
    if (scene.kind === 'voto') return store.sceneSkip();
    if (scene.kind === 'comizio') { state = { ...state, scene: abandonRally(scene) }; return finishScene(); }
    if (scene.kind === 'attivita') { state = { ...state, scene: abandonKindScene(scene) ?? { ...scene, status: 'abandoned', outcome: { performance: 40, band: 'mid', edge: -2, summary: 'Hai lasciato la scena a metà.', audience: scene.audience?.mood ?? 50 } } }; return finishScene(); }
    state = { ...state, scene: { ...scene, status: 'abandoned', outcome: { performance: 30, edge: -4, summary: 'Hai lasciato lo studio prima della fine: una figuraccia in diretta.', declined: scene.kind !== 'talkshow', deltas: { notoriety: 0.6, popularity: -0.8, reputation: -0.8 }, mediaTone: -1 } } };
    return finishScene();
  },
  // «Salta»: the vote is cast anyway (the animation decides nothing); a rally or a guest spot played in one go by the best choices is the quick way (the same engine, no stage).
  sceneSkip() {
    if (!state.scene) return null;
    if (state.scene.kind === 'voto') { state = { ...state, scene: { ...state.scene, status: 'done', outcome: { summary: 'Hai votato.', voted: true } } }; return finishScene(); }
    state = { ...state, scene: autoPlay(state.scene) };
    return finishScene();
  },
  // ---------- the rally in the square (rally-scene.js): weekly activity or the rally of the campaign ----------
  startRallyScene({ quick = false } = {}) {
    requireCareer();
    if (state.scene) throw new Error('Una scena alla volta.');
    const campaign = state.campaign?.status === 'active' ? state.campaign : null;
    let mode = 'settimana';
    if (campaign) {
      mode = 'campagna';
      if (campaign.nomination?.status === 'pending') throw new Error('Prima devi ottenere la candidatura del partito.');
      const rally = CAMPAIGN_ACTIVITIES.find(item => item.id === 'rally');
      if (campaign.day + rally.days > campaign.totalDays) throw new Error('Non ci sono abbastanza giorni prima del voto per un comizio.');
      const availability = activityAvailability(campaign, rally);
      if (!availability.ok) throw new Error(availability.reason);
      if (campaign.resources.money < rally.cost.money) throw new Error('Risorse insufficienti per questa attività.');
    } else {
      const activity = WEEKLY_ACTIVITIES.find(item => item.id === 'comizio-piazza');
      const problem = activityProblem({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), activity);
      if (problem) throw new Error(problem);
    }
    let scene = buildRallyScene(state, mode);
    if (quick) scene = autoPlay(scene);
    state = { ...state, scene, ui: { ...state.ui, activePage: campaign ? 'elezioni' : state.ui.activePage, toast: quick ? state.ui.toast : 'Scendi in piazza: il comizio sta per iniziare' } };
    if (quick) return finishScene();
    persist(); emit();
    return scene;
  },
  // A vote followed in the Aula (or not followed): it is not offered again on Home. Nothing else changes; the vote was decided by the game long before.
  // Where the player left a vote in the Aula (the number of seats shown out of the total): saved with the career, so closing and reopening resumes exactly there. Nothing of the vote is recomputed and
  // nothing is applied: only the position is kept; a vote watched to the end is marked as seen and the position is dropped.
  setAulaProgress(voteId, shown, total) {
    if (!state.game || !voteId) return;
    const game = deepCopy(state.game);
    const flags = { ...game.flags };
    if (shown >= total) { flags.aulaSeen = [...new Set([...(flags.aulaSeen ?? []), String(voteId)])].slice(-60); delete flags.aulaProgress; if (flags.aulaLive === String(voteId)) delete flags.aulaLive; }
    else flags.aulaProgress = { voteId: String(voteId), shown: Math.max(0, Math.floor(shown)), total: Math.floor(total), week: game.week.index };
    game.flags = flags;
    state = { ...state, game };
    persist();
    if (shown >= total) emit();
  },
  markAulaSeen(voteId) {
    if (!state.game || !voteId) return;
    const game = deepCopy(state.game);
    game.flags = { ...game.flags, aulaSeen: [...new Set([...(game.flags?.aulaSeen ?? []), String(voteId)])].slice(-60) };
    if (game.flags.aulaProgress?.voteId === String(voteId)) delete game.flags.aulaProgress;
    if (game.flags.aulaLive === String(voteId)) delete game.flags.aulaLive;
    state = { ...state, game };
    persist(); emit();
  },
  // ---------- the six optional scenes of the weekly activities (activity-scenes.js, loaded on demand) ----------
  // «Partecipa»: the animated scene; `quick` («Simula»): the same scene played by the best choices with no stage, the same outcome engine. Nothing is paid or changed before the scene ends.
  async startActivityScene(activityId, { quick = false, target = null } = {}) {
    requireCareer();
    if (state.scene) throw new Error('Una scena alla volta.');
    const module = await import('./activity-scenes.js?v=20261228-2');
    const key = module.sceneKeyOf(activityId);
    if (!key) throw new Error('Questa attività non ha una scena.');
    if (state.scene) throw new Error('Una scena alla volta.');
    const activity = WEEKLY_ACTIVITIES.find(item => item.id === activityId);
    const problem = activityProblem({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), activityFor(activity, state.game));
    if (problem) throw new Error(problem);
    const player = playerOf(state), game = state.game;
    const id = `attivita-${activityId}-${state.career.id ?? 'carriera'}-${game.week.index}-${game.week.activityUses?.[activityId] ?? 0}-${(game.flags?.sceneLog ?? []).length}`;
    const recent = (game.flags?.sceneLog ?? []).filter(item => item.key === key).map(item => item.family);
    const variant = activityId === 'ispezione-cantiere' ? 'opposition' : activityId === 'sopralluogo' ? 'head' : 'default';
    const context = activitySceneContext(state, key);
    const sit = situation({ game, stats: statsOf(state), parliament: state.parliament }, { ...gameEnv(state), currentDate: state.clock.currentDate });
    // the topics with a commitment still open (what was promised at an earlier encounter of this kind comes back to be accounted for)
    const priorFamilies = [...new Set((game.flags?.sceneLog ?? []).filter(item => item.key === key && (item.commits ?? []).some(commit => commit.due > game.week.index)).map(item => item.family))];
    let scene = module.createActivityScene({
      ...context, priorFamilies, situation: module.sceneSituation({ sceneKey: key, activityId, sit, game, activity, power: powerProfile(state), refs: { promise: context.promises?.[0]?.label ?? '' } }),
      id, seed: `${state.career.id ?? 'carriera'}|${id}`, sceneKey: key, activityId, target, variant, player: { name: player?.displayName ?? 'Tu', tag: studioTags(state).player }, playerAvatar: avatarOf(player),
      stats: { competence: (playerStat(state, 'experience') + playerStat(state, 'influence')) / 2, charisma: (playerStat(state, 'notoriety') + playerStat(state, 'reputation')) / 2, reputation: playerStat(state, 'reputation') },
      recent, prefer: activityId === 'cittadini' && SEGMENT_FAMILY[target] ? SEGMENT_FAMILY[target] : (priorFamilies.find(family => family !== recent.at(-1)) ?? null), date: state.clock.currentDate,
      memory: sceneMemory(game.flags?.sceneLog ?? [])
    });
    if (quick) { state = { ...state, scene: autoPlay(scene) }; return finishScene(); }
    state = { ...state, scene, ui: { ...state.ui, toast: 'La scena sta per cominciare: nulla è deciso finché non finisce.' } };
    persist(); emit();
    return scene;
  },
  // ---------- an ordinary guest spot (talk show, prime time): the studio or the quick way, the same outcome engine ----------
  startTalkShowScene({ source = 'attivita', quick = false, showId = null } = {}) {
    requireCareer();
    if (state.scene) throw new Error('Una scena alla volta.');
    if (source === 'attivita') {
      const activity = WEEKLY_ACTIVITIES.find(item => item.id === 'talk');
      const problem = activityProblem({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), activity);
      if (problem) throw new Error(problem);
    }
    let scene = { ...buildTalkScene(state, source, showId), source };
    scene = sceneWithStats(scene, { competence: (playerStat(state, 'experience') + playerStat(state, 'influence')) / 2, charisma: (playerStat(state, 'notoriety') + playerStat(state, 'reputation')) / 2 });
    // the invitation has been accepted by the player already: the scene starts at the preparation
    scene = { ...scene, nodeId: 'preparazione', prevNodeId: 'invito' };
    if (quick) { state = { ...state, scene: autoPlay(scene) }; return finishScene(); }
    state = { ...state, scene, ui: { ...state.ui, toast: 'Sei in studio: l’ospitata sta per iniziare' } };
    persist(); emit();
    return scene;
  },
  // ---------- diplomacy and the European Union (diplomacy-engine.js) ----------
  diplomacyView() { return diplomacyView(state.diplomacy); },
  // the playable scenes of the country (civic-scenes.js): hearings, meetings with a social group, assemblies; under a regime the coup, the square, the negotiation, the crisis at the palace
  countryScenes() { return state.game ? countrySceneList(state, { hasParliament: formAllows(formOf(state), 'parliament'), regime: Boolean(state.regime && !state.regime.ended), week: state.game.week.index, ap: state.game.week.ap }) : []; },
  // paused: the scene stays where it was, off the screen, until the player goes back to it
  countrySceneView() { const scene = state.countryScene; return scene && !scene.paused ? { ...countrySceneNode(scene, sceneContext(state)), summary: scene.done ? countrySceneSummary(scene) : null, cast: { player: scenePlayer(state), other: sceneCounterpart(scene, { regime: state.regime }) } } : null; },
  countrySceneCast(kind, { week = state.game?.week?.index ?? 0, group = null, groupLabel = null } = {}) { const open = state.countryScene?.kind === kind ? state.countryScene : null; return { player: scenePlayer(state), other: sceneCounterpart(open ?? { kind, week, group, groupLabel }, { regime: state.regime }) }; },
  countrySceneStart(kind, group = null) {
    requireCareer();
    const item = store.countryScenes().find(entry => entry.id === kind);
    if (!item) throw new Error('Scena non disponibile.');
    if (!item.available) throw new Error(item.reason);
    if (item.resume) { state = { ...state, countryScene: { ...state.countryScene, paused: false } }; persist(); emit(); return store.countrySceneView(); }
    const week = state.game.week.index, date = state.clock.currentDate;
    const game = deepCopy(state.game);
    game.week = { ...game.week, ap: game.week.ap - COUNTRY_SCENE_RULES.ap };
    state = { ...state, game, countryScene: startCountryScene(kind, { week, date, civic: state.civic, groups: CIVIC_GROUPS, group: typeof group === 'string' ? group : null, salt: String(state.career.id ?? '') }), countrySceneUses: { ...(state.countrySceneUses ?? {}), [kind]: week } };
    persist(); emit();
    return store.countrySceneView();
  },
  countryScenePause() {
    requireCareer();
    if (!state.countryScene || state.countryScene.done) return null;
    state = { ...state, countryScene: { ...state.countryScene, paused: true }, ui: { ...state.ui, toast: 'Scena in pausa: la ritrovi dov’era.' } };
    persist(); emit();
    return true;
  },
  // the political capital a choice asks is paid at that moment; its effects arrive with the end of the scene
  countrySceneChoose(choiceId) {
    requireCareer();
    if (!state.countryScene) throw new Error('Nessuna scena in corso.');
    const { cost, ...scene } = chooseCountryScene({ ...state.countryScene, paused: false }, choiceId, sceneContext(state));
    if (cost) { const game = deepCopy(state.game); game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - cost) }; state = { ...state, game }; }
    state = { ...state, countryScene: scene };
    if (scene.done) store.countrySceneClose(false); else { persist(); emit(); }
    return scene;
  },
  // closing (at the end) or leaving (midway): what was chosen is applied once; the outcome goes to the chronicle and to the chain of causes
  countrySceneClose(left = true) {
    requireCareer();
    const scene = state.countryScene;
    if (!scene) return null;
    if (scene.applied) { state = { ...state, countryScene: null }; persist(); emit(); return null; }
    const summary = countrySceneSummary(scene);
    let next = applyCountryScene(state, scene);
    const text = `${scene.title}${left && !scene.done ? ' (lasciata a metà)' : ''} — ${scene.result ? `${scene.result.title}. ${scene.result.text}` : scene.lines.at(-1) ?? 'nessuna scelta'}${summary ? ` — ${summary}` : ''}`;
    const game = deepCopy(next.game);
    remember(game, { date: state.clock.currentDate, kind: scene.family === 'regime' ? 'regime' : 'societa', text, weight: 1 });
    next = { ...next, game, links: [{ week: state.game.week.index, date: state.clock.currentDate, source: 'scena', target: scene.family === 'regime' ? 'regime' : 'societa', text, tone: 'neutral' }, ...(next.links ?? [])].slice(0, 40) };
    state = { ...next, countryScene: scene.done ? { ...scene, applied: true } : null, ui: { ...next.ui, toast: text } };
    persist(); emit();
    return text;
  },
  // the protagonist who is the player wears the player's own avatar (the shot keeps only names and titles)
  cinematicView() { const first = state.cinematics?.[0] ?? null, shot = first ? { ...first, decision: cinematicChoices(first.kind) } : null; if (!shot?.cast) return shot; const me = scenePlayer(state); return { ...shot, cast: shot.cast.map(member => member.player ? { ...member, id: me.id, avatar: me.avatar, name: member.name || me.name } : member) }; },
  // the ceremony leaves the queue in the same step in which its words are written: they can be said once
  cinematicDone(choice = null) {
    const shot = state.cinematics?.[0]; if (!shot) return null;
    const option = typeof choice === 'string' ? cinematicChoices(shot.kind)?.options.find(item => item.id === choice) : null;
    state = { ...state, cinematics: state.cinematics.slice(1) };
    if (option && state.game) {
      const effects = option.effects.map(item => `${item.label} ${item.text}`).join(' · '), text = `${shot.title} — ${option.label}${effects ? ` — ${effects}` : ''}`;
      const next = applyCountryScene(state, { fx: option.fx }), game = deepCopy(next.game);
      remember(game, { date: state.clock.currentDate, kind: 'decisione', text, weight: 1 });
      state = { ...next, game, ui: { ...next.ui, toast: text } };
    }
    persist(); emit(); return option?.id ?? null;
  },
  // the Test Lab plays a cinematic on demand (it changes nothing)
  queueCinematic(kind, name) { const shot = cinematicOf(kind, name || 'Il protagonista', state.clock?.currentDate ?? ''); if (!shot) throw new Error('Cinematica sconosciuta.'); state = { ...state, cinematics: [...(state.cinematics ?? []), shot].slice(-3) }; emit(); return shot; },
  // the European Union as a managed area: who the player is decides what they can do (the Prime Minister everything, a member of Parliament or of the Government the transposition)
  euWho() { if (!state.game) return null; if (isPrimeMinister(state.parliament)) return 'premier'; return Boolean(state.parliament?.player?.chamber) || ['deputato', 'senatore', 'europeo'].includes(state.career?.currentLevel) || (state.dataset?.offices ?? []).some(item => item.politicianId === state.career?.playerId && !item.endDate && /ministr/i.test(item.title ?? item.role ?? '')) ? 'parlamento' : null; },
  euView() { return state.diplomacy ? euViewOf(state.diplomacy, { who: store.euWho(), democratic: formAllows(formOf(state), 'parliament'), week: state.game?.week?.index ?? 0, capital: state.game?.resources?.politicalCapital ?? 0 }) : null; },
  euAct(kind, target) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const base = state.diplomacy ?? createDiplomacy({ date, week, seed: state.career.id ?? '' });
    const result = euAction(base, kind, target, { week, date, who: store.euWho(), democratic: formAllows(formOf(state), 'parliament'), rand: seededRandom(`${state.career.id ?? 'carriera'}|${date}|ue-giocatore|${kind}|${target}`), seed: state.career.id ?? '' });
    if ((state.game.resources.politicalCapital ?? 0) < result.cost) throw new Error(`Servono ${result.cost} punti di capitale politico.`);
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - result.cost) };
    remember(game, { date, kind: 'diplomazia', text: result.line, weight: 0.8 });
    let next = { ...state, diplomacy: result.diplomacy, game, society: applyDiplomacyEffects(state.society, result.effects) };
    if (result.effects.stability && next.parliament?.government) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: Math.max(0, Math.min(100, Math.round((next.parliament.government.stability ?? 50) + result.effects.stability))) } } };
    next = { ...next, links: [{ week, date, source: 'diplomazia', target: kind === 'conformati' || kind === 'recepisci' ? 'governo' : 'bilancio', text: result.line, tone: 'neutral' }, ...(next.links ?? [])].slice(0, 40) };
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result.line;
  },
  diplomacyAction(kind, ...args) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const rand = seededRandom(`${state.career.id ?? 'carriera'}|${date}|esteri-giocatore|${kind}|${args.join('|')}`);
    const base = state.diplomacy ?? createDiplomacy({ date, week, seed: state.career.id ?? '' });
    let result;
    if (['treaty'].includes(kind)) {
      if (!presidentIsPlayer(state)) throw new Error('Solo il Presidente della Repubblica ratifica i trattati.');
      result = presidentTreaty(base, args[0], args[1], { date, week });
    } else {
      requirePremier();
      const capital = kind === 'negotiate-open' ? 2 : 1;
      if ((state.game.resources.politicalCapital ?? 0) < capital) throw new Error(`Servono ${capital} punti di capitale politico.`);
      if (kind === 'negotiate-open') result = openNegotiation(base, { type: args[0], countryId: args[1] }, { date, week });
      else if (kind === 'negotiate') result = negotiate(base, args[0], args[1], { date, week, rand });
      else if (kind === 'crisis') result = answerCrisis(base, args[0], args[1], { date, week, rand });
      else if (kind === 'summit') result = decideSummit(base, args[0], args[1], { date, week, rand });
      else throw new Error('Azione diplomatica non riconosciuta.');
    }
    const game = deepCopy(state.game);
    if (['negotiate-open', 'negotiate', 'crisis', 'summit'].includes(kind)) game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - (kind === 'negotiate-open' ? 2 : 1)) };
    const line = result.line ?? result.diplomacy.log[0]?.text ?? 'Azione diplomatica registrata';
    remember(game, { date, kind: 'diplomazia', text: line, weight: 0.8 });
    let next = { ...state, diplomacy: result.diplomacy, game, society: applyDiplomacyEffects(state.society, result.effects ?? {}) };
    if (result.effects?.stability && next.parliament?.government) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: Math.max(0, Math.min(100, Math.round((next.parliament.government.stability ?? 50) + result.effects.stability))) } } };
    state = { ...next, ui: { ...next.ui, toast: line } };
    persist(); emit();
    return result;
  },
  // ---------- the regime of the ALTERNATIVA family (regime-engine.js) ----------
  modeProfileView() { return modeProfile(state.career); },
  regimeView() { return state.regime ? regimeViewOf({ ...state.regime, week: state.game?.week?.index ?? state.regime.week }, { capital: state.game?.resources?.politicalCapital ?? 0, ap: state.game?.week?.ap ?? 0, funds: state.game?.resources?.funds ?? 0 }) : null; },
  // ---------- from a classic career to one of the two special modes (core/regime-rise.js) ----------
  riseView() {
    const s = state;
    if (!s.game || s.game.status === 'ended' || !s.career || (s.regime && !s.regime.ended)) return null;
    const access = Object.fromEntries(['monarchia-assoluta', 'crisi-di-regime'].map(id => [id, canStartMode(id)]));
    return { access, project: s.rise ? riseViewOf(s.rise, { week: s.game.week.index, capital: s.game.resources.politicalCapital, ap: s.game.week.ap, funds: s.game.resources.funds, reputation: statsOf(s).reputation ?? 50 }) : null };
  },
  riseStart(kind) {
    requireCareer();
    if (!state.game || state.game.status === 'ended') throw new Error('Serve una carriera in corso.');
    if (state.regime && !state.regime.ended) throw new Error('La carriera è già in un regime.');
    const scenario = { monarchia: 'monarchia-assoluta', crisi: 'crisi-di-regime' }[kind];
    if (!scenario) throw new Error('Scelta non valida.');
    const access = canStartMode(scenario);
    if (!access.ok) throw Object.assign(new Error(access.message), { code: 'modalita-bloccata', product: access.product });
    const date = state.clock.currentDate;
    if (kind === 'monarchia') {
      if (state.rise) throw new Error('Il progetto monarchico è già in corso.');
      state = { ...state, rise: createRise({ week: state.game.week.index, date }), ui: { ...state.ui, toast: 'Il progetto monarchico comincia.' } };
    } else {
      const next = transformCareer(state, 'crisi-di-regime', state.career.parliamentContext ? 'parlamentare' : state.game.flags?.president ? 'capo-stato' : 'oppositore', date);
      state = { ...next, ui: { ...next.ui, toast: 'La crisi di regime è aperta.' } };
    }
    persist(); emit();
    return true;
  },
  riseAbandon() {
    requireCareer();
    if (!state.rise) return false;
    state = { ...state, rise: null, ui: { ...state.ui, toast: 'Il progetto monarchico è abbandonato.' } };
    persist(); emit();
    return true;
  },
  riseAct(moveId) {
    requireCareer();
    if (!state.rise || (state.regime && !state.regime.ended)) throw new Error('Nessun progetto monarchico in corso.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = actRise(state.rise, moveId, { week, date, rand: seededRandom(`${state.career.id ?? 'carriera'}|${date}|rise|${moveId}|${state.rise.attempts}`), capital: state.game.resources.politicalCapital, ap: state.game.week.ap, funds: state.game.resources.funds, reputation: statsOf(state).reputation ?? 50 });
    const game = chargePrice(deepCopy(state.game), { capital: 0, ap: 0, funds: 0, ...result.price }, { label: result.line, date });
    remember(game, { date, kind: 'regime', text: result.line, weight: result.proclaimed ? 3 : 1 });
    let next = { ...state, rise: result.rise, game };
    if (result.reputation) next = { ...next, dataset: { ...next.dataset, statistics: next.dataset.statistics.map(item => item.subjectId === next.career.playerId && item.metric === 'reputation' ? { ...item, value: Math.max(0, Math.min(100, item.value + result.reputation)) } : item) } };
    if (result.proclaimed) next = transformCareer(next, result.proclaimed === 'assoluta' ? 'monarchia-assoluta' : 'monarchia-costituzionale', 'sovrano', date);
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // The organisations of the regime (core/regime-people.js): who they are, what the role of the player can do about them.
  regimeOrgsView() {
    if (!state.regime) return null;
    const caps = regimeRoleCaps(regimeRoleOf(state.career, state.regime));
    return orgsView({ ...state.regime }, { week: state.game?.week?.index ?? 0, caps, capital: state.game?.resources?.politicalCapital ?? 0 });
  },
  regimeOrgAct(personId, actionId) {
    requireCareer();
    if (!state.regime || state.regime.ended) throw new Error('Non ci sono organizzazioni di regime in questa carriera.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const caps = regimeRoleCaps(regimeRoleOf(state.career, state.regime));
    const result = actOnMember({ ...state.regime }, personId, actionId, { week, date, capital: state.game.resources.politicalCapital, caps });
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, Math.min(100, game.resources.politicalCapital - result.cost)) };
    remember(game, { date, kind: 'persone', text: result.line, weight: 1 });
    state = { ...state, regime: result.regime, game, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // the regions of the regime (core/regime-lands.js): who governs them, how much they hold, the moves of the player's office; the region of origin answers more
  regimeLandsView() { return state.regime ? late.regime().landsView({ ...state.regime, week: state.game?.week?.index ?? 0 }, { caps: regimeRoleCaps(regimeRoleOf(state.career, state.regime)), capital: state.game?.resources?.politicalCapital ?? 0, ap: state.game?.week?.ap ?? 0 }) : null; },
  regimeLand(region, moveId) {
    requireCareer();
    if (!state.regime || state.regime.ended) throw new Error('Questa carriera non ha un regime.');
    const week = state.game.week.index, date = state.clock.currentDate, capital = state.game.resources.politicalCapital;
    const result = late.regime().actOnLand({ ...state.regime, week }, region, moveId, { week, capital, ap: state.game.week.ap, caps: regimeRoleCaps(regimeRoleOf(state.career, state.regime)) });
    const game = chargePrice(deepCopy(state.game), result.price, { label: result.line, date });
    remember(game, { date, kind: 'regime', text: result.line, weight: 1 });
    let next = syncRegime({ ...state, regime: result.regime, game, society: applyDiplomacyEffects(state.society, gentleEffects(result.fx)) }, date);
    // seen on the spot: a little known more, and at home a little loved more
    const stats = { ...statsOf(next) };
    if (moveId === 'visita' || moveId === 'radica') { stats.notoriety = Math.min(100, (stats.notoriety ?? 0) + 0.2); if (result.home) stats.popularity = Math.min(100, (stats.popularity ?? 0) + 0.2); }
    next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, stats) } };
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  regimeDecide(optionId) {
    requireCareer();
    if (!state.regime?.pending) throw new Error('Nessuna decisione da prendere.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const view = regimeViewOf({ ...state.regime, week }, { capital: state.game.resources.politicalCapital });
    const option = view.decision?.options.find(item => item.id === optionId);
    if (!option) throw new Error('Scelta non valida.');
    if (!option.affordable) throw new Error('Capitale politico insufficiente per questa scelta.');
    const result = decideRegime({ ...state.regime, week }, optionId, { date, week, rand: seededRandom(`${state.career.id ?? 'carriera'}|${date}|regime|${optionId}`) });
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - result.cost) };
    remember(game, { date, kind: 'regime', text: result.line, weight: 1.5 });
    let next = syncRegime({ ...state, regime: result.regime, game, society: applyDiplomacyEffects(state.society, gentleEffects(result.fx)) }, date);
    if (result.fx?.governmentCrisis && next.parliament?.government?.status === 'active' && canManageParliament(next.parliament)) { try { next = { ...next, parliament: triggerGovernmentCrisis(next.parliament, date) }; } catch { /* nothing to bring down */ } }
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // who is not the head of the regime makes the own line known on the decision that is open: it weighs in the answer, it does not give it
  regimePush(optionId) {
    requireCareer();
    if (!state.regime?.pending) throw new Error('Nessuna decisione da prendere.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = pushRegime({ ...state.regime, week }, optionId, { date });
    if (state.game.resources.politicalCapital < result.cost) throw new Error('Capitale politico insufficiente per questa scelta.');
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital - result.cost };
    remember(game, { date, kind: 'regime', text: result.line, weight: 0.8 });
    state = { ...state, regime: result.regime, game, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // an action the player starts in the regime (audience, council of the Crown, apparatus meeting, table with the opposition, the coup in a crisis...): paid with political capital, with a pause of weeks
  regimeAct(actionId) {
    requireCareer();
    if (!state.regime) throw new Error('Questa carriera non ha un regime.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const capital = state.game.resources.politicalCapital;
    const result = actRegime({ ...state.regime, week }, actionId, { date, week, capital, ap: state.game.week.ap, funds: state.game.resources.funds, rand: seededRandom(`${state.career.id ?? 'carriera'}|${date}|regime-act|${actionId}`) });
    const game = chargePrice(deepCopy(state.game), result.price, { label: result.line, date });
    remember(game, { date, kind: 'regime', text: result.line, weight: 1.2 });
    let next = syncRegime({ ...state, regime: result.regime, game, society: applyDiplomacyEffects(state.society, gentleEffects(result.fx)) }, date);
    if (result.fx?.governmentCrisis && next.parliament?.government?.status === 'active' && canManageParliament(next.parliament)) { try { next = { ...next, parliament: triggerGovernmentCrisis(next.parliament, date) }; } catch { /* nothing to bring down */ } }
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // ---------- the civic layer (civic-engine.js): groups, administration, media, justice, wellbeing, participation ----------
  civicView() { return state.game ? civicViewOf(state.civic ?? null, { capital: state.game.resources?.politicalCapital ?? 0, ap: state.game.week?.ap ?? 0, funds: state.game.resources?.funds ?? 0, society: state.society }) : null; },
  // a hearing, a meeting or an assembly the player starts in the society (with a group, the administration, the media, the justice, the citizens): paid with political capital, with a pause of weeks
  civicAct(actionId) {
    requireCareer();
    if (!state.civic) throw new Error('La società civile comincia a muoversi con la prima settimana di gioco.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = actCivic({ ...state.civic, week }, actionId, { date, week, capital: state.game.resources.politicalCapital, ap: state.game.week.ap, funds: state.game.resources.funds });
    const game = chargePrice(deepCopy(state.game), result.price, { label: result.line, date, category: 'altro' });
    remember(game, { date, kind: 'societa', text: result.line, weight: 1 });
    state = { ...state, civic: result.civic, game, society: applyDiplomacyEffects(state.society, gentleEffects(result.fx)), ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // what the player does about a person of the career: listen, back, ask a favour, hold back, confront (political capital, a pause of weeks; the person remembers)
  personAct(personId, actionId) {
    requireCareer();
    if (!state.people) throw new Error('Le persone della carriera compaiono con la prima settimana di gioco.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = actOnPerson(state.people, personId, actionId, { week, date, capital: state.game.resources.politicalCapital });
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, Math.min(100, game.resources.politicalCapital - result.cost + (result.fx.capital ?? 0))) };
    remember(game, { date, kind: 'persone', text: result.line, weight: 1 });
    const stats = { ...statsOf(state) };
    for (const key of ['reputation', 'influence']) if (result.fx[key]) stats[key] = Math.max(0, Math.min(100, (stats[key] ?? 50) + result.fx[key]));
    state = { ...state, people: result.state, game, dataset: { ...state.dataset, statistics: writeStats(state, stats) }, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  partyLists() {
    const lists = state.game?.party?.lists;
    return lists ? { lists, canEdit: Boolean(state.game.party && isPartyLeader(state.game.party)) } : null;
  },
  peopleView() { return state.people ? peopleViewOf(state.people, { week: state.game?.week.index ?? 0, appointments: state.game?.appointments ?? null }) : null; },
  // the positions of the party (responsabile organizzazione, comunicazione, tesoriere, coordinatore territoriale, candidature, campagna, capogruppo): who holds them and the best candidates, compared
  appointmentsView() {
    if (!state.people || !state.game) return null;
    const week = state.game.week.index, held = state.game.appointments ?? {};
    const previewOf = (positionId, personId, fit) => { const preview = nominationPreview(positionId, personId, fit); return preview ? { cost: preview.cost, lines: preview.lines, blocked: preview.blocked, says: preview.says } : null; };
    return { capital: state.game.resources.politicalCapital, noParty: state.game.party ? null : NO_PARTY_POSTS, positions: PEOPLE_POSITIONS.map(position => ({ id: position.id, label: position.label, note: position.note, staff: position.staff, holder: held[position.id] ? { ...held[position.id], term: termOf(held[position.id], week), renew: termOf(held[position.id], week).renewable ? previewOf(position.id, held[position.id].personId, held[position.id].fit) : null, task: officeTaskOf(position.id) } : null, candidates: candidatesFor(state.people, position.id, { week, take: 4 }).map(item => ({ personId: item.person.id, name: item.person.name, role: item.person.role, score: item.score, reasons: item.reasons, skills: item.person.skills ?? null, holds: Object.entries(held).find(([, h]) => h?.personId === item.person.id)?.[0] ?? null, preview: previewOf(position.id, item.person.id, item.score) })) })), log: (state.game.appointmentLog ?? []).slice(0, 12) };
  },
  // names a person to a position (cost: one point of political capital); personId null removes the holder. The person remembers it, the staff of that function changes, the log keeps it
  appoint(positionId, personId) {
    requireCareer();
    if (!state.people) throw new Error('Le persone della carriera compaiono con la prima settimana di gioco.');
    if (!PEOPLE_POSITION_BY_ID[positionId]) throw new Error('Incarico sconosciuto.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const held = state.game.appointments?.[positionId] ?? null;
    // the cost and the effects are decided HERE (the page only shows them): who pays, what the fit is, whether the term limit or the money stop it
    const target = personId ? state.people.people.find(item => item.id === personId && item.status === 'attivo') : null;
    if (personId && !target) throw new Error('La persona non è disponibile.');
    const fit = target ? compatibility(target, positionId, { week }).score : null;
    const preview = nominationPreview(positionId, personId || null, fit);
    if (target && preview?.blocked) throw new Error(preview.blocked);
    if (!target && (state.game.resources.politicalCapital ?? 0) < 0) throw new Error('Capitale politico insufficiente.');
    const result = appointInRoster(state.people, state.game.appointments ?? {}, positionId, personId || null, { week, date });
    const game = deepCopy(state.game);
    game.appointments = result.appointments;
    if (target) {
      game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - preview.cost.capital) };
      let effects = [];
      if (preview.fromTreasury) { const org = game.party.org; treasuryBook(org, -preview.cost.money, 'incarichi', `Nomina: ${PEOPLE_POSITION_BY_ID[positionId].label}`); }
      else if (preview.cost.money) game.resources.funds = Math.round(game.resources.funds - preview.cost.money);
      const applied = result.appointments[positionId] ? result.appointments[positionId].fit : fit;
      if (game.party?.org && !preview.renewing && !preview.again) effects = applyAppointmentEffects(game.party.org, positionId, applied, week);
      game.appointmentLog = [{ week, date, positionId, personId: target.id, name: target.name, fit: applied, cost: preview.cost, replaced: preview.renewing ? null : held?.name ?? null, ...(preview.renewing ? { reason: 'conferma' } : {}), effects }, ...(game.appointmentLog ?? [])].slice(0, 60);
      result.line = `${result.line} Costo: ${preview.cost.money ? `${preview.cost.money.toLocaleString('it-IT')} € (${preview.cost.source}), ` : ''}${preview.cost.capital} di capitale politico.`;
    } else {
      game.appointmentLog = [{ week, date, positionId, personId: null, name: held?.name ?? null, fit: null, cost: { money: 0, capital: 0 }, replaced: held?.name ?? null, effects: [] }, ...(game.appointmentLog ?? [])].slice(0, 60);
    }
    remember(game, { date, kind: 'persone', text: result.line, weight: 1 });
    state = { ...state, people: result.people, game, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return { ...result, preview };
  },
  // what a nomination would cost and do, for the page (before confirming)
  appointmentPreview(positionId, personId) {
    if (!state.people || !state.game) return null;
    const target = personId ? state.people.people.find(item => item.id === personId) : null;
    return nominationPreview(positionId, personId || null, target ? compatibility(target, positionId, { week: state.game.week.index }).score : null);
  },
  // the politicians of the other parties, with their lists (people-engine: figuresView)
  figuresView() { return state.people && state.world ? figuresView(state.people, state.world) : []; },
  figureAct(figureId, actionId) {
    requireCareer();
    if (!state.people) throw new Error('Le persone della carriera compaiono con la prima settimana di gioco.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = actOnFigure(state.people, figureId, actionId, { week: state.world?.week ?? week, date });
    if ((state.game.resources.politicalCapital ?? 0) < result.cost) throw new Error('Capitale politico insufficiente.');
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - result.cost) };
    remember(game, { date, kind: 'persone', text: result.line, weight: 0.8 });
    let world = state.world;
    // attacking a leader in public: the player's party gains a little visibility, the other party loses a little (and the leader remembers)
    if (actionId === 'attacca' && world?.playerPartyId) world = addWorldEffects(world, [{ partyId: world.playerPartyId, delta: 0.2, remaining: 2, cause: 'polemica' }, { partyId: result.figure.partyId, delta: -0.2, remaining: 2, cause: 'polemica' }]);
    state = { ...state, people: result.people, game, world, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // The party composes the list of an election from the people it has (secretaries and members alike see it; only the leader can move a name, for political capital)
  composeList(electionId) {
    requireCareer();
    if (!state.people) throw new Error('Le persone della carriera compaiono con la prima settimana di gioco.');
    const party = state.game.party;
    if (!party) throw new Error('Senza un partito non ci sono liste da comporre.');
    const election = (state.game.elections ?? []).find(item => item.id === electionId) ?? (state.game.elections ?? []).find(item => ['upcoming', 'open'].includes(item.status) && ['politiche', 'europee', 'regionali', 'comunali', 'provinciali'].includes(item.type));
    if (!election) throw new Error('Nessuna elezione per cui comporre una lista.');
    const list = composeListOf({ people: state.people, election, party, size: election.type === 'politiche' ? 8 : 6, seed: `${election.id}|${state.game.week.index}`, playerName: state.career?.firstName ?? 'Tu' });
    const game = deepCopy(state.game);
    game.party = { ...game.party, lists: { ...(game.party.lists ?? {}), [election.type]: list } };
    state = { ...state, game, ui: { ...state.ui, toast: `Lista composta per ${election.label}: il tuo posto è ${list.playerPosition ?? 'fuori dalla lista'}.` } };
    persist(); emit();
    return list;
  },
  moveOnList(electionType, personId, direction) {
    requireCareer();
    const party = state.game.party;
    const list = party?.lists?.[electionType];
    if (!list) throw new Error('Questa lista non è ancora stata composta.');
    if (!isPartyLeader(party)) throw new Error('Solo chi guida il partito può spostare un nome in lista.');
    if (state.game.resources.politicalCapital < 1) throw new Error('Capitale politico insufficiente.');
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital - 1 };
    const moved = moveOnListOf(list, personId, direction);
    game.party = { ...game.party, lists: { ...game.party.lists, [electionType]: moved } };
    // the people remember the move (the one who goes down holds a grudge), and the strength of the list reaches the party's polls
    const people = rememberListMove(state.people, list, personId, direction, { week: state.game.week.index, date: state.clock.currentDate });
    const before = listStrength(list, state.people), after = listStrength(moved, people);
    let world = state.world;
    if (world?.playerPartyId && Math.abs(after - before) >= 0.1) world = addWorldEffects(world, [{ partyId: world.playerPartyId, delta: Math.round((after - before) * 10) / 10, remaining: 4, cause: 'lista' }]);
    const shift = Math.round((after - before) * 10) / 10;
    const line = shift === 0 ? 'Nome spostato in lista: la forza della lista non cambia.' : `Nome spostato in lista: ${shift > 0 ? 'la lista si rafforza' : 'la lista perde forza'} (${shift > 0 ? '+' : ''}${String(shift).replace('.', ',')} nei sondaggi del partito per quattro settimane).`;
    state = { ...state, game, people, world, links: [{ week: state.game.week.index, date: state.clock.currentDate, source: 'persone', target: 'elezioni', text: line, tone: after >= before ? 'good' : 'bad' }, ...(state.links ?? [])].slice(0, 40), ui: { ...state.ui, toast: line } };
    persist(); emit();
    return game.party.lists[electionType];
  },
  lawCycleView() { return state.lawCycle ? lawCycleViewOf(state.lawCycle, { capital: state.game?.resources?.politicalCapital ?? 0, ap: state.game?.week?.ap ?? 0, week: state.game?.week?.index ?? null, promises: state.game?.promises ?? [] }) : { items: [], done: [] }; },
  lawCycleAct(lawId, actionId) {
    requireCareer();
    if (!state.lawCycle) throw new Error('Il ciclo delle leggi parte con la prima legge approvata.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = actOnLaw(state.lawCycle, lawId, actionId, { week, date, capital: state.game.resources.politicalCapital, ap: state.game.week.ap });
    const game = chargePrice(deepCopy(state.game), result.price, { label: result.line, date });
    remember(game, { date, kind: 'leggi', text: result.line, weight: 1 });
    state = { ...state, lawCycle: result.cycle, game, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // optional personal life: off by default, switched on or off at any time, saved with the career
  personalView() { return state.personal ? personalViewOf(state.personal, { ap: state.game?.week?.ap ?? 0, funds: state.game?.resources?.funds ?? 0, week: state.game?.week?.index ?? null }) : null; },
  personalToggle(enabled) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const base = state.personal ?? createPersonal({ week, date, rand: seededRandom(`${state.career.id ?? 'carriera'}|vita|inizio`) });
    state = { ...state, personal: { ...base, enabled: Boolean(enabled), since: enabled ? (base.since ?? date) : base.since }, ui: { ...state.ui, toast: enabled ? 'Vita personale accesa.' : 'Vita personale spenta: non cambia più nulla.' } };
    persist(); emit();
  },
  personalAct(actionId) {
    requireCareer();
    if (!state.personal?.enabled) throw new Error('La vita personale è spenta.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = doPersonal(state.personal, actionId, { week, date, ap: state.game.week.ap, funds: state.game.resources.funds });
    const game = chargePrice(deepCopy(state.game), result.price, { label: result.line, date });
    const stats = { ...statsOf(state) };
    for (const [key, value] of Object.entries(result.career ?? {})) if (key in stats) stats[key] = Math.max(0, Math.min(100, stats[key] + value));
    state = { ...state, personal: result.personal, game, dataset: { ...state.dataset, statistics: writeStats(state, stats) }, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  personalDecide(choiceId) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = decidePersonal(state.personal, choiceId, { week, date });
    const game = deepCopy(state.game);
    if (result.funds) game.resources = { ...game.resources, funds: Math.max(0, game.resources.funds + result.funds) };
    const stats = { ...statsOf(state) };
    for (const [key, value] of Object.entries(result.career)) if (key in stats) stats[key] = Math.max(0, Math.min(100, stats[key] + value));
    state = { ...state, personal: result.personal, game, dataset: { ...state.dataset, statistics: writeStats(state, stats) }, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  civicDecide(optionId) {
    requireCareer();
    if (!state.civic?.pending) throw new Error('Nessuna decisione da prendere.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const view = civicViewOf({ ...state.civic, week }, { capital: state.game.resources.politicalCapital });
    const option = view.decision?.options.find(item => item.id === optionId);
    if (!option) throw new Error('Scelta non valida.');
    if (!option.affordable) throw new Error('Capitale politico insufficiente per questa scelta.');
    const result = decideCivic({ ...state.civic, week }, optionId, { date, week });
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - result.cost) };
    remember(game, { date, kind: 'societa', text: result.line, weight: 1 });
    state = { ...state, civic: result.civic, game, society: applyDiplomacyEffects(state.society, gentleEffects(result.fx)), ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // ---------- the Test Lab (private TEST site; the server decides who may: worker-testlab.js, and refuses the saves of a lab career outside it) ----------
  labState() { return state.lab ?? null; },
  // The Test Lab runs COMMANDS (core/test-lab.js: typed fields, validated, each one calls the real engines). The old action names keep working (the tests and the first Lab use them).
  /*<test>*/labApply(action, params = {}) {
    const ids = { resources: 'resources', society: 'society', regime: 'regime-meters', decision: 'regime-decision', coup: 'regime-coup', crisis: 'government-crisis', discontent: 'discontent', seed: 'seed' };
    if (!ids[action]) throw new Error('Azione del Test Lab sconosciuta.');
    return store.labRun(ids[action], params, { fill: true });
  },
  labRun(id, params = {}, { fill = true } = {}) {
    requireCareer();
    if (globalThis.__politicandoLab?.allowed !== true) throw new Error('Il Test Lab non è disponibile su questo sito.');
    const command = labCommand(id);
    if (!command) throw new Error('Comando del Test Lab sconosciuto.');
    const date = state.clock.currentDate, week = state.game.week.index;
    const before = state;
    let next = isLab(state) ? state : enableLab(state, { at: date });
    const finish = (line, extra = null) => {
      labUndoStack.push(before); if (labUndoStack.length > 15) labUndoStack.shift();
      next = syncRegime(next, next.clock.currentDate);
      state = { ...next, ui: { ...next.ui, toast: line } }; persist(); emit(); return extra ?? line;
    };
    const reason = command.needs ? command.needs(next) : null;
    if (reason) throw new Error(reason);
    const given = fill ? { ...(command.current?.(next) ?? {}), ...params } : params;
    if (id === 'advance') {
      const p = cleanLabParams(command, next, given);
      const weeks = Math.min(MAX_ADVANCE_WEEKS, Math.max(1, Math.round(p.amount * ({ settimane: 1, mesi: 4.345, anni: 52.18 }[p.unit] ?? 1))));
      state = labLog(next, `Avanzamento: ${p.amount} ${p.unit} (${weeks} settimane).`, date);
      let done = 0;
      for (let i = 0; i < weeks; i++) { if (state.night || state.scene || state.vote || state.floor || state.campaign) break; store.advanceTurn(1); done++; }
      const line = done === weeks ? `Avanzate ${done} settimane.` : `Avanzate ${done} settimane su ${weeks}: il tempo si è fermato su una scelta che aspetta.`;
      labUndoStack.push(before); if (labUndoStack.length > 15) labUndoStack.shift();
      state = { ...state, ui: { ...state.ui, toast: line } }; persist(); emit(); return done;
    }
    if (id === 'advance-to') {
      const p = cleanLabParams(command, next, given);
      const days = Math.round((Date.parse(`${p.date}T12:00:00Z`) - Date.parse(`${date}T12:00:00Z`)) / 86400000);
      if (days < 1) throw new Error('La data deve essere successiva a oggi: il tempo va solo avanti.');
      const weeks = Math.min(MAX_ADVANCE_WEEKS, Math.ceil(days / 7));
      state = labLog(next, `Avanzamento fino al ${p.date} (${weeks} settimane).`, date);
      let done = 0;
      for (let i = 0; i < weeks; i++) { if (state.night || state.scene || state.vote || state.floor || state.campaign) break; store.advanceTurn(1); done++; }
      const line = done === weeks ? `Avanzate ${done} settimane, fino a ${state.clock.currentDate}.` : `Avanzate ${done} settimane su ${weeks}: il tempo si è fermato su una scelta che aspetta.`;
      labUndoStack.push(before); if (labUndoStack.length > 15) labUndoStack.shift();
      state = { ...state, ui: { ...state.ui, toast: line } }; persist(); emit(); return done;
    }
    if (id === 'seed') {
      const p = cleanLabParams(command, next, given);
      let h = 2166136261; for (const ch of p.seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
      next = labLog({ ...next, lab: { ...next.lab, seed: p.seed }, ...(next.society ? { society: { ...next.society, rngState: h } } : {}) }, `Seme impostato: «${p.seed}».`, date);
      return finish(`Seme impostato: «${p.seed}».`);
    }
    const out = runLabCommand(next, id, given, { date, week, seed: next.lab?.seed ?? 'lab' });
    next = out.state;
    return finish(out.line, true);
  },
  labUndo() {
    requireCareer();
    if (globalThis.__politicandoLab?.allowed !== true) throw new Error('Il Test Lab non è disponibile su questo sito.');
    const previous = labUndoStack.pop();
    if (!previous) throw new Error('Non c’è nessuna modifica da annullare.');
    state = { ...previous, ui: { ...previous.ui, toast: 'Ultima modifica annullata.' } }; persist(); emit();
    return labUndoStack.length;
  },/*</test>*/
  labUndoDepth() { return labUndoStack.length; },
  labDescribe() { return state.game ? late.lab().LAB_COMMANDS.map(command => describeLabCommand(command, state)) : []; },
  /*<test>*/labAdvance(weeks = 1) { return store.labRun('advance', { unit: 'settimane', amount: Math.max(1, Math.min(MAX_ADVANCE_WEEKS, Number(weeks) || 1)) }); },/*</test>*/
  // ---------- the edge of the system (radical-change.js) ----------
  radicalView() { return radicalView(state.radical, radicalContext(state)); },
  radicalPromote(path = null) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const base = state.radical ?? createRadical({ date, week });
    const context = radicalContext(state);
    const result = promoteRadical(base, context, { date, week, rand: seededRandom(`${state.career.id ?? 'carriera'}|${date}|rottura-promossa`), path: typeof path === 'string' ? path : null });
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - result.cost) };
    remember(game, { date, kind: 'cambio-radicale', text: result.line, weight: 2 });
    let next = { ...state, radical: result.radical, game, society: applyDiplomacyEffects(state.society, result.effects ?? {}) };
    const stats = statsOf(next);
    const moved = { ...stats }; for (const [key, delta] of Object.entries(result.career ?? {})) moved[key] = roundStat((stats[key] ?? 50) + delta);
    next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, moved) } };
    if (result.effects?.stability && next.parliament?.government) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: Math.max(0, Math.min(100, Math.round((next.parliament.government.stability ?? 50) + result.effects.stability))) } } };
    if (result.effects?.governmentCrisis && next.parliament?.government?.status === 'active' && canManageParliament(next.parliament)) { try { next = { ...next, parliament: triggerGovernmentCrisis(next.parliament, date) }; } catch { /* nothing to bring down */ } }
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // The movement: found it, act on the stage in course, answer a decision. Each one costs capital and funds, changes the state and is kept in the save.
  movementView() { return state.game ? movementView(state.radical ?? createRadical({ date: state.clock.currentDate, week: state.game.week.index }), radicalContext(state)) : null; },
  radicalFound({ manifesto, name } = {}) { return applyMovement('found', { manifesto, name }); },
  radicalMovementAct(actionId) { return applyMovement('act', actionId); },
  radicalMovementDecide(optionId) { return applyMovement('decide', optionId); },
  radicalAction(answer) {
    requireCareer();
    if (!isPrimeMinister(state.parliament) && !presidentIsPlayer(state)) throw new Error('Solo il Presidente del Consiglio o il Presidente della Repubblica può rispondere a una crisi di sistema.');
    const spec = late.radical().RADICAL_ANSWERS[answer];
    if (!spec) throw new Error('Scegli una risposta alla crisi.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const base = state.radical ?? createRadical({ date, week });
    if ((state.game.resources.politicalCapital ?? 0) < spec.cost) throw new Error(`Servono ${spec.cost} punti di capitale politico.`);
    const result = answerRadical(base, answer, { date, week, rand: seededRandom(`${state.career.id ?? 'carriera'}|${date}|rottura-giocatore|${answer}`) });
    const game = deepCopy(state.game);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - spec.cost) };
    remember(game, { date, kind: 'crisi-di-sistema', text: result.line, weight: 1.5 });
    let next = { ...state, radical: result.radical, game, society: applyDiplomacyEffects(state.society, result.effects ?? {}) };
    if (result.effects?.stability && next.parliament?.government) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: Math.max(0, Math.min(100, Math.round((next.parliament.government.stability ?? 50) + result.effects.stability))) } } };
    if (result.effects?.governmentCrisis && next.parliament?.government?.status === 'active' && canManageParliament(next.parliament)) { try { next = { ...next, parliament: triggerGovernmentCrisis(next.parliament, date) }; } catch { /* nothing to bring down */ } }
    state = { ...next, ui: { ...next.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // ---------- the cabinet (cabinet-life-engine.js) ----------
  cabinetView() { return state.parliament ? cabinetView(state.parliament, { week: state.game?.week?.index ?? 0 }) : null; },
  cabinetAction(kind, id, choice) {
    requirePremier();
    const date = state.clock.currentDate;
    const result = kind === 'request' ? resolveCabinetRequest(state.parliament, id, choice, date) : kind === 'conflict' ? resolveCabinetConflict(state.parliament, id, choice, date) : kind === 'convoca' ? convokeCabinetMeeting(state.parliament, id, date) : kind === 'meeting' ? decideCabinetMeeting(state.parliament, id, choice, date) : null;
    if (!result) throw new Error('Azione del governo non riconosciuta.');
    const next = withGovernmentCost('cabinet');
    return applyParliamentUpdate(next, withCapital(result.parliament, next.game), result.lines[0] ?? 'Il governo decide', { influence: 0.3 });
  },
  rivalsView() { return rivalsView(state.game, partyId => partyId ? rivalProgram(state.world, partyId) : []); },
  // ---------- special challenges (challenge-engine.js) ----------
  challengeView() {
    const game = state.game;
    if (!game) return { open: null, available: [], last: null };
    return challengeViewOf({ game, stats: statsOf(state), parliament: state.parliament, week: game.week.index, inMajority: playerInMajority(state.parliament) || isPrimeMinister(state.parliament), premier: isPrimeMinister(state.parliament) }, gameEnv(state));
  },
  // ---------- the desk of the minister ----------
  ministryView() {
    const minister = state.parliament ? playerMinisterOf(state) : null;
    if (!minister) return null;
    const ministry = ministryOf(state);
    const indicators = ministryIndicators(state);
    const areas = areasOfPortfolio(ministry.portfolio).map(id => ({ id, label: AREA_BY_ID[id].label, value: indicators[id] ?? null, instruments: AREA_BY_ID[id].instruments ?? {}, euFunds: Boolean(AREA_BY_ID[id].euFunds) }));
    return { ministry, areas, colleagues: councilOf(state).map(item => ({ id: item.id, portfolio: item.portfolio })), financing: MINISTRY_FINANCING, week: state.game.week.index };
  },
  ministryAction(kind, args = {}) {
    requireCareer();
    const minister = playerMinisterOf(state);
    if (!minister) throw new Error('Questa area è per chi ha un ministero.');
    const date = state.clock.currentDate, week = state.game.week.index;
    const costs = { priorita: [1, 0], prepara: [1, 1], sonda: [1, 1], porta: [1, 0], ritira: [0, 0], consegna: [2, 0], proroga: [0, 1], dichiarazione: [1, 0], fondi: [1, 2] };
    const [days, capital] = costs[kind] ?? [0, 0];
    if (!(kind in costs)) throw new Error('Azione non valida.');
    let ministry = ministryOf(state);
    let society = state.society, extra = {};
    if (kind === 'priorita') ministry = setMinistryPriority(ministry, args.area, date);
    else if (kind === 'prepara') ministry = prepareProposal(ministry, { area: args.area, instrument: args.instrument, financing: args.financing, intensity: args.intensity }, { week, date });
    else if (kind === 'sonda') { const colleague = councilOf(state).find(item => item.id === args.ministerId); if (!colleague) throw new Error('Collega non trovato.'); ministry = lobbyColleague(ministry, args.proposalId, colleague, date); }
    else if (kind === 'porta') ministry = submitProposal(ministry, args.proposalId, { week, date });
    else if (kind === 'ritira') ministry = withdrawProposal(ministry, args.proposalId, date);
    else if (kind === 'consegna' || kind === 'proroga') { const out = respondAssignment(ministry, args.assignmentId, kind, { week, date, competence: minister.competence ?? 55, rand: seededRandom(`${args.assignmentId}|${week}|consegna`)() }); ministry = out.ministry; extra = { result: out.result }; }
    else if (kind === 'dichiarazione' || kind === 'fondi') {
      const out = answerMinistryCrisis(ministry, args.crisisId, kind, { date }); ministry = out.ministry;
      if (out.fund) {
        const finance = society.publicFinance;
        if ((finance.headroom ?? 0) < 4) throw new Error(`Il margine di bilancio (${Math.round(finance.headroom ?? 0)}) non basta: ne servono almeno 4.`);
        society = deepCopy(society); society.publicFinance.headroom = Math.round(Math.max(0, society.publicFinance.headroom - 3) * 10) / 10; society.publicFinance.committed = Math.round(((society.publicFinance.committed ?? 0) + 3) * 10) / 10;
        society.effects.push({ id: `effetto-ministero-${week}-${out.area}`, area: out.area, perWeek: 0.5, remaining: 10, delay: 0, cause: `Fondi d’emergenza: ${AREA_BY_ID[out.area].label}`, source: 'simulation' });
      }
    }
    const game = spendTime(state.game, days);
    if (game.resources.politicalCapital < capital) throw new Error(`Servono ${capital} punti di capitale politico.`);
    game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital - capital };
    game.ministry = ministry;
    state = { ...state, game, society, parliament: withCapital(state.parliament, game), ui: { ...state.ui, toast: ministry.history[0]?.text ?? 'Fatto' } };
    persist(); emit();
    return { ministry, ...extra };
  },
  // ---------- reminders of the promises ----------
  // What the player can promise from his role (the three commitments and which of them the role allows), for the programme page.
  // What the offices of the player allow him to promise, announce, fund or order (powers.js): the profile, the commitments he can take and the one a role may NOT take (with the reason and the alternative).
  powerProfile() { return state.game ? powerProfile(state) : null; },
  commitmentMenu(area = null) { return state.game ? commitmentMenuOf(powerProfile(state), { area }) : []; },
  commitmentGate(type, area = null) { return commitmentGateOf(state.game ? powerProfile(state) : null, type, { area }); },
  commitmentVoice(type, subject) { return commitmentVoiceOf(state.game ? powerProfile(state) : null, type, { subject }); },
  commitmentAgenda() { return state.game ? commitmentAgendaOf(state) : { open: [], closed: [], late: 0, near: 0, kept: 0, broken: 0, total: 0 }; },
  commitmentRegistry() { return state.game ? commitmentRegistryOf(state) : []; },
  promiseFeasibility(scope = 'candidato') { return state.game ? promiseFeasibilityOf(promisePowerOf(state), { scope }) : null; },
  promiseReminders() { return state.game ? dueReminders(state.game, { week: state.game.week.index, commitments: weeklyCommitmentItems(state) }).items : []; },
  markPromisesReminded() {
    if (!state.game) return;
    const due = dueReminders(state.game, { week: state.game.week.index, commitments: weeklyCommitmentItems(state) });
    if (!due.keys.length) return;
    state = { ...state, game: markReminded(state.game, due.keys, { week: state.game.week.index }) };
    persist();
  },
  // ---------- requests of citizens and associations ----------
  citizenRequests() { return requestsOf(state.game); },
  requestActions(id) {
    const request = requestsOf(state.game).find(item => item.id === id);
    return request ? requestActionsFor(request, requestPowers(state)) : [];
  },
  actOnRequest(id, actionId) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = requestsOf(game).find(item => item.id === id);
    if (!current) throw new Error('Richiesta non trovata.');
    const date = state.clock.currentDate, week = game.week.index;
    const out = takeRequestAction(current, actionId, { week, date, powers: requestPowers(state) });
    const spent = spendTime(game, out.cost.days);
    spent.resources = { ...spent.resources, politicalCapital: spent.resources.politicalCapital - out.cost.capital, funds: spent.resources.funds - out.cost.funds };
    spent.requests = requestsOf(spent).map(item => item.id === id ? out.request : item);
    remember(spent, { date, kind: 'richiesta-azione', text: `Richiesta su ${current.areaLabel.toLowerCase()} in ${current.region}: ${out.request.history[0].text}`, weight: 0.4 });
    state = { ...state, game: spent, parliament: withCapital(state.parliament, spent) };
    let program = null;
    if (actionId === 'promessa') {
      try {
        program = store.makePromise({ area: current.area, scope: 'candidato', instrument: 'investimento', ambition: 'media', region: current.region, source: `richiesta ${current.id}` });
        // the request is bound to the promise: it is satisfied only when the promise is kept
        const bound = deepCopy(state.game); bound.requests = requestsOf(bound).map(item => item.id === id ? { ...item, promiseId: program.promise.id } : item);
        state = { ...state, game: bound };
      }
      catch (error) {
        // without a promise there is nothing to wait for: the request goes back to the player, who can choose another answer
        const back = deepCopy(state.game); back.requests = requestsOf(back).map(item => item.id === id ? { ...current } : item);
        state = { ...state, game: back, ui: { ...state.ui, toast: error.message } };
      }
    }
    state = applyStatDeltas(state, { reputation: out.effects.reputation ?? 0 });
    if (actionId !== 'promessa' || !program) state = { ...state, ui: { ...state.ui, toast: out.request.status === 'in-corso' ? `${out.request.history[0].text} La risposta arriva fra qualche settimana.` : out.request.outcome } };
    persist(); emit();
    return out.request;
  },
  // ---------- popular initiatives and referendum signatures (initiative-engine.js) ----------
  initiatives() { return initiativesOf(state.game); },
  initiativeKinds() { return INITIATIVE_KINDS; },
  initiativeContext(area = null) { return state.game ? initiativeContext(state, state.game.week.index, state.clock.currentDate, area) : null; },
  initiativeView(id) {
    const item = initiativesOf(state.game).find(entry => entry.id === id);
    return item ? initiativeOverview(item, initiativeContext(state, state.game.week.index, state.clock.currentDate, item.area)) : null;
  },
  startInitiative(draft) {
    requireCareer();
    const game = deepCopy(state.game);
    const date = state.clock.currentDate;
    const area = AREA_BY_ID[draft?.area]?.id ?? null;
    const home = playerOf(state)?.region ?? null;
    const open = initiativesOf(game).filter(item => initiativeActive(item) && item.kind === (draft?.kind ?? 'popolare'));
    if (open.length >= 2) throw new Error('Hai già due raccolte attive dello stesso tipo: concludine una prima.');
    const item = createInitiative({ title: draft?.title, area, articles: draft?.articles ?? [], kind: draft?.kind ?? 'popolare' }, { date, funds: game.resources.funds, home, id: `iniziativa-${game.week.index}-${initiativesOf(game).length + 1}` });
    game.resources = { ...game.resources, funds: game.resources.funds - item.spent };
    game.initiatives = [item, ...initiativesOf(game)];
    remember(game, { date, kind: 'iniziativa-aperta', text: `Aperta la raccolta firme «${item.title}».`, weight: 0.5 });
    state = { ...state, game, ui: { ...state.ui, toast: `Raccolta firme aperta: «${item.title}»` } };
    persist(); emit();
    return item;
  },
  organizeInitiative(id, action, amount = 1) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = initiativesOf(game).find(entry => entry.id === id);
    if (!current) throw new Error('Iniziativa non trovata.');
    const out = organizeInitiativeRecord(current, action, amount, { date: state.clock.currentDate, funds: game.resources.funds });
    game.resources = { ...game.resources, funds: game.resources.funds - out.cost };
    game.initiatives = initiativesOf(game).map(entry => entry.id === id ? out.initiative : entry);
    state = { ...state, game, ui: { ...state.ui, toast: 'Raccolta aggiornata' } };
    persist(); emit();
    return out.initiative;
  },
  depositInitiative(id) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = initiativesOf(game).find(entry => entry.id === id);
    if (!current) throw new Error('Iniziativa non trovata.');
    const deposited = depositInitiativeRecord(current, { date: state.clock.currentDate });
    game.initiatives = initiativesOf(game).map(entry => entry.id === id ? deposited : entry);
    state = { ...state, game, ui: { ...state.ui, toast: 'Firme depositate: verifica in corso' } };
    persist(); emit();
    return deposited;
  },
  withdrawInitiative(id) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = initiativesOf(game).find(entry => entry.id === id);
    if (!current) throw new Error('Iniziativa non trovata.');
    const withdrawn = withdrawInitiativeRecord(current, { date: state.clock.currentDate });
    game.initiatives = initiativesOf(game).map(entry => entry.id === id ? withdrawn : entry);
    const effects = initiativeEnding(withdrawn);
    state = applyStatDeltas({ ...state, game }, { reputation: effects.reputation, popularity: effects.popularity });
    state = { ...state, ui: { ...state.ui, toast: 'Raccolta ritirata' } };
    persist(); emit();
    return withdrawn;
  },
  startChallenge(id) {
    requireCareer();
    const game = deepCopy(state.game);
    const week = game.week.index, date = state.clock.currentDate;
    const ctx = { game, stats: statsOf(state), parliament: state.parliament, week, inMajority: playerInMajority(state.parliament) || isPrimeMinister(state.parliament), premier: isPrimeMinister(state.parliament) };
    const result = startChallengeRun(id, ctx, gameEnv(state), { week, date });
    game.challenge = result.challenge;
    if (result.setup.cohesion && game.party?.org) game.party.org = { ...game.party.org, cohesion: Math.max(0, Math.min(100, (game.party.org.cohesion ?? 50) + result.setup.cohesion)) };
    let parliament = state.parliament;
    if (result.setup.stability && parliament?.government) { parliament = deepCopy(parliament); parliament.government.stability = Math.max(0, Math.min(100, (parliament.government.stability ?? 60) + result.setup.stability)); }
    remember(game, { date, kind: 'sfida-accettata', text: `Hai accettato la sfida: ${result.challenge.label}.`, weight: 0.5 });
    state = applyStatDeltas({ ...state, game, parliament }, result.setup.stats ?? {});
    state = { ...state, ui: { ...state.ui, toast: `Sfida accettata: ${result.challenge.label}` } };
    persist(); emit();
    return result.challenge;
  },
  abandonChallenge() {
    requireCareer();
    const game = deepCopy(state.game);
    const result = abandonChallengeRun(game, { week: game.week.index, date: state.clock.currentDate });
    game.challenge = result.challenge;
    remember(game, { date: state.clock.currentDate, kind: 'sfida-abbandonata', text: `Hai abbandonato la sfida: ${result.challenge.label}.`, weight: 0.6 });
    state = applyStatDeltas({ ...state, game }, result.effects.stats);
    state = { ...state, ui: { ...state.ui, toast: 'Sfida abbandonata' } };
    persist(); emit();
    return result.challenge;
  },
  // ---------- programme and promises (program-engine.js) ----------
  // The programme of the player: the proposals of the party, the promises made, the coalition's commitments, the credibility, what the rivals promise.
  programView() {
    const game = state.game;
    const promises = promisesOf(game);
    const reputation = playerStat(state, 'reputation');
    const campaign = state.campaign?.status === 'active' ? state.campaign : null;
    const rivals = campaign ? campaign.candidates.filter(item => !item.isPlayer && item.status === 'active').map(item => ({ id: item.id, label: candidateLabel(item) ?? item.id, partyId: item.partyId ?? null, areas: rivalProgram(state.world, item.partyId) })) : [];
    return { power: promisePowerOf(state), agenda: Object.fromEntries(promises.map(item => [item.id, promiseAgenda(item, { week: game.week.index, power: promisePowerOf(state) })])), feasibility: promiseFeasibilityOf(promisePowerOf(state)), feasibilityGoverno: promiseFeasibilityOf(promisePowerOf(state), { scope: 'governo' }), known: rivalsView(game, partyId => partyId ? rivalProgram(state.world, partyId) : []), promises, accord: accordPromises(state.parliament), partyAreas: game?.party?.program?.areas ?? [], credibility: programCredibility(game ?? { promises: [] }, { society: state.society, reputation }), suggestion: derivePriorities(game, state.parliament, 5, proposalsOf(game)), proposals: proposalsView(state), campaign: campaign ? { id: campaign.id, day: campaign.day, totalDays: campaign.totalDays, rivals } : null };
  },
  // ---------- the programme editor: proposals (program-proposals.js) ----------
  addProposal(input = {}) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const proposal = createProposal(state.game, input, { week, date });
    const game = deepCopy(state.game);
    game.proposals = placeProposal(game, proposal);
    state = { ...state, game, ui: { ...state.ui, toast: `Proposta aggiunta al programma: ${proposal.title}` } };
    persist(); emit();
    return proposal;
  },
  editProposal(id, input = {}) {
    requireCareer();
    const updated = updateProposalOf(state.game, id, input, { week: state.game.week.index });
    const game = deepCopy(state.game);
    game.proposals = proposalsOf(game).map(item => item.id === id ? updated : item);
    state = { ...state, game, ui: { ...state.ui, toast: 'Proposta modificata' } };
    persist(); emit();
    return updated;
  },
  setProposalState(id, status) {
    requireCareer();
    const updated = setProposalStateOf(state.game, id, status, { week: state.game.week.index });
    const game = deepCopy(state.game);
    game.proposals = proposalsOf(game).map(item => item.id === id ? updated : item);
    state = { ...state, game, ui: { ...state.ui, toast: status === 'pubblicata' ? 'Proposta pubblicata nel programma' : 'Proposta riportata in bozza' } };
    persist(); emit();
    return updated;
  },
  moveProposal(id, delta) {
    requireCareer();
    const game = deepCopy(state.game);
    game.proposals = moveProposals(state.game, id, Number(delta) < 0 ? -1 : 1);
    state = { ...state, game };
    persist(); emit();
    return game.proposals;
  },
  deleteProposal(id) {
    requireCareer();
    const game = deepCopy(state.game);
    game.proposals = removeProposals(state.game, id);
    state = { ...state, game, ui: { ...state.ui, toast: 'Proposta eliminata dal programma' } };
    persist(); emit();
    return game.proposals;
  },
  linkProposal(id, promiseId) {
    requireCareer();
    const updated = linkProposalTo(state.game, id, promiseId || null);
    const game = deepCopy(state.game);
    game.proposals = proposalsOf(game).map(item => item.id === id ? updated : item);
    state = { ...state, game, ui: { ...state.ui, toast: promiseId ? 'Proposta collegata alla promessa' : 'Collegamento rimosso' } };
    persist(); emit();
    return updated;
  },
  makePromise(args = {}) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const made = makeProgramPromise(state.game, args, { power: promisePowerOf(state), week, date, society: state.society, reputation: playerStat(state, 'reputation') });
    const game = deepCopy(state.game);
    game.promises = [...(game.promises ?? []), made.promise];
    remember(game, { date, kind: 'promessa-fatta', text: `Promessa su ${made.promise.label.toLowerCase()}: ${made.promise.intervention}.`, weight: 0.6 });
    state = { ...state, game, ui: { ...state.ui, toast: `Promessa registrata: ${made.promise.label} (credibilità ${made.credibility.score}/100)` } };
    persist(); emit();
    return made;
  },
  modifyPromise(id, changes = {}) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = modifyProgramPromise(state.game, id, changes, { week, date, society: state.society, reputation: playerStat(state, 'reputation'), allied: Boolean(state.world?.playerPartyId && allianceOf(state.world, state.world.playerPartyId)) });
    const game = deepCopy(state.game);
    game.promises = (game.promises ?? []).map(item => item.id === id ? result.closed : item).concat([result.next]);
    remember(game, { date, kind: 'promessa-modificata', text: `Promessa su ${result.next.label.toLowerCase()} modificata: la parola data cambia.`, weight: 0.8 });
    state = applyStatDeltas({ ...state, game }, { reputation: result.effects.reputation });
    state = { ...state, ui: { ...state.ui, toast: 'Promessa modificata: ne resta traccia' } };
    persist(); emit();
    return result;
  },
  // The priority of an open promise (at most two at the top): a record in its history; the weight shows in credibility and when the promise is settled.
  setPromisePriority(id, priority) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const updated = setProgramPromisePriority(state.game, id, priority, { week, date });
    const game = deepCopy(state.game);
    game.promises = (game.promises ?? []).map(item => item.id === id ? updated : item);
    state = { ...state, game, ui: { ...state.ui, toast: `Priorità della promessa su ${updated.label.toLowerCase()}: ${priority}` } };
    persist(); emit();
    return updated;
  },
  // The allies of the player's party in the accord a promise can be negotiated with (name and tie with the player).
  promiseAllies() {
    const world = state.world, own = world?.playerPartyId;
    const alliance = own ? allianceOf(world, own) : null;
    return (alliance?.partyIds ?? []).filter(id => id !== own).map(id => ({ id, label: world.parties.find(item => item.id === id)?.label ?? id, tie: Math.round(world.ties?.[[own, id].sort().join('|')] ?? 0) }));
  },
  // Negotiating a promise with an ally: one capital point either way, the draw is seeded (the same career, week, promise and ally always give the same answer).
  negotiatePromise(id, allyId) {
    requireCareer();
    const ally = store.promiseAllies().find(item => item.id === allyId);
    if (!ally) throw new Error('Questo partito non è un tuo alleato nell’accordo.');
    if ((state.game.resources.politicalCapital ?? 0) < 1) throw new Error('Serve almeno un punto di capitale politico per trattare.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const roll = seededRandom(`${state.career.id ?? 'carriera'}|${week}|promessa|${id}|${allyId}`)();
    const result = negotiateProgramPromise(state.game, id, { ally, tie: ally.tie, roll }, { week, date });
    const game = deepCopy(state.game);
    game.promises = (game.promises ?? []).map(item => item.id === id ? result.promise : item);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, (game.resources.politicalCapital ?? 0) + result.effects.capital) };
    remember(game, { date, kind: result.ok ? 'promessa-condivisa' : 'promessa-rifiutata', text: result.ok ? `${ally.label} sostiene la promessa su ${result.promise.label.toLowerCase()}.` : `${ally.label} non sostiene la promessa su ${result.promise.label.toLowerCase()}.`, weight: 0.6 });
    let next = { ...state, game, ui: { ...state.ui, toast: result.ok ? `${ally.label} sostiene la promessa: il costo si divide.` : `${ally.label} rifiuta: la trattativa non ha esito.` } };
    if (next.world) { const key = [next.world.playerPartyId, allyId].sort().join('|'); next = { ...next, world: { ...next.world, ties: { ...next.world.ties, [key]: Math.max(-100, Math.min(100, (next.world.ties?.[key] ?? 0) + result.effects.tie)) } } }; }
    state = next;
    persist(); emit();
    return result;
  },
  // A published proposal of the programme presented as a bill in the Parliament: the area, the instrument of its first measure and the financing travel with it, so the bill costs and does what the
  // proposal says; it is a bill like any other (committee, amendments, votes), never a law by itself, and it makes no promise. Only for who has a parliamentary path and a group.
  proposalToBill(id) {
    requireCareer();
    const proposal = proposalsOf(state.game).find(item => item.id === id);
    if (!proposal) throw new Error('Proposta non trovata nel programma.');
    if (proposal.billId) throw new Error('Questa proposta è già stata presentata come disegno di legge.');
    if (!canManageParliament(state.parliament)) throw new Error('Per presentarla come disegno di legge serve un seggio con un gruppo di riferimento: da qui puoi pubblicarla e farne una promessa.');
    const FINANCE = { bilancio: 'deficit', risparmi: 'tagli', tasse: 'irpef', europa: 'ue', debito: 'deficit' };
    const instrument = proposal.measures?.[0]?.instrument ?? 'investimento';
    const bill = store.proposeLaw({ title: proposal.title, summary: [proposal.problem, proposal.objective, ...(proposal.measures ?? []).map(item => item.text)].filter(Boolean).join(' · ').slice(0, 400), category: AREA_BY_ID[proposal.area]?.label ?? proposal.area, policy: { area: proposal.area, instrument, intensity: proposal.cost >= 20 ? 3 : proposal.cost >= 6 ? 2 : 1, financing: FINANCE[proposal.financing] ?? 'deficit', target: 'nazionale' } });
    const week = state.game.week.index;
    const game = deepCopy(state.game);
    game.proposals = proposalsOf(game).map(item => item.id === id ? { ...item, billId: bill.id, history: [...(item.history ?? []), { week, text: 'Presentata come disegno di legge' }].slice(-8) } : item);
    state = { ...state, game };
    persist(); emit();
    return bill;
  },
  // What going back on a promise costs, from the same engine that will apply it (nothing is changed here).
  promiseWithdrawalPrice(id) {
    const { effects } = withdrawProgramPromise(state.game, id, { week: state.game.week.index, date: state.clock.currentDate }), figure = value => `${value > 0 ? '+' : '−'}${String(Math.abs(value)).replace('.', ',')}`;
    return [['Reputazione', figure(effects.reputation)], ['Popolarità', figure(effects.popularity)]];
  },
  // An open promise becomes a real text: a bill of the player (or of the Government he leads) with the area, the instrument and the scale of what was promised. The promise is not kept by this: it follows the bill.
  promiseToBill(id) {
    requireCareer();
    const promise = promisesOf(state.game).find(item => item.id === id);
    if (!promise || PROMISE_SETTLED.includes(promise.status)) throw new Error('Promessa non trovata tra quelle aperte.');
    if (promise.billId && [...(state.parliament?.laws ?? [])].some(law => law.id === promise.billId && !['rejected', 'lapsed'].includes(law.stage))) throw new Error('Il disegno di legge di questa promessa è già in Parlamento.');
    const policy = { area: promise.area, instrument: promise.instrument, intensity: { prudente: 1, media: 2, ambiziosa: 3 }[promise.ambition] ?? 2, financing: 'deficit', target: 'nazionale' };
    const draft = { title: `${promise.intervention}`, summary: [promise.problem, promise.objective].filter(Boolean).join(' · ').slice(0, 400), category: promise.label, policy };
    const bill = isPrimeMinister(state.parliament) ? store.proposeGovernmentBill(draft) : store.proposeLaw(draft);
    const week = state.game.week.index, game = deepCopy(state.game);
    game.promises = (game.promises ?? []).map(item => item.id === id ? { ...item, billId: bill.id, history: [...(item.history ?? []), { week, date: state.clock.currentDate, text: `Diventa un disegno di legge: «${bill.title}».` }].slice(-12) } : item);
    state = { ...state, game };
    persist(); emit();
    return bill;
  },
  // A proposal of the programme becomes a commitment: a promise with its area, instrument and deadline, already tied to the page it comes from.
  proposalToPromise(id) {
    requireCareer();
    const proposal = proposalsOf(state.game).find(item => item.id === id);
    if (!proposal) throw new Error('Proposta non trovata nel programma.');
    if (proposal.status !== 'pubblicata') throw new Error('Pubblica prima la proposta: gli elettori devono poterla leggere.');
    if (proposal.linkedPromiseId) throw new Error('Questa proposta è già legata a una promessa.');
    const made = store.makePromise({ area: proposal.area, instrument: proposal.measures?.[0]?.instrument ?? 'investimento', ambition: proposal.cost >= 18 ? 'ambiziosa' : proposal.cost >= 3 ? 'media' : 'prudente', dueWeeks: proposal.deadlineWeeks, region: proposal.region || null, scope: 'candidato', source: proposal.id });
    store.linkProposal(id, made.promise.id);
    return made;
  },
  withdrawPromise(id) {
    requireCareer();
    const week = state.game.week.index, date = state.clock.currentDate;
    const result = withdrawProgramPromise(state.game, id, { week, date });
    const game = deepCopy(state.game);
    game.promises = (game.promises ?? []).map(item => item.id === id ? result.promise : item);
    remember(game, { date, kind: result.effects.memory.kind, text: result.effects.memory.text, weight: result.effects.memory.weight });
    state = applyStatDeltas({ ...state, game }, { reputation: result.effects.reputation, popularity: result.effects.popularity });
    state = { ...state, ui: { ...state.ui, toast: 'Promessa ritirata pubblicamente' } };
    persist(); emit();
    return result;
  },
  // A promise presented to the voters during the campaign: it feeds the topic of the area, is worth what the programme's credibility is, and from then on it is on the record.
  announcePromise(id) {
    requireCareer();
    const promise = promisesOf(state.game).find(item => item.id === id);
    if (!promise || ['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata'].includes(promise.status)) throw new Error('Questa promessa non è più aperta.');
    if (state.campaign?.status !== 'active') throw new Error('Una promessa si presenta agli elettori durante una campagna.');
    if ((promise.announced ?? []).some(item => item.campaignId === state.campaign.id)) throw new Error('Questa promessa è già stata presentata in questa campagna.');
    const topicId = topicOfArea(promise.area);
    store.performCampaignActivity('program_promise', { topicId, promiseId: id });
    const quality = programCredibility(state.game, { society: state.society, reputation: playerStat(state, 'reputation') });
    const campaign = deepCopy(state.campaign);
    const factor = (quality.score - 55) / 45;
    campaign.candidateStats = { ...campaign.candidateStats, reputation: Math.max(0, Math.min(100, Math.round((campaign.candidateStats.reputation + factor * 0.8) * 100) / 100)) };
    campaign.preparationByTopic = { ...campaign.preparationByTopic, [topicId]: Math.min(24, Math.round(((campaign.preparationByTopic?.[topicId] ?? 0) + 2.5 + Math.max(0, factor)) * 100) / 100) };
    const text = `Presenti agli elettori la promessa su ${promise.label.toLowerCase()} (credibilità ${quality.score}/100): ${quality.score >= 65 ? 'suona concreta' : quality.score >= 45 ? 'convince solo in parte' : 'molti la giudicano irrealistica'}.`;
    campaign.history = [{ id: `promessa-${id}-${campaign.day}`, day: campaign.day, date: campaign.currentDate, type: 'promessa', text, source: 'simulation' }, ...(campaign.history ?? [])];
    const game = deepCopy(state.game);
    game.promises = game.promises.map(item => item.id === id ? { ...item, announced: [...(item.announced ?? []), { campaignId: campaign.id, day: campaign.day, date: campaign.currentDate }], campaignId: campaign.id } : item);
    remember(game, { date: campaign.currentDate, kind: 'promessa-annunciata', text, weight: 0.7 });
    state = { ...state, campaign, game, ui: { ...state.ui, toast: text } };
    persist(); emit();
    return { promise, credibility: quality };
  },
  // ---------- election night ----------
  setElectionNightLive(flag = true) { nightLive = Boolean(flag); },
  electionNightLive: () => nightEnabled(),
  advanceElectionNight() {
    if (!state.night || state.night.concluded || state.night.hour >= NIGHT_HOURS) return state.night ?? null;
    state = { ...state, night: advanceNight(state.night), ui: { ...state.ui, toast: null } };
    persist(); emit();
    return state.night;
  },
  answerElectionNight(promptId, choiceId) {
    if (!state.night) return null;
    state = { ...state, night: answerStatement(state.night, promptId, choiceId) };
    persist(); emit();
    return state.night;
  },
  // The night is over: the first-round night only ends (the runoff campaign goes on); the final night closes the campaign exactly as it did before the night existed.
  concludeElectionNight() {
    const night = state.night;
    if (!night) return null;
    if (night.hour < NIGHT_HOURS) throw new Error('Lo scrutinio non è ancora concluso: avanza fino alla dodicesima ora.');
    const campaign = state.campaign;
    state = { ...state, night: null };
    if (night.stage === 'finale' && campaign?.status === 'finished' && state.career.lastCampaignId !== campaign.id) {
      const said = (night.statements ?? []).map(item => item.text);
      state = closeCampaign(state, campaign);
      if (said.length && state.game) { state = { ...state, game: deepCopy(state.game) }; remember(state.game, { date: campaign.currentDate, kind: 'elezioni', text: `Notte elettorale: hai dichiarato «${said[said.length - 1]}»`, source: DATA_SOURCES.SIMULATION }); }
      state = settleWeeks(state);
      state = withWorldFollowed(state);
      state = { ...state, ui: { ...state.ui, activePage: 'elezioni', toast: 'Notte elettorale conclusa: risultati registrati' } };
    } else state = { ...state, ui: { ...state.ui, toast: night.stage === 'primo-turno' ? 'Primo turno concluso: inizia la campagna per il ballottaggio' : 'Notte elettorale conclusa' } };
    persist(); emit();
    return state;
  },
  clearCampaign() { state={...state,campaign:null,ui:{...state.ui,activePage:'elezioni',toast:'Pronta per una nuova elezione'}}; persist(); emit(); },
  // The choices in the campaign's selects (setup, theme, territory, rival, strategy) are saved with the game: the page
  // draws them again after a redraw, a reload or a saved game is opened. No redraw here: the page already shows them.
  // The mark of a win has been seen (or dismissed): it never comes back.
  dismissCelebration(id) {
    if (!state.game || !state.game.celebrations?.pending) return false;
    const game = deepCopy(state.game);
    if (!dismissCelebration(game, id)) return false;
    state = { ...state, game };
    if (state.career.status !== 'demo') persist();
    emit();
    return true;
  },
  // The official result has been seen (or dismissed): it never comes back.
  dismissOutcome(id) {
    if (!state.game || !state.game.celebrations?.outcome) return false;
    const game = deepCopy(state.game);
    if (!dismissOutcome(game, id)) return false;
    state = { ...state, game };
    if (state.career.status !== 'demo') persist();
    emit();
    return true;
  },
  setCampaignPicks(picks) {
    if (!picks || typeof picks.key !== 'string' || !picks.values || typeof picks.values !== 'object') return;
    state = { ...state, ui: { ...state.ui, campaignPicks: { key: picks.key, values: { ...picks.values } } } };
    if (state.career.status !== 'demo') persist();
  },
  // ---------- the ways to stand without the party's list (candidacy-routes.js) ----------
  // For one kind of vote: the ways open to the player, what each needs, the preparation built so far and what is still missing.
  candidacyRoutes(electionType) {
    requireCareer();
    const member = Boolean(state.game.party);
    const band = electionType === 'comunale' ? (bandOfComune(homePlace(state).municipalityCode)?.band ?? 'any') : 'any';
    const prep = state.game.candidacyPrep && state.game.candidacyPrep.electionType === electionType ? state.game.candidacyPrep : null;
    const partners = (state.world?.parties ?? []).filter(item => item.active && !item.isPlayer && isSurveyed(item)).map(item => ({ id: item.id, label: item.label, share: state.world?.polls?.at(-1)?.results?.find(row => row.partyId === item.id)?.share ?? 0, relation: Math.round(Number(item.playerRelation) || 0) })).sort((a, b) => b.share - a.share).slice(0, 12);
    return { member, electionType, band, routes: routesFor({ electionType, band, member }), prep, missing: prep ? missingOf(prep) : [], actions: PREP_ACTIONS, partners };
  },
  openCandidacyRoute(route, electionType, electionId = null) {
    requireCareer();
    if (state.game.party) throw new Error('Gli iscritti a un partito si candidano con la lista del partito; per un’altra strada devi prima lasciarlo (Partito › Panoramica).');
    const info = store.candidacyRoutes(electionType);
    const chosen = info.routes.find(item => item.id === route);
    if (!chosen) throw new Error('Modalità di candidatura non valida.');
    if (!chosen.available) throw new Error(chosen.reason ?? 'Questa modalità non è disponibile per questo voto.');
    const game = keepCandidacyBase(deepCopy(state.game));
    // the preparation is for ONE vote: the one asked for, or the next one of that kind in the calendar (when it is over the preparation is over too: tickCandidacy)
    const vote = upcomingElections(game).find(item => item.id === electionId) ?? upcomingElections(game).find(item => item.type === electionType && item.status !== 'missed') ?? null;
    const base = game.candidacyBase ?? {};
    game.candidacyPrep = { ...newPrep({ route, electionType, electionId: vote?.id ?? electionId, band: info.band, week: game.week.index }), volunteers: base.volunteers ?? 0, supporters: base.supporters ?? 0 };
    game.candidacyBase = null;
    remember(game, { date: state.clock.currentDate, kind: 'candidatura', text: `Prepari la candidatura: ${chosen.label}.`, weight: 0.4 });
    state = { ...state, game, ui: { ...state.ui, toast: `Modalità scelta: ${chosen.label}` } };
    persist(); emit();
    return game.candidacyPrep;
  },
  candidacyPrepAction(action, { partnerId = null } = {}) {
    requireCareer();
    const prep = state.game.candidacyPrep;
    if (!prep) throw new Error('Scegli prima come ti candidi.');
    const spec = PREP_ACTIONS[action];
    if (!spec) throw new Error('Azione non valida.');
    let game = spendTime(deepCopy(state.game), spec.cost.ap ?? 0);
    if ((spec.cost.funds ?? 0) > game.resources.funds) throw new Error(`Servono ${spec.cost.funds} € di fondi.`);
    if ((spec.cost.capital ?? 0) > game.resources.politicalCapital) throw new Error(`Servono ${spec.cost.capital} punti di capitale politico.`);
    const partner = partnerId ? (state.world?.parties ?? []).find(item => item.id === partnerId) : null;
    const player = playerOf(state);
    const roll = seededRandom(`${state.career.id ?? 'carriera'}|candidatura|${game.week.index}|${action}|${prep.log?.length ?? 0}`)();
    const out = applyPrepAction(prep, action, { notoriety: playerStat(state, 'notoriety'), relation: Number(partner?.playerRelation) || 0, partner: partner ? { id: partner.id, label: partner.label, share: state.world?.polls?.at(-1)?.results?.find(row => row.partyId === partner.id)?.share ?? 0 } : null, roll });
    game.resources = { ...game.resources, funds: game.resources.funds - (spec.cost.funds ?? 0), politicalCapital: game.resources.politicalCapital - (spec.cost.capital ?? 0) };
    game.candidacyPrep = out.prep;
    state = { ...state, game, ui: { ...state.ui, toast: out.line } };
    persist(); emit();
    return out;
  },
  clearCandidacyPrep() {
    requireCareer();
    if (!state.game.candidacyPrep) return null;
    const game = keepCandidacyBase(deepCopy(state.game));
    state = { ...state, game }; persist(); emit();
    return null;
  },
  startCampaign(config, partyCatalog = [], realPeople = {}) {
    if (state.campaign?.status === 'active') throw new Error('Concludi o riprendi la campagna già in corso.');
    if (state.game?.status === 'ended') throw new Error('La carriera è conclusa: inizia una nuova partita.');
    // Where the form of State has no competitive elections (absolute monarchy, dictatorship, military junta) nobody runs for a seat: the calendar may stay underneath for the day the form
    // changes again, but no campaign opens (core/game-modes.js FORM_INSTITUTIONS).
    { const form = formOf(state); if (electoralModeOf(form) !== 'libere') throw new Error(`Sotto la forma «${FORMS[form]?.label ?? form}» non si tengono elezioni libere: nessuna candidatura è possibile finché la forma di Stato non cambia.`); const block = candidacyRoleBlock(state); if (block) throw new Error(block); }
    // A race of the territorial round the leader chose himself for: the campaign is held where the vote is, wherever he comes from (the rooting moves the result,
    // it never blocks the candidacy). A vote of his own place opens with its own window.
    const race = config.raceId ? racesOf(state).find(item => item.id === config.raceId) ?? null : null;
    if (config.raceId && !race) throw new Error('Questa corsa non è più in calendario.');
    if (race && (race.status !== 'confirmed' || race.candidacy?.kind !== 'player')) throw new Error('Per guidare questa campagna devi essere tu il candidato: sceglilo prima in Candidatura.');
    if (race && state.clock.currentDate < race.windowOpensAt) throw new Error(`Le candidature per ${race.label} si aprono il ${formatDate(race.windowOpensAt)}.`);
    if (race && state.clock.currentDate > race.windowClosesAt) throw new Error(`Le candidature per ${race.label} sono chiuse.`);
    const raceSite = race ? racePlaceOf(race) : null;
    if (race) config = { ...config, electionType: race.level, role: race.candidacy.role ?? RACE_ROLES[race.level], objective: config.objective ?? 'seat' };
    // The vote of the calendar: the EXACT one the player chose (`electionId`, from «Candidati»), validated, never «the first open one of that type»; without an id (an old call, a test) the open vote of the type, as before.
    // (A territorial race has its own `raceId` and never reads `electionId`: calendar votes and races stay separate.)
    let chosen = null;
    if (!race && config.electionId) {
      chosen = (state.game?.elections ?? []).find(item => item.id === config.electionId) ?? null;
      if (!chosen || chosen.status === 'held') throw new Error('Questa elezione non è più in calendario: scegline un’altra dalla Centrale elettorale.');
      if (chosen.type !== config.electionType) throw new Error(`Questa elezione non corrisponde al tipo scelto (${chosen.label}): rifai la scelta dalla Centrale elettorale.`);
      if (state.clock.currentDate < chosen.windowOpensAt) throw new Error(`Le candidature per ${chosen.label} si aprono il ${formatDate(chosen.windowOpensAt)}.`);
      if (state.clock.currentDate > chosen.windowClosesAt || chosen.status !== 'open') throw new Error(`Le candidature per ${chosen.label} sono chiuse.`);
    }
    const election = race ? { id: race.id, electionId: race.electionId ?? null, type: race.level, label: race.label, electionDate: race.electionDate, windowOpensAt: race.windowOpensAt, windowClosesAt: race.windowClosesAt } : chosen ?? openElection(state.game, config.electionType, state.clock.currentDate);
    if (!election) {
      const next = upcomingElections(state.game).find(item => item.type === config.electionType);
      throw new Error(next ? `Le candidature per ${next.label} si aprono il ${formatDate(next.windowOpensAt)}.` : 'Nessuna elezione di questo tipo in calendario.');
    }
    // The offices held decide whether the candidacy is possible (a provincial seat needs a seat in a comune, a member of the
    // Government does not run for a territorial office) and what it would cost (the offices that lapse if the vote is won).
    const blocked = candidacyBlock({ held: heldOfficesOf(state), facts: candidacyFacts(state, { electionType: config.electionType, race }), electionType: config.electionType, role: config.role ?? DEFAULT_CANDIDACY_ROLE[config.electionType], electionDate: election.electionDate, windowOpensAt: election.windowOpensAt ?? null, municipalVote: nextVoteOf(state, 'comunale'), candidacies: personalCandidacies(state.game, racesOf(state)), candidacyId: election.id });
    if (blocked) throw new Error(blocked);
    // (who stands with the support of a party stands on its lists, without its card: the campaign is the one of that party, the person stays without a party)
    const prepDeal = !state.game?.party && !race && state.game?.candidacyPrep?.route === 'alleanza' && state.game.candidacyPrep.electionType === config.electionType && state.game.candidacyPrep.deal?.status === 'accettato' ? state.game.candidacyPrep.deal : null;
    // The candidate of a race outside his territory is the same person, with the territory of the race (the areas of the campaign are those of the vote).
    const person = playerOf(state);
    // (the party of the candidate is the party of the career in the race, the campaign and the person alike: a race kept by a game saved before carries the id the polls know it by, and is set right here)
    const racing = race ? raceParty(state) : null;
    if (race && racing.id && (race.candidacy.partyId !== racing.id || race.candidacy.forceId !== racing.forceId)) state = replaceRace(state, { ...race, candidacy: { ...race.candidacy, partyId: racing.id, forceId: racing.forceId } });
    const player = raceSite ? { ...person, region: raceSite.region, municipality: raceSite.municipality ?? person.municipality, province: raceSite.provinceName ?? person.province ?? null, territoryId: null, partyId: racing.id ?? person.partyId ?? null } : prepDeal ? { ...person, partyId: prepDeal.partnerId } : person;
    // Sitting deputies of the real XIX legislature as opponents: only while it is the legislature in office.
    const realCandidates = config.electionType === 'politiche' && ['deputato', 'uninominale'].includes(config.role ?? 'deputato') && (state.national?.legislature?.reference ?? 'real') === 'real' ? pertinentDeputies(realPeople, player?.region, `${state.career.id}|${state.clock.currentDate}`) : [];
    // Rivals come more often from the forces that weigh more in the latest poll.
    const partyWeights = Object.fromEntries((state.world?.polls?.at(-1)?.results ?? []).map(row => [row.partyId, row.share]));
    const rooted = race ? rootingOf({ race, from: { region: homePlace(state).region, municipality: homePlace(state).municipality, municipalityCode: homePlace(state).municipalityCode, provinceCode: homePlace(state).provinceCode }, committee: raceCommittees(state, race)?.strength ?? 0, standing: Math.round(standingFactors({ game: state.game, stats: statsOf(state), parliament: state.parliament }).territorialRep) }) : null;
    // Someone with no party stands by one of the ways of candidacy-routes.js: the preparation must be complete (committee, volunteers, signatures, funds or the deal) and it shapes the start of the campaign
    // (the screens ask for it with strictRoute; a call without it keeps the older behaviour for the flows and the tests that start a campaign of an independent without preparing one, unless a preparation exists)
    const hasPrep = state.game?.candidacyPrep?.electionType === config.electionType;
    const strictRoute = !state.game?.party && !race && !config.sandbox && (config.strictRoute === true || hasPrep);
    const prepRoute = strictRoute ? state.game?.candidacyPrep : null;
    if (strictRoute) {
      if (!prepRoute || prepRoute.electionType !== config.electionType) throw new Error('Senza un partito scegli prima come ti candidi: indipendente, lista civica, movimento o con il sostegno di un’alleanza (Elezioni › Candidatura).');
      const missing = missingOf(prepRoute);
      if (missing.length || !prepRoute.filed) throw new Error(missing.length ? `La candidatura non è pronta: ${missing[0]}` : 'Presenta le liste per completare la candidatura.');
    }
    const campaign = createCampaign({ career:state.career, player, statistics:state.dataset.statistics, offices:state.dataset.offices, territories:state.dataset.territories, partyCatalog:[...state.dataset.parties,...partyCatalog], currentDate:state.clock.currentDate, config:{ ...config, realCandidates, partyWeights, ...campaignContextOf(state, race ? { ...config, racePlace: raceSite, electionRef: election } : { ...config, electionRef: election }), ...(race ? { rooting: rooted.points, objective: config.objective ?? 'seat' } : {}), ...(config.electionType === 'comunale' ? (info => ({ municipalityBand: info.band, municipalityBandInfo: info }))(bandOfComune((raceSite ?? homePlace(state)).municipalityCode)) : {}) } });
    // The leader chose himself: no internal contest for the candidacy; the campaign carries the name of the race.
    // The campaign carries the name of the vote it is for (“Regionali · Lombardia”, as in the calendar), not only the kind of vote, and the id of that vote: election, candidacy, campaign, result and office are one chain.
    if (prepRoute) {
      const here = String(player?.region ?? '').toLowerCase(), town = String(player?.municipality ?? '').toLowerCase();
      const me = campaign.candidates.find(item => item.isPlayer);
      const national = NATIONAL_TYPES.includes(config.electionType), stats = statsOf(state);
      if (prepRoute.route === 'alleanza') {
        // the agreement is the approval: no contest inside the party, a place on the list below its own people
        campaign.nomination = { ...campaign.nomination, status: 'approved', internalSupport: 10 }; campaign.internalCandidates = [];
        if (campaign.candidacy.role !== 'uninominale') campaign.candidacy.listPosition = campaign.nomination.listPosition = 2;
      } else if (national && prepRoute.route === 'indipendente') {
        // alone in the single-member district of his own home: one territory, the candidates of the coalitions (one each), first past the post
        const homeArea = campaign.territories.find(area => area.id === campaign.candidacy.territoryId) ?? campaign.territories[0];
        const seat = homeDistricts(electoralGeography, { municipalityCode: homePlace(state).municipalityCode, region: homePlace(state).region, seed: state.career.id ?? seedOf(state) })?.camera ?? null;
        campaign.solo = { districtId: seat?.id ?? null, name: seat?.name ?? homeArea.name ?? null };
        campaign.territories = [{ ...homeArea, name: seat?.name ? `Collegio di ${seat.name}` : homeArea.name, weight: 1 }];
        const area = campaign.territories[0], list = state.national?.campaign?.coalitions?.length ? state.national.campaign.coalitions : state.world ? buildCoalitions(state.world, {}) : [];
        for (const coalition of list) {
          const own = campaign.candidates.filter(item => !item.isPlayer && coalition.partyIds.includes(item.partyId)).sort((a, b) => (area.supportByCandidate[b.id] ?? 0) - (area.supportByCandidate[a.id] ?? 0));
          for (const other of own.slice(1)) { area.supportByCandidate[own[0].id] += Number(area.supportByCandidate[other.id] ?? 0); delete area.supportByCandidate[other.id]; }
          campaign.candidates = campaign.candidates.filter(item => !own.slice(1).includes(item));
          if (own.length > 1) { own[0].partyLabel = coalition.label; own[0].partyAbbreviation = null; }
        }
      } else if (national) campaign.candidacy.listPosition = campaign.nomination.listPosition = 1;   // the head of his own list
      for (const area of campaign.territories ?? []) {
        const label = `${area.region ?? ''} ${area.name ?? ''} ${area.label ?? ''}`.toLowerCase();
        const home = Boolean((here && label.includes(here)) || (town && label.includes(town)));
        if (me && national && prepRoute.route !== 'alleanza' && area.supportByCandidate) {
          const start = openingShare(prepRoute, { solo: Boolean(campaign.solo), notoriety: stats.notoriety ?? 20, popularity: stats.popularity ?? 42, home });
          const rest = Object.entries(area.supportByCandidate).reduce((total, [id, value]) => id === me.id ? total : total + Number(value), 0) || 1;
          for (const id of Object.keys(area.supportByCandidate)) if (id !== me.id) area.supportByCandidate[id] = Number(area.supportByCandidate[id]) * (100 - start) / rest;
          area.supportByCandidate[me.id] = start;
        } else if (me && area.supportByCandidate?.[me.id] != null) area.supportByCandidate[me.id] = Math.max(0.01, Number(area.supportByCandidate[me.id]) * routeFactor(prepRoute, { home }));
        const sum = Object.values(area.supportByCandidate ?? {}).reduce((total, value) => total + Number(value), 0) || 1;
        for (const id of Object.keys(area.supportByCandidate ?? {})) area.supportByCandidate[id] = Math.round(Number(area.supportByCandidate[id]) * 10000 / sum) / 100;
      }
      campaign.candidacyRoute = { route: prepRoute.route, deal: prepRoute.deal ?? null, volunteers: prepRoute.volunteers, signatures: prepRoute.signatures, raised: prepRoute.raised };
    }
    if (!race) { campaign.electionId = election.id ?? null; if (['comunale', 'provinciale', 'regionale'].includes(election.type) && /·/.test(election.label ?? '')) campaign.electionLabel = election.label; }
    if (race) { campaign.raceId = race.id; campaign.electionId = race.electionId ?? race.id; campaign.racePlace = raceSite; campaign.rooting = rooted; campaign.electionLabel = race.label; campaign.nomination = { ...campaign.nomination, status: 'approved', internalSupport: 10 }; campaign.internalCandidates = []; }
    // The career built so far shapes the starting position: preparation, funds, party standing and relationships.
    const game = prepRoute ? { ...keepCandidacyBase({ ...state.game }, 1), flags: { ...state.game.flags, stoodAlone: true } } : state.game;
    const party = game.party;
    const leadership = relationValue(game, 'leadership') ?? 50;
    const partyBonus = party?.affiliation === 'member' ? Math.max(-3, Math.min(4, (party.support - 50) / 12 + (leadership - 50) / 18 + party.rank * 0.6)) : 0;
    // How the candidacy stands in the party also depends on the reputations of the player: the territory for a local office, the party
    // and the institutions for the lists of Parliament (promotions are never a matter of time alone).
    const candidacyKind = ['comunale', 'provinciale', 'regionale'].includes(config.electionType) ? 'locale' : 'partito';
    const candidacy = advancementOdds(candidacyKind, { factors: progressionFactors({ game, stats: statsOf(state), parliament: state.parliament }), threshold: 52, game, capital: game.resources.politicalCapital });
    const standingBonus = party?.affiliation === 'member' ? Math.max(-2, Math.min(2.2, (candidacy.score - 52) * 0.06)) : 0;
    const transfer = Math.round(game.resources.funds * 0.6);
    // The political capital of the career is split too: 60% goes to the campaign (never copied: it leaves the career's own stock), the rest stays; the funds are a different resource and are not touched by this.
    const capitalBefore = Math.max(0, Math.round(game.resources.politicalCapital ?? 0)), capitalMoved = Math.round(capitalBefore * 0.6), capitalLeft = capitalBefore - capitalMoved;
    // The election fund (plus donors' share) and the party treasury back the candidate too.
    const fundTotal = Math.round((game.finance?.electionFund ?? 0) * 1.15);
    const org = party?.org;
    const partyFunds = org && org.treasury.balance > 0 ? Math.round(party.affiliation === 'founder' ? Math.min(org.treasury.balance * 0.3, 20000) : Math.min(org.treasury.balance * (0.02 + party.rank * 0.01), 4000 + party.rank * 1500) * Math.max(0.3, Math.min(1.3, party.support / 60))) : 0;
    const candidate = campaign.candidates.find(item => item.isPlayer);
    // The party's committees in the territory of the vote: volunteers, organisation, the candidacy and local support.
    const home = raceSite ? { region: raceSite.region, provinceCode: raceSite.provinceCode, municipality: raceSite.municipality } : homePlace(state);
    const committees = org?.committees?.length ? committeeSupport(org, { electionType: config.electionType, region: home.region, provinceCode: home.provinceCode, municipality: home.municipality, week: game.week.index, party }) : null;
    candidate.resources.money += transfer + game.prep * 30 + fundTotal + partyFunds + (committees?.funds ?? 0);
    candidate.resources.politicalCapital = (candidate.resources.politicalCapital ?? 0) + capitalMoved;
    if (committees) { candidate.resources.volunteers += committees.volunteers; candidate.resources.organization = Math.max(0, Math.min(100, candidate.resources.organization + committees.organization)); }
    candidate.resources.volunteers += Math.max(0, Math.round(game.prep / 6 + ((relationValue(game, 'civic') ?? 45) - 45) / 8)) + (hasAsset(game.finance, 'piattaforma') ? 3 : 0);
    candidate.resources.organization = Math.min(100, candidate.resources.organization + Math.round(game.prep / 5));
    // Who prepared the candidacy without a party brings into the campaign what was built: the money raised, the volunteers recruited, the committee.
    if (prepRoute) { candidate.resources.money += Math.round(prepRoute.raised ?? 0); candidate.resources.volunteers += Math.round((prepRoute.volunteers ?? 0) / 3); if (prepRoute.committee) candidate.resources.organization = Math.min(100, candidate.resources.organization + 4); }
    // The programmes funded over the months (the player's and the party's: logistics, research, scouting, apps) pay off here.
    const programmes = { volunteers: Math.round((game.finance?.perks?.volunteers ?? 0) + (org?.perks?.campaignVolunteers ?? 0)), organization: Math.round((game.finance?.perks?.organization ?? 0) + (org?.perks?.campaignOrganization ?? 0)), selection: round2((game.finance?.perks?.selection ?? 0) + (org?.perks?.selection ?? 0)) };
    candidate.resources.volunteers += programmes.volunteers;
    candidate.resources.organization = Math.min(100, candidate.resources.organization + programmes.organization);
    campaign.resources = { ...candidate.resources, visibility: Math.max(0, campaign.resources.visibility + Math.round(((relationValue(game, 'media') ?? 45) - 45) / 5)), source: 'simulation' };
    // The volunteers are teams: how well they work depends on the committees of the territory, the programmes funded in the months before and the civic network;
    // the field team is as strong as the local network behind it.
    applyCrewProfile(campaign, { quality: clampTo(46 + (committees?.strength ?? 40) * 0.12 + programmes.volunteers * 1.2 + ((relationValue(game, 'civic') ?? 45) - 45) * 0.12 + (hasAsset(game.finance, 'piattaforma') ? 2 : 0), 25, 80), fieldEdge: committees ? (committees.strength - 45) * 0.15 + ((committees.control?.index ?? 50) - 50) * 0.05 : -2 });
    // The place on the list is a political matter: the rapport with the leadership, the local leaders who follow the player and the current in power weigh on it.
    const ruling = Boolean(party?.alignedCurrentId && party.alignedCurrentId === party.leaderCurrentId);
    campaign.listContext = { bias: party?.affiliation === 'member' ? round2(clampTo((leadership - 50) / 25 + (((committees?.control?.index) ?? 50) - 50) / 40 + (ruling ? 0.4 : -0.1), -1.5, 1.5)) : 0, territorial: campaign.listContext?.territorial ?? Math.round(standingFactors({ game, stats: statsOf(state), parliament: state.parliament }).territorialRep), aligned: ruling, leadership: Math.round(leadership), control: committees?.control?.index ?? null, source: 'simulation' };
    if (campaign.nomination.status === 'pending') { campaign.nomination.internalSupport = round2(Math.max(0, campaign.nomination.internalSupport + partyBonus + standingBonus)); campaign.nomination.standing = { kind: candidacyKind, score: candidacy.score, chance: candidacy.chance, bonus: round2(standingBonus) }; }
    if (campaign.candidacy.role === 'uninominale') campaign.candidacy.listPosition = campaign.nomination.listPosition = null;
    else if (party?.affiliation === 'member') campaign.candidacy.listPosition = campaign.nomination.listPosition = Math.max(1, Math.min(6, 6 - party.rank - (party.support >= 70 ? 1 : 0)));
    // The founder draws up the lists of the own party and heads them.
    else if (party?.affiliation === 'founder') campaign.candidacy.listPosition = campaign.nomination.listPosition = 1;
    // a list the party has composed (people-engine.js) decides the place of the player, whoever he is
    { const composed = party?.lists?.[config.electionType]; if (composed?.playerPosition && campaign.candidacy.role !== 'uninominale') campaign.candidacy.listPosition = campaign.nomination.listPosition = Math.max(1, Math.min(8, composed.playerPosition)); }
    // Polls and allies decide how much of the party's pull the candidate starts with.
    const poll = campaignPollBonus(state.world, config.electionType, statsOf(state), game.relations, { region: raceSite?.region ?? null });
    // The weight of the party in the polls is already in the start of the campaign (the anchor of a general or European vote, the pull of the party on its candidate in a local one): only what its allies
    // add stays here, so the same weight is not counted twice (it used to add up to 4 points on top of it, to the player alone).
    if (Number.isFinite(poll.alliesTerm)) poll.bonus = round2(clampTo(poll.alliesTerm, 0, 2));
    // the parts of the bonus the campaign starts with, kept in the preparation: what each one gave (and which ones were not counted, to be read, not summed twice)
    const pollParts = { allies: poll.bonus, party: 0, mood: 0, memory: 0, committees: 0, start: 0 };
    // Citizens vote on how they feel: incumbents pay for discontent, challengers gain from it.
    const mood = state.society ? societyMood(state.society) : 50;
    const incumbent = Boolean(governingRole(state)) || Boolean(campaign.incumbency?.active && campaign.incumbency.governing);
    const moodBonus = round2(clampTo(incumbent ? (mood - 50) * 0.05 : (50 - mood) * 0.025, -1.5, 1.5));
    poll.bonus = round2(poll.bonus + moodBonus); pollParts.mood = moodBonus;
    // Voters remember: promises, taxes, crises and laws of past years weigh on the start of the campaign.
    const memory = memoryBalance(game, { region: ['comunale', 'provinciale', 'regionale'].includes(config.electionType) ? player?.region : null });
    const memoryBonus = round2(clampTo(memory.net * 0.35, -2.5, 1.5));
    poll.bonus = round2(poll.bonus + memoryBonus); pollParts.memory = memoryBonus;
    // The conditions the career started with (an outsider's appeal, a consolidated name, debts to creditors that finance…).
    const startMod = startMods(game);
    // What reached goals unlocked (visibility in campaign, a stronger candidacy) works here too.
    const unlocked = objectiveMods(game);
    if (unlocked.visibility) campaign.resources = { ...campaign.resources, visibility: Math.max(0, campaign.resources.visibility + unlocked.visibility) };
    if (unlocked.nomination && campaign.nomination.status === 'pending') campaign.nomination.internalSupport = round2(Math.max(0, Math.min(10, campaign.nomination.internalSupport + unlocked.nomination)));
    if (startMod.active) {
      candidate.resources.money = Math.round(candidate.resources.money * (1 + startMod.money));
      candidate.resources.volunteers = Math.max(0, candidate.resources.volunteers + startMod.volunteers);
      campaign.resources = { ...campaign.resources, money: candidate.resources.money, volunteers: candidate.resources.volunteers, visibility: Math.max(0, campaign.resources.visibility + startMod.visibility) };
      poll.bonus = round2(poll.bonus + startMod.appeal); pollParts.start = startMod.appeal;
      if (campaign.nomination.status === 'pending') campaign.nomination.internalSupport = round2(Math.max(0, Math.min(10, campaign.nomination.internalSupport + startMod.nomination)));
    }
    const selection = game.party?.org?.selections?.[election.id] ?? null;
    if (selection && campaign.nomination.status === 'pending') campaign.nomination.internalSupport = round2(Math.max(0, campaign.nomination.internalSupport + selection.bonus));
    if (campaign.nomination.status === 'pending' && programmes.selection) campaign.nomination.internalSupport = round2(Math.max(0, campaign.nomination.internalSupport + programmes.selection));
    if (committees) {
      if (campaign.nomination.status === 'pending') campaign.nomination.internalSupport = round2(Math.max(0, campaign.nomination.internalSupport + committees.nomination));
      // a race elsewhere already counts the committees of the territory in the rooting of the candidate (rootingOf): not twice
      // (in a general or European vote the committees of ONE territory do not lift the national percentage: their support goes to the areas of their own region, below)
      if (!race && !NATIONAL_TYPES.includes(config.electionType)) { poll.bonus = round2(poll.bonus + committees.localSupport); pollParts.committees = committees.localSupport; }
      else if (!race) pollParts.committees = 0;
    }
    // Candidacies: the difficulty and what the party remembers of the player (loyalty, ruptures, defeats) weigh on the list.
    if (campaign.nomination.status === 'pending') {
      const partyMemory = memoryWeight(game, item => ['lealta', 'vittoria-elettorale', 'ritorno'].includes(item.kind)) - memoryWeight(game, item => ['cambio-partito', 'alleanza-rotta', 'epurazione', 'caduta-reputazione', 'sconfitta-elettorale'].includes(item.kind));
      campaign.nomination.internalSupport = round2(Math.max(0, campaign.nomination.internalSupport * (1 + difficultyOf(game.difficulty).candidacy) + clampTo(partyMemory * 0.6, -2.5, 1.5)));
      campaign.nomination.memoryNote = partyMemory < -0.5 ? 'Il partito ricorda rotture e sconfitte: la candidatura è più contesa.' : partyMemory > 0.5 ? 'Lealtà e vittorie passate ti aiutano a ottenere la candidatura.' : null;
    }
    const local = ['comunale', 'provinciale', 'regionale'].includes(config.electionType) ? state.society?.regions?.[player?.region] : null;
    campaign.context = { participation: local?.participation ?? state.society?.participation ?? null, mood, incumbent, source: 'simulation' };
    // A general or European campaign opens on the weight of the party in the polls (electionRoster: half the average of the recent readings, half the model). What else the career brings is kept SMALL and
    // SEPARATE, never a uniform lift of the national percentage before the campaign has been played:
    //   - the mood of the country, the memory of the voters and the conditions of the start (the «personal» parts) move the list by at most 6% of its own size (never less than a quarter of a point);
    //   - the allies do not give their points to the list of the player (the lists keep their own votes, even when allied): they give organisation and volunteers (mobilisation) and weigh on the single-member
    //     districts and on the talks, which are other counts;
    //   - the committees of one territory lift the areas of their own region (and the mobilisation), not the nation.
    // Every part is kept apart in the preparation (pollParts: what was counted; deferred: what was left out), so that the opening can be read and explained.
    let regionalLift = null;
    const nationalVote = NATIONAL_TYPES.includes(config.electionType);
    const ownBase = state.world?.playerPartyId ? (poll.share ?? 0) : 0;
    if (nationalVote) {
      const personal = round2(pollParts.mood + pollParts.memory + pollParts.start);
      const cap = Math.max(0.25, 0.06 * (campaign.roster?.participants?.find(item => item.id === state.world?.playerPartyId)?.share ?? ownBase));
      const applied = round2(clampTo(personal, -cap, cap));
      const factor = personal ? applied / personal : 0;
      pollParts.deferred = { personal: round2(personal - applied), allies: round2(poll.alliesTerm ?? 0), committees: round2(committees?.localSupport ?? 0) };
      for (const key of ['mood', 'memory', 'start']) pollParts[key] = round2(pollParts[key] * factor);
      pollParts.allies = 0;
      poll.bonus = applied;
      if ((poll.alliesTerm ?? 0) > 0) {
        const lift = Math.min(4, Math.round(poll.alliesTerm * 2));
        candidate.resources.organization = Math.min(100, candidate.resources.organization + lift); candidate.resources.volunteers += lift;
        campaign.resources = { ...campaign.resources, organization: candidate.resources.organization, volunteers: candidate.resources.volunteers, source: 'simulation' };
        pollParts.alliesMobilisation = lift;
      }
      if (!race && committees?.localSupport) regionalLift = { region: home.region, value: round2(clampTo(committees.localSupport, -1.5, 3)) };
    }
    campaign.opening = nationalVote ? { kind: 'liste', share: campaign.roster?.participants?.find(item => item.id === state.world?.playerPartyId) ?? null, personal: pollParts.mood + pollParts.memory + pollParts.start, applied: poll.bonus, regional: regionalLift } : null;
    if (poll.bonus || regionalLift) for (const area of campaign.territories) {
      const shares = area.supportByCandidate;
      const lift = poll.bonus + (regionalLift && area.region === regionalLift.region ? regionalLift.value : 0);
      if (!lift) continue;
      // the floor of 0,5 points is for a share that is lower than that already: a force at 0,3% is not raised to 0,5%
      shares[campaign.playerCandidateId] = Math.max(Math.min(0.5, shares[campaign.playerCandidateId]), shares[campaign.playerCandidateId] + lift);
      const total = Object.values(shares).reduce((sum, value) => sum + value, 0);
      for (const id of Object.keys(shares)) shares[id] = round2(shares[id] * 100 / total);
    }
    // What the player may expect: the projection after polls and preparation, and the trend of the party's polls.
    setExpectation(campaign, { pollShare: poll.share ?? null });
    if (startMod.expectation) campaign.expectation.pressure = round2((campaign.expectation.pressure ?? 0) + startMod.expectation);
    const partyRow = state.world?.polls?.at(-1)?.results?.find(item => item.partyId === state.world?.playerPartyId);
    campaign.partyTrend = partyRow?.delta ?? 0;
    // (a general or European campaign opens on the forces of the world as they are today: from here it follows their weeks)
    if (NATIONAL_TYPES.includes(config.electionType) && isSecretary(game.party)) campaign.leaderPull = 1.4;
    if (NATIONAL_TYPES.includes(config.electionType) && state.world?.parties?.length) campaign.worldShares = Object.fromEntries(voteForces(state.world).forces.map(force => [force.id, force.share]));
    campaign.totalDays = Math.max(21, elapsedDays(state.clock.currentDate, election.electionDate));
    campaign.electionDate = election.electionDate;
    campaign.scheduledElectionId = election.id;
    campaign.preparation = { prep: game.prep, transfer, capital: { before: capitalBefore, moved: capitalMoved, left: capitalLeft }, fund: fundTotal, partyFunds, partyBonus: round2(partyBonus), pollBonus: poll.bonus, pollParts, pollShare: poll.share, allies: poll.allies, moodBonus, memory: { bonus: memoryBonus, highlights: memory.highlights.map(item => ({ text: item.text, tone: item.tone, week: item.week })) }, selection: selection ? { method: selection.method, bonus: selection.bonus } : null, committees, source: 'simulation' };
    if (programmes.volunteers || programmes.organization || programmes.selection) campaign.history.unshift({ id: `programmi-${campaign.id}`, day: 0, date: state.clock.currentDate, type: 'preparazione', text: `Programmi finanziati nei mesi scorsi: ${programmes.volunteers ? `+${programmes.volunteers} volontari` : ''}${programmes.organization ? ` · +${programmes.organization} organizzazione` : ''}${programmes.selection ? ` · peso nelle candidature +${programmes.selection}` : ''}`.replace(': ·', ':').replace(/\s+/g, ' '), source: 'simulation' });
    if (committees?.committees.length) campaign.history.unshift({ id: `comitati-${campaign.id}`, day: 0, date: state.clock.currentDate, type: 'preparazione', text: `Comitati del territorio: forza ${committees.strength}/100 · ${committees.volunteers} volontari${committees.gotv ? ` (mobilitazione +${committees.gotv})` : ''}${committees.funds ? ` · ${committees.funds.toLocaleString('it-IT')} € raccolti` : ''} · candidatura ${committees.nomination >= 0 ? '+' : ''}${committees.nomination} · consenso locale ${committees.localSupport >= 0 ? '+' : ''}${committees.localSupport}${committees.control ? ` · responsabili locali: controllo ${committees.control.index}/100 (${committees.control.byStance.tuo + committees.control.byStance['con-te']} con te, ${committees.control.byStance.distante + committees.control.byStance.contro} distanti o contro)` : ''}`, source: 'simulation' });
    if (startMod.notes.length) campaign.history.unshift({ id: `partenza-${campaign.id}`, day: 0, date: state.clock.currentDate, type: 'preparazione', text: `Condizioni di partenza: ${startMod.notes.join(' · ')}`, source: 'simulation' });
    campaign.history.unshift({ id: `preparazione-${campaign.id}`, day: 0, date: state.clock.currentDate, type: 'preparazione', text: `Preparazione ${game.prep}/100 · ${transfer} € dalla carriera · capitale politico ${capitalMoved} su ${capitalBefore} (60%) alla campagna, ${capitalLeft} restano${fundTotal ? ` · ${fundTotal} € dal fondo elettorale` : ''}${partyFunds ? ` · ${partyFunds} € dal partito` : ''} · sostegno interno ${partyBonus >= 0 ? '+' : ''}${round2(partyBonus)} · sondaggi ${poll.bonus >= 0 ? '+' : ''}${poll.bonus}`, source: 'simulation' });
    const nextGame = deepCopy({ ...(race ? game : markElectionRunning(game, election.id, campaign.id)), prep: 0 });
    // The candidacy goes on the books: one main competition a year, never two campaigns that touch.
    nextGame.candidacies = [...(nextGame.candidacies ?? []).filter(item => item.id !== election.id), candidacyRecord({ id: election.id, type: config.electionType, label: election.label, windowOpensAt: election.windowOpensAt, electionDate: election.electionDate, early: election.early, kind: race ? 'gara' : 'elezione' })];
    book(nextGame, -transfer, 'campagne', `Fondi trasferiti alla campagna: ${election.label}`, state.clock.currentDate);
    nextGame.resources.politicalCapital = capitalLeft;
    releaseElectionFund(nextGame, state.clock.currentDate);
    if (partyFunds) treasuryBook(nextGame.party.org, -partyFunds, 'campagne', `Sostegno alla candidatura: ${election.label}`);
    // The choices the player made in the setup (the theme) are the first ones of the campaign's selects.
    const campaignPicks = { key: campaign.id, values: config.picks && typeof config.picks === 'object' ? { ...config.picks } : {} };
    state = { ...state, campaign, game: nextGame, ui:{...state.ui,activePage:'elezioni',toast:'Campagna iniziata',campaignPicks} };
    if (race) state = replaceRace(state, { ...race, status: 'running', campaignId: campaign.id, history: [{ date: state.clock.currentDate, text: 'Comincia la campagna: la guidi tu.', source: DATA_SOURCES.SIMULATION }, ...race.history] });
    persist(); emit();
    return campaign;
  },
  performCampaignActivity(activityId, options = {}) {
    const campaign = late.plan().performTracked(state.campaign, activityId, options);
    state = { ...state, campaign, clock:{...state.clock,currentDate:campaign.currentDate}, ui:{...state.ui,toast:campaign.history[0]?.text ?? 'Attività completata'} };
    if (campaign.status === 'excluded') state = closeExcludedCampaign(state, campaign);
    const nightOpened = openNightFor(campaign.status === 'finished');
    if(!nightOpened&&campaign.status==='finished'&&state.career.lastCampaignId!==campaign.id) state=closeCampaign(state,campaign);
    const toast = nightOpened ? 'Notte elettorale: lo scrutinio sta per iniziare' : state.ui.toast;
    if (!(nightOpened && state.night?.stage === 'finale')) { state = settleWeeks(state); state = withWorldFollowed(state); }
    state = { ...state, ui: { ...state.ui, toast } };
    persist(); emit(); return campaign;
  },
  // The social networks (social-engine.js): posts, clips, comments, groups, the public profile.
  socialView() { return state.game ? late.social().socialView(state) : null; },
  socialForecast(request) { return late.social().forecast(state, request); },
  // a text prepared for the player: read only, nothing is published (the page puts it in the box, the player edits it and confirms)
  socialDraftView(request) { return state.game ? late.social().draftOf(state, request) : null; },
  publishSocial(request) { requireCareer(); return socialStep(engine => engine.publish(state, request)); },
  replySocial(commentId, style) { requireCareer(); return socialStep(engine => engine.reply(state, commentId, style)); },
  manageSocial(action, id) { requireCareer(); return socialStep(engine => engine.manage(state, action, id)); },
  reactSocial(postId, how) { requireCareer(); return socialStep(engine => engine.react(state, postId, how)); },
  socialGroup(action, id, values = {}) { requireCareer(); return socialStep(engine => engine.group(state, action, id, values)); },
  setSocialProfile(values) { requireCareer(); return socialStep(engine => engine.setProfile(state, values)); },
  // The negotiations (talks-engine.js): a party, a group or a politician, move by move, until an agreement or a break.
  talksView() { return state.game ? late.talks().talksView(state) : null; },
  talkProblem(request) { return late.talks().talkProblem(state, { ...request, isLeader: Boolean(state.game?.party && isPartyLeader(state.game.party)) }); },
  openTalk(request) { requireCareer(); return talkStep(engine => engine.openTalk(state, { ...request, isLeader: Boolean(state.game.party && isPartyLeader(state.game.party)) })); },
  moveTalk(talkId, move, options = {}) { requireCareer(); return talkStep(engine => engine.moveTalk(state, talkId, move, { concession: options.concession ?? null, area: options.area ?? null, influence: playerStat(state, 'influence') })); },
  signTalk(talkId) { requireCareer(); return talkStep(engine => engine.signTalk(state, talkId)); },
  leaveTalk(talkId) { requireCareer(); return talkStep(engine => engine.breakTalk(state, talkId, 'tu')); },
  breakTalkPact(pactId) { requireCareer(); return talkStep(engine => engine.breakPact(state, pactId)); },
  // The operations room of the campaign (campaign-plan.js): the calendar of the activities to come, the goals of the crew.
  planCampaignActivity(activityId, day, options = {}) { return campaignRoomStep(campaign => late.plan().addToPlan(campaign, { ...options, activityId, day }), 'Attività messa in calendario'); },
  unplanCampaignActivity(planId) { return campaignRoomStep(campaign => late.plan().removeFromPlan(campaign, planId), 'Attività tolta dal calendario'); },
  setCampaignGoal(goalId) { return campaignRoomStep(campaign => late.plan().setGoal(campaign, goalId), 'Obiettivo fissato: la squadra lo seguirà'); },
  decideCampaignEvent(eventId, choiceId) {
    state = { ...state, campaign:decideCampaignEvent(state.campaign,eventId,choiceId) };
    persist(); emit();
  },
  setCampaignStrategy(strategyId, options = {}) {
    if (state.campaign?.status !== 'active') throw new Error('Nessuna campagna in corso.');
    state = { ...state, campaign: setCampaignStrategy(state.campaign, strategyId, options), ui: { ...state.ui, toast: 'Strategia della campagna aggiornata' } };
    persist(); emit();
    return state.campaign;
  },
  negotiateCampaignAlliance(targetId = null) {
    state = { ...state, campaign:negotiateCampaignAlliance(state.campaign,targetId), ui:{...state.ui,toast:'Trattativa aggiornata'} };
    persist(); emit();
  },
  breakCampaignAlliance(allianceId) {
    state = { ...state, campaign:breakCampaignAlliance(state.campaign,allianceId), ui:{...state.ui,toast:'Accordo interrotto'} };
    persist(); emit();
  },

  // ---------- weekly career ----------
  performWeeklyActivity(activityId, targetId = null) {
    const result = performActivity({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), activityId, targetId);
    state = applyGameResult(state, result.ctx, `${result.report.title}: ${result.report.tone === 'bad' ? 'qualcosa è andato storto' : 'fatto'}`, result.specials ?? []);
    settleActivity(result, targetId);
    persist(); emit();
    return result;
  },
  // ---------- the secretary ----------
  setPartyProgram(areas = []) { return commitGame(setPartyProgram(this.gameInput(), gameEnv(state), areas, Object.fromEntries(Object.values(AREA_BY_ID).map(item => [item.id, item.label]))), 'Programma del partito aggiornato'); },
  setCommunication(style) { return commitGame(setCommunication(this.gameInput(), gameEnv(state), style), 'Stile di comunicazione aggiornato'); },
  setPartyLine(line) { return commitGame(setPartyLine(this.gameInput(), gameEnv(state), line), 'Nuova linea del partito'); },
  assignOrgans(currentId) { return commitGame(assignOrgans(this.gameInput(), gameEnv(state), currentId), 'Organi del partito riassegnati'); },
  primariesCampaign(electionId, kind, targetId = null) { return commitGame(primariesCampaign(this.gameInput(), gameEnv(state), electionId, kind, targetId), 'Campagna interna delle primarie'); },
  setCandidacyRule(rule) { return commitGame(setCandidacyRule(this.gameInput(), gameEnv(state), rule), 'Regola per le candidature aggiornata'); },
  callEarlyCongress() { return commitGame(callEarlyCongress(this.gameInput(), gameEnv(state)), 'Congresso anticipato convocato'); },
  partyTreasuryOperation(id) { return commitGame(partyTreasuryOp(this.gameInput(), gameEnv(state), id), 'Operazione della tesoreria avviata'); },
  partyInvestment(id) { return commitGame(partyInvestment(this.gameInput(), gameEnv(state), id), 'Investimento del partito avviato'); },
  // Territorial committees on the ISTAT units of the player's region (built once, when the units are loaded).
  initializeCommittees(units = []) {
    const org = state.game?.party?.org;
    if (!org || org.committees?.length || !units.length) return false;
    const home = homePlace(state);
    if (!home.region) return false;
    const game = deepCopy(state.game);
    let seed = hashText(`${state.career.id}|comitati`);
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    game.party.org.committees = createCommittees(game.party.org, { region: home.region, units, home, currents: game.party.currents ?? [], rank: game.party.rank ?? 0, founder: game.party.affiliation === 'founder', week: game.week.index, rand });
    state = { ...state, game };
    persist(); emit();
    return true;
  },
  homePlace() { return homePlace(state); },
  // The races of the territorial votes the party contests (see the block of the races): the data the interface loads, the slate, the candidates the leader can field in a race and his choice.
  setTerritorialData({ units = null, municipalities = null, parties = null } = {}) {
    const next = { units: units?.length ? units : raceData.units, municipalities: municipalities?.length ? municipalities : raceData.municipalities, parties: parties?.length ? parties : raceData.parties };
    const changed = next.units !== raceData.units || next.municipalities !== raceData.municipalities || next.parties !== raceData.parties;
    raceData = next;
    const refreshed = state.game ? refreshRaces(state) : state;
    if (refreshed !== state) { state = refreshed; persist(); emit(); return true; }
    return changed;
  },
  races() { return racesOf(state); },
  // The real comuni (ISTAT) of a region, for the places of a programme proposal: names only, sorted; empty when the territorial data are not loaded yet (the field then stays free text).
  municipalitiesView(region) {
    const unitRegion = new Map((raceData.units ?? []).map(unit => [String(unit.code), unit.gameRegion ?? unit.region]));
    return [...new Set((raceData.municipalities ?? []).filter(item => !region || unitRegion.get(String(item.unit)) === region).map(item => item.name))].sort((a, b) => a.localeCompare(b, 'it'));
  },
  // What winning a race led by the player would cost (the offices left, with the rule), told before he stands: [] when nothing lapses. Never the requirements that bar a candidacy (see racePlayerRole).
  raceLapses(raceId) {
    const race = racesOf(state).find(item => item.id === raceId);
    if (!race) return [];
    const role = racePlayerRole(state, race).role ?? RACE_ROLES[race.level];
    return candidacyLapses({ held: heldOfficesOf(state), facts: candidacyFacts(state, { electionType: race.level, race }), electionType: race.level, role });
  },
  raceCandidates(raceId, people = {}) {
    const race = racesOf(state).find(item => item.id === raceId);
    if (!race) return null;
    const ctx = raceChoiceContext(state, people);
    return candidateOptions({ race, items: racesOf(state), today: ctx.today, player: ctx.player ? { id: ctx.career.playerId, label: ctx.career.playerLabel, block: ctx.playerBlock(race) } : null, cadres: ctx.cadres, politicians: ctx.politicians, homeVotes: ctx.homeVotes, from: ctx.from, playerStats: ctx.playerStats, training: ctx.training, committee: ctx.committee, standing: ctx.standing, party: ctx.party ?? null, lapsesOf: ctx.lapsesOf });
  },
  chooseRaceCandidate(raceId, choice, people = {}) {
    if (!state.game || state.game.status === 'ended') throw new Error('Nessuna carriera in corso.');
    const result = chooseCandidate(racesOf(state), raceId, choice, raceChoiceContext(state, people));
    let next = withRaces(state, result.items);
    if (result.person) next = { ...next, dataset: { ...next.dataset, politicians: [...next.dataset.politicians.filter(item => item.id !== result.person.id), result.person] } };
    const race = result.items.find(item => item.id === raceId);
    // Standing in the race of a round of the amministrative is the commitment of that round (the party's result counts who campaigned); withdrawing takes it back.
    if (race.round && next.game?.rounds) next = { ...next, game: { ...next.game, rounds: next.game.rounds.map(item => item.id !== race.round ? item : { ...item, standing: race.candidacy?.kind === 'player' }) } };
    state = { ...next, ui: { ...next.ui, toast: race.candidacy ? `Candidato scelto: ${race.candidacy.label} · ${race.label}` : `Candidatura ritirata · ${race.label}` } };
    persist(); emit();
    return race;
  },
  committeeAction(actionId, target = {}) {
    const result = committeeAction(this.gameInput(), gameEnv(state), actionId, target);
    return commitGame(result, result.lines[0] ?? 'Comitato aggiornato');
  },
  // ---------- the secretariat at work (core/party-office.js): the membership card, the meetings, the tasks with a person in charge and a deadline ----------
  secretariatView() {
    const party = state.game?.party, org = party?.org;
    if (!org) return null;
    const office = late.office(), week = state.game.week.index, appointments = state.game.appointments ?? {}, today = state.clock.currentDate;
    const vote = (state.game.elections ?? []).filter(item => ['upcoming', 'open'].includes(item.status) && item.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
    const electionWeeks = vote ? Math.max(0, Math.round((Date.parse(vote.date) - Date.parse(today)) / 604800000)) : null;
    const openPromises = promisesOf(state.game).filter(item => !PROMISE_SETTLED.includes(item.status)).length;
    return {
      week, office: office.officeOf(org), card: org.card ?? null, design: office.cardOf(org), secretary: playerRoles(state).secretary, leader: canPartyAct(party, 'quota-tesseramento').ok, electionWeeks, vote,
      meetings: office.MEETINGS.map(item => office.meetingPreview(party, item.id, { week, appointments, electionWeeks, openPromises, problem: costProblem(state.game, item.cost) })),
      tasks: office.TASKS.map(item => ({ ...item, officers: office.officersFor(item.id, appointments, org), problem: costProblem(state.game, item.cost) })),
      preview: (taskId, postId) => office.taskPreview(party, taskId, postId, { week, appointments, problem: costProblem(state.game, office.TASKS.find(item => item.id === taskId)?.cost ?? {}) })
    };
  },
  partyCardPreview(design = {}) { return state.game?.party?.org ? late.office().cardPreview(state.game.party, design, { week: state.game.week.index }) : null; },
  issuePartyCard(design = {}) {
    requireCareer();
    const party = state.game?.party;
    if (!party?.org) throw new Error('Serve un partito.');
    if (!canPartyAct(party, 'quota-tesseramento').ok) throw new Error('La tessera la decide la direzione nazionale.');
    const game = deepCopy(state.game);
    const result = late.office().issueCard(game.party, design, { week: game.week.index, date: state.clock.currentDate, book: treasuryBook });
    remember(game, { date: state.clock.currentDate, kind: 'partito', text: result.line, weight: 1 });
    state = { ...state, game, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result.preview;
  },
  holdSecretariatMeeting(id) {
    const office = late.office(), item = (store.secretariatView()?.meetings ?? []).find(entry => entry.id === id);
    if (!item) throw new Error('Riunione sconosciuta.');
    if (!item.ok) throw new Error(item.blocked);
    const { effects } = item.spec, scale = item.yield, scaled = values => Object.fromEntries(Object.entries(values ?? {}).map(([key, value]) => [key, Math.round(value * scale * 100) / 100]));
    return commitGame(secretariatWork(this.gameInput(), gameEnv(state), { cost: item.spec.cost, title: `Riunione della segreteria: ${item.spec.label.toLowerCase()}`, run: (party, { week, book }) => {
      const lines = office.applyOffice(party.org, { ...effects, cohesion: effects.org?.cohesion }, { week, book, scale });
      office.recordMeeting(party.org, id, { week, yieldOf: scale });
      return { lines, currents: effects.currents ? Math.round(effects.currents * scale * 10) / 10 : 0, effects: { ...(effects.stats ? { stats: scaled(effects.stats) } : {}), ...(effects.party ? { party: scaled(effects.party) } : {}), ...(effects.prep ? { prep: Math.round(effects.prep * scale) } : {}) } };
    } }), 'Riunione della segreteria conclusa');
  },
  assignSecretariatTask(taskId, postId) {
    const office = late.office(), preview = store.secretariatView()?.preview(String(taskId), String(postId));
    if (!preview) throw new Error('Incarico sconosciuto.');
    if (!preview.ok) throw new Error(preview.blocked);
    return commitGame(secretariatWork(this.gameInput(), gameEnv(state), { cost: preview.spec.cost, tone: 'neutral', title: `Incarico affidato: ${preview.spec.label.toLowerCase()}`, run: (party, { week }) => { office.openTask(party, preview, { week }); return { lines: [`Esito tra ${preview.weeks} settimane`] }; } }), `Incarico affidato: ${preview.spec.label}`);
  },
  pushSecretariatTask(taskId) {
    return commitGame(secretariatWork(this.gameInput(), gameEnv(state), { cost: { capital: late.office().TASK_RULES.pushCost }, tone: 'neutral', title: 'Sollecito della segreteria', run: (party, { week }) => { late.office().pushTask(party, String(taskId), { week }); return { lines: ['L’incarico ha più probabilità di riuscire'] }; } }), 'Sollecito inviato');
  },
  dropSecretariatTask(taskId) {
    return commitGame(secretariatWork(this.gameInput(), gameEnv(state), { tone: 'neutral', title: 'Incarico ritirato', run: (party, { week }) => { late.office().dropTask(party, String(taskId), { week }); return { lines: ['Le spese già fatte non tornano'] }; } }), 'Incarico ritirato');
  },
  disciplineGroup() { return commitGame(disciplineGroup(this.gameInput(), gameEnv(state)), 'Richiamo alla disciplina'); },
  expelDissidents() {
    const result = commitGame(expelDissidents(this.gameInput(), gameEnv(state)), 'Dissidenti espulsi');
    if (state.society) { state = { ...state, society: mediaEvent(state.society, { outletId: 'quotidiani', tone: -1, intensity: 1, headline: 'Epurazione nel partito: i dissidenti fuori', date: state.clock.currentDate, week: state.game.week.index }) }; persist(); emit(); }
    return result;
  },
  gameInput() { return { game: state.game, stats: statsOf(state), parliament: state.parliament }; },
  invest(investmentId) {
    const result = makeInvestment({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), investmentId);
    return commitGame(result, `Investimento fatto: ${result.investment.label}`);
  },
  saveReserve(amount) {
    const result = saveReserve({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), Number(amount));
    return commitGame(result, `Riserva di emergenza: ${result.reserve} €`);
  },
  takeReserve(amount) {
    const result = takeReserve({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), Number(amount));
    return commitGame(result, `Riserva: restano ${result.reserve} €`);
  },
  saveForElection(amount) {
    const result = saveForElection({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), Number(amount));
    return commitGame(result, `Fondo elettorale: ${result.fund} €`);
  },
  // Weekly budget of the player's committee: staff, communication, territory, office.
  setBudget(lineId, level) {
    if (!state.game || state.game.status === 'ended') throw new Error('La carriera è conclusa: inizia una nuova partita.');
    const finance = setBudgetLevel(state.game.finance, lineId, Number(level));
    state = { ...state, game: { ...state.game, finance }, ui: { ...state.ui, toast: 'Bilancio aggiornato: vale dalla prossima chiusura di settimana' } };
    persist(); emit();
    return finance;
  },
  // The party's budget priorities are decided by its national leadership.
  setPartyPriority(priorityId, level) {
    const party = state.game?.party;
    if (!party?.org) throw new Error('Serve un partito.');
    if (!isPartyLeader(party)) throw new Error('Le priorità di bilancio del partito si decidono in direzione nazionale.');
    const value = Number(level);
    if (!['territorio', 'comunicazione', 'formazione'].includes(priorityId) || ![0, 1, 2].includes(value)) throw new Error('Priorità non valida.');
    state = { ...state, game: { ...state.game, party: { ...party, org: { ...party.org, priorities: { ...party.org.priorities, [priorityId]: value } } } }, ui: { ...state.ui, toast: 'Priorità del partito aggiornate' } };
    persist(); emit();
  },
  // The annual membership fee is set by the national leadership (once a quarter at most): it changes the income from the members and, week after week, how many join and how many leave.
  setMembershipFee(fee) {
    const party = state.game?.party;
    if (!party?.org) throw new Error('Serve un partito.');
    { const power = canPartyAct(party, 'quota-tesseramento'); if (!power.ok) throw new Error('La quota di tesseramento si decide in direzione nazionale.'); }
    const { membership, line } = applyMembershipFee(party.org, fee, { week: state.game.week.index });
    state = { ...state, game: { ...state.game, party: { ...party, org: { ...party.org, membership } } }, ui: { ...state.ui, toast: `${line}: vale dalla prossima settimana` } };
    persist(); emit();
    return membership;
  },
  // A membership campaign (core/membership-ops.js): decided by the leadership of the party (the same authority as the fee), paid from the treasury, with its effects at once and week by week. Checked here, not only in the page.
  startMembershipCampaign(id) {
    requireCareer();
    const party = state.game?.party;
    if (!party?.org) throw new Error('Serve un partito.');
    { const power = canPartyAct(party, 'quota-tesseramento'); if (!power.ok) throw new Error('Le campagne di tesseramento si decidono in direzione nazionale.'); }
    const org = deepCopy(party.org);
    const result = applyMembershipCampaign(org, id, { week: state.game.week.index, book: treasuryBook });
    const game = { ...state.game, party: { ...party, org } };
    remember(game, { date: state.clock.currentDate, kind: 'partito', text: result.line, weight: 1 });
    state = { ...state, game, ui: { ...state.ui, toast: result.line } };
    persist(); emit();
    return result;
  },
  // The role of the player in the party and what it allows (core/party-roles.js): the same check the actions below make.
  partyRoleView() { return partyRoleViewOf(state); },
  officialsView() { return officialsViewOf(state); },
  officialPreview({ tier, sectionId, index = 0, procedure = 'nomina', personId = null }) {
    const party = state.game?.party, org = party?.org;
    if (!org || !state.people) return null;
    const candidate = personId ? officialCandidates(state.people, org, tier, { week: state.game.week.index, take: 100, appointments: state.game.appointments ?? {} }).find(item => item.personId === personId) ?? null : null;
    return officialPreview({ org, tier, sectionId, index, procedure, candidate, resources: state.game.resources, party, week: state.game.week.index });
  },
  // Names a territorial official, directly or through the vote of the section (core/party-roles.js). Authority, cost and money are checked HERE.
  designateOfficial({ tier, sectionId, index = 0, procedure = 'nomina', personId = null }) {
    requireCareer();
    const party = state.game?.party, org = party?.org;
    if (!org) throw new Error('Serve un partito.');
    if (!state.people) throw new Error('Le persone della carriera compaiono con la prima settimana di gioco.');
    const week = state.game.week.index, date = state.clock.currentDate;
    const candidates = officialCandidates(state.people, org, tier, { week, take: 100, appointments: state.game.appointments ?? {} });
    const chosen = personId ? candidates.find(item => item.personId === personId) : null;
    if (procedure === 'nomina' && !chosen) throw new Error('Scegli una persona disponibile.');
    const preview = officialPreview({ org, tier, sectionId, index, procedure, candidate: chosen, resources: state.game.resources, party, week });
    if (!preview.ok) throw new Error(preview.blocked);
    const orgCopy = deepCopy(org);
    let winner = chosen, vote = null;
    if (procedure === 'voto') {
      vote = runSectionVote(candidates.slice(0, 3), { sponsor: personId, rand: seededRandom(`${state.career.id ?? 'carriera'}|${week}|voto-sezione|${sectionId}|${tier}|${index}`) });
      if (!vote) throw new Error('Nessun candidato disponibile.');
      winner = vote.winner;
    }
    const before = officialsOf(org)[slotId(sectionId, tier, index)] ?? null, people = markOfficial(state.people, { named: winner.personId, removed: before?.personId ?? null, replaced: true, label: OFFICIAL_TIERS[tier].label.toLowerCase(), week, date });
    treasuryBook(orgCopy, -preview.cost.treasury, 'incarichi', `Dirigente territoriale: ${OFFICIAL_TIERS[tier].label}`);
    const line = installOfficial(orgCopy, { tier, sectionId, index, winner, week, cost: preview.cost, procedure });
    const game = { ...state.game, party: { ...party, org: orgCopy }, resources: { ...state.game.resources, politicalCapital: Math.max(0, Math.round((state.game.resources.politicalCapital - preview.cost.capital) * 100) / 100) } };
    remember(game, { date, kind: 'partito', text: line, weight: 1 });
    state = { ...state, people, game, ui: { ...state.ui, toast: line } };
    persist(); emit();
    return { line, winner, vote, preview };
  },
  officialRenewal(slot) { const party = state.game?.party; return party?.org ? officialRenewal(party.org, slot, { week: state.game.week.index, resources: state.game.resources, party }) : null; },
  // A second term for a territorial official (core/party-roles.js officialRenewal): the same checks the page shows.
  renewOfficial(slot) {
    requireCareer();
    const party = state.game?.party; if (!party?.org) throw new Error('Serve un partito.');
    const renewal = officialRenewal(party.org, slot, { week: state.game.week.index, resources: state.game.resources, party });
    if (!renewal.ok) throw new Error(renewal.blocked);
    const org = deepCopy(party.org), line = renewOfficial(org, slot, state.game.week.index), game = { ...state.game, party: { ...party, org }, resources: { ...state.game.resources, politicalCapital: Math.max(0, Math.round((state.game.resources.politicalCapital - renewal.cost.capital) * 100) / 100) } };
    remember(game, { date: state.clock.currentDate, kind: 'partito', text: line, weight: 1 });
    state = { ...state, game, ui: { ...state.ui, toast: line } };
    persist(); emit();
    return { line };
  },
  revokeOfficial(slot) {
    requireCareer();
    const party = state.game?.party, org = party?.org;
    const held = officialsOf(org)[slot];
    if (!held) throw new Error('Il posto è già vacante.');
    const power = canPartyAct(party, OFFICIAL_TIERS[held.tier].power);
    if (!power.ok) throw new Error(power.reason);
    const orgCopy = deepCopy(org); delete orgCopy.officials[slot];
    const line = `${held.name} lascia l’incarico di ${OFFICIAL_TIERS[held.tier].label.toLowerCase()}: il posto è vacante.`;
    const game = { ...state.game, party: { ...party, org: orgCopy } };
    remember(game, { date: state.clock.currentDate, kind: 'partito', text: line, weight: 1 });
    const people = state.people ? markOfficial(state.people, { removed: held.personId, label: OFFICIAL_TIERS[held.tier].label.toLowerCase(), week: state.game.week.index, date: state.clock.currentDate }) : state.people;
    state = { ...state, people, game, ui: { ...state.ui, toast: line } };
    persist(); emit();
    return { line };
  },
  // National averages weigh each region by its verified number of Camera seats.
  calibrateSociety(weights = {}) {
    const society = calibrateWeights(state.society, weights, 'camera');
    if (society === state.society) return;
    state = { ...state, society };
    persist(); emit();
  },
  // Real parliamentarians pertinent to the career: identity from the verified dataset, relationship simulated.
  syncRealContacts({ politicians = [], groups = [], offices = [] } = {}) {
    if (!state.game || !politicians.length) return state.game?.contacts ?? [];
    const player = playerOf(state);
    const selection = selectContacts({ politicians, groups, offices, region: player?.region ?? null, chamber: state.parliament?.player?.chamber ?? null, groupId: state.parliament?.player?.groupId ?? null, seedText: state.career.id ?? seedOf(state) });
    const seed = [...String(state.career.id ?? 'contatti')].reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 7);
    let counter = seed;
    const contacts = syncContacts(state.game.contacts ?? [], selection, { week: state.game.week.index, rand: () => { counter = (Math.imul(counter, 1664525) + 1013904223) >>> 0; return counter / 4294967296; } });
    const signature = list => list.map(item => `${item.person.id}:${item.reason}:${item.person.fullName}:${item.person.groupId}`).join('|');
    if (signature(contacts) === signature(state.game.contacts ?? [])) return state.game.contacts;
    state = { ...state, game: { ...state.game, contacts } };
    persist(); emit();
    return contacts;
  },
  resolveAgendaItem(itemId, choiceId) {
    const leaderBefore = state.game.party?.leaderCurrentId;
    const item = state.game.inbox.find(entry => entry.id === itemId);
    const result = resolveInboxItem({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), itemId, choiceId);
    state = applyGameResult(state, result.ctx, result.report.lines.at(-1) ?? 'Decisione registrata', result.specials ?? []);
    // Important decisions stay in the career's history.
    if (['urgente', 'situazione'].includes(item?.kind) || ['congresso', 'presa-posizione'].includes(item?.templateId)) state = addTimeline(state, [{ kind: 'decisione', title: `${item.title}: ${item.choices.find(entry => entry.id === choiceId)?.label ?? choiceId}`, detail: result.report.lines.slice(0, 3).join(' · ') || null, tone: result.report.tone === 'bad' ? 'bad' : 'neutral' }]);
    persist(); emit();
    // Public choices reach the media; answering a local problem reaches its territory.
    const echo = { radio: 'radio', 'prima-serata': 'tv-nazionale', 'presa-posizione': 'quotidiani', 'crisi-territoriale': 'stampa-locale', protesta: 'tv-locale', maltempo: 'tv-locale' }[item?.templateId];
    const chosen = item?.choices.find(entry => entry.id === choiceId);
    if (echo && (chosen?.cost?.ap || ['attacco', 'proposta', 'promessa', 'dichiarazione'].includes(choiceId))) {
      state = publicEcho(state, item.templateId, result.report.tone, { outlet: echo, region: item.templateId === 'crisi-territoriale' ? null : playerOf(state)?.region });
      persist(); emit();
    }
    const party = state.game.party;
    if (party && party.leadershipContestWeek === state.game.week.index && result.report && /congresso/i.test(result.report.lines.join(' ')) && state.world) {
      const winner = party.currents.find(item => item.id === party.leaderCurrentId);
      state = { ...state, world: applyWorldSignals(state.world, [{ type: 'congress', winner: winner?.label ?? 'una nuova area', won: party.alignedCurrentId === party.leaderCurrentId, changed: leaderBefore !== party.leaderCurrentId }], state.clock.currentDate) };
      persist(); emit();
    }
    return result;
  },
  contestPartyRank() {
    const result = contestPartyRank({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state));
    return commitGame(result, result.success ? `Nuovo incarico nel partito: ${result.rank.title}` : `${result.label} · ${result.rank.title} (probabilità stimata ${Math.round(result.chance * 100)}%)`);
  },
  // ---------- the end of a career: retirement, the Hall of Fame and the legacy ----------
  // The weight of the career so far (what the Hall of Fame would record today): for the pages.
  legacyPreview() {
    if (!state.game) return null;
    const facts = careerFacts(state);
    return { ...legacyScore(facts), tags: legacyTags(facts), facts };
  },
  retirementProblem(kind) { return state.game ? retirementProblem(state, kind) : 'Nessuna carriera in corso.'; },
  hallOfFame(visible = () => true) { return sortedHall(storage.hall()).filter(entry => !entry.careerId || visible(entry.careerId)); },
  removeHallEntry(id) {
    storage.saveHall(storage.hall().filter(item => item.id !== id));
    emit();
  },
  // The player leaves politics (or retires): every office and council ends, the game stops, the career enters the
  // Hall of Fame with its legacy. A new career can start from that legacy; the world of the game is never touched.
  retireCareer(kind = 'ritiro') {
    const problem = retirementProblem(state, kind);
    if (problem) throw new Error(problem);
    const today = state.clock.currentDate;
    let next = state;
    const player = playerOf(next);
    let parliament = next.parliament;
    if (parliament?.government) parliament = { ...parliament, government: { ...parliament.government, ministers: parliament.government.ministers.map(item => item.playerAppointed && !item.endedAt ? { ...item, endedAt: today, endReason: END_KINDS[kind].reason } : item) } };
    if (parliament !== next.parliament) next = computeParliamentUpdate(next, parliament, next.ui.toast);
    next = endMandate(next, END_KINDS[kind].reason);
    next = { ...next, dataset: { ...next.dataset, offices: next.dataset.offices.map(item => item.politicianId === player?.id && !item.endDate ? { ...item, endDate: today, endReason: END_KINDS[kind].reason } : item) } };
    for (const institution of ['comune', 'provincia', 'regione', 'europa']) next = closeInstitution(next, institution, today);
    next = { ...next, career: { ...next.career, currentLevel: null, endedAt: today, endKind: kind } };
    // The legacy is weighed on the career as it ends (offices closed, nothing else touched), then the game stops.
    const entry = hallEntry(next, kind);
    const game = deepCopy(next.game);
    remember(game, { date: today, kind: 'decisione', text: END_KINDS[kind].reason, weight: 1 });
    Object.assign(game, { status: 'ended', endedAt: today, endKind: kind, endReason: END_KINDS[kind].reason, closedByPlayer: true, inbox: [], legacy: { score: entry.score, tier: entry.tier, tags: entry.tags, parts: entry.parts, hallId: entry.id } });
    storage.saveHall(addToHall(storage.hall(), entry));
    state = { ...next, game, parliament: withCapital(next.parliament, game), ui: { ...next.ui, toast: `${END_KINDS[kind].reason}: eredità ${entry.score}/100 · ${entry.tier.label}` } };
    persist({ force: true }); emit();
    return entry;
  },
  // A goal of the career declared in public: a commitment with a deadline (kept it pays double, broken it costs credibility).
  declareAmbition(id) {
    const result = declareAmbition({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), id);
    return commitGame(result, `Obiettivo dichiarato: ${result.objective.label}`);
  },
  alignPartyCurrent(currentId) {
    return commitGame(alignCurrent({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), currentId), 'Posizionamento interno aggiornato');
  },
  joinParty(partyId, catalog = []) {
    { const block = partyRoleBlock(state); if (block) throw new Error(block); }
    const party = [...state.dataset.parties, ...catalog].find(item => item.id === partyId && isSelectableParty(item));
    if (!party) throw new Error('Partito non disponibile.');
    const result = joinParty({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), { id: party.id, label: party.officialName ?? party.name });
    const player = playerOf(state);
    state = { ...state, career: { ...state.career, partyId: party.id }, dataset: { ...state.dataset, politicians: state.dataset.politicians.map(item => item.id === player?.id ? { ...item, partyId: party.id } : item) } };
    if (state.world) state = { ...state, world: setPlayerParty(state.world, worldPartyOf(state, party), state.clock.currentDate) };
    return commitGame(result, `Hai aderito a ${party.officialName ?? party.name}`);
  },
  // Odds and reasons of an intesa, before proposing it: collocazione, programme, memory, interests, majorities.
  allianceOdds(forceId) {
    if (!state.world || !state.game?.party) return null;
    return allianceOdds(state.world, forceId, allianceContext(state, forceId));
  },
  // When the alliances of the forces can change: not from the filing of the lists of a general or European election to the vote.
  allianceWindow() { return allianceWindow(state); },
  proposeAlliance(forceId) {
    if (!state.game.party) throw new Error('Serve un partito per stringere un’alleanza.');
    requireSecretary();
    const closed = allianceWindow(state);
    if (!closed.open) throw new Error(closed.reason);
    const game = spendTime(state.game, 1);
    if (game.resources.politicalCapital < 4) throw new Error('Servono 4 punti di capitale politico per trattare un’alleanza.');
    const result = proposeAlliance(state.world, forceId, { ...allianceContext(state, forceId), date: state.clock.currentDate });
    let nextGame = { ...game, resources: { ...game.resources, politicalCapital: game.resources.politicalCapital - 4 } };
    const force = state.world.parties.find(item => item.id === forceId);
    if (result.success) { nextGame = deepCopy(nextGame); remember(nextGame, { date: state.clock.currentDate, kind: 'alleanza', text: `Intesa con ${force?.label ?? 'un’altra forza'}`, partyId: forceId, subject: forceId, weight: 1 }); }
    state = { ...state, world: result.world, game: nextGame, parliament: withCapital(state.parliament, nextGame), ui: { ...state.ui, toast: result.success ? 'Alleanza firmata' : 'La proposta di alleanza è stata respinta' } };
    persist(); emit();
    return result;
  },
  // Inviting a third, fourth… force into the accord of the player's party: odds with the reasons, the reason when it cannot be done, and the invitation itself (a day and 4 points of political capital, like
  // an intesa), with its outcome kept for the page (reasons, conditions, what merged).
  inviteOdds(forceId) {
    if (!state.world || !state.game?.party) return null;
    return inviteOdds(state.world, forceId, allianceContext(state, forceId));
  },
  inviteBlock(forceId, mode = 'individual') { return state.world ? inviteBlock(state.world, forceId, mode) : 'Il mondo politico non è disponibile.'; },
  allianceBlock(forceId) { return state.world ? allianceBlock(state.world, forceId) : null; },
  // Who would follow (and who would stay in the accord it leaves) if this force is invited: by default only the force moves.
  inviteImpact(forceId) { return state.world ? inviteImpact(state.world, forceId) : null; },
  inviteToAlliance(forceId, { mode = 'individual' } = {}) {
    if (!state.game?.party) throw new Error('Serve un partito per stringere un’alleanza.');
    requireSecretary();
    const closed = allianceWindow(state);
    if (!closed.open) throw new Error(closed.reason);
    const blocked = inviteBlock(state.world, forceId, mode === 'merge' ? 'merge' : 'individual');
    if (blocked) throw new Error(blocked);
    const game = spendTime(state.game, 1);
    if (game.resources.politicalCapital < 4) throw new Error('Servono 4 punti di capitale politico per invitare un partito nella coalizione.');
    const result = inviteToAlliance(state.world, forceId, { ...allianceContext(state, forceId), date: state.clock.currentDate, mode });
    let nextGame = { ...game, resources: { ...game.resources, politicalCapital: game.resources.politicalCapital - 4 } };
    const force = state.world.parties.find(item => item.id === forceId);
    if (result.success) { nextGame = deepCopy(nextGame); for (const id of result.joined) remember(nextGame, { date: state.clock.currentDate, kind: 'alleanza', text: `In coalizione con ${state.world.parties.find(item => item.id === id)?.label ?? 'un’altra forza'}`, partyId: id, subject: id, weight: 1 }); }
    const report = { date: state.clock.currentDate, kind: 'invito', partyId: forceId, partyLabel: force?.label ?? forceId, success: result.success, stage: result.stage, chance: result.chance, reasons: result.reasons.slice(0, 6), term: result.term?.text ?? null, merged: result.merged ?? null, joined: result.joined ?? [] };
    state = { ...state, world: result.world, game: nextGame, parliament: withCapital(state.parliament, nextGame), ui: { ...state.ui, allianceReport: report, toast: result.success ? `${force?.label ?? 'Il partito'} entra nella coalizione` : result.stage === 'trattativa' ? 'Trattativa fallita: l’invito non si conclude' : 'L’invito è stato respinto' } };
    persist(); emit();
    return result;
  },
  // ---------- programme, compromises and the coalition for one election (alliance-rules.js) ----------
  // The programme of the player's party against a force (or of two forces), theme by theme, with the hard conflicts and the compromises reached.
  programAnalysis(forceId, otherId = null) { return state.world ? programAnalysisOf(state.world, forceId, otherId) : null; },
  programThemes() { return PROGRAM_THEMES; },
  // Until when the player cannot repeat a request to this force or coalition (seven days after a refusal), or null.
  refusedUntil(targetId) { return state.world ? refusedUntil(state.world, targetId, state.clock.currentDate) : null; },
  // A compromise on one theme with a force (a day and 3 points of political capital); both move to the middle if the other side agrees, the one who gives way pays in the polls for a few weeks.
  negotiateCompromise(forceId, themeId, otherId = null) {
    if (!state.game?.party) throw new Error('Serve un partito per negoziare un compromesso.');
    requireSecretary();
    const closed = allianceWindow(state);
    if (!closed.open) throw new Error(closed.reason);
    const game = spendTime(state.game, 1);
    if (game.resources.politicalCapital < 3) throw new Error('Servono 3 punti di capitale politico per negoziare un compromesso.');
    const player = state.world.parties.find(item => item.isPlayer);
    const result = negotiateCompromiseOn(state.world, otherId ?? player.id, forceId, themeId, state.clock.currentDate);
    const nextGame = { ...game, resources: { ...game.resources, politicalCapital: game.resources.politicalCapital - 3 } };
    state = { ...state, world: result.world, game: nextGame, parliament: withCapital(state.parliament, nextGame), ui: { ...state.ui, toast: result.agreed ? `Compromesso raggiunto su ${result.theme.toLowerCase()}` : `Nessun compromesso su ${result.theme.toLowerCase()}` } };
    persist(); emit();
    return result;
  },
  // The elections the alliance of the player can be registered as a coalition for, each with its last day and what it says.
  coalitionElections() {
    const today = state.clock.currentDate, alliance = state.world ? allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id) : null;
    return (state.game?.elections ?? []).filter(item => item.status !== 'held' && item.electionDate >= today).map(item => ({ id: item.id, type: item.type, label: item.label, electionDate: item.electionDate, deadline: coalitionDeadline(item), block: coalitionBlock(item, today), registered: (alliance?.coalitions ?? []).find(entry => entry.electionId === item.id) ?? null })).slice(0, 8);
  },
  // The alliance becomes a coalition for ONE election, by an explicit approval (a day, 4 points of political capital), only until the lists are filed.
  registerCoalition(electionId, partyIds = null) {
    if (!state.game?.party) throw new Error('Serve un partito per formare una coalizione.');
    requireSecretary();
    const election = (state.game.elections ?? []).find(item => item.id === electionId);
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    if (!own) throw new Error('Il tuo partito non ha un’alleanza da trasformare in coalizione.');
    const blocked = coalitionBlock(election, state.clock.currentDate);
    if (blocked) throw new Error(blocked);
    const game = spendTime(state.game, 1);
    if (game.resources.politicalCapital < 4) throw new Error('Servono 4 punti di capitale politico per formare una coalizione.');
    const result = registerCoalitionOn(state.world, own.id, election, state.clock.currentDate, { partyIds });
    const nextGame = { ...game, resources: { ...game.resources, politicalCapital: game.resources.politicalCapital - 4 } };
    state = { ...state, world: result.world, game: nextGame, parliament: withCapital(state.parliament, nextGame), ui: { ...state.ui, toast: result.approved ? `Coalizione approvata per ${election.label}` : `Coalizione non approvata: ${result.reasons[0]}` } };
    // A general election whose lists are not filed yet: the coalitions of the national campaign are read again at once (the registration counts from today, not from the next week).
    const national = nationalOf(state);
    if (election.type === 'politiche' && national.campaign?.electionId === election.id && !national.campaign.fixed) state = { ...state, national: { ...national, campaign: { ...national.campaign, coalitions: buildCoalitions(state.world, { playerChoice: national.campaign.playerChoice, election }) } } };
    persist(); emit();
    return result;
  },
  // Withdraw the coalition of ONE election (until the lists are filed): the alliance and the other elections stay as they are.
  withdrawCoalition(electionId) {
    if (!state.game?.party) throw new Error('Serve un partito per gestire una coalizione.');
    requireSecretary();
    const election = (state.game.elections ?? []).find(item => item.id === electionId);
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    if (!own) throw new Error('Il tuo partito non ha un’alleanza.');
    const result = withdrawCoalitionOn(state.world, own.id, election, state.clock.currentDate);
    const national = nationalOf(state);
    state = { ...state, world: result.world, ui: { ...state.ui, toast: `Coalizione per ${election.label} ritirata: l’alleanza resta` } };
    if (election.type === 'politiche' && national.campaign?.electionId === election.id && !national.campaign.fixed) state = { ...state, national: { ...national, campaign: { ...national.campaign, coalitions: buildCoalitions(state.world, { playerChoice: national.campaign.playerChoice, election }) } } };
    persist(); emit();
    return result;
  },
  // The parties the player can put in the coalition of an election, with what is known of each: in the permanent alliance or not, the relation with the player, the first clash of programme.
  coalitionCandidates(electionId) {
    const world = state.world, player = world?.parties?.find(item => item.isPlayer);
    const election = (state.game?.elections ?? []).find(item => item.id === electionId);
    const own = world && player ? allianceOf(world, player.id) : null;
    if (!world || !player || !election) return [];
    const registration = own ? registrationFor(own, election) : null;
    return world.parties.filter(item => !item.isPlayer && item.active !== false).map(item => { const analysis = programAnalysisOf(world, item.id); const other = own?.partyIds.includes(item.id) ? null : allianceOf(world, item.id); return { id: item.id, label: item.label, abbreviation: item.abbreviation ?? item.label, color: item.color ?? null, position: item.position ?? null, share: item.share ?? item.baseline ?? null, inAlliance: Boolean(own?.partyIds.includes(item.id)), otherAlliance: other?.label ?? null, relation: Math.round(item.playerRelation ?? 0), compat: Number.isFinite(analysis?.score) ? analysis.score : null, chosen: registration ? registration.members.includes(item.id) : Boolean(own?.partyIds.includes(item.id)), clash: analysis?.hard?.[0]?.label ?? null }; })
      .sort((a, b) => Number(b.inAlliance) - Number(a.inAlliance) || (b.share ?? 0) - (a.share ?? 0));
  },
  // The talks inside the alliance for one election (leadership, candidacies, offices, common programme): what can be asked, and the request itself (a day, 2 points of political capital).
  allianceTalkOptions(electionId = null) {
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    if (!own) return null;
    const election = (state.game?.elections ?? []).find(item => item.id === electionId) ?? null;
    return termOptionsOf(state.world, own.id, election);
  },
  proposeAllianceTerm(proposal, electionId = null) {
    if (!state.game?.party) throw new Error('Serve un partito per trattare.');
    requireSecretary();
    const election = (state.game.elections ?? []).find(item => item.id === electionId) ?? null;
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    if (!own) throw new Error('Il tuo partito non ha un’alleanza con cui trattare.');
    const game = spendTime(state.game, 1);
    if (game.resources.politicalCapital < 2) throw new Error('Servono 2 punti di capitale politico per aprire una trattativa.');
    const result = proposeTermOn(state.world, own.id, { ...proposal, electionId }, state.clock.currentDate, { election });
    const nextGame = { ...game, resources: { ...game.resources, politicalCapital: game.resources.politicalCapital - 2 } };
    state = { ...state, world: result.world, game: nextGame, parliament: withCapital(state.parliament, nextGame), ui: { ...state.ui, toast: result.accepted ? `Accordo: ${result.term.text}` : result.countered ? `Controproposta: ${result.counter.text}` : `Richiesta respinta: ${result.reasons[0]}` } };
    persist(); emit();
    return result;
  },
  // Before sending a request: how each partner would answer it, with the factors (deterministic: the request meets the same judgement). Nothing changes.
  previewAllianceTerm(proposal, electionId = null) {
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    if (!own) return null;
    const election = (state.game?.elections ?? []).find(item => item.id === electionId) ?? null;
    return previewTermOn(state.world, own.id, { ...proposal, electionId }, state.clock.currentDate, { election });
  },
  // The answer of the player to a counter-proposal of a partner: no further cost (the request already paid its day and its capital).
  answerAllianceCounter(negotiationId, accept, by = null) {
    if (!state.game?.party) throw new Error('Serve un partito per trattare.');
    requireSecretary();
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    if (!own) throw new Error('Il tuo partito non ha un’alleanza con cui trattare.');
    const entry = (own.negotiations ?? []).find(item => item.id === negotiationId);
    const election = (state.game.elections ?? []).find(item => item.id === entry?.electionId) ?? null;
    let result;
    try { result = answerCounterOn(state.world, own.id, negotiationId, Boolean(accept), state.clock.currentDate, { election, by }); }
    catch (error) { if (/scaduta/.test(error.message)) { state = { ...state, world: expireNegotiations(state.world, state.clock.currentDate, state.game.elections ?? []) }; persist(); emit(); } throw error; }
    state = { ...state, world: result.world, ui: { ...state.ui, toast: !accept ? 'Controproposta respinta' : result.concluded ? 'Controproposta accettata: l’accordo è registrato' : 'Controproposta accettata: rispondi anche agli altri partner' } };
    persist(); emit();
    return result;
  },
  // The register of the talks of the player's alliance (open, accepted, refused, expired, concluded), with the terms each produced.
  allianceNegotiations() {
    const own = state.world && allianceOf(state.world, state.world.parties.find(item => item.isPlayer)?.id);
    return own ? negotiationsOf(state.world, own.id) : [];
  },
  allianceRequests() { return state.world ? requestsViewOf(state.world, state.clock.currentDate) : { sent: [], received: [], waiting: [], history: [] }; },
  dismissAllianceReport() { if (state.ui.allianceReport) { state = { ...state, ui: { ...state.ui, allianceReport: null } }; emit(); } },
  // ---------- rewards: time played, the daily reward, rewarded videos ----------
  // Real time played in the open career (counted by the play clock of the page, which only ticks in the foreground): the career keeps it, the blocks that are complete are credited and written to the journal of
  // the device at once. The game is NOT saved here: the autosave preference of the player decides when it is, and the journal brings back a credit that was not saved (reconcile on load).
  addPlayTime(ms, { at = new Date().toISOString() } = {}) {   // (credits the blocks unless the account's time is authoritative: see setRewardsAuthoritative)
    if (!state.game || state.game.status === 'ended' || !state.career?.id || !(ms > 0)) return [];
    const careerId = state.career.id;
    const game = { ...state.game, resources: { ...state.game.resources }, rewards: normalizeRewards(state.game.rewards) };
    const credited = engineAddPlayTime(game, ms, { at, careerId, credit: !rewardsAuthoritative });
    rewardsJournal.addCareerMs(careerId, ms, at);
    state = { ...state, game };
    if (credited.length) { announceCredit(credited, careerId); emit(); }
    return credited;
  },
  // The Worker's merged time of the open career arrived: the figure is set to it (+ what is not delivered yet) and the blocks of 30/60 minutes are credited up to the confirmed time. Returns the entries credited now.
  confirmPlayTime(confirmedMs, pendingMs = 0, { at = new Date().toISOString(), deposited = null } = {}) {
    if (!state.game || state.game.status === 'ended' || !state.career?.id || !Number.isFinite(confirmedMs)) return [];
    const careerId = state.career.id;
    const game = { ...state.game, resources: { ...state.game.resources }, rewards: normalizeRewards(state.game.rewards) };
    const before = JSON.stringify([game.rewards.playMs, game.rewards.paidCapital, game.rewards.paidPrep]);
    const credited = engineConfirmPlayTime(game, confirmedMs, pendingMs, { at, careerId, deposited });
    rewardsJournal.putCareerMs(careerId, game.rewards.playMs);
    if (JSON.stringify([game.rewards.playMs, game.rewards.paidCapital, game.rewards.paidPrep]) === before) return credited;
    state = { ...state, game };
    if (credited.length) { announceCredit(credited, careerId); emit(); }
    return credited;
  },
  setRewardsAuthoritative(value) { rewardsAuthoritative = Boolean(value); },
  // The daily reward, once for the account (or guest) and day: the caller has the right to it (5 minutes played and, for an account, the confirmation of the Worker). 500 € to the personal funds.
  creditDailyReward({ id, day, at = new Date().toISOString() }) {
    if (!state.game || state.game.status === 'ended' || !state.career?.id) return null;
    const game = { ...state.game, resources: { ...state.game.resources }, finance: state.game.finance ? deepCopy(state.game.finance) : state.game.finance, rewards: normalizeRewards(state.game.rewards) };
    const entry = engineCreditDaily(game, { id, day, at, date: state.clock.currentDate });
    if (!entry) return null;
    rewardsJournal.recordDailyCredit(state.career.id, entry);
    state = { ...state, game };
    announceCredit([entry], state.career.id);
    emit();
    return entry;
  },
  // The one-off community reward (Instagram): 1.500 € to the personal funds and 5 political capital (within the limit), once for each id, in one step. The caller has the right to it (the player declared it and,
  // for an account, the Worker confirmed that it is the first claim).
  creditCommunityReward(reward, { id, at = new Date().toISOString() }) {
    if (!state.game || state.game.status === 'ended' || !state.career?.id || !reward) return null;
    const game = { ...state.game, resources: { ...state.game.resources }, finance: state.game.finance ? deepCopy(state.game.finance) : state.game.finance, rewards: normalizeRewards(state.game.rewards) };
    const entries = engineCreditCommunity(game, reward, { id, at, date: state.clock.currentDate });
    if (!entries) return null;
    rewardsJournal.recordCommunityCredit(state.career.id, { id, reward: reward.id, at });
    state = { ...state, game };
    announceCredit(entries, state.career.id);
    emit();
    return entries;
  },
  // Listeners of the credits (see announceCredit): returns the function that stops listening.
  onRewardCredit(listener) {
    rewardListeners.add(listener);
    for (const item of rewardBacklog.splice(0)) { try { listener(item.entry, item.careerId); } catch { /* ignored */ } }
    return () => rewardListeners.delete(listener);
  },
  // A rewarded video completed (the completion id comes from the verification of the ad provider, see data/repositories/ads-rewarded.js): the effect on the polls is handed to the world once for each id.
  // null when a video of the polls can help now, otherwise the reason (shown instead of the button)
  adRewardBlock() { return adRewardBlock(state); },
  claimAdReward(completionId, { at = new Date().toISOString() } = {}) {
    if (!state.game || !state.world || !state.career?.id || !completionId) return { ok: false, reason: 'senza-carriera' };
    // one claim for each completion id whatever its reward: the journal of the device (shared with the personal funds) and the save of the career (its videos of both kinds)
    if (rewardsJournal.adSeen(completionId) || normalizeRewards(state.game.rewards).funds.includes(completionId)) return { ok: false, reason: 'duplicato' };
    const out = addAdTransfer(state.world, { id: completionId });
    if (!out.transfer) return { ok: false, reason: out.reason };
    rewardsJournal.adRemember(completionId, at); rewardsJournal.recordAd(state.career.id, { id: completionId, at });
    const rewards = normalizeRewards(state.game.rewards);
    rewards.ads = [...rewards.ads, completionId].slice(-AD_REWARD.keep);
    rewards.history = [{ id: completionId, kind: 'video', at, requested: AD_REWARD.points, amount: AD_REWARD.points, resource: 'Sondaggi nazionali' }, ...rewards.history].slice(0, 60);
    state = { ...state, world: out.world, game: { ...state.game, rewards }, ui: { ...state.ui, toast: out.transfer.partyId ? `Video completato: +${String(AD_REWARD.points).replace('.', ',')} punti al tuo partito nei prossimi ${AD_REWARD.polls} sondaggi nazionali, dal prossimo.` : `Video completato: il bonus di +${String(AD_REWARD.points).replace('.', ',')} punti resta in attesa e sarà applicato quando farai parte di un partito.` } };
    emit();
    return { ok: true };
  },
  // The avatar of the player changed during the career (the profile: the illustrated editor or the reading of a photo, ui/photo-avatar.js): only the structured choices of core/avatar.js are kept,
  // in the player's record (so the save, the reload and the career online carry it); the face follows the gender of the record. No image goes into the save.
  setPlayerAvatar(avatar) {
    const id = state.career?.playerId;
    const player = state.dataset?.politicians?.find(item => item.id === id);
    if (!player) throw new Error('Nessun personaggio da aggiornare.');
    // an item of a pack the player does not own is not kept (the free ones, and `nessuno`, always are)
    const owned = Object.fromEntries(Object.entries(avatar ?? {}).filter(([field, value]) => !PREMIUM_FIELDS.includes(field) || premiumItemAllowed(field, value)));
    const next = avatarForGender(normalizeAvatar(owned, defaultAvatarFor(id)), statedGender(player));
    state = { ...state, dataset: { ...state.dataset, politicians: state.dataset.politicians.map(item => item.id === id ? { ...item, avatar: next } : item) }, ui: { ...state.ui, toast: 'Avatar aggiornato.' } };
    persist(); emit();
    return next;
  },
  // ui/funds-ad.js, core/funds-credit.js
  async claimFundsAdReward(id, { at = new Date().toISOString() } = {}) {
    const { creditFundsAd } = await import('./funds-credit.js?v=20261228-2');
    if (!state.game || state.game.status === 'ended' || !state.career?.id || !id) return { ok: false, reason: 'senza-carriera' };
    const game = { ...state.game, resources: { ...state.game.resources }, finance: state.game.finance ? deepCopy(state.game.finance) : state.game.finance, rewards: normalizeRewards(state.game.rewards) };
    const entry = creditFundsAd(game, { id, at, date: state.clock.currentDate });
    if (!entry) return { ok: false, reason: 'duplicato' };
    state = { ...state, game }; persist(); announceCredit([entry], state.career.id); emit();
    return { ok: true, entry };
  },
  // The rewarded video of the party treasury and of the electoral preparation (core/funds-credit.js): the same completion-id rules as the personal funds; each is one entry of the rewards history.
  async claimTreasuryAdReward(id, { at = new Date().toISOString() } = {}) { return claimExtraAd('tesoreria', id, at); },
  async claimPrepAdReward(id, { at = new Date().toISOString() } = {}) { return claimExtraAd('preparazione', id, at); },
  // Whether a video of this reward could be credited now (checked BEFORE the video is shown and BEFORE the Worker books it, so that a completion is never booked and then lost) and how many of the day are used.
  async adExtraStatus(kind) {
    const { adExtraState } = await import('../data/simulation/funds-ad-rules.js?v=20261228-2');
    if (!state.career?.id) return { ok: false, reason: 'senza-carriera' };
    return adExtraState(state.game, kind);
  },
  // Funds bought in the shop (core/funds-credit.js creditFundsPurchase): one credit for each ledger id of the Worker, applied to the career that is open, saved at once. `force` re-applies a delivery the server
  // recorded for THIS career when a restored save does not hold it (the career id is checked by the caller).
  async claimPurchasedFunds(ledgerId, amount, { at = new Date().toISOString(), force = false } = {}) {
    const { creditFundsPurchase } = await import('./funds-credit.js?v=20261228-2');
    if (!state.game || state.game.status === 'ended' || !state.career?.id || !ledgerId) return { ok: false, reason: 'senza-carriera' };
    const game = { ...state.game, resources: { ...state.game.resources }, finance: state.game.finance ? deepCopy(state.game.finance) : state.game.finance, rewards: normalizeRewards(state.game.rewards) };
    const entry = creditFundsPurchase(game, { id: ledgerId, amount, at, date: state.clock.currentDate }, undefined, { force });
    if (!entry) return { ok: false, reason: 'duplicato', careerId: state.career.id };
    state = { ...state, game }; persist(); emit();
    return { ok: true, entry, careerId: state.career.id };
  },
  // A voucher of the Reward Center the Worker fixed to the career that is open (core/funds-credit.js creditVoucher): applied once, saved at once.
  async applyVoucher({ ledgerId, type, amount, source = null }, { at = new Date().toISOString() } = {}) {
    const { creditVoucher } = await import('./funds-credit.js?v=20261228-2');
    if (!state.game || state.game.status === 'ended' || !state.career?.id) return { ok: false, reason: 'senza-carriera' };
    const party = state.game.party, game = { ...state.game, resources: { ...state.game.resources }, finance: state.game.finance ? deepCopy(state.game.finance) : state.game.finance, party: party ? { ...party, org: party.org ? deepCopy(party.org) : party.org } : party, rewards: normalizeRewards(state.game.rewards) };
    if (game.rewards.vouchers.includes(ledgerId) || game.rewards.purchases.includes(ledgerId)) return { ok: true, already: true };
    const entry = creditVoucher(game, { id: ledgerId, type, amount, source, at, date: state.clock.currentDate });
    if (!entry) return { ok: false, reason: 'non-applicabile' };
    state = { ...state, game }; persist(); emit();
    return { ok: true, entry };
  },
  voucherApplied(ledgerId) { const rewards = normalizeRewards(state.game?.rewards); return rewards.vouchers.includes(ledgerId) || rewards.purchases.includes(ledgerId); },
  purchasedFundsApplied(ledgerId) { return Boolean(state.game?.rewards?.purchases?.includes(ledgerId)); },
  reconcileRewards() { const next = reconcileRewardsState(state); if (next !== state) { state = next; emit(); } return state.game?.rewards ?? null; },
  // What leaving an accord does, told before the player confirms: the relations, the polls, who stays and who leads, and what a closed window keeps as it is.
  allianceExitPreview(allianceId) {
    const world = state.world;
    const alliance = world?.alliances.find(item => item.id === allianceId && item.status === 'active');
    const player = world?.parties.find(item => item.isPlayer);
    if (!alliance || !player || !alliance.partyIds.includes(player.id)) return null;
    const after = breakAlliance(world, allianceId, state.clock.currentDate).alliances.find(item => item.id === allianceId);
    const label = id => world.parties.find(item => item.id === id)?.label ?? id;
    const others = alliance.partyIds.filter(id => id !== player.id);
    const stays = after.status === 'active' ? after.partyIds : [];
    const closed = allianceWindow(state);
    const registered = closed.open ? null : nationalOf(state).campaign?.coalitions?.find(item => item.partyIds.includes(player.id)) ?? null;
    const lines = [
      `Rapporti con ${others.map(label).join(', ')}: −20 punti ciascuno e un rancore che durerà a lungo.`,
      'Sondaggi: il tuo partito perde 0,3 punti per tre settimane per la rottura.',
      ...(stays.length ? [`${stays.map(label).join(', ')} restano insieme.`, ...(after.leaderId ? [`Guida: ${label(after.leaderId)}.`] : []), after.kind === 'coalizione' ? `Accordo rimasto: «${after.label}» (coalizione).` : `Accordo rimasto: «${after.label}» (intesa).`] : ['L’intesa si interrompe: il tuo partito torna autonomo.']),
      ...(closed.open ? [] : [registered ? `Le liste sono depositate: la composizione registrata per le politiche (${registered.label}: ${registered.partyIds.map(label).join(', ')}) resta quella fino al voto.` : closed.reason])
    ];
    return { allianceId, label: alliance.label, kind: alliance.partyIds.length >= 3 ? 'coalizione' : 'intesa', stays, stayLabels: stays.map(label), lines, windowClosed: !closed.open, registered: registered ? { label: registered.label, partyIds: registered.partyIds } : null };
  },
  breakAlliance(allianceId) {
    requireSecretary();
    // The window of the lists does not stop a political exit (the secretary can always leave), but the lists already filed are not touched by it: they are frozen first, then the accord changes.
    state = freezeNationalLists(state);
    const alliance = state.world.alliances.find(item => item.id === allianceId);
    const preview = this.allianceExitPreview(allianceId);
    if (!preview) throw new Error('Alleanza non disponibile.');
    const date = state.clock.currentDate;
    state = { ...state, world: breakAlliance(state.world, allianceId, date) };
    const toast = preview.kind === 'coalizione' ? `Sei uscito da «${preview.label}»: gli altri restano insieme` : 'Alleanza interrotta';
    state = { ...state, ui: { ...state.ui, toast, allianceReport: { date, kind: 'uscita', label: preview.label, partyKind: preview.kind, success: true, lines: preview.lines, windowClosed: preview.windowClosed, registered: preview.registered } } };
    for (const partyId of (alliance?.partyIds ?? []).filter(id => id !== state.world.playerPartyId)) state = rememberFact(state, { kind: 'alleanza-rotta', text: `Rotta l’${alliance.label.toLowerCase()}`, partyId, subject: partyId, weight: 1.5 });
    persist(); emit();
    return preview;
  },
  // ---------- the internal life of the party ----------
  partyLife() {
    const neighbours = state.world ? mergeCandidates(state.world) : [];
    return { overview: lifeOverview(state.game), ops: partyOpsAvailability(state.game, { neighbours }), neighbours };
  },
  respondPartyRequest(requestId, choice) {
    const result = lifeRespond({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), requestId, choice);
    return commitGame(result, { accetta: 'Richiesta accolta', 'accetta-controfferta': 'Controfferta accolta', tratta: 'Trattativa aperta', rifiuta: 'Richiesta respinta', tempo: 'Hai preso tempo' }[choice] ?? 'Risposta registrata');
  },
  breakPartyPact(pactId) {
    return commitGame(lifeBreakPact({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), pactId), 'Accordo denunciato');
  },
  // ---------- the plan of the week: several operations shown first, then done together ----------
  // An operation is { kind: 'activity' | 'committee' | 'cadre' | 'treasury', id, action?, target?, cadreId?, committeeId? }. The preview runs the real operations on a copy of the game and puts it back:
  // the costs it shows are the ones that will be charged, in the order of the plan, each with the days, funds and capital that are left to the next; a step that cannot be done says why. Carrying it
  // out is all or nothing: one save, no double charge, nothing half done.
  revision: () => revision,
  planPreview(operations = []) {
    const ops = normalizePlan(operations);
    if (!state.game || state.game.status === 'ended') throw new Error('Nessuna carriera in corso.');
    const snapshot = structuredClone(state);
    batchDepth++;
    try {
      const read = () => ({ ap: state.game.week.ap, funds: state.game.resources.funds, capital: state.game.resources.politicalCapital, treasury: state.game.party?.org?.treasury?.balance ?? 0 });
      const first = read();
      const lines = [];
      for (const op of ops) {
        const before = read();
        try { runPlanOperation(op); const after = read(); lines.push({ op, ok: true, cost: costDelta(before, after), left: after }); }
        catch (error) { lines.push({ op, ok: false, problem: error.message, cost: { ap: 0, funds: 0, capital: 0, treasury: 0 }, left: before }); }
      }
      const last = read();
      return { ok: lines.length > 0 && lines.every(line => line.ok), lines, total: costDelta(first, last), start: first, end: last };
    } finally { state = snapshot; batchDepth--; }
  },
  executePlan(operations = []) {
    const preview = this.planPreview(operations);
    if (!preview.ok) throw new Error(preview.lines.length ? `Il piano non si può eseguire: ${preview.lines.filter(line => !line.ok).map(line => `${planLabel(line.op)} (${line.problem})`).join('; ')}` : 'Il piano è vuoto.');
    const snapshot = structuredClone(state);
    const results = [];
    batchDepth++;
    try { for (const line of preview.lines) { const result = runPlanOperation(line.op); results.push({ op: line.op, title: result?.report?.title ?? planLabel(line.op), tone: result?.report?.tone ?? 'neutral', lines: result?.report?.lines ?? result?.lines ?? [] }); } }
    catch (error) { state = snapshot; batchDepth--; throw new Error(`Il piano è stato annullato, nulla è cambiato: ${error.message}`); }
    batchDepth--;
    state = { ...state, ui: { ...state.ui, toast: `Piano eseguito: ${results.length} ${results.length === 1 ? 'operazione' : 'operazioni'}` } };
    persist(); emit();
    return { ok: true, results, total: preview.total };
  },
  // The weekly pop-up of the newsroom (at most one a week, at most three news): looking at the week records it in the save, so it is never offered twice, whether or not the player reads it.
  // `enabled: false` (the player's preference) looks at nothing and records nothing. Returns the articles to show, or [].
  weeklyNewsPopup({ enabled = true } = {}) {
    if (!enabled || !state.game || !state.society?.media) return [];
    const place = state.game.place ?? {};
    const out = weeklyPopup(state.society, { week: state.game.week.index, region: place.region ?? null, seat: Boolean(state.parliament?.player?.groupId) });
    if (!out) return [];
    state = { ...state, society: out.society };
    persist();   // (recorded; no redraw: the interface that asked is already drawing)
    return out.articles;
  },
  // An article is opened (or all of them are marked): it is remembered with the career. Nothing is redrawn: the reader stays where they are.
  markNewsRead(ids = null) {
    if (!state.society?.media || !state.game) return false;
    const society = markRead(state.society, ids, state.game.week.index);
    if (society === state.society) return false;
    state = { ...state, society };
    persist();
    return true;
  },
  // The summary of the news on the Home is closed: those articles are not shown there again (the newsroom keeps them).
  dismissHomeNews(ids = []) {
    if (!state.society?.media || !Array.isArray(ids) || !ids.length) return false;
    state = { ...state, society: markHomeSeen(state.society, ids) };
    persist(); emit();
    return true;
  },
  startTreasuryOperation(id) { return commitGame(startTreasuryOperation(this.gameInput(), gameEnv(state), id), 'Operazione di tesoreria avviata'); },
  requestPartyFunds(amount) { return commitGame(requestFundsFromParty(this.gameInput(), gameEnv(state), amount), 'Richiesta di fondi al partito'); },
  payIntoParty(amount) { return commitGame(payIntoParty(this.gameInput(), gameEnv(state), amount), 'Versamento al partito eseguito'); },
  // The staff: mandates given by the player (the interface asks for the confirmation and says `approved`), changed, suspended, resumed or cancelled.
  giveStaffMandate(spec) { return commitGame(staffGive(this.gameInput(), gameEnv(state), { ...spec, approved: spec?.approved === true }), 'Incarico affidato allo staff'); },
  changeStaffMandate(id, patch) { return commitGame(staffChange(this.gameInput(), gameEnv(state), id, patch ?? {}), 'Incarico dello staff modificato'); },
  setStaffMandate(id, status) { return commitGame(staffSetStatus(this.gameInput(), gameEnv(state), id, status), { sospeso: 'Incarico sospeso', attivo: 'Incarico ripreso', annullato: 'Incarico annullato' }[status] ?? 'Incarico aggiornato'); },
  // The shortlist for a committee's leader (read-only, stable: same candidates until one is chosen)
  cadreRoster(committeeId) { return cadreRosterOf(state.game, committeeId); },
  partyCadreAction(args) {
    return commitGame(lifeCadre({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), args), 'Dirigente locale aggiornato');
  },
  partyCongressWork(kind, target = null) {
    return commitGame(lifeCongress({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), kind, target), 'Lavoro per il congresso registrato');
  },
  rebuildParty(focus) {
    return commitGame(lifeRebuild({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), focus), 'Piano di ricostruzione avviato');
  },
  foundParty(args) {
    { const block = partyRoleBlock(state); if (block) throw new Error(block); }
    const result = lifeFound({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), args);
    return commitGame(result, 'Nuovo partito fondato');
  },
  mergeParty(forceId, { unifyNames = false, identity: draft = null } = {}) {
    const force = (state.world ? mergeCandidates(state.world) : []).find(item => item.id === forceId);
    if (!force) throw new Error('Questa forza non è più disponibile per una fusione.');
    const ownLabel = state.game.party?.label ?? '';
    const short = value => String(value).replace(/\s*\(.*\)\s*$/, '');
    const own = state.world?.parties?.find(item => item.isPlayer);
    const ownRecord = state.dataset.parties.find(item => item.id === state.career.partyId);
    // The identity is chosen before the confirmation and only for a party founded by the player (the name of an existing party is never changed here).
    let identity = null;
    if (state.game.party?.affiliation === 'founder' && (draft || unifyNames)) {
      const partnerWorld = state.world?.parties?.find(item => item.id === forceId);
      const partnerRecord = state.dataset.parties.find(item => item.id === forceId);
      identity = resolveMergerIdentity({ label: ownLabel, abbreviation: ownRecord?.abbreviation ?? own?.abbreviation ?? null, color: ownRecord?.color ?? own?.brandColor ?? null, color2: ownRecord?.color2 ?? null, logo: ownRecord?.logo ?? null }, { id: forceId, label: force.label, abbreviation: partnerRecord?.abbreviation ?? partnerWorld?.abbreviation ?? null, color: partnerRecord?.color ?? partnerWorld?.brandColor ?? null, logo: partnerRecord?.logo?.kind === 'builder' ? partnerRecord.logo : null, hasLogo: Boolean(draft?.partnerHasLogo) }, draft ?? { nameMode: 'both' });
    }
    const newLabel = identity ? identity.label : unifyNames ? `${short(ownLabel)} – ${short(force.label)}`.slice(0, 60) : null;
    return commitGame(lifeMerge({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), { forceId, label: short(force.label), share: force.share, ownShare: own?.baseline ?? 3, newLabel, identity }), 'Fusione conclusa');
  },
  // core/merger-dissolution.js (`preview`: what it would do)
  async dissolveMerger(id, preview = false) {
    const m = await import('./merger-dissolution.js?v=20261228-2');
    if (preview) return m.dissolutionPreview(state, id);
    state = m.dissolveMergerState(state, id, { addTimeline, computeParliamentUpdate }); persist(); emit();
    return state.ui.toast;
  },
  // The merger history of the player's party: what each merger left (previous identity, new identity, members).
  mergerHistory() { return state.dataset.parties.find(item => item.id === state.career.partyId)?.mergers ?? []; },
  renameParty(args) {
    return commitGame(lifeRename({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state), args), 'Nuovo nome registrato');
  },
  // ---------- resignations: any single office, with its consequences shown first (core/resignations.js) ----------
  resignationPosts() { return state.game ? resignationPostsOf(state) : []; },
  resign(postId) {
    if (!state.game) throw new Error('Nessuna carriera in corso.');
    const post = resignationPostsOf(state).find(item => item.id === postId);
    if (!post) throw new Error('Questo incarico non c’è più: la pagina si è aggiornata.');
    if (post.blocked) throw new Error(post.blocked);
    if (post.kind === 'presidente') return this.presidentResign();
    const today = state.clock.currentDate, player = playerOf(state), [kind, instId] = String(postId).split(':');
    let next = state;
    const patchInstitution = patch => ({ ...next, local: { ...localOf(next), institutions: localOf(next).institutions.map(item => item.id === instId ? { ...item, ...patch(item) } : item) } });
    if (kind === 'locale') {
      const inst = localOf(next).institutions.find(item => item.id === instId && item.status === 'active');
      if (!inst) throw new Error('Questo incarico non c’è più.');
      next = { ...next, dataset: inst.kind === 'europa' ? closeTermOffices(next.dataset, player?.id, ELECTION_OF_SCOPE.europa, today, 'dimissioni') : closeLocalTermOffices(next.dataset, player?.id, ELECTION_OF_SCOPE[inst.kind], inst.name, today, 'dimissioni') };
      next = withLocalLevel(closeInstitution(next, inst.kind, today, 'concluso', { id: inst.id }));
    } else if (kind === 'capogruppo-locale') next = patchInstitution(() => ({ playerGroupLead: false }));
    else if (kind === 'commissione-ue') next = patchInstitution(item => ({ ep: { ...item.ep, role: null } }));
    else if (kind === 'parlamento') {
      next = next.career.parliamentContext ? endMandate(next, 'Dimissioni da parlamentare') : computeParliamentUpdate(next, leaveParliament(next.parliament, today, 'Dimissioni da parlamentare'), next.ui.toast);
      next = { ...next, game: { ...next.game, flags: { ...next.game.flags, groupLeader: null } } };
    } else if (kind === 'capogruppo') next = { ...next, game: { ...next.game, flags: { ...next.game.flags, groupLeader: null } } };
    else if (kind === 'commissione') {
      const standing = next.parliament.careerStanding;
      const parliament = { ...next.parliament, careerStanding: { ...standing, committeeRole: null, roleLevel: 0, position: next.parliament.player?.chamber === 'senato' ? 'Senatore' : 'Deputato', roles: (standing.roles ?? []).map(role => role.endedAt ? role : { ...role, endedAt: today }) } };
      next = computeParliamentUpdate(next, parliament, next.ui.toast);
    } else if (kind === 'ministro') {
      const government = next.parliament.government;
      next = computeParliamentUpdate(next, { ...next.parliament, government: { ...government, ministers: government.ministers.map(item => item.playerAppointed && !item.endedAt ? { ...item, endedAt: today, endReason: 'Dimissioni' } : item) } }, next.ui.toast);
    } else if (kind === 'premier') next = computeParliamentUpdate(next, triggerGovernmentCrisis(next.parliament, today), next.ui.toast);
    else if (kind === 'sottosegretario') next = { ...next, game: { ...next.game, flags: { ...next.game.flags, scenarioOffice: null } } };
    const result = recordResignation({ game: next.game, stats: statsOf(next), parliament: next.parliament }, gameEnv(next), post, { leaveRole: kind === 'partito' });
    state = applyGameResult(next, result.ctx, `Ti sei dimesso: ${post.label}`, []);
    persist(); emit();
    return { resigned: post.id, label: post.label };
  },
  // What leaving the party does, read from the state BEFORE the player confirms (never invented: each line is something quitParty / the «party-left» special really does).
  leavePartyPreview() {
    const game = state.game, party = game?.party;
    if (!party) return null;
    const lines = [];
    const roles = playerRoles(state);
    const posts = Object.keys(game.appointments ?? {}).length;
    const internal = roles.secretary ? 'Lasci anche la segreteria: il partito sceglierà un nuovo segretario.' : (party.rank ?? 0) > 0 || party.affiliation === 'founder' ? `Perdi l’incarico interno («${party.rankTitle}») e il sostegno interno costruito finora (${Math.round(party.support ?? 0)}).` : 'Perdi la tessera e il sostegno interno costruito finora.';
    lines.push(internal);
    if (posts) lines.push(posts === 1 ? 'L’incarico che hai assegnato si chiude: era del partito. Chi lo ricopriva resta tra le persone attorno a te.' : `I ${posts} incarichi che hai assegnato si chiudono: erano del partito. Chi li ricopriva resta tra le persone attorno a te.`);
    if (game.relations?.some(item => item.id === 'leadership')) lines.push('Il rapporto con la leadership del partito si chiude.');
    lines.push('Diventi indipendente: nessuna lista di partito, nessuna candidatura interna, nessuna corrente.');
    const alliance = (state.world?.alliances ?? []).find(item => item.status === 'active' && item.withPlayer);
    if (alliance) lines.push('Il tuo partito resta nell’alleanza, ma tu non la rappresenti più: per candidarti con quei partner dovrai riaderire o trattare da indipendente.');
    if (state.parliament?.player?.groupId || (localOf(state).institutions ?? []).some(item => item.status === 'active')) lines.push('Il mandato è tuo, non del partito: i tuoi seggi e incarichi nelle istituzioni restano. Per lasciarli servono le dimissioni da quella carica (Carriera › Incarichi e poteri).');
    lines.push('Costo: +2 notorietà, −1 influenza. Chi cambia partito riparte con meno fiducia nel nuovo (sostegno iniziale 40, meno 5 per ogni partito già lasciato, minimo 20).');
    return { label: party.label, lines, past: (game.pastParties ?? []).length };
  },
  leaveParty() {
    const label = state.game.party?.label ?? 'il partito';
    const result = quitParty({ game: state.game, stats: statsOf(state), parliament: state.parliament }, gameEnv(state));
    remember(result.ctx.game, { date: state.clock.currentDate, kind: 'cambio-partito', text: `Hai lasciato ${label}`, weight: 1.2 });
    return commitGame({ ...result, specials: [{ type: 'party-left' }] }, 'Hai lasciato il partito');
  },

  // ---------- the President of the Republic ----------
  // The election (the player as elector, leader of a force or candidate) and the office (the player as President).
  presidencyView() {
    const presidency = presidencyOf(state);
    const election = presidency.election;
    const date = state.clock.currentDate;
    const eligibility = presidentialEligibilityOf(state);
    const role = election ? presidentialRole(state, election.number, { blocs: election.blocs }, presidentialDelegate(state, election.number)) : null;
    const schedule = presidencySchedule(presidency.incumbent);
    return { presidency, election, eligibility, role, schedule, projection: election ? projection(election) : null, standing: state.game ? presidentialStanding(state, presidency) : null, semester: whiteSemester(presidency.incumbent, date, state.national?.legislature?.naturalEnd ?? null), isPlayer: presidentIsPlayer(state) };
  },
  presidentialCandidacy() {
    const presidency = presidencyOf(state);
    if (!presidency.election || presidency.election.phase === 'conclusa') throw new Error('Non c’è un’elezione del Presidente in corso.');
    const eligibility = presidentialEligibilityOf(state);
    if (!eligibility.eligible) throw new Error(eligibility.problems[0]);
    const role = presidentialRole(state, presidency.election.number, { blocs: presidency.election.blocs }, presidentialDelegate(state, presidency.election.number));
    const next = declareCandidacy(presidency, { date: state.clock.currentDate, standing: presidentialStanding(state, presidency), label: playerOf(state)?.displayName ?? 'Il tuo nome', sponsored: role.leader || (state.game.party?.rank ?? 0) >= 4, acclaim: presidency.incumbent.kind === 'giocatore' ? Math.max(0, ((presidency.incumbent.credit ?? 0) - 50) * 0.55) : 0 });
    state = { ...state, game: withoutPresidentialAsks(state.game, ['quirinale-candidatura', 'quirinale-rielezione']), presidency: next, ui: { ...state.ui, toast: 'Il tuo nome entra tra i candidati al Quirinale' } };
    persist(); emit();
    return next;
  },
  presidentialWithdraw() {
    const presidency = withdrawCandidacy(presidencyOf(state), { date: state.clock.currentDate });
    state = { ...state, presidency, ui: { ...state.ui, toast: 'Candidatura ritirata' } };
    persist(); emit();
    return presidency;
  },
  // A move in the negotiations: sponsor a name, veto one, strike a deal with another force (a day of work and capital).
  presidentialMove(kind, { candidateId = null, blocId = null } = {}) {
    const presidency = presidencyOf(state);
    const election = presidency.election;
    if (!election || election.phase === 'conclusa') throw new Error('Non c’è un’elezione del Presidente in corso.');
    const role = presidentialRole(state, election.number, { blocs: election.blocs }, presidentialDelegate(state, election.number));
    const costs = { sponsor: 2, veto: 3, deal: 3 };
    if (!costs[kind]) throw new Error('Mossa non valida.');
    if (kind !== 'deal' && !role.leader) throw new Error('Solo il segretario di un partito con i suoi grandi elettori guida la linea al Quirinale.');
    if (kind === 'deal' && !role.leader && !role.elector && !role.delegate) throw new Error('Per trattare serve essere un grande elettore.');
    if (!election.player.blocId) throw new Error('Non sei parte di un gruppo dell’assemblea.');
    if ((state.game.resources.politicalCapital ?? 0) < costs[kind]) throw new Error(`Servono ${costs[kind]} punti di capitale politico.`);
    let next = withTime(1);
    const date = next.clock.currentDate;
    const rand = seededRandom(`${next.career.id}|${kind}|${candidateId}|${blocId}|${date}|${election.ballots.length}|${election.player.actions ?? 0}`);
    let toast;
    let result;
    if (kind === 'sponsor') { result = sponsorCandidate(presidency, { date, candidateId, rand }); toast = `Sostieni ${shortName(election.candidates.find(item => item.id === candidateId)?.label)}${result.followed.length ? `: si accodano ${result.followed.length} forze` : ''}`; }
    else if (kind === 'veto') {
      result = vetoCandidate(presidency, { date, candidateId }); toast = 'Veto posto';
      if (next.world) next = { ...next, world: applyWorldSignals(next.world, result.sponsors.map(id => ({ type: 'relation', partyId: id, delta: -3 })), date) };
    } else {
      const own = election.blocs.find(item => item.id === election.player.blocId);
      const target = election.blocs.find(item => item.id === blocId);
      const ties = own?.partyId && target?.partyId ? next.world?.ties?.[[own.partyId, target.partyId].sort().join('|')] ?? 0 : 0;
      result = dealWithBloc(presidency, { date, blocId, candidateId, ties, rand }); toast = result.accepted ? `${result.target.label} è disponibile: ti chiederà qualcosa in cambio` : `${result.target.label} prende tempo`;
    }
    const game = withoutPresidentialAsks(deepCopy(next.game), kind === 'deal' ? [] : ['quirinale-trattative', 'quirinale-linea']);
    game.resources.politicalCapital = Math.max(0, game.resources.politicalCapital - costs[kind]);
    state = { ...next, game, presidency: result.presidency, parliament: withCapital(next.parliament, game), ui: { ...next.ui, toast } };
    persist(); emit();
    return result;
  },
  // The line of the force (the leader) or the own paper in the secret ballot (an elector).
  presidentialLine(line) {
    const presidency = presidencyOf(state);
    const election = presidency.election;
    if (!election || election.phase === 'conclusa') throw new Error('Non c’è un’elezione del Presidente in corso.');
    const role = presidentialRole(state, election.number, { blocs: election.blocs }, presidentialDelegate(state, election.number));
    if (!role.leader) throw new Error('Solo chi guida una forza decide la sua linea.');
    if (line && line !== 'bianca' && !election.candidates.some(item => item.id === line && !item.withdrawn)) throw new Error('Scegli un candidato ancora in corsa.');
    const next = setPlayerLine(presidency, line === 'bianca' ? { kind: 'bianca' } : line ? { kind: 'candidato', candidateId: line } : null);
    state = { ...state, game: withoutPresidentialAsks(state.game, ['quirinale-trattative', 'quirinale-linea']), presidency: next, ui: { ...state.ui, toast: 'Linea del gruppo aggiornata' } };
    persist(); emit();
    return next;
  },
  presidentialVote(vote) {
    const presidency = presidencyOf(state);
    const election = presidency.election;
    if (!election || election.phase === 'conclusa') throw new Error('Non c’è un’elezione del Presidente in corso.');
    const role = presidentialRole(state, election.number, { blocs: election.blocs }, presidentialDelegate(state, election.number));
    if (!role.elector && !role.delegate) throw new Error('Non sei un grande elettore: serve un seggio in Parlamento o un incarico di delegato regionale.');
    const next = setPresidentialVote(presidency, vote);
    state = { ...state, game: withoutPresidentialAsks(state.game, ['quirinale-scrutinio']), presidency: next, ui: { ...state.ui, toast: 'Il tuo voto segreto per il prossimo scrutinio è registrato' } };
    persist(); emit();
    return next;
  },
  // The activities of the President: days of work with effects on credit, stability and mood.
  presidentActivity(activityId, target = null) {
    if (!presidentIsPlayer(state)) throw new Error('Solo il Presidente della Repubblica può farlo.');
    const activity = PRESIDENT_ACTIVITIES.find(item => item.id === activityId);
    if (!activity) throw new Error('Attività non riconosciuta.');
    const presidency = presidencyOf(state);
    const week = state.game.week.index;
    const problem = presidentActivityProblem(presidency.incumbent, activity, { week, ap: state.game.week.ap, crisis: politicalCrisis(state.parliament) }) ?? costProblem(state.game, { capital: activity.cost.capital ?? 0 });
    if (problem) throw new Error(problem);
    if (activity.target === 'region' && !ITALIAN_REGIONS.includes(target)) throw new Error('Scegli una regione.');
    let next = withTime(activity.cost.ap ?? 0);
    const date = next.clock.currentDate;
    const effects = presidentActivityEffects(activity);
    const game = deepCopy(next.game);
    if (activity.cost.capital) game.resources.politicalCapital = Math.max(0, game.resources.politicalCapital - activity.cost.capital);
    next = { ...next, game, parliament: withCapital(next.parliament, game) };
    let updated = applyPresidentCredit(presidency, effects.credit, { date, act: activity.id, text: activity.label });
    updated = { ...updated, incumbent: { ...updated.incumbent, actions: { ...(updated.incumbent.actions ?? {}), [activity.id]: week } } };
    // A message to the Chambers is a request on a subject: it is checked later against what the Chambers really approve.
    if (activity.id === 'messaggio') {
      const topic = areaOf(next.society?.issues?.[0]?.topic)?.id ?? 'pa';
      updated = addLedger(updated, { kind: 'messaggio', act: 'messaggio', date, week, dueWeek: week + 8, area: topic });
    }
    // The commitments with a check weeks later (a mediation: did the Government hold? a delegation: did the relations bear fruit?).
    if (activity.ledger) updated = addLedger(updated, { kind: activity.ledger.kind, act: activity.id, date, week, dueWeek: week + (activity.ledger.weeks ?? 8), ...(activity.ledger.kind === 'garanzia' ? { baseline: Math.max(0, Math.round((next.parliament?.government?.stability ?? 50) - 2)) } : {}), ...(activity.ledger.partner ? { partner: activity.ledger.partner } : {}) });
    next = { ...next, presidency: updated };
    const government = next.parliament?.government;
    if (government && ['active', 'crisis'].includes(government.status) && effects.stability) next = { ...next, parliament: { ...next.parliament, government: { ...government, stability: clampTo((government.stability ?? 50) + effects.stability, 0, 100) } } };
    if (next.society && effects.mood) next = { ...next, society: mediaEvent(next.society, { outletId: 'tv-nazionale', tone: effects.mood > 0 ? 1 : -0.6, intensity: 0.8, headline: `Il Presidente della Repubblica: ${activity.label.toLowerCase()}`, date, week }) };
    if (next.society && activity.target === 'region') next = { ...next, society: regionAttention(next.society, target, 0.8) };
    const stats = statsOf(next);
    const changed = Object.fromEntries(Object.entries(effects.stats ?? {}).map(([metric, value]) => [metric, roundStat((stats[metric] ?? 50) + value)]));
    if (Object.keys(changed).length) next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, ...changed }) } };
    state = { ...next, ui: { ...next.ui, toast: `${activity.label}: fatto` } };
    persist(); emit();
    return effects;
  },
  // Art. 74: a law approved by the Chambers is sent back to them once, with a message, before it is promulgated.
  presidentReturnLaw(lawId) {
    if (!presidentIsPlayer(state)) throw new Error('Solo il Presidente della Repubblica può rinviare una legge alle Camere.');
    const law = returnableLaw(state, lawId);
    const next = withTime(1);
    const date = state.clock.currentDate;
    let s = returnLawTo(next, lawId, date);
    const presidency = presidencyOf(s);
    let updated = applyPresidentCredit(presidency, 1.5, { date, act: 'rinvio', text: `Hai rinviato alle Camere “${law.title}”` });
    updated = addLedger(updated, { kind: 'rinvio', act: 'rinvio', date, week: s.game.week.index, dueWeek: s.game.week.index + 6, lawId, base: (s.parliament.laws.find(item => item.id === lawId)?.amendments ?? []).length });
    const game = deepCopy(s.game);
    remember(game, { date, kind: 'decisione', text: `Hai rinviato alle Camere la legge “${law.title}”`, weight: 1 });
    state = { ...s, game, presidency: updated, ui: { ...s.ui, toast: 'Legge rinviata alle Camere: gli effetti si fermano e si rivota tra due settimane' } };
    persist(); emit();
    return law;
  },
  // Art. 88: the President can dissolve the Chambers (not in the last six months of the term, unless they end too).
  presidentDissolve() {
    if (!presidentIsPlayer(state)) throw new Error('Solo il Presidente della Repubblica può sciogliere le Camere.');
    const presidency = presidencyOf(state);
    const date = state.clock.currentDate;
    const semester = whiteSemester(presidency.incumbent, date, state.national?.legislature?.naturalEnd ?? null);
    if (semester.active) throw new Error(`Sei nel semestre bianco (dal ${formatDate(semester.since)}): il Presidente non può sciogliere le Camere.`);
    // the same rule the simulated President follows in a crisis (the formation of a Government, weekly step): the Chambers are not dissolved when the electoral calendar cannot give the country a
    // vote soon (a round just held or under way keeps its distance); the consultations go on instead
    const wait = dissolutionWait(state.game, date);
    if (wait > CALENDAR_RULES.dissolveWithinDays) throw new Error(`Le Camere non possono essere sciolte ora: il calendario elettorale non consente di votare prima di ${wait} giorni. Prosegui le consultazioni o affida un incarico.`);
    const government = state.parliament?.government;
    const open = government && ['fallen', 'caretaker', 'crisis'].includes(government.status);
    if (!open && !(state.national?.formation && !['completata', 'fallita'].includes(state.national.formation.phase))) throw new Error('Le Camere hanno una maggioranza che governa: non c’è ragione di scioglierle (servono una crisi di governo senza soluzione o consultazioni fallite).');
    const next = withTime(1);
    let s = { ...next, game: scheduleEarlyElection(next.game, date) };
    const formation = s.national?.formation;
    if (formation && !['completata', 'fallita'].includes(formation.phase)) s = { ...s, national: nationalHistory({ ...s.national, formation: { ...formation, phase: 'fallita', presidentChoice: 'dissolve' } }, date, 'formazione', 'Il Presidente scioglie le Camere: si torna al voto.') };
    if (s.world) s = { ...s, world: addWorldEffects(s.world, [], date, { title: 'Sciolte le Camere: si torna al voto', body: 'Il Presidente della Repubblica scioglie le Camere e indice elezioni anticipate (simulazione).', icon: 'alert', tone: 'bad' }) };
    const updated = applyPresidentCredit(presidency, -2, { date, act: 'scioglimento', text: 'Hai sciolto le Camere' });
    const game = deepCopy(s.game);
    remember(game, { date, kind: 'decisione', text: 'Hai sciolto le Camere', weight: 1.5 });
    state = { ...s, game, presidency: { ...updated, incumbent: { ...updated.incumbent, dissolutions: (updated.incumbent.dissolutions ?? 0) + 1 } }, ui: { ...s.ui, toast: 'Camere sciolte: si va alle elezioni anticipate' } };
    persist(); emit();
    return state;
  },
  // Art. 59: up to five senators for life named by the President for outstanding merits (here a prestige gesture).
  presidentLifeSenator(profile = 'scienza') {
    if (!presidentIsPlayer(state)) throw new Error('Solo il Presidente della Repubblica nomina i senatori a vita.');
    const presidency = presidencyOf(state);
    const named = presidency.incumbent.lifeSenators ?? [];
    const date = state.clock.currentDate;
    if (named.length >= PRESIDENCY_RULES.lifeSenatorLimit) throw new Error(`Hai già nominato ${PRESIDENCY_RULES.lifeSenatorLimit} senatori a vita: è il massimo previsto.`);
    if (named.at(-1) && elapsedDays(named.at(-1).date, date) < 365) throw new Error('Una nomina all’anno: aspetta.');
    const labels = { scienza: 'Una figura (simulata) della scienza', arte: 'Una figura (simulata) dell’arte e della cultura', impresa: 'Una figura (simulata) dell’impresa e del lavoro', servizio: 'Una figura (simulata) del servizio pubblico' };
    if (!labels[profile]) throw new Error('Scegli un profilo per la nomina.');
    const next = withTime(1);
    const updated = applyPresidentCredit(presidency, 3, { date, act: 'senatore-a-vita', text: `${labels[profile]} nominata senatore a vita` });
    const game = deepCopy(next.game);
    remember(game, { date, kind: 'decisione', text: `Hai nominato senatore a vita ${labels[profile].toLowerCase()}`, weight: 0.8 });
    let s = { ...next, game, presidency: { ...updated, incumbent: { ...updated.incumbent, lifeSenators: [...named, { profile, label: labels[profile], date }] } } };
    if (s.society) s = { ...s, society: mediaEvent(s.society, { outletId: 'quotidiani', tone: 1, intensity: 0.8, headline: `Il Presidente nomina senatore a vita: ${labels[profile].toLowerCase()}`, date, week: game.week.index }) };
    state = { ...s, ui: { ...s.ui, toast: 'Nuovo senatore a vita (figura simulata)' } };
    persist(); emit();
    return labels[profile];
  },
  // Art. 86: resigning opens a new election within fifteen days; the President of the Senate acts meanwhile.
  presidentResign() {
    if (!presidentIsPlayer(state)) throw new Error('Solo il Presidente della Repubblica può dimettersi.');
    const date = state.clock.currentDate;
    let s = { ...state, presidency: resignPresidency(presidencyOf(state), { date }) };
    s = endPresidency(s, { date, reason: 'Dimissioni anticipate' });
    state = s;
    persist(); emit();
    return state;
  },

  // ---------- parliament ----------
  setParliamentaryGroups(realGroups = []) {
    realParliamentaryGroups = realGroups.filter(group => group?.source === DATA_SOURCES.REAL && group.verified === true);
  },
  initializeParliament(realGroups = []) {
    const groups = realGroups.filter(group => group?.source === DATA_SOURCES.REAL && group.verified === true);
    if (groups.length) realParliamentaryGroups = groups;
    if (!groups.length) return state.parliament;
    const player = playerOf(state);
    const context = state.career.parliamentContext ?? null;
    const chamber = context?.chamber ?? null;
    let parliament = normalizeParliamentState(state.parliament);
    const hasChambers = parliament?.chambers.camera.groups.length && parliament.chambers.senato.groups.length;
    if (!hasChambers) {
      parliament = createParliamentState({ career: { ...state.career, parliamentContext: context }, player, groups, currentDate: state.clock.currentDate, politicalCapital: state.game?.resources.politicalCapital ?? playerStat(state, 'influence'), referenceGovernment });
    } else if (referenceGovernment && neverHadGovernment(parliament)) {
      // Saves made before the Government in office existed at the start find it now.
      parliament = createReferenceGovernment(parliament, referenceGovernment, state.clock.currentDate);
      state = { ...state, parliament: withCapital(parliament, state.game) };
      timelineBase = state;
      if (state.career.status !== 'demo') persist();
      emit();
      return state.parliament;
    } else if (chamber && parliament.player?.chamber !== chamber) {
      parliament = enterParliament(parliament, { politicianId: player?.id ?? null, chamber, groupId: context.groupId ?? null, territoryName: context.territoryName ?? player?.region ?? null, currentDate: state.clock.currentDate });
    } else if (!chamber && parliament.player) {
      parliament = leaveParliament(parliament, state.clock.currentDate, 'Mandato non più attivo nella carriera');
    } else {
      if (parliament !== state.parliament) state = { ...state, parliament: withCapital(parliament, state.game) };
      return state.parliament;
    }
    return applyParliamentUpdate(state, withCapital(parliament, state.game), state.ui.toast ?? null).parliament;
  },
  contestCommitteeRole() {
    const next = withTime(PARLIAMENT_TIME_COSTS.contestRole);
    // The same factors as every promotion (progression-engine), drawn from the career's own sequence.
    const factors = progressionFactors({ game: next.game, stats: statsOf(state), parliament: next.parliament });
    const rolls = [rollFor(next), rollFor({ ...next, game: { ...next.game, rngState: (next.game?.rngState ?? 1) * 7 + 13, week: next.game?.week } })];
    const result = contestCommitteeRole(next.parliament, next.clock.currentDate, playerStats(state), { roll: rolls[0], roll2: rolls[1], factors });
    const player = playerOf(state);
    const open = result.appointment ? [{ id: roleOfficeId(result.appointment), title: `${result.appointment.title} (scenario)`, institution: chamberInstitution(state.parliament.player.chamber), politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: next.clock.currentDate }] : [];
    const deltas = { promosso: { influence: 2, reputation: 1, notoriety: 1 }, 'incarico-inferiore': { influence: 0.5 }, stallo: { influence: -0.5 }, 'sconfitta-interna': { influence: -1, reputation: -0.5 }, retrocessione: { influence: -2, reputation: -1 } }[result.outcome] ?? {};
    return applyParliamentUpdate(next, result.parliament, `${result.label}: ${result.role.title}`, deltas, { open });
  },
  joinParliamentaryGroup(groupId) {
    if (!state.parliament) throw new Error('Carica prima i dati delle Camere e dei gruppi.');
    const next = withTime(PARLIAMENT_TIME_COSTS.joinGroup);
    const changing = Boolean(state.parliament.player?.groupId);
    const parliament = assignPlayerGroup(next.parliament, groupId, next.clock.currentDate);
    return applyParliamentUpdate(next, parliament, changing ? 'Cambio di gruppo registrato' : 'Gruppo di riferimento aggiornato', changing ? { reputation: -2, influence: -1 } : { influence: 1 });
  },
  proposeLaw(draft) {
    if (!canManageParliament(state.parliament)) throw new Error('Per presentare una legge devi avere un percorso parlamentare e un gruppo di riferimento.');
    // The content is part of the bill: area, instrument, scale, cover, territory and beneficiaries.
    const design = measureDesign({ ...(draft.policy ?? {}), area: draft.policy?.area ?? draft.category });
    const next = withTime(PARLIAMENT_TIME_COSTS.proposeLaw);
    const result = proposeLaw(next.parliament, { ...draft, category: design ? AREA_BY_ID[design.area].label : draft.category, policy: design, currentDate: next.clock.currentDate });
    // A simulated amendment to a real act keeps the act's verified identity, never its content.
    const reference = draft.realReference?.source === DATA_SOURCES.REAL && draft.realReference.verified === true ? { ...draft.realReference } : null;
    const parliament = reference ? { ...result.parliament, laws: result.parliament.laws.map(law => law.id === result.law.id ? { ...law, realReference: reference } : law) } : result.parliament;
    applyParliamentUpdate(next, parliament, reference ? 'Proposta depositata: modifica simulata di un atto reale' : 'Proposta depositata', { experience: 0.5, influence: 0.5 });
    return parliament.laws.find(law => law.id === result.law.id);
  },
  // ---- activities with the allies ----
  allyActivityKinds() { return ALLY_ACTIVITIES; },
  allyActivities() { return allyActivitiesOf(state.game); },
  allyActivityOdds(kindId, partnerId = null) {
    const alliance = playerAlliance(state.world);
    if (!alliance) return null;
    const ctx = allyContext(state, { allianceId: alliance.id, partnerId });
    return { ...allyActivityOdds(kindId, ctx), cohesion: ctx.cohesion, relation: Math.round(ctx.relation), compatibility: Math.round(ctx.compatibility * 100) / 100 };
  },
  startAllyActivity(kindId, partnerId = null) {
    requireCareer();
    if (!state.game?.party) throw new Error('Serve un partito per fare attività con gli alleati.');
    requireSecretary();
    const alliance = playerAlliance(state.world);
    if (!alliance) throw new Error('Non hai un’alleanza o una coalizione: nessun alleato con cui fare qualcosa.');
    const kind = ALLY_ACTIVITIES[kindId];
    if (!kind) throw new Error('Attività non valida.');
    if (partnerId && !alliance.partyIds.includes(partnerId)) throw new Error('Questo partito non è nel tuo accordo.');
    const game = deepCopy(state.game);
    if (game.resources.funds < kind.cost.funds) throw new Error(`Servono ${kind.cost.funds} € di fondi.`);
    if (game.resources.politicalCapital < kind.cost.capital) throw new Error(`Servono ${kind.cost.capital} punti di capitale politico.`);
    const item = startAllyActivity(allyActivitiesOf(game), { kindId, allianceId: alliance.id, partnerId, date: state.clock.currentDate, week: game.week.index });
    game.resources = { ...game.resources, funds: game.resources.funds - kind.cost.funds, politicalCapital: game.resources.politicalCapital - kind.cost.capital };
    game.allyActivities = [item, ...allyActivitiesOf(game)];
    const spent = spendTime(game, kind.cost.days);
    state = { ...state, game: spent, parliament: withCapital(state.parliament, spent), ui: { ...state.ui, toast: `${kind.label}: avviata (${kind.weeks} ${kind.weeks === 1 ? 'settimana' : 'settimane'})` } };
    persist(); emit();
    return item;
  },
  // ---- referendums ----
  referendums() { return referendumsOf(state.game); },
  referendumTargets() { return referendumTargets(state); },
  referendumCheck(draft) { const target = referendumTargets(state).find(item => item.statuteId === draft?.statuteId); return target ? referendumEligibility(target, draft) : { ok: false, excluded: [], problems: ['Scegli la legge da abrogare tra quelle in vigore.'], text: '', clarity: 0, homogeneity: 0, quality: 0 }; },
  referendumRules() { const { ABROGATIVE, CONSTITUTIONAL, CAMPAIGN_ACTIONS, COUNCIL_ROUTE } = late.referendum(); return { ABROGATIVE, CONSTITUTIONAL, CAMPAIGN_ACTIONS, COUNCIL_ROUTE }; },
  constitutionalReforms() { return state.parliament?.constitutionalReforms ?? []; },
  startReferendum(draft) {
    requireCareer();
    const game = deepCopy(state.game);
    const date = state.clock.currentDate;
    const target = referendumTargets(state).find(item => item.statuteId === draft?.statuteId);
    if (!target) throw new Error('Scegli la legge da abrogare tra quelle in vigore.');
    if (target.taken) throw new Error('Per questa legge c’è già una richiesta di referendum in corso.');
    referendumBan(game, target, date);
    if (referendumsOf(game).filter(item => item.kind === 'abrogativo' && referendumActive(item)).length >= 2) throw new Error('Hai già due richieste di referendum in corso: concludine una prima.');
    const ref = createAbrogative(draft, { target, date, id: `referendum-${game.week.index}-${referendumsOf(game).length + 1}` });
    if (draft.route === 'firme') {
      if (initiativesOf(game).filter(item => initiativeActive(item) && item.kind === 'referendum').length >= 2) throw new Error('Hai già due raccolte di firme per referendum: concludine una prima.');
      const ini = createInitiative({ title: ref.question.slice(0, 160), area: AREA_BY_ID[target.area]?.id ?? null, articles: [], kind: 'referendum' }, { date, funds: game.resources.funds, home: playerOf(state)?.region ?? null, id: `iniziativa-${game.week.index}-${initiativesOf(game).length + 1}` });
      game.resources = { ...game.resources, funds: game.resources.funds - ini.spent };
      game.initiatives = [ini, ...initiativesOf(game)];
      ref.initiativeId = ini.id;
    } else {
      if (game.resources.funds < late.referendum().COUNCIL_ROUTE.cost.funds || game.resources.politicalCapital < late.referendum().COUNCIL_ROUTE.cost.capital) throw new Error(`Per chiedere il referendum ai Consigli regionali servono ${COUNCIL_ROUTE.cost.funds} € e ${COUNCIL_ROUTE.cost.capital} di capitale politico.`);
      game.resources = { ...game.resources, funds: game.resources.funds - late.referendum().COUNCIL_ROUTE.cost.funds, politicalCapital: game.resources.politicalCapital - late.referendum().COUNCIL_ROUTE.cost.capital };
    }
    game.referendums = [ref, ...referendumsOf(game)];
    remember(game, { date, kind: 'referendum-richiesta', text: `Richiesto il referendum abrogativo: ${ref.question}`, weight: 0.8 });
    state = { ...state, game, ui: { ...state.ui, toast: draft.route === 'firme' ? 'Raccolta di 500.000 firme aperta' : 'Richiesta ai Consigli regionali aperta' } };
    persist(); emit();
    return ref;
  },
  // The signatures of a referendum collection opened from the initiatives page are not a referendum yet: they need a law to repeal. This ties such a collection to a law in force and opens the real abrogative procedure
  // (the weekly step then files the request when the collection deposits, or closes the procedure if it fails), so nothing stops after the signatures.
  linkReferendumCollection(initiativeId, draft = {}) {
    requireCareer();
    const game = deepCopy(state.game);
    const date = state.clock.currentDate;
    const ini = initiativesOf(game).find(item => item.id === initiativeId);
    if (!ini || ini.kind !== 'referendum') throw new Error('Questa non è una raccolta di firme per un referendum.');
    if (referendumsOf(game).some(item => item.initiativeId === ini.id)) throw new Error('Questa raccolta è già collegata a un referendum.');
    if (!['raccolta', 'verifica', 'depositata'].includes(ini.status)) throw new Error('La raccolta è conclusa senza esito: non si può più collegare a un referendum.');
    const target = referendumTargets(state).find(item => item.statuteId === draft?.statuteId);
    if (!target) throw new Error('Scegli la legge da abrogare tra quelle in vigore.');
    if (target.taken) throw new Error('Per questa legge c’è già una richiesta di referendum in corso.');
    referendumBan(game, target, date);
    const ref = createAbrogative({ ...draft, route: 'firme' }, { target, date, id: `referendum-${game.week.index}-${referendumsOf(game).length + 1}` });
    ref.initiativeId = ini.id;
    game.referendums = [ref, ...referendumsOf(game)];
    remember(game, { date, kind: 'referendum-richiesta', text: `Collegata la raccolta di firme alla richiesta di referendum abrogativo: ${ref.question}`, weight: 0.8 });
    state = { ...state, game, ui: { ...state.ui, toast: 'Raccolta collegata al referendum abrogativo' } };
    persist(); emit();
    return ref;
  },
  askReferendumCouncils(id, regions) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = referendumsOf(game).find(item => item.id === id);
    if (!current) throw new Error('Referendum non trovato.');
    const weights = Object.fromEntries(Object.entries(state.society?.regions ?? {}).map(([name, region]) => [name, Math.max(0, Math.min(1, (state.game?.party?.support ?? 30) / 100 + (name === playerOf(state)?.region ? 0.15 : 0)))]));
    const out = askCouncils(current, { regions, weights, date: state.clock.currentDate, week: game.week.index });
    game.referendums = referendumsOf(game).map(item => item.id === id ? out.referendum : item);
    state = { ...state, game, ui: { ...state.ui, toast: out.done ? 'Cinque Consigli regionali hanno approvato: richiesta in Cassazione' : `Consigli regionali: ${out.approved.length} su 5` } };
    persist(); emit();
    return out.referendum;
  },
  supportReferendum(id, side) {
    requireCareer();
    if (!['si', 'no'].includes(side)) throw new Error('Scegli se sostenere il SÌ o il NO.');
    const game = deepCopy(state.game);
    const current = referendumsOf(game).find(item => item.id === id);
    if (!current || !referendumActive(current)) throw new Error('Referendum non in corso.');
    if (current.side && current.side !== side && current.phase === 'campagna') throw new Error('Hai già scelto da che parte stare: cambiare a campagna in corso non è credibile.');
    const next = { ...current, side, steps: [{ date: state.clock.currentDate, text: `Il giocatore si schiera per il ${side === 'si' ? 'SÌ' : 'NO'}.`, phase: current.phase }, ...(current.steps ?? [])] };
    game.referendums = referendumsOf(game).map(item => item.id === id ? next : item);
    state = { ...state, game, ui: { ...state.ui, toast: `Ti schieri per il ${side === 'si' ? 'SÌ' : 'NO'}` } };
    persist(); emit();
    return next;
  },
  referendumAction(id, actionId) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = referendumsOf(game).find(item => item.id === id);
    if (!current) throw new Error('Referendum non trovato.');
    const action = late.referendum().CAMPAIGN_ACTIONS[actionId];
    if (!action) throw new Error('Azione non valida.');
    if (game.resources.funds < action.cost.funds) throw new Error(`Servono ${action.cost.funds} € di fondi.`);
    if (game.resources.politicalCapital < action.cost.capital) throw new Error('Capitale politico insufficiente.');
    const out = referendumCampaignAction(current, actionId, { week: game.week.index, side: current.side });
    game.resources = { ...game.resources, funds: game.resources.funds - action.cost.funds, politicalCapital: game.resources.politicalCapital - action.cost.capital };
    game.referendums = referendumsOf(game).map(item => item.id === id ? out.referendum : item);
    const spent = spendTime(game, action.cost.days);
    state = { ...state, game: spent, parliament: withCapital(state.parliament, spent), ui: { ...state.ui, toast: out.text } };
    persist(); emit();
    return out;
  },
  revisionTopics() { return late.referendum().REVISION_TOPICS; },
  // The player proposes a revision of the Constitution (art. 138): only a member of Parliament, one at a time, with political capital; the iter is the one of every revision (two deliberations three months apart, the request of the referendum, the campaign, the vote).
  proposeRevision(draft = {}) {
    requireCareer();
    if (!state.parliament?.player?.groupId) throw new Error('Una revisione costituzionale la propone un parlamentare: serve un seggio alla Camera o al Senato.');
    const game = deepCopy(state.game);
    if (referendumsOf(game).some(item => item.kind === 'costituzionale' && referendumActive(item))) throw new Error('C’è già una revisione costituzionale in corso: concludila prima.');
    const title = String(draft.custom ?? '').trim() || String(draft.topic ?? '').trim();
    if (title.length < 10 || title.length > 140) throw new Error('Scegli un tema o scrivi un titolo di almeno 10 caratteri.');
    if (game.resources.politicalCapital < 5) throw new Error('Servono 5 punti di capitale politico per proporre una revisione costituzionale.');
    const date = state.clock.currentDate;
    const description = String(draft.description ?? '').trim().slice(0, 600);
    const record = { id: `revisione-giocatore-${game.week.index}`, kind: 'costituzionale', title, ...(description ? { description } : {}), status: 'in-corso', phase: 'prima', createdAt: date, createdWeek: game.week.index, side: 'si', proposedBy: 'giocatore', deliberations: [], councils: { required: 5, approved: [], refused: [] }, request: null, firstAt: new Date(Date.parse(`${date}T12:00:00Z`) + 21 * 86400000).toISOString().slice(0, 10), source: 'simulazione', steps: [{ date, text: `Presenti la revisione costituzionale «${title}» (art. 138 Cost.): servono due deliberazioni per Camera a distanza di tre mesi.`, phase: 'prima' }] };
    game.resources = { ...game.resources, politicalCapital: game.resources.politicalCapital - 5 };
    game.referendums = [record, ...referendumsOf(game)];
    remember(game, { date, kind: 'revisione-proposta', text: `Proposta la revisione costituzionale «${title}».`, weight: 1 });
    state = { ...state, game, ui: { ...state.ui, toast: 'Revisione costituzionale presentata' } };
    persist(); emit();
    return record;
  },
  startConstitutionalCollection(id) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = referendumsOf(game).find(item => item.id === id);
    if (!current || current.kind !== 'costituzionale' || current.phase !== 'richiesta' || current.request) throw new Error('Non si può aprire ora una raccolta per questa riforma.');
    if (initiativesOf(game).some(item => item.constitutionalFor === id && initiativeActive(item))) throw new Error('La raccolta è già aperta.');
    if (initiativesOf(game).filter(item => initiativeActive(item) && item.kind === 'referendum').length >= 2) throw new Error('Hai già due raccolte di firme per referendum: concludine una prima.');
    const ini = { ...createInitiative({ title: `Referendum sulla riforma costituzionale «${current.title}»`.slice(0, 160), area: null, articles: [], kind: 'referendum' }, { date: state.clock.currentDate, funds: game.resources.funds, home: playerOf(state)?.region ?? null, id: `iniziativa-${game.week.index}-${initiativesOf(game).length + 1}` }), constitutionalFor: id };
    game.resources = { ...game.resources, funds: game.resources.funds - ini.spent };
    game.initiatives = [ini, ...initiativesOf(game)];
    state = { ...state, game, ui: { ...state.ui, toast: 'Raccolta di 500.000 firme aperta' } };
    persist(); emit();
    return ini;
  },
  requestConstitutionalReferendum(id, route, regions = []) {
    requireCareer();
    const game = deepCopy(state.game);
    const current = referendumsOf(game).find(item => item.id === id);
    if (!current || current.kind !== 'costituzionale') throw new Error('Riforma costituzionale non trovata.');
    const backing = referendumBacking(state);
    const weights = Object.fromEntries(Object.entries(state.society?.regions ?? {}).map(([name]) => [name, Math.max(0, Math.min(1, (state.game?.party?.support ?? 30) / 100))]));
    if (route === 'quinto' && !state.parliament?.player?.groupId) throw new Error('La richiesta di un quinto dei membri di una Camera la presenta un parlamentare: non hai un seggio.');
    if (route === 'firme') throw new Error('Per le firme apri la raccolta dalla pagina del referendum: la richiesta parte quando le 500.000 firme sono depositate.');
    const out = requestConstitutional(current, { route, date: state.clock.currentDate, week: game.week.index, opposition: { camera: (1 - backing.camera) * 100, senato: (1 - backing.senato) * 100 }, weights, regions });
    game.referendums = referendumsOf(game).map(item => item.id === id ? out.referendum : item);
    state = { ...state, game, ui: { ...state.ui, toast: out.done ? 'Referendum chiesto' : 'Richiesta non sufficiente' } };
    persist(); emit();
    return out.referendum;
  },
  // The laws in force (the register of the simulated country) and the procedures to change them: a law already approved is never proposed again identical, it is amended or repealed with a bill of its own.
  statutes() { return statutesOfParliament(state.parliament); },
  proposeStatuteChange(statuteId, { mode = 'abrogazione', text = '', patch = null } = {}) {
    requireCareer();
    if (!canManageParliament(state.parliament)) throw new Error('Per presentare una legge devi avere un percorso parlamentare e un gruppo di riferimento.');
    const statute = statutesOfParliament(state.parliament).find(item => item.id === statuteId && item.status === 'vigente');
    if (!statute) throw new Error('Questa legge non è in vigore.');
    if (!['abrogazione', 'modifica'].includes(mode)) throw new Error('Scegli se abrogare o modificare.');
    const field = mode === 'abrogazione' ? 'repeals' : 'amends';
    if ((state.parliament.laws ?? []).some(law => law.policy?.[field] === statute.id && !['approved', 'rejected', 'lapsed'].includes(law.stage))) throw new Error('Per questa legge c’è già un procedimento aperto.');
    const next = withTime(PARLIAMENT_TIME_COSTS.proposeLaw);
    const title = mode === 'abrogazione' ? `Abrogazione di «${statute.title}»` : `Modifica di «${statute.title}»`;
    const patchNote = mode === 'modifica' && cleanStatutePatch(patch).intensity ? ` Nuova portata: ${STATUTE_SCOPE[cleanStatutePatch(patch).intensity]}.` : '';
    const summary = (String(text ?? '').trim().length >= 12 ? String(text).trim() : (mode === 'abrogazione' ? `Si abroga la legge «${statute.title}» approvata il ${statute.approvedAt}.` : `Si modifica la legge «${statute.title}» approvata il ${statute.approvedAt}.`)) + patchNote;
    const result = proposeLaw(next.parliament, { title, category: AREA_BY_ID[statute.area]?.label ?? statute.area, summary, currentDate: next.clock.currentDate, policy: { ...(statute.policy ?? {}), ...(mode === 'modifica' ? cleanStatutePatch(patch) : {}), area: statute.area, [field]: statute.id } });
    applyParliamentUpdate(next, result.parliament, mode === 'abrogazione' ? 'Proposta di abrogazione depositata' : 'Proposta di modifica depositata', { experience: 0.5, influence: 0.5 });
    return result.parliament.laws.find(law => law.id === result.law.id);
  },
  amendLaw(lawId, text) {
    requireOwnLaw(state, lawId);
    const next = withTime(PARLIAMENT_TIME_COSTS.amendLaw);
    return applyParliamentUpdate(next, amendLaw(next.parliament, lawId, text, next.clock.currentDate), 'Emendamento registrato');
  },
  negotiateLaw(lawId, groupId) {
    requireOwnLaw(state, lawId);
    const next = withTime(PARLIAMENT_TIME_COSTS.negotiateLaw);
    const parliament = negotiateLaw(next.parliament, lawId, groupId, next.clock.currentDate, { influence: playerStat(state, 'influence') });
    const refused = parliament.history.at(-1)?.type === 'negoziato-rifiutato';
    return applyParliamentUpdate(next, parliament, refused ? 'Il gruppo rifiuta di trattare: migliora prima i rapporti' : 'Trattativa legislativa aggiornata', refused ? {} : { influence: 0.5 });
  },
  compromiseLaw(lawId) {
    requireOwnLaw(state, lawId);
    const next = withTime(PARLIAMENT_TIME_COSTS.compromiseLaw);
    return applyParliamentUpdate(next, compromiseLaw(next.parliament, lawId, next.clock.currentDate), 'Compromesso registrato');
  },
  advanceLaw(lawId, action) {
    requireOwnLaw(state, lawId);
    // The vote in the player's own Chamber: it opens and waits for the player's ballot (castOpenVote counts it). The day of work is spent when the vote is called.
    const own = state.parliament.laws.find(item => item.id === lawId);
    if (['vote', 'force-vote'].includes(action) && own?.stage === 'amendments' && playerSeatedOn(state.parliament, own)) {
      if (own.floor) return state;
      // the same checks of the count (the phase, the weeks still needed), on a copy with a ballot: nothing of it is kept
      advanceLaw({ ...state.parliament, laws: state.parliament.laws.map(item => item.id === lawId ? { ...item, pendingPlayerVote: 'favorevole' } : item) }, lawId, action, state.clock.currentDate);
      const spent = withTime(PARLIAMENT_TIME_COSTS.advanceLaw);
      const parliament = { ...spent.parliament, laws: spent.parliament.laws.map(item => item.id === lawId ? { ...item, floor: { key: floorKeyOf(item), chamber: item.currentChamber, stage: item.stage, openedAt: spent.clock.currentDate, own: true, action, line: 'favorevole' } } : item) };
      const opened = applyParliamentUpdate(spent, parliament, 'Votazione aperta: l’Aula attende il tuo voto');
      // (scripts that play without a page have no one to ask: their voter casts the ballot at once; a person in the game always votes on the open vote)
      if (headlessVoter) { const open = openVotesOf(state).find(item => item.lawId === lawId); if (open) castOpenVoteIn(open.id, headlessVoter(open)); persist(); emit(); }
      return opened;
    }
    const next = withTime(PARLIAMENT_TIME_COSTS.advanceLaw);
    const result = advanceLaw(withContactSupport(next.parliament, next.game?.contacts ?? [], lawId), lawId, action, next.clock.currentDate);
    const finished = ['approved', 'rejected'].includes(result.law.stage);
    const delta = finished ? (result.law.stage === 'approved' ? { reputation: 1, influence: 1, experience: 1, notoriety: 0.5 } : { reputation: -0.5, experience: 0.5 }) : { influence: 0.25 };
    const toast = result.law.stage === 'approved' ? 'Legge approvata in simulazione' : result.law.stage === 'rejected' ? 'Votazione conclusa: proposta respinta' : 'Iter legislativo aggiornato';
    return applyParliamentUpdate(next, result.parliament, toast, delta);
  },
  // ---------- the accord of the coalition ----------
  // The requests of the allies while the programme is negotiated (accepted, scaled down, refused), a concession to an ally, and what a measure would do to the accord.
  answerAccord(commitmentId, answer) {
    requireFormateur();
    const parliament = answerCommitment(state.parliament, commitmentId, answer, state.clock.currentDate, { temper: accordTemper(state.game, state.world, state.parliament) });
    return applyParliamentUpdate(state, parliament, answer === 'respinta' ? 'Richiesta respinta: l’alleato se ne ricorderà' : 'Risposta registrata');
  },
  offerAccordConcession(groupId) {
    requireFormateur();
    const next = withTime(1);
    return applyParliamentUpdate(next, offerConcession(next.parliament, groupId, next.clock.currentDate), 'Concessione registrata nell’accordo');
  },
  accordConflicts: policy => accordConflicts(state.parliament, policy),
  formGovernment(groupIds) {
    requireSecretary();
    // In a crisis, before the President of the Republic gives the mandate, a secretary with a seat can present a
    // majority of his own: the mandate is his, and the consultations stop there.
    const formation = state.national?.formation;
    const ownBid = Boolean(formation?.crisis && ['insediamento', 'consultazioni'].includes(formation.phase));
    if (nationalFormationOpen(state) && !ownBid) throw new Error('Dopo il voto il governo nasce dalle consultazioni: segui la formazione in Elezioni › Nazionali. Se l’incarico tocca a te, arriva in agenda.');
    if (state.national?.formation?.phase === 'fallita' && (state.game?.elections ?? []).some(item => item.type === 'politiche' && item.early && item.status !== 'held')) throw new Error('Le Camere sono sciolte: si torna al voto, nessun governo può nascere prima delle elezioni anticipate.');
    const next = withTime(PARLIAMENT_TIME_COSTS.formGovernment);
    const parliament = formGovernment(next.parliament, groupIds, next.clock.currentDate);
    let updated = applyParliamentUpdate(next, { ...parliament, government: { ...parliament.government, formedBy: 'player', agenda: [] } }, 'Ricevi l’incarico: trattativa di governo aperta', { influence: 0.5 });
    if (ownBid) {
      const date = state.clock.currentDate;
      const groups = ['camera', 'senato'].flatMap(chamber => updated.parliament.chambers[chamber].groups).filter(group => updated.parliament.government.coalitionGroupIds.includes(group.groupId));
      const majority = { kind: 'giocatore', leaderId: updated.world?.playerPartyId ?? null, partyIds: [...new Set(groups.map(group => group.partyId).filter(Boolean))], supportPartyIds: [], groupIds: groups.map(group => group.groupId), label: 'La maggioranza che presenti al Quirinale' };
      state = { ...updated, national: nationalHistory({ ...updated.national, formation: { ...formation, phase: 'incarico', majority, offeredToPlayer: true, playerAccepted: true, confidenceAt: advanceDays(date, LEGISLATURE_RULES.mandateDays * 2), steps: [...(formation.steps ?? []), { date, phase: 'incarico', text: 'Presenti al Presidente della Repubblica una maggioranza: ricevi l’incarico di formare il governo.' }] } }, date, 'incarico', 'Presenti al Presidente della Repubblica una maggioranza: ricevi l’incarico di formare il governo.') };
      persist(); emit();
      updated = state;
    }
    return updated;
  },
  // ---------- the Prime Minister's powers: everything goes through Government, majority and Parliament ----------
  setGovernmentProgram(input = {}) {
    requirePremier();
    // The programme of the Government comes from what was promised: without a choice it takes the promises of the player, the programme of the party and the areas of the accord.
    const program = { ...input, priorities: input.priorities?.length ? input.priorities : derivePriorities(state.game, state.parliament, 5, proposalsOf(state.game)) };
    const next = withGovernmentCost('program');
    let parliament = setGovernmentProgram(next.parliament, program, next.clock.currentDate);
    const line = GOVERNMENT_LINES[program.line];
    let society = next.society;
    if (society && line) {
      society = { ...society, publicFinance: { ...society.publicFinance, spread: Math.max(40, (society.publicFinance.spread ?? 130) + line.spread) } };
      for (const id of line.pleased) society = segmentAttention(society, id, 3);
      for (const id of line.displeased) society = segmentAttention(society, id, -3);
    }
    // Every priority of the Government is also a promise on the record (scope «governo»): one list, checked by the same rule, never two programmes that drift apart.
    let game = next.game;
    for (const area of program.priorities) {
      if (promisesOf(game).some(item => !['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata'].includes(item.status) && item.area === area && item.scope === 'governo')) continue;
      try { game = { ...game, promises: [...(game.promises ?? []), makeProgramPromise(game, { area, scope: 'governo', instrument: 'investimento', ambition: 'media', dueWeeks: 52, source: 'programma-di-governo' }, { week: game.week.index, date: next.clock.currentDate, society, reputation: playerStat(next, 'reputation') }).promise] }; } catch { /* a promise already made on the area, or an unknown area: the programme stands anyway */ }
    }
    return applyParliamentUpdate({ ...next, society, game }, parliament, `Programma di governo: ${line.label}`, { influence: 0.5 });
  },
  proposeGovernmentBill(draft = {}) {
    requirePremier();
    const design = measureDesign(draft.policy ?? draft);
    if (!design) throw new Error('Scegli il tema del disegno di legge.');
    const next = withGovernmentCost('governmentBill');
    const title = String(draft.title ?? '').trim() || designTitle(design);
    const result = proposeLaw(next.parliament, { title, category: AREA_BY_ID[design.area].label, summary: draft.summary || `Disegno di legge del governo: ${AREA_BY_ID[design.area].instruments[design.instrument].toLowerCase()}.`, currentDate: next.clock.currentDate, policy: design, origin: 'governo', kind: 'ddl' });
    applyParliamentUpdate(next, result.parliament, 'Il Consiglio dei ministri approva il disegno di legge: ora decide il Parlamento', { experience: 0.5 });
    return state.parliament.laws.find(law => law.id === result.law.id);
  },
  // Decree-laws need a real emergency in the area; they act at once and must be converted by Parliament.
  issueDecree(draft = {}) {
    requirePremier();
    const design = measureDesign(draft.policy ?? draft);
    if (!design) throw new Error('Scegli il tema del decreto.');
    if (!decreeUrgency(state, design.area)) throw new Error(`Il decreto-legge richiede necessità e urgenza: su ${AREA_BY_ID[design.area].label.toLowerCase()} non c’è un’emergenza aperta. Presenta un disegno di legge.`);
    const next = withGovernmentCost('decree');
    const title = String(draft.title ?? '').trim() || `Misure urgenti: ${AREA_BY_ID[design.area].label.toLowerCase()}`;
    const result = issueDecree(next.parliament, { title, summary: draft.summary || `Decreto-legge: ${AREA_BY_ID[design.area].instruments[design.instrument].toLowerCase()}.`, policy: design, currentDate: next.clock.currentDate });
    applyParliamentUpdate(next, result.parliament, `Decreto-legge in vigore: da convertire entro il ${formatDate(result.law.deadline)}`, { influence: 0.5 });
    return state.parliament.laws.find(law => law.id === result.law.id);
  },
  presentBudget(plan = {}) {
    requirePremier();
    if (state.parliament.laws.some(law => law.kind === 'manovra' && !['approved', 'rejected', 'lapsed'].includes(law.stage))) throw new Error('La legge di bilancio è già all’esame del Parlamento.');
    const next = withGovernmentCost('budget');
    const year = Number(next.clock.currentDate.slice(0, 4)) + (Number(next.clock.currentDate.slice(5, 7)) >= 9 ? 1 : 0);
    const result = proposeLaw(next.parliament, { title: `Legge di bilancio ${year}`, category: 'Finanze pubbliche', summary: 'Priorità di spesa, entrate e saldo per il prossimo anno.', currentDate: next.clock.currentDate, policy: { plan }, origin: 'governo', kind: 'manovra' });
    applyParliamentUpdate(next, result.parliament, 'Legge di bilancio presentata alle Camere');
    return state.parliament.laws.find(law => law.id === result.law.id);
  },
  // ---------- the projects of the Government and the European funds (project-engine) ----------
  proposeProject(request = {}) {
    requirePremier();
    const quote = projectQuote(state.society, request, state.parliament.government);
    if (!quote.ok) throw new Error(quote.problems[0]);
    const next = withGovernmentCost('project');
    const out = proposeProject(next.society, request, { date: next.clock.currentDate, week: next.game.week.index, government: next.parliament.government });
    const game = deepCopy(next.game);
    remember(game, { date: next.clock.currentDate, kind: 'decisione', text: `Avviata l’opera «${out.project.title}»`, region: out.project.region, weight: 0.8 });
    state = addTimeline({ ...next, game, society: out.society, ui: { ...next.ui, toast: `Opera avviata: ${out.project.title}` } }, [{ kind: 'governo', title: `Opera avviata: ${out.project.title}`, detail: `${quote.billions} miliardi (simulati) · ${quote.weeks} settimane previste${quote.callId ? ' · cofinanziata da fondi europei' : ''}`, tone: 'neutral' }]);
    persist(); emit();
    return out.project;
  },
  dossierAction(action, dossierId) {
    requirePremier();
    const cost = { fund: 'dossierFund', draft: 'dossierDraft', postpone: 'dossierPostpone', withdraw: 'dossierWithdraw' }[action];
    if (!cost) throw new Error('Azione sul dossier non valida.');
    const next = withGovernmentCost(cost);
    const date = next.clock.currentDate, week = next.game.week.index;
    let out = { parliament: next.parliament, society: next.society, dossier: openDossiers(next.parliament.government).find(item => item.id === dossierId) };
    if (action === 'fund') out = fundDossier(next.parliament, next.society, dossierId, { week });
    else if (action === 'draft') out = draftDossierBill(next.parliament, dossierId, date);
    else if (action === 'postpone') out = { ...out, parliament: postponeDossier(next.parliament, dossierId, date) };
    else out = { ...out, parliament: withdrawDossier(next.parliament, dossierId, date, week) };
    const note = { fund: 'Dossier finanziato', draft: 'Testo del ministro presentato', postpone: 'Più tempo al ministro', withdraw: 'Dossier ritirato' }[action];
    state = addTimeline({ ...next, parliament: out.parliament, society: out.society ?? next.society, ui: { ...next.ui, toast: `${note}: ${out.dossier?.title ?? 'dossier'}` } }, [{ kind: 'governo', title: `${note}: ${out.dossier?.title ?? 'dossier'}`, detail: 'Decisione del Presidente del Consiglio', tone: action === 'withdraw' ? 'bad' : 'neutral' }]);
    persist(); emit();
    return out.dossier;
  },
  setProjectFunding(projectId, funding) {
    requirePremier();
    const next = withGovernmentCost('projectFunding');
    const out = setProjectFunding(next.society, projectId, funding);
    state = { ...next, society: out.society, ui: { ...next.ui, toast: `Budget di «${out.project.title}»: ${out.project.funding}%` } };
    persist(); emit();
    return out.project;
  },
  stopProject(projectId) {
    requirePremier();
    const next = withGovernmentCost('projectStop');
    const out = suspendProject(next.society, projectId);
    const game = deepCopy(next.game);
    remember(game, { date: next.clock.currentDate, kind: 'decisione', text: `Sospesa l’opera «${out.project.title}» con il ${Math.round(out.project.progress)}% dei lavori`, region: out.project.region, weight: 1.2 });
    state = addTimeline({ ...next, game, society: out.society, ui: { ...next.ui, toast: `Opera sospesa: recuperati ${out.back} punti di margine` } }, [{ kind: 'governo', title: `Opera sospesa: ${out.project.title}`, detail: `Lavori al ${Math.round(out.project.progress)}%: la regione protesta`, tone: 'bad' }]);
    persist(); emit();
    return out.project;
  },
  applyEuCall(callId) {
    requirePremier();
    applyCall(state.society, callId, { week: state.game.week.index });
    const next = withGovernmentCost('euApply');
    const out = applyCall(next.society, callId, { week: next.game.week.index });
    state = addTimeline({ ...next, society: out.society, ui: { ...next.ui, toast: `Candidatura inviata: ${out.call.title}` } }, [{ kind: 'governo', title: `Candidatura al bando europeo «${out.call.title}»`, detail: `Riforma presentata: ${out.call.reform}. La decisione arriva tra qualche settimana.`, tone: 'neutral' }]);
    persist(); emit();
    return out.call;
  },
  reportEuCall(callId) {
    requirePremier();
    reportCall(state.society, callId, { week: state.game.week.index });
    const next = withGovernmentCost('euReport');
    const out = reportCall(next.society, callId, { week: next.game.week.index });
    state = addTimeline({ ...next, society: out.society, ui: { ...next.ui, toast: `Rendiconto presentato: ${out.call.title}` } }, [{ kind: 'governo', title: `Rendicontazione dei fondi europei «${out.call.title}»`, detail: 'Bruxelles prende atto: i rapporti con la Commissione migliorano.', tone: 'good' }]);
    persist(); emit();
    return out.call;
  },
  // Spending review: the money saved and the services lost arrive at once; allies and ministers feel it; one a quarter.
  reviewSpending({ level, protect = null } = {}) {
    requirePremier();
    const next = withGovernmentCost('spendingReview');
    const week = next.game.week.index;
    const parliament = governmentSpendingReview(next.parliament, { level, protect }, next.clock.currentDate, week);
    const { society, summary } = applySpendingReview(next.society, { level, protect, date: next.clock.currentDate, week });
    const text = `Revisione della spesa ${SPENDING_REVIEW.levels[level].label.toLowerCase()}: deficit ${summary.deficit.toLocaleString('it-IT')} punti, margine +${summary.headroom.toLocaleString('it-IT')}, spread ${summary.spread.toLocaleString('it-IT')}`;
    applyParliamentUpdate({ ...next, society }, parliament, text);
    return summary;
  },
  // Round table with a group of citizens (and, if you put something on the table, a cost in the budget).
  holdSocialTable({ segmentId, areaId = null, incentive = false } = {}) {
    requirePremier();
    const current = state.parliament?.government;
    const week = state.game.week.index;
    const last = current?.socialTables?.[segmentId];
    if (Number.isFinite(last) && week - last < SOCIAL_TABLE.cooldownWeeks) throw new Error(`Con questo gruppo hai già un tavolo aperto: si può riconvocare tra ${SOCIAL_TABLE.cooldownWeeks - (week - last)} settimane.`);
    const next = withGovernmentCost('socialTable');
    const { society, summary } = applySocialTable(next.society, { segmentId, areaId, incentive, date: next.clock.currentDate, week });
    const label = SEGMENTS.find(item => item.id === segmentId)?.label ?? segmentId;
    let parliament = { ...next.parliament, government: { ...next.parliament.government, socialTables: { ...(next.parliament.government.socialTables ?? {}), [segmentId]: week } } };
    parliament = recordParliament(parliament, next.clock.currentDate, 'tavolo-parti-sociali', `Tavolo con ${label.toLowerCase()}${areaId ? ` su ${AREA_BY_ID[areaId].label.toLowerCase()}` : ''}${incentive ? `, con un impegno di spesa (margine ${summary.headroom})` : ''}.`, { segmentId, areaId, incentive });
    applyParliamentUpdate({ ...next, society }, parliament, `Tavolo con ${label}: il clima migliora`, { influence: 0.5 });
    return summary;
  },
  majoritySummit() {
    requirePremier();
    const next = withGovernmentCost('summit');
    const result = majoritySummit(next.parliament, next.clock.currentDate, rollFor(next));
    return applyParliamentUpdate(next, result.parliament, result.success ? 'Vertice riuscito: la maggioranza si ricompatta' : 'Vertice fallito: la maggioranza litiga in pubblico', result.success ? { influence: 1 } : { reputation: -0.5 });
  },
  reshuffleMinister(portfolio, groupId) {
    requirePremier();
    const next = withGovernmentCost('reshuffle');
    let parliament = reshuffleMinister(next.parliament, portfolio, groupId, next.clock.currentDate);
    parliament = fulfilMinistryDemand(parliament, portfolio, groupId, next.clock.currentDate);
    return applyParliamentUpdate(next, parliament, `Rimpasto: ${portfolio}`);
  },
  askConfidence(lawId) {
    requirePremier();
    requireOwnLaw(state, lawId);
    const next = withGovernmentCost('confidenceOnLaw');
    return applyParliamentUpdate(next, askConfidenceOnLaw(next.parliament, lawId, next.clock.currentDate), 'Questione di fiducia posta: la maggioranza è chiamata a compattarsi');
  },
  amendLawPolicy(lawId, patch = {}) {
    requireOwnLaw(state, lawId);
    const law = state.parliament?.laws.find(item => item.id === lawId);
    if (law?.origin === 'governo' && !isPrimeMinister(state.parliament) && !canManageParliament(state.parliament)) throw new Error('Serve un seggio per emendare.');
    const next = withTime(PARLIAMENT_TIME_COSTS.amendPolicy);
    return applyParliamentUpdate(next, amendLawPolicy(next.parliament, lawId, patch, next.clock.currentDate), 'Emendamento al contenuto approvato in commissione');
  },
  acceptLawDemand(lawId, groupId) {
    requireOwnLaw(state, lawId);
    return applyParliamentUpdate(state, acceptLawDemand(state.parliament, lawId, groupId, state.clock.currentDate), 'Richiesta accolta: il testo cambia, il gruppo sostiene la proposta');
  },
  withdrawLaw(lawId) {
    requireOwnLaw(state, lawId);
    const next = withTime(PARLIAMENT_TIME_COSTS.withdraw);
    return applyParliamentUpdate(next, withdrawLaw(next.parliament, lawId, next.clock.currentDate), 'Proposta ritirata', { reputation: -0.5 });
  },
  // ---------- the bills of the Government, of the other groups and of the committees ----------
  // A speech for or against: the sponsor's group notices it, the media report it.
  speakOnLaw(lawId, stance) {
    const next = withTime(PARLIAMENT_TIME_COSTS.speakOnLaw);
    const parliament = speakOnLaw(next.parliament, lawId, stance, next.clock.currentDate);
    const law = parliament.laws.find(item => item.id === lawId);
    const echoed = next.society ? { ...next, society: mediaEvent(next.society, { outletId: 'tv-nazionale', tone: 0.3, intensity: 0.5, headline: `${playerOf(next)?.displayName ?? 'Un parlamentare'} interviene ${stance === 'favorevole' ? 'a sostegno di' : 'contro'} “${law.title}”`, date: next.clock.currentDate, week: next.game?.week.index ?? 1 }) } : next;
    return applyParliamentUpdate(echoed, parliament, stance === 'favorevole' ? 'Intervento a sostegno della proposta' : 'Intervento contro la proposta', { notoriety: 0.5, experience: 0.25 });
  },
  // An amendment to a bill of the others: whoever proposed it decides whether to accept it.
  amendOthersLaw(lawId, patchKey, patchValue, { offerVote = false } = {}) {
    const law = state.parliament?.laws.find(item => item.id === lawId);
    if (!law?.auto) throw new Error('Per le tue proposte modifica direttamente il testo.');
    if ((state.game?.resources.politicalCapital ?? state.parliament?.resources?.politicalCapital ?? 0) < AMENDMENT_CAPITAL_COST) throw new Error(`Servono ${AMENDMENT_CAPITAL_COST} punti di capitale politico per presentare un emendamento.`);
    const next = withTime(PARLIAMENT_TIME_COSTS.amendOthers);
    const paid = { ...next.parliament, resources: { ...next.parliament.resources, politicalCapital: next.parliament.resources.politicalCapital - AMENDMENT_CAPITAL_COST } };
    const roll = seededRandom(`${state.career.id}|${lawId}|${(law.playerAmendments ?? []).length}|${next.clock.currentDate}|emendamento`)();
    const result = amendOthersLaw(paid, lawId, { [patchKey]: patchKey === 'intensity' ? Number(patchValue) : patchValue }, next.clock.currentDate, { influence: playerStat(state, 'influence'), ...amendmentExtras(state, next.parliament.laws.find(item => item.id === lawId)), roll, offerVote });
    // A deal fixes the vote: the pending request of the agenda is answered.
    const answered = result.accepted && offerVote && next.game ? { ...next, game: { ...next.game, inbox: next.game.inbox.filter(item => !(item.templateId === 'voto-aula' && item.params?.lawId === lawId)) } } : next;
    applyParliamentUpdate(answered, result.parliament, result.accepted ? (offerVote ? 'Accordo fatto: emendamento approvato, voterai a favore' : 'Emendamento approvato: il testo cambia') : `Emendamento respinto (probabilità stimata ${Math.round(result.chance * 100)}%)`, result.accepted ? { influence: 0.5, experience: 0.5 } : { experience: 0.25 });
    return result;
  },
  amendmentOdds(lawId, { offerVote = false } = {}) {
    const law = state.parliament?.laws.find(item => item.id === lawId);
    return law ? amendmentOdds(state.parliament, law, { influence: playerStat(state, 'influence'), ...amendmentExtras(state, law), offerVote }) : 0;
  },
  // ---------- the local and European institutions ----------
  // The player's act: a kind among those of the office (category), on a theme; variant for taxes, tariffs, town plans.
  proposeLocalAct(instId, area, category = null, variant = null) {
    const next = withTime(1);
    const inst = proposeLocalAct(findInstitution(next, instId), area, next.clock.currentDate, { category, variant });
    const act = inst.acts.at(-1);
    const toast = act.organ === 'giunta' ? 'Proposta in Giunta: la adotta la Giunta, senza voto del consiglio' : act.stage === 'aula' ? 'Atto depositato: va direttamente in aula al voto' : 'Proposta depositata: va in commissione, poi al voto';
    state = { ...replaceInstitution(next, inst), ui: { ...next.ui, toast } };
    persist(); emit();
    return inst;
  },
  // The player takes back an act of his own that has not been decided: no day, no cost.
  withdrawLocalAct(instId, actId) {
    const next = state;
    const inst = withdrawLocalAct(findInstitution(next, instId), actId, next.clock.currentDate);
    state = { ...replaceInstitution(next, inst), ui: { ...next.ui, toast: 'Atto ritirato: hai di nuovo un posto libero' } };
    persist(); emit();
    return inst;
  },
  // A public work: its type, funding and place; the act goes to the organ that approves it (council or Giunta) as any other act, and the work starts only if it passes.
  proposeLocalWork(instId, typeId, { funding = null, site = 'periferia' } = {}) {
    const type = WORK_BY_ID[typeId];
    if (!type) throw new Error('Scegli il tipo di opera.');
    // Money and sites first: a work that could not start is not proposed (no day is spent).
    const gap = workGap(findInstitution(state, instId), planWork(findInstitution(state, instId), { typeId, funding, site }).commit);
    if (gap) throw new Error(gap[0].toUpperCase() + gap.slice(1) + '.');
    const next = withTime(1);
    const inst = proposeLocalAct(findInstitution(next, instId), type.area, next.clock.currentDate, { category: 'opere', work: { typeId, funding, site } });
    const act = inst.acts.at(-1);
    state = { ...replaceInstitution(next, inst), ui: { ...next.ui, toast: `Opera proposta: ${act.workPlan.label} (${act.workPlan.cost} punti di margine, ${act.workPlan.commit} da impegnare)` } };
    persist(); emit();
    return inst;
  },
  // Co-financing: the head of the executive that builds asks another institution of the career for a contribution (a share of the cost); the partner's organ decides.
  requestWorkCofin(ownerId, workId, partnerId, share) {
    findInstitution(state, ownerId); findInstitution(state, partnerId);
    if ((state.game?.resources.politicalCapital ?? 0) < 1) throw new Error('Serve 1 punto di capitale politico per trattare un cofinanziamento.');
    const next = withTime(1);
    const out = proposeCofinance(findInstitution(next, ownerId), workId, findInstitution(next, partnerId), Number(share), next.clock.currentDate);
    let updated = replaceInstitution(replaceInstitution(next, out.owner), out.partner);
    const game = deepCopy(updated.game);
    game.resources.politicalCapital = Math.max(0, game.resources.politicalCapital - 1);
    updated = { ...updated, game, parliament: withCapital(updated.parliament, game), ui: { ...updated.ui, toast: `Cofinanziamento richiesto a ${out.partner.name}: ${Math.round(out.entry.share * 100)}% del costo` } };
    state = updated;
    persist(); emit();
    return out.owner;
  },
  // The decisions of the head of the executive on a work: more money, another level of funding before the site opens, scaling down, suspending, resuming, the upkeep.
  // A working day each, and political capital for the heavier ones; whoever does not lead the executive proposes or follows, and spends nothing.
  manageLocalWork(instId, workId, action, value = null) {
    const capital = LOCAL_WORK_CAPITAL[action];
    if (capital === undefined) throw new Error('Azione non valida.');
    findInstitution(state, instId);
    if ((state.game?.resources.politicalCapital ?? 0) < capital) throw new Error(`Servono ${capital} punti di capitale politico.`);
    let next = withTime(1);
    const inst = findInstitution(next, instId);
    const date = next.clock.currentDate;
    const out = { fund: () => refundWork(inst, workId), funding: () => setWorkFunding(inst, workId, value), resize: () => resizeWork(inst, workId), suspend: () => suspendWork(inst, workId, date), resume: () => resumeWork(inst, workId), upkeep: () => payUpkeep(inst, workId) }[action]();
    next = replaceInstitution(next, out.inst);
    const game = deepCopy(next.game);
    game.resources.politicalCapital = Math.max(0, game.resources.politicalCapital - capital);
    // The decision is taken: the matching requests waiting in the agenda lapse.
    game.inbox = game.inbox.filter(item => !(item.params?.workId === workId && /^opera-(sforamento|ritardo|fondi|protesta|manutenzione)$/.test(item.templateId)));
    if (action === 'suspend') remember(game, { date, kind: 'decisione', text: `${inst.name}: sospesa l’opera «${out.work.title}»`, weight: 1 });
    next = { ...next, game, parliament: withCapital(next.parliament, game) };
    if (action === 'suspend') { const stats = statsOf(next); next = { ...next, dataset: { ...next.dataset, statistics: writeStats(next, { ...stats, popularity: roundStat((stats.popularity ?? 50) - 1.5), reputation: roundStat((stats.reputation ?? 50) - 0.5) }) } }; }
    const toast = { fund: 'Opera rifinanziata', funding: 'Progetto modificato', resize: 'Opera ridimensionata: costa meno e rende meno', suspend: 'Cantiere sospeso: recuperata una parte dell’impegno', resume: 'Cantiere riaperto', upkeep: 'Manutenzione pagata' }[action];
    state = { ...next, ui: { ...next.ui, toast } };
    persist(); emit();
    return out.inst;
  },
  castLocalVote(instId, actId, choice) {
    const inst = setLocalVote(findInstitution(state, instId), actId, choice);
    const game = state.game ? { ...state.game, inbox: state.game.inbox.filter(item => !(item.templateId === 'voto-consiglio' && item.params?.actId === actId)) } : state.game;
    state = { ...replaceInstitution(state, inst), game, ui: { ...state.ui, toast: `Intenzione di voto: ${choice}` } };
    persist(); emit();
    return inst;
  },
  // A question on a theme (area; by default the weakest service of the city or of the region).
  questionLocalExecutive(instId, area = null) {
    const next = withTime(1);
    const current = findInstitution(next, instId);
    const regional = ['regione', 'provincia'].includes(current.kind) ? next.society?.regions?.[current.region]?.indicators : null;
    const theme = area ?? (regional ? Object.values(INDICATOR_AREA).filter(id => localAreas(current.kind).includes(id)).map(id => [id, territoryValue(current, id, regional)]).filter(([, value]) => value !== null).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null : null);
    const inst = questionExecutive(current, next.clock.currentDate, theme);
    let updated = { ...replaceInstitution(next, inst), ui: { ...next.ui, toast: 'Interrogazione presentata' } };
    const stats = statsOf(updated);
    updated = { ...updated, dataset: { ...updated.dataset, statistics: writeStats(updated, { ...stats, notoriety: roundStat((stats.notoriety ?? 20) + 0.6) }) } };
    state = updated; persist(); emit();
    return inst;
  },
  // ---------- the life of the mandate: protests, decisions, initiatives of the opposition ----------
  // The seven answers to a protest of the territory (core/local-life-engine.js): a working day, the cost of the answer, its effects on the institution and on the player.
  respondLocalProtest(instId, protestId, action) { return localLifeMove(instId, 1, `protesta|${protestId}|${action}`, (inst, ctx) => respondToProtest(inst, protestId, action, ctx)); },
  // The scene of a protest has been seen (the pop-up does not open again; the protest stays in the page of the institution until it is answered).
  markLocalProtestSeen(instId, protestId) {
    const inst = localOf(state).institutions.find(item => item.id === instId);
    if (!inst) return null;
    state = replaceInstitution(state, markProtestSeen(inst, protestId));
    persist(); emit();
    return null;
  },
  // A decision of the role (revenue, service, territory, control): costs a working day, capital and margin; can fail.
  doLocalDecision(instId, decisionId) { return localLifeMove(instId, 1, `decisione|${decisionId}`, (inst, ctx) => performDecision(inst, decisionId, ctx)); },
  // The answer to an initiative of the opposition (or the choice to join it, for who sits in the opposition).
  answerLocalInitiative(instId, initiativeId, action) { return localLifeMove(instId, 0, `iniziativa|${initiativeId}|${action}`, (inst, ctx) => respondToInitiative(inst, initiativeId, action, ctx)); },
  reshuffleLocalGiunta(instId, portfolio, groupId) {
    const next = withTime(1);
    const inst = reshuffleLocal(findInstitution(next, instId), portfolio, groupId, next.clock.currentDate);
    state = { ...replaceInstitution(next, inst), ui: { ...next.ui, toast: 'Rimpasto di giunta fatto' } };
    persist(); emit();
    return inst;
  },
  // Local taxes: the head of the executive proposes the new rates, the council approves them (one step at a time);
  // the popularity moves when they pass.
  setLocalTaxLevel(instId, level) {
    const current = findInstitution(state, instId);
    if (current.executive?.leader !== 'player' || !current.budget) throw new Error('Solo chi guida l’esecutivo propone le aliquote.');
    const steps = ['bassa', 'media', 'alta'];
    if (!steps.includes(level)) throw new Error('Livello non valido.');
    if (level === current.budget.localTax) throw new Error('Le aliquote sono già a questo livello.');
    const inst = store.proposeLocalAct(instId, 'fisco', 'tributi', steps.indexOf(level) > steps.indexOf(current.budget.localTax) ? 'aumento' : 'riduzione');
    state = { ...state, ui: { ...state.ui, toast: `${actTypeOf(current.kind, 'tributi').label}: la proposta va al voto del consiglio` } };
    persist(); emit();
    return inst;
  },
  concedeLocal(instId, actId, groupId) {
    if ((state.game?.resources.politicalCapital ?? 0) < 2) throw new Error('Servono 2 punti di capitale politico per una concessione.');
    const inst = concedeToGroup(findInstitution(state, instId), actId, groupId, state.clock.currentDate);
    const game = state.game ? { ...state.game, resources: { ...state.game.resources, politicalCapital: state.game.resources.politicalCapital - 2 } } : state.game;
    state = { ...replaceInstitution(state, inst), game, parliament: withCapital(state.parliament, game), ui: { ...state.ui, toast: 'Concessione fatta: il gruppo ci pensa' } };
    persist(); emit();
    return inst;
  },
  // The European Parliament: a report, an amendment, a move to another committee, an office of the committee.
  bidEuropeanRapporteur(instId, actId) {
    return europeanMove(instId, `relatore|${actId}`, EP_COSTS.rapporteur, context => bidRapporteur(findInstitution(context.state, instId), actId, context), result => ({
      toast: result.won ? 'Sei relatore: il dossier passa per le tue mani' : `La relazione va a ${result.group ?? 'un altro gruppo'}`,
      stats: result.won ? { influence: 0.5, notoriety: 0.5 } : {}
    }));
  },
  tableEuropeanAmendment(instId, actId) {
    return europeanMove(instId, `emendamento|${actId}`, EP_COSTS.amendment, context => tableAmendment(findInstitution(context.state, instId), actId, context), result => ({
      toast: result.carried ? 'Emendamento approvato in commissione' : 'Emendamento respinto in commissione',
      stats: result.carried ? { influence: 0.6, reputation: 0.3 } : { notoriety: 0.2 }
    }));
  },
  requestEuropeanCommittee(instId, committeeId) {
    return europeanMove(instId, `commissione|${committeeId}`, EP_COSTS.committee, context => requestCommittee(findInstitution(context.state, instId), committeeId, context), result => ({
      toast: result.moved ? `Passi alla commissione ${result.committee.code}` : 'Il gruppo respinge la richiesta',
      closeRole: result.moved && result.leftRole
    }));
  },
  runForEuropeanRole(instId) {
    const role = EP_ROLES[EP_ROLES.findIndex(item => item.id === findInstitution(state, instId).ep?.role) + 1];
    return europeanMove(instId, 'incarico', role?.capital ?? 0, context => runForCommitteeRole(findInstitution(context.state, instId), context), result => ({
      toast: result.won ? `${result.role.title(result.committee.code)}: eletto` : `Non eletto: ${result.role.label.toLowerCase()}`,
      stats: result.won ? result.role.stats : { reputation: -0.3 },
      openRole: result.won ? result.role.title(result.committee.code) : null,
      memory: result.won ? { kind: 'decisione', text: `Parlamento europeo: ${result.role.title(result.committee.code).toLowerCase()}`, weight: 0.6 } : null
    }));
  },
  // How the player will vote on the next confidence vote of a Government led by others.
  castConfidenceVote(choice, governmentId = null) {
    const parliament = setConfidenceVote(state.parliament, choice, governmentId);
    const game = state.game ? { ...state.game, inbox: state.game.inbox.filter(item => item.templateId !== 'voto-fiducia') } : state.game;
    const labels = { favorevole: 'Voterai la fiducia', contrario: 'Voterai contro il governo', astenuto: 'Ti asterrai sulla fiducia' };
    return applyParliamentUpdate({ ...state, game }, parliament, labels[choice] ?? 'Voto registrato');
  },
  // The indication of the leader of the player's parliamentary group (the national group, not a council group) on a bill or on a confidence vote of a Government of others.
  giveGroupDirective(kind, targetId, choice) {
    const parliament = state.parliament;
    const leads = Boolean(parliament?.player?.groupId && state.game?.flags?.groupLeader?.groupId === parliament.player.groupId);
    if (!leads) throw new Error('Solo il capogruppo può dare una direttiva di voto al gruppo parlamentare.');
    const labels = { favorevole: 'Indichi al gruppo di votare a favore', contrario: 'Indichi al gruppo di votare contro', astenuto: 'Indichi al gruppo di astenersi', nessuna: 'Nessuna indicazione al gruppo' };
    return applyParliamentUpdate(state, setGroupDirective(parliament, { kind, targetId, choice }), labels[choice] ?? 'Direttiva registrata');
  },
  // How the player will vote when the bill comes to the floor of the player's Chamber.
  castLawVote(lawId, choice) {
    const labels = { favorevole: 'Intenzione di voto: favorevole', contrario: 'Intenzione di voto: contrario', astenuto: 'Intenzione di voto: astensione' };
    const parliament = setPlayerVote(state.parliament, lawId, choice);
    // The decision taken from the bill's card answers the pending request of the agenda.
    const game = state.game ? { ...state.game, inbox: state.game.inbox.filter(item => !(item.templateId === 'voto-aula' && item.params?.lawId === lawId)) } : state.game;
    return applyParliamentUpdate({ ...state, game }, parliament, labels[choice] ?? 'Voto registrato');
  },
  negotiateGovernmentSupport(groupId) {
    requireFormateur();
    const next = withTime(PARLIAMENT_TIME_COSTS.governmentSupport);
    const parliament = negotiateGovernmentSupport(next.parliament, groupId, next.clock.currentDate, { influence: playerStat(state, 'influence') });
    const refused = parliament.history.at(-1)?.type === 'negoziato-rifiutato';
    return applyParliamentUpdate(next, parliament, refused ? 'Il gruppo rifiuta di sostenere il governo' : 'Impegno di sostegno registrato', refused ? {} : { influence: 0.5 });
  },
  reviseGovernmentCoalition(groupIds) {
    requireFormateur();
    const next = withTime(PARLIAMENT_TIME_COSTS.reviseCoalition);
    return applyParliamentUpdate(next, reviseGovernmentCoalition(next.parliament, groupIds, next.clock.currentDate), 'Coalizione aggiornata: serve una nuova fiducia');
  },
  assignMinister(portfolio, groupId, appointee = 'group') {
    requireFormateur();
    const next = withTime(PARLIAMENT_TIME_COSTS.assignMinister);
    const player = playerOf(state);
    let parliament = assignMinister(next.parliament, portfolio, groupId, next.clock.currentDate, { appointee, appointeeLabel: player?.displayName });
    const appointment = parliament.government.ministers.at(-1);
    parliament = fulfilMinistryDemand(parliament, portfolio, appointment.groupId, next.clock.currentDate);
    const open = appointment.playerAppointed ? [{ id: ministerOfficeId(appointment), title: `Ministro · ${portfolio} (scenario)`, institution: 'Governo della Repubblica (scenario di gioco)', level: 'governo', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: next.clock.currentDate }] : [];
    const updated = applyParliamentUpdate(next, parliament, appointment.playerAppointed ? `Sei ministro: ${portfolio}` : 'Incarico simulato distribuito', appointment.playerAppointed ? { influence: 3, notoriety: 3, reputation: 1 } : {}, { open });
    return appointment.playerAppointed ? settleOffices('ministro') : updated;
  },
  voteGovernmentConfidence() {
    requireFormateur();
    const next = withTime(PARLIAMENT_TIME_COSTS.confidence);
    let parliament = voteGovernmentConfidence(next.parliament, next.clock.currentDate);
    const passed = parliament.government?.status === 'active';
    const government = parliament.government;
    const inCoalition = [...government.coalitionGroupIds, ...government.supportingGroupIds].includes(state.parliament.player?.groupId);
    const deltas = inCoalition ? (passed ? { influence: 2, reputation: 1 } : { influence: -1, reputation: -1 }) : (passed ? {} : { influence: 1 });
    // Whoever formed the government and won the confidence becomes Prime Minister.
    const player = playerOf(state);
    const open = passed && government.primeMinister !== 'player' ? [{ id: `incarico-premier-${government.id}`, title: 'Presidente del Consiglio (scenario)', institution: 'Governo della Repubblica (scenario di gioco)', level: 'governo', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: next.clock.currentDate }] : [];
    if (passed) parliament = { ...parliament, government: { ...government, primeMinister: 'player' } };
    const updated = applyParliamentUpdate(next, parliament, passed ? 'Fiducia ottenuta: sei Presidente del Consiglio' : 'Fiducia non ottenuta: il governo cade', { ...deltas, ...(open.length ? { notoriety: 4, influence: (deltas.influence ?? 0) + 3 } : {}) }, { open });
    return passed ? settleOffices('premier') : updated;
  },
  // ---------- a Government led by someone else ----------
  // The simulated Prime Minister's Government from the start (or any Government the player does not lead).
  setReferenceGovernment(spec = null) {
    referenceGovernment = spec?.groupIds?.length ? spec : null;
    if (!referenceGovernment || !state.parliament || !neverHadGovernment(state.parliament)) return;
    const parliament = createReferenceGovernment(normalizeParliamentState(state.parliament), referenceGovernment, state.clock.currentDate);
    if (!parliament.government) return;
    state = { ...state, parliament: withCapital(parliament, state.game) };
    timelineBase = state;
    if (state.career.status !== 'demo') persist();
    emit();
  },
  supportGovernment() {
    requireSecretary();
    const next = withTime(PARLIAMENT_TIME_COSTS.governmentSupport);
    const result = offerGroupSupport(next.parliament, next.clock.currentDate, { influence: playerStat(state, 'influence'), roll: rollFor(next) });
    return applyParliamentUpdate(next, result.parliament, result.accepted ? 'Il tuo gruppo entra nella maggioranza' : 'La maggioranza respinge il sostegno del tuo gruppo', result.accepted ? { influence: 1 } : {});
  },
  withdrawGovernmentSupport() {
    requireSecretary();
    const next = withTime(PARLIAMENT_TIME_COSTS.crisis);
    return applyParliamentUpdate(next, withdrawGroupSupport(next.parliament, next.clock.currentDate), 'Il tuo gruppo esce dalla maggioranza: il governo deve verificare la fiducia', { notoriety: 1 });
  },
  // An office just taken excludes some of those held (see office-rules): they lapse and the diary says which rule applied.
  settleOffices(gained) { return settleOffices(gained); },
  requestGovernmentPost(portfolio) {
    const next = withTime(PARLIAMENT_TIME_COSTS.assignMinister);
    if ((next.game?.resources.politicalCapital ?? 0) < 6) throw new Error('Servono 6 punti di capitale politico per chiedere un incarico di governo.');
    const game = { ...next.game, resources: { ...next.game.resources, politicalCapital: next.game.resources.politicalCapital - 6 } };
    const player = playerOf(state);
    const stats = playerStats(state);
    const result = requestGovernmentPost(withCapital(next.parliament, game), portfolio, next.clock.currentDate, { stats: { ...stats, influence: playerStat(state, 'influence') }, roll: rollFor(next), appointeeLabel: player?.displayName, extras: ministryExtras(next, portfolio) });
    const open = result.appointed ? [{ id: ministerOfficeId(result.appointment), title: `Ministro · ${portfolio} (scenario)`, institution: 'Governo della Repubblica (scenario di gioco)', level: 'governo', politicianId: player?.id ?? null, territoryId: player?.territoryId ?? null, startDate: next.clock.currentDate }] : [];
    // A lower office than hoped: undersecretary instead of minister.
    const lowerGame = result.lower && !game.flags?.scenarioOffice ? { ...game, flags: { ...game.flags, scenarioOffice: { title: 'Sottosegretario (esecutivo di scenario)', since: game.week.index, source: DATA_SOURCES.SIMULATION } } } : game;
    const updated = applyParliamentUpdate({ ...next, game: lowerGame }, result.parliament, result.appointed ? `Sei ministro: ${portfolio}` : result.lower ? 'Niente ministero: ti offrono un incarico da sottosegretario' : 'Il Presidente del Consiglio non ti affida il ministero', result.appointed ? { influence: 3, notoriety: 3, reputation: 1 } : result.lower ? { influence: 1, notoriety: 1 } : { influence: -0.5 }, { open });
    if (result.lower && !game.flags?.scenarioOffice) { state = handleSpecials(state, [{ type: 'scenario-office', title: 'Sottosegretario (esecutivo di scenario)' }]); persist(); emit(); }
    return result.appointed ? settleOffices('ministro') : result.lower ? settleOffices('sottosegretario') : updated;
  },
  triggerGovernmentCrisis() {
    if (!isSecretary(state.game?.party) && !isPrimeMinister(state.parliament)) throw new Error('Una crisi di governo la aprono il Presidente del Consiglio o il segretario di un partito.');
    const next = withTime(PARLIAMENT_TIME_COSTS.crisis);
    return applyParliamentUpdate(next, triggerGovernmentCrisis(next.parliament, next.clock.currentDate), 'Crisi di governo aperta', { influence: -0.5 });
  },
  // ---------- the national cycle ----------
  // The electoral map of 2022 (loaded by main.js): without it the vote uses the simplified count of the engine.
  setMunicipalPopulation(doc) { setMunicipalPopulationIndex(indexMunicipalPopulation(doc)); },
  municipalityBand: code => bandOfComune(code),
  // Who stands in the next local vote of the player's own place, for the polls page: the campaign being fought, or – before it opens – the very race that campaign would open with today (same candidacies,
  // same coalitions, same forces, same institutes), with the player in it as a hypothesis. Nothing is stored and nothing in the game changes.
  localRaceView: (electionType, partyCatalog = []) => localRaceOf(state, electionType, partyCatalog),
  setLocalCalendar(doc) {
    if (!doc?.regions?.length || localElections === doc) return;
    localElections = doc;
    if (!state.game || state.career.status === 'demo') return;
    let next = state;
    if (next.game.flags?.localCalendar !== 1) next = { ...next, game: alignLocalCalendar(next.game, localCalendarFor(next), next.clock.currentDate) };
    next = alignTerms(next);
    if (next.world && next.world.localCalendar?.version !== 1) next = { ...next, world: withLocalCalendar(next.world, localSummary(doc), next.clock.currentDate) };
    if (next.world?.localCalendar && !next.world.localCalendar.leans && electoralGeography) next = { ...next, world: withRegionalLeans(next.world, regionalLeans(electoralGeography)) };
    if (next === state) return;
    state = next;
    timelineBase = state;
    persist(); emit();
  },
  setElectoralGeography(geography) {
    if (!geography?.camera?.collegi?.length || !geography?.senato?.collegi?.length || electoralGeography === geography) return;
    electoralGeography = geography;
    projectionCache = { key: null, value: null };
    if (state.world?.localCalendar && !state.world.localCalendar.leans && state.career.status !== 'demo') { state = { ...state, world: withRegionalLeans(state.world, regionalLeans(geography)) }; timelineBase = state; persist(); }
    emit();
  },
  electoralGeography: () => electoralGeography,
  // Calendar, coalitions, projection on the real map, last votes and formation of the Government (national view).
  nationalOverview() {
    const s = state;
    const national = nationalOf(s);
    const today = s.clock.currentDate;
    const coalitions = national.campaign?.coalitions ?? (s.world ? buildCoalitions(s.world, { playerChoice: null, election: nationalElectionOf(s, national.campaign) }) : []);
    const geography = electoralGeography;
    return {
      national, today, calendar: nationalCalendar(national.legislature, today),
      entries: (s.game?.elections ?? []).filter(item => NATIONAL_TYPES.includes(item.type) && item.status !== 'held').sort((a, b) => a.electionDate.localeCompare(b.electionDate)),
      coalitions, options: s.world ? coalitionOptions(s.world, coalitions) : [], forces: s.world ? voteForces(s.world) : { forces: [], others: 100 },
      projection: s.world ? nationalProjectionFor(s, coalitions) : null,
      geography: geography ? { loaded: true, electionDate: geography.electionDate, sourceUrl: geography.sourceUrl, sourceName: geography.sourceName, verifiedAt: geography.verifiedAt, mirror: geography.mirror ?? null, notes: geography.notes ?? [], camera: { seats: geography.camera.seats, collegi: geography.camera.collegi.length, winners2022: geography.camera.winners2022 }, senato: { seats: geography.senato.seats, collegi: geography.senato.collegi.length, winners2022: geography.senato.winners2022 } } : { loaded: false },
      secretary: isSecretary(s.game?.party), playerPartyId: s.world?.playerPartyId ?? null, formationOpen: nationalFormationOpen(s),
      lines: NATIONAL_LINES, rules: LEGISLATURE_RULES, phases: FORMATION_PHASES
    };
  },
  // The secretary decides with whom the party runs: a coalition (its leader may say no), alone, or the leadership's choice.
  chooseNationalCoalition(choice) {
    requireSecretary();
    if (!nationalOf(state).campaign) throw new Error('Le coalizioni si decidono quando si aprono le candidature per le politiche.');
    if (choice === 'alone' || choice === 'auto') {
      state = { ...setCoalitionChoice(state, choice === 'alone' ? 'alone' : null), ui: { ...state.ui, toast: choice === 'alone' ? 'Il partito correrà da solo' : 'La direzione sceglierà la coalizione' } };
      persist(); emit();
      return { accepted: true };
    }
    const game = spendTime(state.game, 1);
    if (game.resources.politicalCapital < 3) throw new Error('Servono 3 punti di capitale politico per trattare l’ingresso in una coalizione.');
    const out = requestCoalition({ ...state, game: { ...game, resources: { ...game.resources, politicalCapital: game.resources.politicalCapital - 3 } } }, choice);
    state = { ...out.state, parliament: withCapital(out.state.parliament, out.state.game), ui: { ...out.state.ui, toast: out.text } };
    persist(); emit();
    return { accepted: out.accepted, text: out.text };
  },
  // The line of the party's national campaign (from the opening of the candidacies to the vote).
  setNationalCampaignLine(lineId) {
    requireSecretary();
    const national = nationalOf(state);
    const line = NATIONAL_LINES[lineId];
    if (!line) throw new Error('Linea di campagna non valida.');
    if (!national.campaign) throw new Error('La campagna nazionale si apre con le candidature per le politiche.');
    if (national.campaign.line === lineId) return national.campaign;
    const game = deepCopy(state.game);
    if (game.resources.politicalCapital < line.cost.capital) throw new Error(`Servono ${line.cost.capital} punti di capitale politico.`);
    const org = game.party?.org;
    if (!org || org.treasury.balance < line.cost.treasury) throw new Error(`La tesoreria del partito non copre la campagna (${line.cost.treasury} €).`);
    game.resources.politicalCapital -= line.cost.capital;
    treasuryBook(org, -line.cost.treasury, 'campagne', `Campagna nazionale: ${line.label.toLowerCase()}`);
    const next = nationalHistory({ ...national, campaign: { ...national.campaign, line: lineId, lineSince: state.clock.currentDate } }, state.clock.currentDate, 'linea', `Linea della campagna nazionale: ${line.label.toLowerCase()}.`);
    state = { ...state, game, national: next, parliament: withCapital(state.parliament, game), ui: { ...state.ui, toast: `Campagna nazionale: ${line.label}` } };
    persist(); emit();
    return next.campaign;
  },
  reset() {
    if (saveLock) { lastSaved = saveLock; emit(); return; }
    try { storage.clear(state); }
    catch (error) { lastSaved = error?.message || 'Salvataggio non disponibile'; emit(); return; }
    state = prepareState(makeDemoState());
    timelineBase = state;
    unsaved = false; saveFailure = null;
    lastSaved = 'Nuova carriera demo'; emit();
  },
  // What the wizard shows for the opening poll and what createCareer checks: the poll of a scenario (mode, seed, written values) over the forces of the real Supermedia, with the real figures beside it.
  pollScenarioView(raw) {
    const scenario = normalizePollScenario(raw);
    const rows = scenarioRows();
    const base = realPollStart ? { id: realPollStart.id, label: realPollStart.label, publishedAt: realPollStart.publishedAt, referenceDate: realPollStart.referenceDate, sourceName: realPollStart.sourceName, sourceUrl: realPollStart.sourceUrl } : null;
    if (!rows.length) return { available: false, scenario, base, rows: [], others: 100, total: 100, realOthers: 100, problems: [] };
    const poll = scenarioPoll(scenario, { rows, seedText: 'politicando' });
    const forceOf = new Map(realForces.map(force => [force.id, force]));
    const realSum = rows.reduce((sum, row) => sum + Math.round(row.share * 10), 0);
    return {
      available: true, scenario, base, mode: poll.mode, total: poll.total, others: poll.others, partiesTotal: Math.round(poll.rows.reduce((sum, row) => sum + Math.round(row.share * 10), 0)) / 10, realOthers: Math.round(1000 - realSum) / 10, problems: poll.problems ?? [],
      rows: poll.rows.map((row, index) => ({ partyId: row.partyId, label: forceOf.get(row.partyId)?.label ?? row.partyId, abbreviation: forceOf.get(row.partyId)?.abbreviation ?? null, share: row.share, real: rows[index].share, realDelta: rows[index].delta ?? 0 }))
    };
  },
  // «Porta a 100»: the written values scaled so that "Altri" keeps a sensible share.
  fitPollScenario(raw) {
    const scenario = normalizePollScenario(raw);
    return fitCustom({ rows: scenarioRows(), custom: scenario.custom });
  },
  createCareer(draft, realParties = [], realGroups = []) {
    // an alternative career starts from the office of its scenario (game-modes altStartOf): the choices of a classic start do not apply to it
    const alternative = draft.modeFamily === 'alternativa' && Boolean(draft.scenario);
    // the two special modes ask for their right HERE, whatever screen the request comes from (data/mode-access.js); nothing has been touched yet
    if (alternative) { const access = canStartMode(draft.scenario); if (!access.ok) throw Object.assign(new Error(access.message), { code: 'modalita-bloccata', product: access.product }); }
    if (alternative) draft = altStartOf(draft, { groups: realGroups });
    const startingOffice = draft.startingOffice ?? null;
    const directPresident = startingOffice === 'presidenteRepubblica';
    const partyMode = directPresident ? 'independent' : draft.partyMode;
    const externalPremier = startingOffice === 'presidenteConsiglio' && draft.parliamentStartMode === 'external';
    draft = {
      ...draft,
      partyMode,
      initialLevel: directPresident ? 'comunale' : draft.initialLevel,
      parliamentStartMode: directPresident ? 'presidential-scenario' : draft.parliamentStartMode,
      parliamentaryGroupId: directPresident || externalPremier ? '' : draft.parliamentaryGroupId,
      startingOffice,
      startingRole: partyMode === 'existing' ? (draft.startingRole ?? 'militante') : null
    };
    // A new career begins on the day of the real snapshot: real government, Parliament and opening poll are all current.
    // The game in progress keeps its own date: it may still be saved in a slot below, or stay if the draft is refused.
    const today = realStartDate ?? state.clock.currentDate;
    const selectableParties = [...state.dataset.parties.filter(isSelectableParty), ...realParties.filter(party => party?.source === DATA_SOURCES.REAL && isSelectableParty(party))];   // the same rule as the wizard's list (a real party pending confirmation, like Progetto Civico Italia, is selectable there and must start here)
    const errors = validateNewCareerDraft({ ...draft, currentDate: today }, selectableParties, realGroups);
    if (errors.length) throw new Error(errors[0]);
    // The opening poll: the real one unless the player chose a scenario; a written poll that does not add up never starts a career.
    const pollScenario = normalizePollScenario(draft.pollScenario ?? { mode: draft.pollMode, seed: draft.pollSeed, custom: draft.pollCustom });
    const pollProblems = store.pollScenarioView(pollScenario).problems;
    if (pollProblems.length) throw new Error(pollProblems[0]);
    const level = CAREER_LEVELS[draft.initialLevel];
    const birthDate = draft.birthDate;
    // How the career starts: outsider, debts, a divided party, a consolidated career or a custom scenario.
    const legacyEntry = draft.legacyId ? storage.hall().find(item => item.id === draft.legacyId) ?? null : null;
    if (draft.legacyId && !legacyEntry) throw new Error('L’eredità scelta non è più nella Hall of Fame.');
    const plan = startPlan(draft.start, { partyMode: draft.partyMode, legacy: legacyBoon(legacyEntry) });
    const startDeltas = startStatDeltas(plan.levels);
    const id = makeId('carriera');
    const playerId = makeId('politico');
    const regionId = makeId('territorio-regione');
    const municipalityId = makeId('territorio-comune');
    const nationId = makeId('territorio-italia');
    const partyId = draft.partyMode === 'new' ? makeId('partito-utente') : draft.partyMode === 'existing' ? draft.partyId : null;
    // The comune chosen from the ISTAT list: the choice is the player's, the code and the unit are ISTAT's.
    const istat = /^\d{6}$/.test(draft.municipalityCode ?? '') ? { istatCode: draft.municipalityCode, provinceCode: draft.provinceCode || null, provinceName: draft.provinceName || null, provinceType: draft.provinceType || null, reference: { source: DATA_SOURCES.REAL, dataset: 'ISTAT — Elenco dei comuni italiani (21 febbraio 2026)', code: draft.municipalityCode } } : {};
    const territories = [
      { id: regionId, kind: 'regione', name: draft.region, parentId: null, source: DATA_SOURCES.USER },
      { id: municipalityId, kind: 'comune', name: draft.municipality.trim(), parentId: regionId, source: DATA_SOURCES.USER, ...istat }
    ];
    // The province of the comune (a territory of its own for a provincial career): the ISTAT unit, its name and its kind.
    const provinceId = makeId('territorio-provincia');
    if (draft.initialLevel === 'provinciale') territories.push({ id: provinceId, kind: 'provincia', name: draft.provinceName, parentId: regionId, source: DATA_SOURCES.USER, istatCode: draft.provinceCode, provinceType: draft.provinceType ?? null });
    const territoryId = draft.initialLevel === 'comunale' ? municipalityId : draft.initialLevel === 'provinciale' ? provinceId : regionId;
    if (['deputato','senatore','europeo'].includes(draft.initialLevel)) territories.push({ id: nationId, kind: 'stato', name: 'Italia', parentId: null, source: DATA_SOURCES.USER });

    const parties = state.dataset.parties.filter(party => party.source === DATA_SOURCES.USER);
    if (draft.partyMode === 'existing' && ![...parties, ...realParties].some(party => party.id === draft.partyId && isSelectableParty(party))) throw new Error('Il partito selezionato non è disponibile.');
    if (draft.partyMode === 'new') {
      if (!draft.partyName?.trim() || !draft.partyAbbreviation?.trim() || !draft.partyDescription?.trim() || !draft.partyOrientation) throw new Error('Completa i dati del nuovo partito.');
      // The player's party has a complete identity: name, initials, colours, orientation, programme and logo (source: user).
      const logoMode = ['builder', 'url', 'upload'].includes(draft.partyLogoMode) ? draft.partyLogoMode : 'builder';
      parties.push({
        id: partyId, name: draft.partyName.trim(), officialName: draft.partyName.trim(), abbreviation: draft.partyAbbreviation.trim().toUpperCase(),
        description: draft.partyDescription.trim(), color: draft.partyColor || '#264d82', color2: null, orientation: draft.partyOrientation,
        program: (draft.partyProgram ?? []).filter(id => AREA_BY_ID[id]).slice(0, 4),
        logo: logoMode === 'url' ? { kind: 'url', url: String(draft.partyLogoUrl).trim() } : logoMode === 'upload' ? { kind: 'upload' } : { kind: 'builder', shape: draft.partyLogoShape ?? 'cerchio', symbol: draft.partyLogoSymbol ?? 'freccia', secondary: /^#[\da-f]{6}$/i.test(draft.partyLogoSecondaryColor ?? '') ? draft.partyLogoSecondaryColor : '#f2c14e' },
        politicalPosition: POSITIONS_SET.has(draft.partyPosition) ? draft.partyPosition : 'centro',
        foundedAt: today, status: 'attivo',
        policyPositions: { ...draft.policyPositions }, source: DATA_SOURCES.USER, createdAt: today, logoUrl: null, logoAsset: null, logoSource: null, logoVerified: null, logoAlt: `Logo di ${draft.partyName.trim()}`
      });
    }
    const profession = draft.previousProfession.trim();
    // The difficulty shifts where the player starts: more or less popularity, reputation and influence.
    const difficulty = difficultyId(draft.difficulty);
    const statistics = Object.fromEntries(Object.entries(initialCareerStatistics(draft.initialLevel)).map(([metric, value]) => { const bump = startDeltas[metric] ?? 0; const base = ['popularity', 'reputation', 'influence'].includes(metric) ? Math.max(0, Math.min(100, value + difficultyOf(difficulty).statStart)) : value; return [metric, bump ? Math.max(0, Math.min(100, round2(base + bump))) : base]; }));
    const datasetStatistics = [];
    const statisticIds = Object.entries(statistics).map(([metric, value]) => {
      const statisticId = makeId('stat-' + metric);
      datasetStatistics.push({ id: statisticId, subjectId: playerId, metric, value, unit: '100', asOf: today, source: DATA_SOURCES.SIMULATION });
      return statisticId;
    });
    const player = {
      id: playerId, firstName: draft.firstName.trim(), lastName: draft.lastName.trim(),
      displayName: draft.firstName.trim() + ' ' + draft.lastName.trim(), birthDate, gender: normalizeGender(draft.gender), avatar: avatarForGender(normalizeAvatar(draft.avatar), normalizeGender(draft.gender)),
      region: draft.region, municipality: draft.municipality.trim(), municipalityCode: istat.istatCode ?? null, province: istat.provinceName ?? null, previousProfession: profession,
      partyId, territoryId, roleId: makeId('incarico'), source: DATA_SOURCES.USER, createdAt: today
    };
    const chamber = !directPresident && !externalPremier ? CAREER_LEVELS[draft.initialLevel]?.chamber ?? null : null;
    const office = {
      id: player.roleId, title: level.office,
      institution: draft.initialLevel === 'comunale' ? 'Comune di ' + draft.municipality.trim() : draft.initialLevel === 'provinciale' ? institutionName('provincia', { provinceName: draft.provinceName, provinceType: draft.provinceType }) : draft.initialLevel === 'regionale' ? 'Regione ' + draft.region : chamber === 'camera' ? 'Camera dei deputati' : chamber === 'senato' ? 'Senato della Repubblica' : draft.initialLevel === 'europeo' ? 'Parlamento europeo' : 'Repubblica italiana',
      // A seat at the European Parliament is an office of the European vote ('europee'), like the one a campaign wins.
      level: draft.initialLevel === 'europeo' ? 'europee' : draft.initialLevel, politicianId: playerId, territoryId, startDate: today, endDate: null,
      source: chamber || draft.initialLevel === 'europeo' ? DATA_SOURCES.SIMULATION : DATA_SOURCES.USER
    };
    const dataset = emptyDataset();
    dataset.parties = parties;
    dataset.politicians = [player];
    dataset.territories = territories;
    dataset.offices = directPresident || externalPremier ? [] : [office];
    // A provincial councillor is a mayor or a municipal councillor of the province: the career starts with the seat in the own comune too.
    if (draft.initialLevel === 'provinciale') dataset.offices.push({ id: makeId('incarico'), title: CAREER_LEVELS.comunale.office, institution: 'Comune di ' + draft.municipality.trim(), level: 'comunale', politicianId: playerId, territoryId: municipalityId, startDate: today, endDate: null, source: DATA_SOURCES.USER });
    dataset.statistics = datasetStatistics;
    const parliamentContext = directPresident
      ? { mode: 'presidential-scenario', chamber: null, groupId: null, source: DATA_SOURCES.SIMULATION }
      : externalPremier
        ? { mode: 'external', chamber: null, groupId: null, source: DATA_SOURCES.SIMULATION }
        : chamber ? {
      mode: 'real-context', chamber, groupId: draft.parliamentaryGroupId,
      territoryName: draft.region, source: DATA_SOURCES.SIMULATION,
      realReferences: { chamberId: chamber === 'camera' ? 'chamber-camera' : 'chamber-senato', groupId: draft.parliamentaryGroupId }
    } : null;
    const career = {
      id, name: player.displayName + ' — ' + (alternative ? startTitleOf(draft.scenario, draft.regimeRole) : draft.startingOffice ? STARTING_OFFICES[draft.startingOffice]?.label ?? level.shortLabel : level.shortLabel), playerId, partyId,
      initialLevel: draft.initialLevel, territoryId, statisticsIds: statisticIds,
      startedAt: today, createdAt: new Date().toISOString(), status: 'active', parliamentContext, difficulty, ...careerFieldsOf(draft.modeFamily === 'alternativa' && draft.scenario ? `alt:${draft.scenario}` : draft.gameMode), ...(alternative ? { regimeRole: draft.regimeRole, alternativeStart: { scenario: draft.scenario, role: draft.regimeRole, home: { region: draft.region, municipality: draft.municipality } } } : {}),
      startingRole: draft.startingRole,
      startingOffice: draft.startingOffice,
      // The scenario of the opening poll (null: the real Supermedia, as always).
      pollScenario: pollScenario.mode === 'realistico' ? null : pollScenario,
      // The starting conditions in force (null for an ordinary start) and the way the career began, for the Hall of Fame.
      start: hasStart(plan) ? plan : null, startProfile: hasStart(plan) ? plan.profile : 'ordinaria',
      // The legacy of a concluded career this one started from (the Hall of Fame keeps the original).
      legacyFrom: legacyEntry ? { id: legacyEntry.id, name: legacyEntry.name } : null,
      ...(draft.matchStart ? { matchStart: draft.matchStart } : {})
    };
    let parliament = chamber || externalPremier || directPresident ? createParliamentState({ career, player, groups: realGroups, currentDate: today, politicalCapital: statistics.influence, referenceGovernment }) : null;
    if (parliament) {
      career.parliamentHistory = [...parliament.history];
      dataset.events = parliament.history.map(event => ({ id: event.id, title: event.text, date: event.date, category: 'parlamento', status: event.type, territoryId: null, impact: event.details, source: DATA_SOURCES.SIMULATION }));
    }
    const partyRecord = [...parties, ...realParties].find(item => item.id === partyId);
    const base = {
      version: STATE_VERSION, saveMeta: { careerId: id, revision: 0, switchFromCareerId: (careerAway ? storage.load()?.career?.id : state.career?.id) ?? null, switchIntent: true }, campaign: null, parliament, career,
      clock: { ...state.clock, currentDate: today }, dataset,
      ui: { activePage: 'panoramica', saveName: 'Salvataggio locale', toast: 'Carriera iniziata: la tua prima settimana è in agenda' }
    };
    const startingRole = draft.matchStart && draft.partyMode === 'new' ? STARTING_ROLES.segretarioNazionale : draft.partyMode === 'existing' ? STARTING_ROLES[draft.startingRole] ?? STARTING_ROLES.militante : null;
    const game = buildGame(base, { partyLabel: partyRecord ? partyRecord.officialName ?? partyRecord.name : null, founder: draft.partyMode === 'new' && !draft.matchStart });   // (in a match everybody leads a party of the same strength: a new one is not smaller nor richer)
    let startingOfficeId = null;
    if (game.party && startingRole) {
      const rank = PARTY_RANKS[startingRole.partyRank] ?? PARTY_RANKS[0];
      if (startingRole.partyRank > 0 || !(game.party.rank > 0)) {
        game.party.rank = rank.level;
        if (game.party.affiliation !== 'founder') game.party.rankTitle = rank.title;
      }
      if (startingRole.partyRank > 0) {
        startingOfficeId = makeId('incarico-partito');
        dataset.offices.push({ id: startingOfficeId, title: startingRole.label, institution: partyRecord?.officialName ?? partyRecord?.name ?? 'Partito', level: 'partito', politicianId: playerId, territoryId: null, startDate: today, endDate: null, source: DATA_SOURCES.SIMULATION });
      }
    }
    if (draft.startingOffice === 'presidenteConsiglio') {
      parliament = playerGovernment(parliament, playerId, externalPremier ? null : draft.parliamentaryGroupId, today);
      const officeId = `incarico-premier-${parliament?.government?.id ?? makeId('governo-iniziale')}`;
      dataset.offices.push({ id: officeId, title: STARTING_OFFICES.presidenteConsiglio.label, institution: 'Governo della Repubblica', level: 'presidente-consiglio', politicianId: playerId, territoryId: null, startDate: today, endDate: null, source: DATA_SOURCES.SIMULATION });
      player.roleId = officeId;
      career.startingOfficeId = officeId;
    } else if (startingOfficeId) career.startingOfficeId = startingOfficeId;
    base.parliament = parliament;
    const built = buildWorld({ ...base, game }, partyRecord ?? null);
    const calendared = built && localElections ? withLocalCalendar(built, localSummary(localElections), today) : built;
    const leaned = calendared?.localCalendar && electoralGeography ? withRegionalLeans(calendared, regionalLeans(electoralGeography)) : calendared;
    // The programme of the player's own party (the one chosen in the wizard, or kept by the party of the user he joins): in the career and in the agenda of its force.
    const programAreas = ((draft.partyMode === 'new' ? draft.partyProgram : partyRecord?.source === DATA_SOURCES.USER ? partyRecord.program : null) ?? []).filter(id => AREA_BY_ID[id]).slice(0, 4);
    const world = leaned && programAreas.length ? setPlayerAgenda(leaned, programAreas) : leaned;
    const society = buildSociety({ ...base, game });
    const national = createNationalState({ currentDate: today, legislature: game.legislature });
    if (programAreas.length && game.party) game.party.program = { areas: programAreas, since: 1, source: DATA_SOURCES.SIMULATION };
    const startingPathLabel = draft.startingOffice ? STARTING_OFFICES[draft.startingOffice]?.label ?? level.office : level.office;
    const startingPartyRole = startingRole?.label ?? (draft.partyMode === 'new' ? 'Fondatore e leader' : 'Nessuna posizione di partito');
    game.timeline = [{ id: makeId('storia'), week: 1, date: today, kind: 'inizio', title: `Inizia la carriera: ${startingPathLabel}`, detail: `${startingPartyRole} · ${draft.municipality.trim()}, ${draft.region}${partyRecord ? ` · ${partyRecord.officialName ?? partyRecord.name}` : draft.partyMode === 'new' ? ` · ${draft.partyName.trim()}` : ' · indipendente'}`, tone: 'good', source: DATA_SOURCES.SIMULATION }];
    if (alternative) game.timeline[0] = { ...game.timeline[0], ...altStartEntry(career, partyRecord) };
    if (career.pollScenario) game.timeline.push({ id: makeId('storia'), week: 1, date: today, kind: 'inizio', title: `Sondaggio iniziale: scenario ${POLL_SCENARIOS[career.pollScenario.mode].label.toLowerCase()}`, detail: career.pollScenario.mode === 'casuale' ? `Quadro politico inventato dal seme «${career.pollScenario.seed}» sulle forze della Supermedia reale: percentuali simulate, non quelle della fonte.` : 'Percentuali scritte dal giocatore sulle forze della Supermedia reale: non sono quelle della fonte.', tone: 'neutral', source: DATA_SOURCES.SIMULATION });
    if (hasStart(plan)) game.timeline.push({ id: makeId('storia'), week: 1, date: today, kind: 'inizio', title: `Punto di partenza: ${plan.label}`, detail: planLines(plan).map(item => `${item.label} ${item.level}/3`).join(' · '), tone: 'neutral', source: DATA_SOURCES.SIMULATION });
    // The game being replaced is kept in a slot, so a new game never erases an old one.
    if (store.hasCareer()) keepCurrent(`${slotMeta(state).player} · partita precedente`);
    let presidency = createPresidency({ date: today, seed: seedOf(base) });
    if (directPresident) {
      presidency = startPlayerPresidency(presidency, { date: today, politician: player });
      const officeId = `incarico-presidente-${presidency.incumbent.number}`;
      const office = { id: officeId, title: 'Presidente della Repubblica (scenario alternativo)', institution: 'Quirinale (scenario di gioco)', level: 'presidente', politicianId: playerId, territoryId: null, startDate: today, endDate: null, source: DATA_SOURCES.SIMULATION };
      dataset.offices.push(office);
      player.roleId = officeId;
      career.currentLevel = 'presidente'; career.status = 'elected'; career.startingOfficeId = officeId;
      game.flags = { ...game.flags, president: { since: presidency.incumbent.since, termEnds: termEndOf(presidency.incumbent) } };
      game.timeline[0] = { ...game.timeline[0], detail: `Scenario alternativo · mandato presidenziale dal ${today} · nessun incarico parlamentare o di partito`, tone: 'good', ...(alternative ? altStartEntry(career, null) : {}) };
    }
    state = { ...base, game, world, society, national, presidency, parliament: withCapital(parliament, game) };
    // An ALTERNATIVA career has a regime (monarchy, authoritarian regime, crisis); a classic one never does.
    if (modeProfile(career).alternative) state = { ...state, regime: createRegime({ scenario: career.scenario, date: today, week: 1, rand: seededRandom(`${id}|regime|inizio`), role: career.regimeRole, player: { name: `${draft.firstName ?? ''} ${draft.lastName ?? ''}`.trim(), age: ageOn(draft.birthDate, today), home: { region: draft.region, municipality: draft.municipality } } }) };
    if (alternative) state = syncRegime(state, today);
    // A local career starts with a council seat (a plain member has none).
    const member = draft.startingOffice === 'iscritto' || draft.startingOffice === 'scenario';
    const localKind = { comunale: 'comune', provinciale: 'comune', regionale: 'regione' }[draft.initialLevel];
    if (!directPresident && !member && localKind && world) state = withInstitution(state, simulatedInstitution(state, localKind, today));
    // ...and a provincial career in the council of the province too, besides the one of the own comune.
    if (!directPresident && !member && draft.initialLevel === 'provinciale' && world) state = withInstitution(state, simulatedInstitution(state, 'provincia', today));
    // A European career starts with a seat in the European Parliament, in the group of the own party (or non-attached).
    if (!directPresident && draft.initialLevel === 'europeo' && world) state = withInstitution(state, europeanInstitution(state, today));
    // A plain member: no seat, and no office of a day in the history.
    if (member && world) {
      if (!state.local) state = { ...state, local: localOf(state) };
      for (const inst of localOf(state).institutions.filter(item => item.status === 'active')) state = closeInstitution(state, inst.kind, today, 'concluso', { id: inst.id });
      state = { ...state, dataset: { ...state.dataset, offices: state.dataset.offices.filter(item => !(item.politicianId === playerId && item.level !== 'partito' && (item.startDate ?? today) >= today)).map(item => item.politicianId === playerId && !item.endDate && item.level !== 'partito' ? { ...item, endDate: today, endReason: alternative ? 'inizio dello scenario' : 'inizio come semplice iscritto' } : item) } };
      state = withLocalLevel(state);
      if (state.career.currentLevel) state = { ...state, career: { ...state.career, currentLevel: null } };
      // the office shown for the player is one that exists: the party's, or none
      { const own = state.dataset.offices.find(item => item.politicianId === playerId && !item.endDate)?.id ?? null; state = { ...state, dataset: { ...state.dataset, politicians: state.dataset.politicians.map(item => item.id === playerId ? { ...item, roleId: own } : item) } }; }
    }
    // The career enters the scene on the date chosen in the creator (the weeks after the real data run with the simulation's own choices), then the starting situation chosen
    // (early elections, a fallen Government, a split…) is applied: the same engine changes as the Test Lab presets, once, written in the career's memory (core/start-situations.js).
    // In this order the situation is how the player FINDS the country on the first day they play, and its open decisions wait for them.
    state = { ...state, career: { ...state.career, start: { ...(state.career.start ?? {}), situation: startSituation(draft.situation).id, requestedDate: draft.startDate && draft.startDate !== today ? draft.startDate : null } } };
    timelineBase = state;
    persist({ force: true }); emit();
    if (draft.startDate && draft.startDate > today && !startDateProblem(draft.startDate, today)) store.advanceToStart(draft.startDate);
    const situation = startSituation(draft.situation);
    if (situation.preset) {
      try {
        const out = applyStartSituation(state, situation.id, { date: state.clock.currentDate, week: state.game.week.index, seed: `${id}|situazione` });
        state = rememberFact(out.state, { kind: 'situazione-iniziale', text: `Situazione di partenza: ${situation.label}. ${situation.text}`, weight: 1 });
      } catch (error) { state = rememberFact(state, { kind: 'situazione-iniziale', text: `Situazione di partenza «${situation.label}» non applicabile a questa carriera: ${error.message}`, weight: 0.2 }); }
      timelineBase = state;
      persist({ force: true }); emit();
    }
    return player;
  },
  // A career that starts after the day of the real data: the weeks in between run (as the Test Lab advance does, without its log), stopping at a choice that cannot wait.
  advanceToStart(date) {
    requireCareer();
    const days = Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${state.clock.currentDate}T12:00:00Z`)) / 86400000);
    const weeks = Math.min(MAX_START_WEEKS, Math.max(0, Math.ceil(days / 7)));
    let done = 0;
    for (let i = 0; i < weeks; i++) { if (state.night || state.scene || state.vote || state.floor || state.campaign) break; store.advanceTurn(1); done++; }
    state = rememberFact(state, { kind: 'situazione-iniziale', text: `La carriera entra in scena il ${state.clock.currentDate}: ${done} settimane simulate dopo i dati reali.`, weight: 0.4 });
    timelineBase = state;
    persist({ force: true }); emit();
    return done;
  }
};
// While the election night lasts (night-engine.js) the simulation is suspended: no week, no world update, no campaign activity, no decision of the career. Only what the night itself needs
// (its own actions), what reads (views, previews, odds), the saves, the menu and the settings of the account stay available. Everything else refuses and changes nothing.
const NIGHT_ALLOWED = new Set(['subscribe', 'openVotes', 'votesStoppingTheWeek', 'setHeadlessVoter', 'navigate', 'save', 'preserveCheck', 'labelSave', 'whenSaved', 'slotConfirmed', 'saveToSlot', 'loadSlot', 'exportSlot', 'restoreLocalVersion', 'exportLocalVersion', 'deleteSlot', 'loadGame', 'exportSave', 'careerIdsOnDevice', 'resumeLastCareer', 'clearAllSaves', 'setRealReference',
  'setElectionNightLive', 'electionNightLive', 'sceneChoose', 'sceneAbandon', 'sceneSkip', 'sceneMarkSeen', 'sceneView', 'advanceElectionNight', 'answerElectionNight', 'concludeElectionNight', 'dismissCelebration', 'dismissOutcome', 'homePlace', 'races', 'raceLapses', 'raceCandidates', 'hallOfFame', 'retirementProblem', 'legacyPreview',
  'addPlayTime', 'confirmPlayTime', 'setRewardsAuthoritative', 'creditDailyReward', 'creditCommunityReward', 'onRewardCredit', 'claimAdReward', 'claimFundsAdReward', 'partyRoleView', 'officialsView', 'officialPreview', 'designateOfficial', 'revokeOfficial', 'appointmentPreview', 'startMembershipCampaign', 'claimTreasuryAdReward', 'claimPrepAdReward', 'adExtraStatus', 'claimPurchasedFunds', 'purchasedFundsApplied', 'applyVoucher', 'voucherApplied', 'setPlayerAvatar', 'reconcileRewards', 'setMunicipalPopulation', 'setLocalCalendar', 'setElectoralGeography', 'electoralGeography', 'nationalOverview', 'reset', 'createCareer',
  'setReferenceGovernment', 'setParliamentaryGroups', 'setTerritorialData', 'weeklyNewsPopup', 'dismissHomeNews', 'syncRealContacts', 'cloudSnapshot', 'hasCareer', 'getState', 'getLastSaved', 'revision', 'removeHallEntry', 'retireCareer', 'changeMember', 'planPreview', 'presidencyView', 'pollScenarioView']);
for (const name of Object.keys(store)) {
  const original = store[name];
  if (typeof original !== 'function' || NIGHT_ALLOWED.has(name) || /(View|Preview|Odds|Block|Window|Summary|Status|Problem|Meta)$|^(current|get|is|has|list)[A-Z]/.test(name)) continue;
  store[name] = function guardedByTheNight(...args) {
    if (state.night) throw new Error('È in corso la Notte Elettorale: concludila prima di proseguire con la carriera.');
    if (state.scene) throw new Error('Sei in studio: concludi la scena prima di proseguire con la carriera.');
    return original.apply(store, args);
  };
}


// A compact report of the vote, kept in the career after the campaign is closed (results, territory, consequences).
function electionReport(campaign, result, aftermath) {
  // In a general or European election a row is a list, a party or a coalition (never the person at its head, whose name goes in the detail); an independent or local candidacy has no list to name.
  const national = ['politiche', 'europee'].includes(campaign.electionType);
  const candidateOfRow = row => campaign.candidates.find(item => item.id === row.candidateId);
  const listLabel = row => { const candidate = candidateOfRow(row); if (!candidate) return row.label ?? 'Candidato simulato'; if (candidate.isPlayer) return 'La tua lista'; if (candidate.partyLabel) return (row.memberCandidateIds?.length ?? 0) > 1 ? `${candidate.partyLabel} e alleati` : candidate.partyLabel; return candidate.realReference?.fullName ?? candidate.displayName ?? row.label ?? 'Candidato simulato'; };
  const personOf = row => { const candidate = candidateOfRow(row); return national && candidate && !candidate.isPlayer && candidate.partyLabel ? candidate.realReference?.fullName ?? null : null; };
  const candidateLabel = row => { if (national) return listLabel(row); const candidate = candidateOfRow(row); return candidate?.isPlayer ? 'La tua lista' : candidate?.realReference?.fullName ?? (candidate?.generated ? `${candidate.displayName}${candidate.partyLabel ? ` (${candidate.partyLabel})` : ''}` : candidate?.partyLabel ? `${candidate.partyLabel} (candidatura simulata)` : row.label ?? 'Candidato simulato'); };
  const candidateIdentity = candidate => ({ candidateId:candidate.id,personId:candidate.isPlayer?campaign.playerId:candidate.realReference?.politicianId??null,partyId:candidate.partyId??null,source:candidate.isPlayer?DATA_SOURCES.USER:candidate.realReference?.source===DATA_SOURCES.REAL?DATA_SOURCES.REAL:DATA_SOURCES.SIMULATION,verified:candidate.realReference?.verified===true });
  const latestPoll=campaign.polls?.at(-1);
  const playerPollShare=latestPoll?.results?.find(item=>item.candidateId===campaign.playerCandidateId)?.share;
  const outcome = result.outcome ?? {};
  return {
    campaignId: campaign.id, electionId: campaign.electionId ?? null, electionType: campaign.electionType, electionLabel: campaign.electionLabel, role: campaign.candidacy?.role ?? null, date: campaign.currentDate,
    outcome: { code: outcome.code ?? null, label: outcome.label ?? null, tone: outcome.tone ?? null, position: outcome.position ?? null, positionLabel: outcome.positionLabel ?? null, margin: outcome.margin ?? null, expected: outcome.expected ?? null, expectation: outcome.expectation ?? null, expectationLabel: outcome.expectationLabel ?? null, via: outcome.via ?? null, side: outcome.side ?? null, preference: outcome.preference ?? null, district: outcome.district ?? null, constituency: outcome.constituency ?? null, threshold: outcome.threshold ?? null, belowThreshold: Boolean(outcome.belowThreshold) },
    playerShare: result.playerShare, playerVotes: result.playerVotes, playerSeats: result.playerSeats, personalMandate: result.personalMandate, turnout: result.turnout ?? null, count: result.electorate ?? null, ballotLabel: result.ballotLabel ?? null, pollShare: latestPoll?(Number.isFinite(playerPollShare)?playerPollShare:null):(campaign.preparation?.pollShare??null),
    poll:latestPoll?{date:latestPoll.date,stage:latestPoll.stage,institute:latestPoll.institute,sample:latestPoll.sample,margin:latestPoll.margin,playerShare:Number.isFinite(playerPollShare)?playerPollShare:null,source:DATA_SOURCES.SIMULATION}:null,
    candidates:campaign.candidates.map(candidate=>({ ...candidateIdentity(candidate),displayName:candidate.realReference?.fullName??candidate.displayLabel??candidate.displayName })),
    groups: (result.groups ?? []).map(row => ({ ...(isOthersRow(row) ? { others: true } : {}), candidateId:row.candidateId,memberCandidateIds:row.memberCandidateIds??[],identity:candidateIdentity(campaign.candidates.find(item=>item.id===row.candidateId)??{id:row.candidateId}),label: candidateLabel(row), ...(personOf(row) ? { person: personOf(row) } : {}), percent: row.percent, votes: row.votes, seats: row.seats, player: row.candidateId === campaign.playerCandidateId, partyIds: row.partyIds ?? [], runoffPercent: row.runoffPercent ?? null })),
    territories: (result.territories ?? []).map(area => { const own = area.groups.find(row => row.candidateId === campaign.playerCandidateId); const top = area.groups[0]; return { name: area.name, weight: area.weight, percent: own?.percent ?? 0, position: area.playerPosition ?? null, winner: top ? candidateLabel(top) : null, winnerPercent: top?.percent ?? null }; }),
    runoff: (result.runoffResults ?? []).map(row => ({ label: candidateLabel(row), percent: row.percent, player: row.candidateId === campaign.playerCandidateId })),
    // Where the voters of the candidates who were out went (indication, share that followed, share that stayed home) and what the turnout was made of.
    runoffDetail: result.runoffDetail?.transfers?.length ? { transfers: result.runoffDetail.transfers.map(row => ({ label: candidateLabel({ candidateId: row.candidateId }), share: row.share, backs: row.backs ? (row.backs === campaign.playerCandidateId ? 'te' : candidateLabel({ candidateId: row.backs })) : null, pact: Boolean(row.pact), rates: Object.entries(row.rates).map(([id, rate]) => ({ label: id === campaign.playerCandidateId ? 'te' : candidateLabel({ candidateId: id }), rate })), abstain: row.abstain })), appeal: result.runoffDetail.appeal ?? 0 } : null,
    turnoutParts: campaign.electionDays?.at(-1)?.turnoutParts ?? null,
    consequences: { stats: aftermath.stats, party: aftermath.party, capital: aftermath.capital, office: aftermath.office, government: aftermath.government, lines: aftermath.lines, events: aftermath.events.map(item => item.id) },
    seatRule: result.seatRule ?? null, source: DATA_SOURCES.SIMULATION
  };
}
// The forces that stand with the player's: the coalition the party runs in at a general or European vote, the intesa or coalition it has in the world otherwise.
// The election of the national campaign (its id is kept in national.campaign): the registrations of the coalitions are for that exact vote.
const nationalElectionOf = (s, campaign) => (s.game?.elections ?? []).find(item => item.id === campaign?.electionId) ?? null;
function alliesOf(s, type, election = null) {
  const world = s.world;
  const forceId = world?.playerPartyId;
  if (!world || !forceId) return [];
  if (NATIONAL_TYPES.includes(type)) {
    const national = nationalOf(s);
    // the lists filed (national.campaign.fixed) are what stands; until then the coalitions are read again from the accords of today, a registration made this week included
    const coalitions = type === 'politiche' && national.campaign?.fixed && national.campaign?.coalitions?.length ? national.campaign.coalitions : buildCoalitions(world, { playerChoice: national.campaign?.playerChoice ?? null, election: type === 'politiche' ? (nationalElectionOf(s, national.campaign) ?? election) : election });
    return (coalitions.find(item => item.partyIds.includes(forceId))?.partyIds ?? []).filter(id => id !== forceId);
  }
  // A local vote: the partners of the player's alliance stand with the player only when the alliance is registered as a coalition for THIS vote (an old accord without registrations keeps doing so).
  const alliance = allianceOf(world, forceId);
  if (!alliance || (election ? !isElectoralFor(alliance, election) : (Array.isArray(alliance.coalitions) && !alliance.coalitions.some(item => item.status === 'approvata' && item.type === type)))) return [];
  return (election ? coalitionMembersFor(alliance, election) : alliance.partyIds).filter(id => id !== forceId);   // (the partners composed for this vote, else those of the alliance)
}
// The electorate of a vote, as far as the real map says: the registers of the 2022 general election (the latest real figure) for the whole country or for the region of
// a regional vote. The comuni and the provinces have no register in the data: their electorate stays unknown (its class, small or not, is the band the player picks).
function electorateFor(type, place) {
  const rows = electoralGeography?.camera?.collegi;
  if (!rows?.length) return null;
  const pick = type === 'regionale' ? rows.filter(row => row.region === place.region) : NATIONAL_TYPES.includes(type) ? rows : [];
  if (!pick.length) return null;
  const sum = key => pick.reduce((total, row) => total + (row[key] ?? 0), 0);
  return { electors: sum('electors'), validRatio: sum('voters') ? Math.round(sum('valid') / sum('voters') * 10000) / 10000 : null, basis: 'iscritti alle liste elettorali delle politiche 2022 (ultimo dato reale della mappa)' };
}
// What the career built so far gives the campaign beyond the numbers of the player: the record of the term that ends (the player's own, or of the
// administration he faces), the weight of the parties in the place of the vote, the rivals he has already met and the subjects who backed him.
// ---------- the races of the territorial votes: the candidates the leader fields ----------
// The leader of a party decides who runs in the regional, provincial and municipal races of the round (race-engine): a person of the staff, a politician the game
// knows, a new figure of the simulation, or himself (a campaign he plays, wherever the vote is held). It costs no days and no money: it is a decision, not an action.
// The races nobody plays are run by the party with the campaign-engine, week by week, and leave their result in the game. What the races need besides the state of
// the game (the units and the comuni of ISTAT, the parties the rivals come from) is given by the interface once it has loaded it.
let raceData = { units: [], municipalities: [], parties: [] };
const racesOf = s => s.races?.items ?? [];
const raceArchiveOf = s => s.races?.archive ?? [];
const withRaces = (s, items, archive = raceArchiveOf(s)) => ({ ...s, races: { version: 2, items, archive } });
const raceArchiveEntry = race => ({ ...race, raceId: race.id, electionId: race.electionId ?? race.id, date: race.electionDate, territoryId: race.territoryId ?? race.territory?.id ?? null, personId: race.candidacy?.personId ?? null, partyId: race.candidacy?.partyId ?? null, role: race.candidacy?.role ?? null, result: race.result ?? null, mandate: Boolean(race.result?.mandate ?? race.office), source: DATA_SOURCES.SIMULATION });
const raceLeader = s => Boolean(s.game?.party) && isSecretary(s.game.party);
// The party of the career in the races of the party. The identity is the party of the career (the same id the player's person, the campaign's candidate and the race carry); the force is
// what the polls measure it as (Sinistra Italiana and Europa Verde are measured as Alleanza Verdi e Sinistra): the weight in the polls, the effects on the world and the groups of the real
// Chambers go through the force, never the identity.
const raceParty = s => {
  const id = playerOf(s)?.partyId ?? s.career.partyId ?? s.world?.playerPartyId ?? null;
  return { id, forceId: s.world?.playerPartyId ?? (id ? pollForceOf(id) : null), label: s.game?.party?.label ?? s.world?.parties?.find(item => item.isPlayer)?.label ?? null };
};
const racePlaceOf = race => ({ municipalityCode: race.territory.municipalityCode ?? null, municipality: race.territory.kind === 'comune' ? race.territory.name : null, region: race.territory.region, province: race.territory.kind === 'provincia' ? race.territory.name : null, provinceCode: race.territory.provinceCode ?? null, provinceName: race.territory.kind === 'provincia' ? race.territory.name : null, provinceType: race.territory.provinceType ?? null });
// The parties the rivals of a race are drawn from: the ones the interface gave, else the forces of the political world.
function raceCatalog(s) {
  if (raceData.parties.length) return [...s.dataset.parties, ...raceData.parties];
  const forces = [...(s.world?.parties ?? []).filter(item => item.active && !item.isPlayer), ...(s.world?.latent ?? [])];
  return [...s.dataset.parties, ...forces.map(item => ({ id: item.id, name: item.label, officialName: item.label, abbreviation: item.abbreviation ?? null, source: item.refSource === 'user' ? DATA_SOURCES.USER : item.refSource === 'real' ? DATA_SOURCES.REAL : DATA_SOURCES.SIMULATION, status: 'active', politicalPosition: item.position ?? null, regionId: item.regionId ?? null }))];
}
// What the committees of the party do where the race is held (volunteers, organisation, money, strength): the party's roots in the territory.
function raceCommittees(s, race) {
  const org = s.game?.party?.org;
  if (!org?.committees?.length) return null;
  return committeeSupport(org, { electionType: race.level, region: race.territory.region, provinceCode: race.territory.provinceCode, municipality: race.territory.kind === 'comune' ? race.territory.name : null, week: s.game.week.index, party: s.game.party });
}
// The region of a parliamentarian, from the circoscription of his seat ("Sicilia 1").
const regionOfCircoscription = text => ITALIAN_REGIONS.find(name => territoryKey(text).startsWith(territoryKey(name))) ?? null;
// The people the leader can field besides himself: the local leaders of the party (staff), the real parliamentarians of its groups while the real Chambers sit, and
// the persons of the simulation the party already has (people it fielded before, members of its groups in the simulated Chambers).
function racePeople(s, people = {}) {
  const game = s.game;
  const party = raceParty(s);
  const org = game?.party?.org;
  const cadres = (game?.party?.life?.cadres ?? []).filter(item => item.status !== 'uscito' && !item.player).map(item => {
    const committee = (org?.committees ?? []).find(entry => entry.id === item.committeeId);
    return { id: item.id, personId: item.person?.id ?? null, personName: item.person?.displayName ?? null, label: `${cadreName(item)} · ${LOCAL_ROLES[item.level] ?? 'Dirigente locale'}${item.name ? ` di ${item.name}` : ''}`, region: item.region ?? null, municipality: item.level === 'comune' ? item.name : null, municipalityCode: committee?.municipalityCode ?? null, provinceCode: committee?.unitCode ?? null, status: item.status };
  });
  const groups = new Map(['camera', 'senato'].flatMap(chamber => (s.parliament?.chambers?.[chamber]?.groups ?? []).map(group => [group.groupId, group])));
  const real = (s.parliament?.legislature?.reference ?? 'real') === 'real' ? (people.politicians ?? []).filter(item => item.source === DATA_SOURCES.REAL && item.verified === true && !item.termEnd && groups.get(item.groupId)?.partyId && pollForceOf(groups.get(item.groupId).partyId) === party.forceId).map(item => ({ id: item.id, label: item.fullName, region: regionOfCircoscription(item.circoscription), source: DATA_SOURCES.REAL, held: item.chamber === 'senato' ? ['senatore'] : ['deputato'] })) : [];
  const known = s.dataset.politicians.filter(item => item.source === DATA_SOURCES.SIMULATION && [party.id, party.forceId].includes(item.partyId) && !/^persona-quadro-/.test(item.id)).map(item => ({ id: item.id, label: item.displayName, region: item.region ?? null, source: DATA_SOURCES.SIMULATION }));
  return { cadres, politicians: [...real, ...known] };
}
// The office the player would run for in a race, and what bars him from it: the offices he holds (a provincial president is a mayor, a seat in the province needs one in a
// comune, a member of the Government does not run for a territorial office). Never the territory: where he comes from only weighs on the result.
function racePlayerRole(s, race) {
  const check = role => candidacyBlock({ held: heldOfficesOf(s), facts: candidacyFacts(s, { electionType: race.level, race }), electionType: race.level, role, electionDate: race.electionDate, windowOpensAt: race.windowOpensAt ?? null, municipalVote: nextVoteOf(s, 'comunale'), candidacies: personalCandidacies(s.game, racesOf(s)), candidacyId: race.id });
  const wanted = RACE_ROLES[race.level];
  const block = check(wanted);
  if (!block) return { role: wanted, block: null };
  const fallback = race.level === 'provinciale' ? 'consigliere' : null;
  const other = fallback ? check(fallback) : block;
  return other ? { role: null, block } : { role: fallback, block: null };
}
// What the party can offer to the people it would field (race-engine.rosterQuality): how it stands in the polls, how solid its organisation is and how much money it has, each 0–100.
// The roots of the committees where the race is held are added per race (`committee`).
function racePartyStrength(s) {
  const own = s.world?.playerPartyId;
  const share = (s.world?.polls?.at(-1)?.results ?? []).find(row => row.partyId === own)?.share;
  const org = s.game?.party?.org;
  const balance = Number(org?.treasury?.balance ?? 0);
  const committees = org?.committees?.length ?? 0;
  const clamp100 = value => Math.max(0, Math.min(100, Math.round(value)));
  return {
    popularity: Number.isFinite(share) ? clamp100(share * 3.2) : 50,
    organisation: org ? clamp100((Number(org.cohesion ?? 50) * 0.55) + Math.min(45, committees * 5)) : 40,
    resources: org ? clamp100(balance <= 1000 ? 15 : 15 + 20 * Math.log10(balance / 1000)) : 30
  };
}
function raceChoiceContext(s, people = {}) {
  const game = s.game;
  const party = raceParty(s);
  const player = playerOf(s);
  const home = homePlace(s);
  const pool = racePeople(s, people);
  return {
    today: s.clock.currentDate, leader: raceLeader(s),
    career: { id: s.career.id, playerId: s.career.playerId, playerLabel: player?.displayName ?? 'Tu', partyId: party.id, forceId: party.forceId, partyLabel: party.label },
    player: Boolean(player),
    playerBlock: race => racePlayerRole(s, race).block,
    playerRole: race => racePlayerRole(s, race).role,
    // the offices a person already holds that would lapse (or bar the candidacy) if the person were elected here: the rule of the game, told before the choice
    lapsesOf: (item, race) => { const held = item.held ?? []; if (!held.length) return []; const role = racePlayerRole(s, race).role ?? RACE_ROLES[race.level]; return candidacyLapses({ held, facts: null, electionType: race.level, role }).map(entry => `Se eletto lascia ${entry.label.toLowerCase()}: ${entry.rule}`); },
    cadres: pool.cadres, politicians: pool.politicians, people: s.dataset.politicians,
    homeVotes: (game?.elections ?? []).map(item => ({ id: item.id, type: item.type, label: item.label, electionDate: item.electionDate, windowOpensAt: item.windowOpensAt ?? null, status: item.status })),
    from: { region: home.region, municipality: home.municipality, municipalityCode: home.municipalityCode, provinceCode: home.provinceCode },
    committee: race => raceCommittees(s, race)?.strength ?? 0,
    standing: game ? Math.round(standingFactors({ game, stats: statsOf(s), parliament: s.parliament }).territorialRep) : null,
    playerStats: statsOf(s),
    training: trainingBonus(s.game?.party?.org, s.game?.week?.index ?? 0),
    party: racePartyStrength(s)
  };
}
// The slate of the races in front of the leader: the real calendar of the votes, the territories the party weighs most in, the nearest first.
// The comune where the round of the amministrative gives the player a race to stand in: one of his region (not his own, which has its own vote), drawn from the career and the round so
// that it never changes; among those with residents on record the small and the very large ones are left out. Null while the list of the comuni is not loaded.
function roundTerritoryOf(s, round) {
  const home = homePlace(s);
  const units = new Map(raceData.units.map(unit => [unit.code, unit]));
  const named = raceData.municipalities.map(comune => ({ comune, unit: units.get(comune.unit) })).filter(item => item.unit && item.comune.code !== home.municipalityCode);
  const inRegion = named.filter(item => (item.unit.gameRegion ?? item.unit.region) === home.region);
  const fitting = list => { const sized = list.filter(item => { const residents = residentsOfMunicipality(item.comune.code); return residents !== null && residents >= 3000 && residents <= 120000; }); return sized.length ? sized : list; };
  const pool = fitting(inRegion.length ? inRegion : named);
  if (!pool.length) return null;
  const pick = pool[hashText(`${s.career.id}|${round.id}`) % pool.length];
  return { kind: 'comune', name: pick.comune.name, region: pick.unit.gameRegion ?? pick.unit.region, code: pick.comune.code, provinceCode: pick.unit.code, municipalityCode: pick.comune.code };
}
function refreshRaces(s, today = s.clock.currentDate) {
  if (!s.game || s.game.status === 'ended') return s;
  const leader = raceLeader(s);
  if (!leader && !(s.game.rounds?.length && raceData.municipalities.length)) return s;
  if (leader && !localElections && !(s.game.rounds?.length && raceData.municipalities.length)) return s;
  const home = homePlace(s);
  const world = s.world;
  const own = world?.playerPartyId ?? null;
  const weights = {};
  const weightOf = region => !world || !own ? 0 : (weights[region] ??= regionalShares(world, region).find(row => row.partyId === own)?.share ?? 0);
  const fresh = leader && localElections ? buildSlate({ today, calendar: localElections, units: raceData.units, municipalities: raceData.municipalities, avoid: { regions: [home.region], provinceCodes: [home.provinceCode], municipalityCodes: [home.municipalityCode] }, weightOf, hasProvincial: hasProvincialLevel }) : [];
  const previous = racesOf(s);
  const merged = syncRoundRaces(mergeSlate(previous, fresh, today), s.game.rounds, { today, territoryOf: round => roundTerritoryOf(s, round) });
  const keptIds = new Set(merged.map(race => race.id));
  const archived = previous.filter(race => !keptIds.has(race.id) && (race.candidacy || race.result || ['held', 'missed'].includes(race.status)));
  const archiveById = new Map(raceArchiveOf(s).map(race => [race.id, race]));
  for (const race of archived) archiveById.set(race.id, raceArchiveEntry(race));
  const archive = [...archiveById.values()].sort((a, b) => String(a.electionDate ?? '').localeCompare(String(b.electionDate ?? '')) || String(a.id).localeCompare(String(b.id)));
  return JSON.stringify([merged, archive]) === JSON.stringify([previous, raceArchiveOf(s)]) ? s : withRaces(s, merged, archive);
}
const replaceRace = (s, race) => withRaces(s, racesOf(s).map(item => item.id === race.id ? race : item));
const raceTitleOf = outcome => outcome.result.won ? 'vince' : outcome.result.mandate ? 'entra in consiglio all’opposizione' : 'non è eletto';
// A race the party runs by itself: the campaign of the campaign-engine for the candidate the leader chose, from the opening of the candidacies to the vote, with what the
// game has today: the weight of the party in the polls of the territory, its programme (the agenda of its force), the candidate, his rooting, the committees of the
// party, the rivals, the allies of the party and the course of its polls. What comes out is kept in the race: standing, polls, result, office.
function settleSimulatedRace(s, raceId, date) {
  const race = racesOf(s).find(item => item.id === raceId);
  if (!race?.candidacy) return s;
  // Only the races nobody plays are run by the party: a race the player leads (or has led) has its result from the campaign he played, never from a second simulation.
  if (race.status !== 'confirmed' || race.candidacy.kind === 'player' || race.campaignId || s.campaign?.raceId === race.id) return s;
  const party = raceParty(s);
  const place = racePlaceOf(race);
  const candidacy = race.candidacy;
  const committees = raceCommittees(s, race);
  const rooting = rootingOf({ race, from: candidacy.from ?? {}, committee: committees?.strength ?? 0 }).points;
  // the candidate the leader chose brings the stats of his kind moved by HIS profile (a candidacy from before the profiles has none: the stats of the kind alone)
  const stats = profileStats(candidacy.kind, profileExtra(candidacy.profile));
  const standIn = { id: candidacy.personId, displayName: candidacy.label, partyId: party.id, region: place.region, municipality: place.municipality, province: place.provinceName, territoryId: null, roleId: null };
  const context = campaignContextOf(s, { electionType: race.level, racePlace: place, raceRef: race });
  const poll = campaignPollBonus(s.world, race.level, stats, s.game.relations, { region: place.region });
  const row = s.world?.polls?.at(-1)?.results?.find(item => item.partyId === s.world?.playerPartyId);
  const args = {
    career: { id: `${s.career.id}|${race.id}`, initialLevel: s.career.initialLevel, territoryId: null, partyId: party.id }, player: standIn,
    statistics: Object.entries(stats).map(([metric, value]) => ({ subjectId: standIn.id, metric, value })), offices: [], territories: [], partyCatalog: raceCatalog(s), currentDate: race.windowOpensAt,
    config: { ...context, rivalHistory: [], endorsers: [], electionType: race.level, role: RACE_ROLES[race.level], objective: 'seat', ...(race.level === 'comunale' ? (info => ({ municipalityBand: info.band, municipalityBandInfo: info }))(bandOfComune(race.territory.municipalityCode ?? race.territory.code)) : {}), realCandidates: [] }
  };
  const campaign = runRace(args, { rooting, pollShare: poll.share ?? null, pollBonus: poll.bonus, partyTrend: row?.delta ?? 0, resources: committees ? { money: committees.funds, volunteers: committees.volunteers, organization: committees.organization + profileOrganisation(candidacy.profile) } : null });
  const outcome = raceOutcome(campaign, race);
  if (!outcome) return s;
  const text = `${race.label}: ${candidacy.label} ${raceTitleOf(outcome)} (${String(outcome.result.share).replace('.', ',')}%)`;
  let next = replaceRace(s, { ...race, status: 'held', campaignId: campaign.id, result: outcome.result, polls: outcome.polls, office: outcome.office, history: [{ date, text: `Voto del ${formatDate(race.electionDate)}: ${outcome.result.outcomeLabel ?? raceTitleOf(outcome)} · ${String(outcome.result.share).replace('.', ',')}%`, source: DATA_SOURCES.SIMULATION }, ...race.history] });
  // A simulated person elected gets the office in the records of the game; a real politician stays as the real data have him (the office is only in the race).
  if (candidacy.personRef?.source === DATA_SOURCES.SIMULATION) {
    const territoryId = race.territoryId ?? race.territory?.id ?? null;
    const sameOffice = item => item.politicianId === candidacy.personId && item.level === race.level && !item.endDate && (territoryId ? item.territoryId === territoryId : item.institution === race.territory.name);
    const offices = next.dataset.offices.map(item => sameOffice(item) ? { ...item, endDate: race.electionDate, endReason: outcome.result.mandate ? 'scadenza' : 'non rieletto' } : item);
    if (outcome.office) offices.push({ id: `incarico-gara-${hashText(`${race.id}|${candidacy.personId}`).toString(36)}`, raceId: race.id, electionId: race.electionId ?? race.id, title: outcome.office.title, institution: race.label.replace(/^[^·]+· /, ''), level: race.level, side: outcome.office.side, politicianId: candidacy.personId, territoryId: race.territoryId ?? race.territory?.id ?? null, startDate: race.electionDate, endDate: null, endReason: null, source: DATA_SOURCES.SIMULATION });
    next = { ...next, dataset: { ...next.dataset, offices } };
  }
  const rules = RACE_RULES.effects;
  const delta = outcome.result.won ? rules[race.level] : outcome.result.mandate ? 0 : -rules[race.level] * rules.defeat;
  const own = next.world?.playerPartyId;
  if (next.world) next = { ...next, world: addWorldEffects(next.world, own && delta ? [{ partyId: own, delta: Math.round(delta * 1000) / 1000, remaining: 6, cause: 'gara-territoriale', label: race.label }] : [], date, { title: text, body: `Il candidato del partito ${raceTitleOf(outcome)}: ${outcome.result.winner ? `primo ${outcome.result.winner.label} con il ${String(outcome.result.winner.percent).replace('.', ',')}%` : 'voto concluso'} (corsa simulata, senza gestione giornaliera).`, tone: outcome.result.won ? 'good' : 'neutral', icon: 'ballot' }) };
  if (next.game) {
    const game = deepCopy(next.game);
    game.party?.history?.push({ week: game.week.index, date, text, source: DATA_SOURCES.SIMULATION });
    // loyalty and ambition of the candidate weigh on the life of the party (race-engine.internalEffect)
    const inner = candidacy.kind === 'player' ? { cohesion: 0, note: null } : internalEffect(candidacy.profile, { won: outcome.result.won, mandate: outcome.result.mandate });
    if (inner.cohesion && game.party?.org) { game.party.org = { ...game.party.org, cohesion: Math.max(0, Math.min(100, (game.party.org.cohesion ?? 50) + inner.cohesion)) }; game.party.history?.push({ week: game.week.index, date, text: `${inner.note} (${inner.cohesion > 0 ? '+' : ''}${inner.cohesion} coesione)`, source: DATA_SOURCES.SIMULATION }); }
    next = { ...next, game: addDiary(game, { kind: 'elezioni', date, title: text, lines: [`Radicamento ${candidacy.rooting >= 0 ? '+' : ''}${String(Math.round(rooting * 10) / 10).replace('.', ',')} · ${campaign.pollObservatory?.waves?.length ?? 0} onde di sondaggi`, ...(outcome.office ? [outcome.office.title] : [])], tone: outcome.result.won ? 'good' : 'neutral' }) };
  }
  return next;
}
// The candidacy of the player was filed (the leader chose himself) but he never began the campaign: he stands all the same. The closing of the candidacies is not the end of the race (the
// vote is still ahead): at the vote the party runs the campaign in his place and the result is his, through the same closing as a campaign he played (race, campaign, election, office and
// history are one chain). Never while another campaign of his is on: the week after.
function settleUnplayedPlayerRace(s, raceId, date) {
  const race = racesOf(s).find(item => item.id === raceId);
  if (!race?.candidacy || race.candidacy.kind !== 'player' || !['confirmed', 'missed'].includes(race.status) || race.campaignId || race.result) return s;
  if (s.campaign?.status === 'active') return s;
  const person = playerOf(s);
  if (!person) return s;
  const party = raceParty(s);
  const place = racePlaceOf(race);
  const committees = raceCommittees(s, race);
  const home = homePlace(s);
  const rooting = rootingOf({ race, from: race.candidacy.from ?? { region: home.region, municipality: home.municipality, municipalityCode: home.municipalityCode, provinceCode: home.provinceCode }, committee: committees?.strength ?? 0, standing: s.game ? Math.round(standingFactors({ game: s.game, stats: statsOf(s), parliament: s.parliament }).territorialRep) : null }).points;
  const role = race.candidacy.role ?? RACE_ROLES[race.level];
  const context = campaignContextOf(s, { electionType: race.level, racePlace: place, raceRef: race });
  const poll = campaignPollBonus(s.world, race.level, statsOf(s), s.game.relations, { region: place.region });
  const row = s.world?.polls?.at(-1)?.results?.find(item => item.partyId === s.world?.playerPartyId);
  const player = { ...person, region: place.region, municipality: place.municipality ?? person.municipality, province: place.provinceName ?? person.province ?? null, territoryId: null, partyId: party.id ?? person.partyId ?? null };
  const args = {
    career: s.career, player, statistics: s.dataset.statistics, offices: s.dataset.offices, territories: s.dataset.territories, partyCatalog: raceCatalog(s), currentDate: race.windowOpensAt,
    config: { ...context, rivalHistory: [], endorsers: [], electionType: race.level, role, objective: 'seat', ...(race.level === 'comunale' ? (info => ({ municipalityBand: info.band, municipalityBandInfo: info }))(bandOfComune(race.territory.municipalityCode ?? race.territory.code)) : {}), realCandidates: [] }
  };
  const campaign = runRace(args, { rooting, pollShare: poll.share ?? null, pollBonus: poll.bonus, partyTrend: row?.delta ?? 0, resources: committees ? { money: committees.funds, volunteers: committees.volunteers, organization: committees.organization } : null });
  if (!campaign.result) return s;
  campaign.raceId = race.id; campaign.electionId = race.electionId ?? race.id; campaign.racePlace = place; campaign.rooting = rooting; campaign.electionLabel = race.label;
  const closed = closeCampaign({ ...s, campaign }, campaign);
  const done = racesOf(closed).find(item => item.id === race.id);
  if (!done || done.status !== 'held') return s;
  return replaceRace(closed, { ...done, history: done.history.map((item, index) => index === 0 ? { ...item, text: item.text.replace('(la campagna l’hai guidata tu)', '(non hai avviato la campagna: l’ha condotta il partito per te)') } : item) });
}
// The weekly step of the races: the slate renews, the races nobody plays and the candidacies the player filed without a campaign are run at their vote. The closing of the candidacies
// never ends a race: a candidacy that is there stays there until the vote.
function tickRaces(s, date) {
  if (!s.game || s.game.status === 'ended' || electoralModeOf(formOf(s)) !== 'libere') return s;
  let next = refreshRaces(s, date);
  for (const race of racesOf(next)) {
    let current = racesOf(next).find(item => item.id === race.id);
    // (a race whose campaign has begun is `running`, and a campaign that is on is never closed from here)
    if (s.campaign?.status === 'active' && s.campaign.raceId === current.id) continue;
    // A game saved before kept the filed candidacy of the player as «missed» when the candidacies closed: it is the candidacy it was, still standing until the vote.
    if (current.status === 'missed' && current.candidacy && !current.result && !current.campaignId) {
      next = replaceRace(next, { ...current, status: 'confirmed', history: [{ date, text: 'La candidatura presentata resta valida fino al voto.', source: DATA_SOURCES.SIMULATION }, ...current.history] });
      current = racesOf(next).find(item => item.id === race.id);
    }
    if (current.status === 'confirmed' && current.candidacy?.kind === 'player' && !current.campaignId && date >= current.electionDate) next = settleUnplayedPlayerRace(next, current.id, date);
    else if (raceDue(current, date)) next = settleSimulatedRace(next, current.id, date);
  }
  return next;
}
// The race the player played ended with his campaign: the result is kept in the race, as for the others.
function closeRaceCampaign(s, campaign) {
  const race = racesOf(s).find(item => item.id === campaign.raceId);
  if (!race) return s;
  // The result of a race is written once: the same campaign closing again leaves it as it is.
  if (race.status === 'held' && race.campaignId === campaign.id && race.result) return s;
  const outcome = raceOutcome(campaign, race);
  if (!outcome) return s;
  return replaceRace(s, { ...race, status: 'held', campaignId: campaign.id, result: outcome.result, polls: outcome.polls, office: outcome.office, history: [{ date: campaign.currentDate, text: `Voto del ${formatDate(race.electionDate)}: ${outcome.result.outcomeLabel ?? raceTitleOf(outcome)} · ${String(outcome.result.share).replace('.', ',')}% (la campagna l’hai guidata tu)`, source: DATA_SOURCES.SIMULATION }, ...race.history] });
}

let localRaceMemo = { state: null, rows: {} };
function localRaceOf(s, electionType, partyCatalog = []) {
  if (!s?.world || !s.game || !['comunale', 'provinciale', 'regionale'].includes(electionType) || electoralModeOf(formOf(s)) !== 'libere') return null;
  if (localRaceMemo.state !== s) localRaceMemo = { state: s, rows: {} };
  if (electionType in localRaceMemo.rows) return localRaceMemo.rows[electionType];
  const place = homePlace(s), kind = INSTITUTION_OF[electionType];
  const election = upcomingElections(s.game).find(item => item.type === electionType) ?? null;
  const council = localOf(s).institutions.find(item => item.kind === kind && item.status === 'active' && sameTerritory(item, institutionTarget(kind, place))) ?? null;
  const live = s.campaign?.status === 'active' && s.campaign.electionType === electionType && (!s.campaign.raceId || String(s.campaign.racePlace?.municipalityCode ?? s.campaign.racePlace?.region) === String(place.municipalityCode ?? place.region)) ? s.campaign : null;
  const info = electionType === 'comunale' ? bandOfComune(place.municipalityCode) : null;
  let campaign = live;
  if (!campaign && election) {
    const person = playerOf(s), role = DEFAULT_CANDIDACY_ROLE[electionType];
    // (dated on the last poll: the reading changes with the week, not with every day)
    const date = s.world.polls?.at(-1)?.date ?? s.clock.currentDate;
    try { campaign = createCampaign({ career: s.career, player: person, statistics: s.dataset.statistics, offices: s.dataset.offices, territories: s.dataset.territories, partyCatalog: [...s.dataset.parties, ...partyCatalog], currentDate: date, config: { electionType, role, objective: 'poll', ...campaignContextOf(s, { electionType, role, electionRef: election }), ...(info ? { municipalityBand: info.band, municipalityBandInfo: info } : {}) } }); } catch { campaign = null; }
  }
  const weights = campaign ? Object.fromEntries((electionType === 'comunale' ? localShares(s.world) : regionalShares(s.world, place.region)).map(row => [row.partyId, row.share])) : {};
  return localRaceMemo.rows[electionType] = campaign ? { campaign, live: Boolean(live), election, weights, council: council ? { name: council.name, seats: council.seats, role: council.playerRole, groups: council.groups.map(({ id, label, partyId, seats, side }) => ({ id, label, partyId, seats, side })) } : null, place: { municipality: place.municipality, province: place.provinceName ?? place.province ?? null, region: place.region } } : null;
}
function campaignContextOf(s, config) {
  const type = config.electionType;
  const local = ['comunale', 'provinciale', 'regionale'].includes(type);
  const game = s.game;
  // A race of the party in a territory that may not be the player's own has a place of its own: no administration of his to answer for, the polls of that region.
  const place = config.racePlace ?? homePlace(s);
  const date = s.clock.currentDate;
  const context = { roots: game ? { territorial: Math.round(standingFactors({ game, stats: statsOf(s), parliament: s.parliament }).territorialRep) } : {} };
  // The administration the vote is about is the one of the PLACE of the vote (a race elsewhere has none of the player's own, unless he sits there too).
  if (local) {
    const kind = INSTITUTION_OF[type];
    const sameKind = localOf(s).institutions.filter(item => item.kind === kind && sameTerritory(item, institutionTarget(kind, place)));
    const active = sameKind.find(item => item.status === 'active') ?? null;
    // Whoever led an administration that has ended is still remembered for it; a councillor of the past is not.
    const inst = active ?? [...sameKind].reverse().find(item => ['sindaco', 'presidente'].includes(item.playerRole)) ?? null;
    const record = inst ? mandateRecord(inst, { date, former: !active }) : null;
    if (record) {
      context.mandate = record;
      if (active && !record.leads && record.side !== 'maggioranza') context.field = { incumbent: { score: record.score, confidence: record.confidence, label: `l’amministrazione di ${inst.name}`, partyId: (inst.groups?.find(group => group.id === inst.executive?.groupId) ?? [...(inst.groups ?? [])].filter(group => group.side === 'maggioranza').sort((x, y) => y.seats - x.seats)[0])?.partyId ?? null } };
    }
  }
  // The weight of the parties where the vote is: the local polls for a comune, the regional ones for a province and a region, the national ones otherwise.
  const world = s.world;
  const rows = !world ? [] : type === 'comunale' && !config.racePlace ? localShares(world) : ['comunale', 'provinciale', 'regionale'].includes(type) ? regionalShares(world, place.region) : (world.polls?.at(-1)?.results ?? []);
  if (rows.length) context.partyWeights = Object.fromEntries(rows.map(row => [row.partyId, row.share]));
  // (a race of the party is fielded by the party of the career, while the polls know its force: the candidate's party is weighed as that force, not as a party nobody measures)
  const ownParty = playerOf(s)?.partyId ?? s.career.partyId ?? null;
  const ownForce = s.world?.playerPartyId ?? null;
  const aliased = Boolean(config.racePlace && ownParty && ownForce && ownParty !== ownForce);
  if (aliased && context.partyWeights && ownForce in context.partyWeights) context.partyWeights[ownParty] = context.partyWeights[ownForce];
  // The place of the race (a local field differs from a territory to the next), what every force of the world stands for, and, in a general or European
  // vote, the roster of the forces that stand: the very ids of the polls.
  context.place = { municipalityCode: place.municipalityCode ?? null, municipality: place.municipality ?? null, region: place.region ?? null };
  const electorate = electorateFor(type, place);
  if (electorate) context.electorate = electorate;
  if (world) {
    context.forces = forceProfiles(world);
    if (aliased && context.forces[ownForce] && !context.forces[ownParty]) context.forces[ownParty] = context.forces[ownForce];
    if (NATIONAL_TYPES.includes(type)) context.roster = electionRoster(world, { type, regionId: regionIdOf(place.region), precedent: [...precedentNational] });
  }
  // The polls know some parties under another force: the parties that a list measured as one force brings together (SI and EV inside AVS) and the aliases of a registered party.
  // A local race fields the force the polls measure, never one of its components; and the list that holds the player's own party is not its opponent.
  const ownPartyId = playerOf(s)?.partyId ?? s.career.partyId ?? null;
  context.excluded = [...Object.keys(realForceMap), ...(ownPartyId && pollForceOf(ownPartyId) !== ownPartyId ? [pollForceOf(ownPartyId)] : [])];
  context.allies = alliesOf(s, type, config.electionRef ?? null);
  if (local) {
    // The field of a local vote belongs to the vote and to the place, not to the day the campaign opens: the polls of the weeks before name the same candidacies (localRace).
    const vote = (config.electionRef ?? config.raceRef)?.electionId ?? (config.electionRef ?? config.raceRef)?.id ?? null;
    if (vote) context.fieldSeed = hashSeed(`campo|${s.career.id}|${vote}|${place.municipalityCode ?? place.municipality ?? ''}|${place.region ?? ''}`);
    // The coalitions of the other forces, only when they are registered for THIS vote: nobody is put together because of where he stands on the axis.
    context.pacts = (world?.alliances ?? []).filter(item => item.status === 'active' && !item.partyIds.includes(ownForce) && isElectoralFor(item, config.electionRef ?? null)).map(item => coalitionMembersFor(item, config.electionRef ?? null)).filter(list => list.length >= 2 && !list.includes(ownForce));
  }
  // The partners that the catalogue of the parties does not hold (a force born in the game: a split, a party of the player's world) stand with the name and mark the world gives them.
  context.allyProfiles = [...new Set([...context.allies, ...(context.pacts ?? []).flat()])].map(id => s.world?.parties?.find(item => item.id === id)).filter(Boolean).map(item => ({ id: item.id, name: item.label, officialName: item.officialName ?? item.label, abbreviation: item.abbreviation ?? null, source: 'simulation', regionId: null }));
  // The weight of each region in a general or European vote: the valid votes of the last real general election (src/core/territory-weights.js).
  if (NATIONAL_TYPES.includes(type) && electoralGeography) context.territoryWeights = territoryWeightsOf(electoralGeography);
  context.rivalHistory = game?.rivalRegistry ?? [];
  context.endorsers = decayEndorsers(game?.endorsers ?? [], date);
  return context;
}
// What a closed campaign leaves in the game besides the result: the rivals remember it, the subjects who backed the player too, and what was
// promised to them (a place on the list, a commitment, a seat in the giunta) becomes a relation that rises with a victory and falls with a defeat.
function settleCampaignMemory(s, campaign, ledger) {
  if (!s.game) return s;
  const won = Boolean((s.campaign ?? campaign).result?.personalMandate);
  const date = campaign.currentDate;
  const game = deepCopy(s.game);
  game.rivalRegistry = mergeRivalRegistry(game.rivalRegistry ?? [], ledger, date);
  game.endorsers = mergeEndorsers(game.endorsers ?? [], campaign, { date, won });
  const debts = campaignDebts(campaign, { won });
  game.relations = game.relations.map(item => debts.relations[item.id] ? { ...item, value: Math.max(0, Math.min(100, round2(item.value + debts.relations[item.id]))) } : item);
  const backers = (campaign.endorsements?.given ?? []).length;
  if (won && backers) remember(game, { date, kind: 'alleanza', text: `${backers === 1 ? 'Un sostegno pubblico' : `${backers} sostegni pubblici`} in campagna: ${campaign.electionLabel}`, region: ['comunale', 'provinciale', 'regionale'].includes(campaign.electionType) ? (playerOf(s)?.region ?? null) : null, weight: 0.4 });
  const lines = [];
  const met = ledger.filter(item => item.memory.length);
  if (met.length) lines.push(`I rivali ricordano la campagna: ${met.slice(0, 3).map(item => `${item.label} (${item.relation >= 60 ? 'rapporto buono' : item.relation <= 40 ? 'rapporto teso' : 'rapporto neutro'})`).join('; ')}`);
  if (backers) lines.push(`Sostegni ricevuti: ${backers} · impegni da mantenere: ${debts.commitments}`);
  const entry = (game.log ?? []).findIndex(item => item.id === `diario-voto-${campaign.id}`);
  if (lines.length && entry >= 0) game.log[entry] = { ...game.log[entry], lines: [...(game.log[entry].lines ?? []), ...lines] };
  return { ...s, game };
}
// A campaign closed by the vote: a national vote (general or European) is held first, on the real map, and its result
// becomes the campaign's; then the career takes the consequences.
// The campaign of a candidacy the party turned down (campaign-engine excludeFromRace): the career goes back to its ordinary course at once. What the campaign had not spent (its money and the
// political capital moved to it) goes back to the career; the vote stays in the calendar for the others (the player is out of it: «missed», the country votes without him); the candidacy no longer
// holds the round, so the next votes can be run as the rules allow; the history keeps the outcome and the reason; no Notte Elettorale, no result of a race the player never entered.
function closeExcludedCampaign(s, campaign) {
  if (!campaign || campaign.status !== 'excluded' || s.career?.lastCampaignId === campaign.id) return { ...s, campaign: null };
  const date = campaign.closedAt ?? s.clock.currentDate;
  const reason = campaign.exclusion?.reason ?? 'Il partito non ha confermato la candidatura.';
  const player = campaign.candidates?.find(item => item.isPlayer);
  const funds = Math.max(0, Math.round(Number(player?.resources?.money) || 0));
  const capital = Math.max(0, Math.round(Number(player?.resources?.politicalCapital) || 0));
  const entry = { campaignId: campaign.id, electionId: campaign.electionId ?? null, ...(campaign.raceId ? { raceId: campaign.raceId } : {}), electionType: campaign.electionType, electionLabel: campaign.electionLabel, role: campaign.candidacy?.role ?? null, winnerCandidateId: null, percent: null, seats: 0, personalMandate: false, objectiveMet: false, outcome: 'escluso', outcomeLabel: 'Candidatura non confermata dal partito', excluded: true, reason, position: null, date, source: DATA_SOURCES.SIMULATION };
  const career = { ...s.career, lastCampaignId: campaign.id, electionHistory: [...(s.career.electionHistory ?? []), entry] };
  let game = s.game ? deepCopy(s.game) : s.game;
  if (game) {
    game.elections = (game.elections ?? []).map(item => (item.campaignId === campaign.id || (campaign.electionId && item.id === campaign.electionId)) && item.status === 'running' ? { ...item, status: 'missed', campaignId: null, excludedCampaignId: campaign.id } : item);
    game.candidacies = (game.candidacies ?? []).filter(item => item.id !== campaign.electionId);
    if (funds) book(game, funds, 'campagne', `Fondi non spesi della campagna restituiti: ${campaign.electionLabel ?? 'elezione'}`, date);
    game.resources = { ...game.resources, politicalCapital: Math.max(0, Math.min(100, (game.resources.politicalCapital ?? 0) + capital)) };
    const lines = [reason, funds || capital ? `Tornano alla carriera ${funds} € e ${capital} punti di capitale politico non spesi.` : 'La campagna non aveva risorse da restituire.', 'Il calendario riprende: potrai candidarti alle prossime elezioni secondo i requisiti.'];
    game.log = [{ id: `diario-esclusione-${campaign.id}`, week: game.week?.index ?? null, date, kind: 'elezioni', title: `${campaign.electionLabel ?? 'Elezione'}: candidatura non confermata`, lines, tone: 'bad', source: DATA_SOURCES.SIMULATION }, ...(game.log ?? [])];
    announceOutcome(game, { id: `esito-esclusione-${campaign.id}`, kind: 'elezione', tone: 'loss', verdict: 'neutro', title: campaign.electionLabel ?? 'Elezione', headline: 'Candidatura non confermata', lines, date });
  }
  return { ...s, campaign: null, career, game, parliament: game ? withCapital(s.parliament, game) : s.parliament, ui: { ...(s.ui ?? {}), toast: 'Candidatura non confermata: la campagna si chiude' } };
}
function closeCampaign(currentState, campaign) {
  let next = currentState;
  // The rivals remember how the campaign went, whatever the national vote then makes of the result.
  const ledger = rivalLedger(campaign);
  if (NATIONAL_TYPES.includes(campaign.electionType)) next = holdNationalVote({ ...currentState, campaign }, campaign.electionType, { campaign, date: campaign.currentDate });
  const closed = settleCampaignMemory(applyCampaignResult(next, next.campaign ?? campaign), next.campaign ?? campaign, ledger);
  return (next.campaign ?? campaign).raceId ? closeRaceCampaign(closed, next.campaign ?? campaign) : closed;
}
function applyCampaignResult(currentState,campaign) {
  const result=campaign.result;
  if(!result) return currentState;
  const player=currentState.dataset.politicians.find(item=>item.id===campaign.playerId);
  if(!player) return currentState;
  // What the vote leaves: numbers, party, internal balance, office and the next moves (aftermath-engine).
  const aftermath=electionAftermath({campaign,result,game:currentState.game,player});
  // After a general election on the real map the Government comes from the consultations: the talks about the cabinet
  // concern the player only when the own party is in the coalition that won.
  const vote=result.national?.resultId&&currentState.national?.lastPolitiche?.id===result.national.resultId?currentState.national.lastPolitiche:null;
  if(vote&&!(vote.winner&&(vote.coalitions.find(item=>item.id===vote.winner)?.partyIds??[vote.winner]).includes(result.national.forceId))) aftermath.events=aftermath.events.filter(item=>item.id!=='consultazioni-governo');
  const current=metric=>Number(currentState.dataset.statistics.find(item=>item.subjectId===player.id&&item.metric===metric)?.value??50);
  const clamp100=value=>Math.max(0,Math.min(100,value));
  // The personal consensus moves toward the result of this vote (never replaced by it): the share of the single competition stays in the electoral history.
  const personalConsensus=Number(campaign.candidateStats?.consensus??current('consensus'));
  const metricValues={consensus:clamp100(personalConsensus+((Number.isFinite(result.playerShare)?result.playerShare:personalConsensus)-personalConsensus)*(aftermath.consensusWeight??0.15)),reputation:clamp100((campaign.candidateStats.reputation??50)+aftermath.stats.reputation),notoriety:clamp100((campaign.candidateStats.notoriety??20)+aftermath.stats.notoriety),influence:clamp100((campaign.candidateStats.influence??10)+aftermath.stats.influence),popularity:clamp100(current('popularity')+aftermath.stats.popularity)};
  let statistics=[...currentState.dataset.statistics];
  for(const [metric,value] of Object.entries(metricValues)) {
    const existing=statistics.find(item=>item.subjectId===player.id&&item.metric===metric);
    if(existing) statistics=statistics.map(item=>item===existing?{...item,value:Math.round(value*100)/100,unit:metric==='consensus'?'%':'100',asOf:campaign.currentDate,source:DATA_SOURCES.SIMULATION}:item);
    else statistics.push({id:makeId(`stat-${metric}`),subjectId:player.id,metric,value:Math.round(value*100)/100,unit:metric==='consensus'?'%':'100',asOf:campaign.currentDate,source:DATA_SOURCES.SIMULATION});
  }
  // The previous term of the same kind ends with the vote, whatever the outcome.
  // (a race lost in another territory leaves the player's own term of that kind as it is)
  const territorialRace = campaign.racePlace ? racesOf(currentState).find(item => item.id === campaign.raceId) : null;
  const endReason = result.personalMandate ? 'scadenza' : 'non rieletto';
  let dataset = { ...currentState.dataset, statistics };
  if (campaign.racePlace) {
    const place = territorialRace?.territory ?? campaign.racePlace;
    dataset = closeRaceOffices(dataset, player.id, campaign.electionType, territorialRace?.territoryId ?? place?.id ?? null, place?.name ?? place?.municipality ?? place?.provinceName ?? place?.region ?? null, campaign.currentDate, endReason);
  } else if (['comunale', 'provinciale', 'regionale'].includes(campaign.electionType)) {
    // The term that ends with this vote is the one of the place of the vote: the mandates the player holds in other territories stay open.
    dataset = closeLocalTermOffices(dataset, player.id, campaign.electionType, institutionName(INSTITUTION_OF[campaign.electionType], campaignPlaceOf(currentState, campaign)), campaign.currentDate, endReason);
  } else dataset = closeTermOffices(dataset, player.id, campaign.electionType, campaign.currentDate, endReason);
  const outcome=result.outcome??{};
  const report=electionReport(campaign,result,aftermath);
  const historyEntry={campaignId:campaign.id,electionId:campaign.electionId??null,...(campaign.raceId?{raceId:campaign.raceId}:{}),electionType:campaign.electionType,electionLabel:campaign.electionLabel,role:campaign.candidacy?.role??null,winnerCandidateId:result.winnerGroupId??null,percent:result.playerShare,seats:result.playerSeats,personalMandate:result.personalMandate,objectiveMet:result.objectiveMet,outcome:outcome.code??null,outcomeLabel:outcome.label??null,position:outcome.position??null,expectation:outcome.expectation??null,side:outcome.side??null,date:campaign.currentDate,candidates:report.candidates,poll:report.poll,source:DATA_SOURCES.SIMULATION};
  let career={...currentState.career,lastCampaignId:campaign.id,lastElectionResult:{...historyEntry,votes:result.playerVotes},lastElectionReport:report,electionHistory:[...(currentState.career.electionHistory??[]),historyEntry],partyImpactHistory:[...(currentState.career.partyImpactHistory??[]),{campaignId:campaign.id,partyId:campaign.partyId,consensusChange:campaign.partyImpact.consensusChange,outcome:campaign.partyImpact.outcome,date:campaign.currentDate,source:DATA_SOURCES.SIMULATION}]};
  if(result.personalMandate&&aftermath.office) {
    const title=aftermath.office.title;
    const office={id:makeId('incarico-simulato'),raceId:campaign.raceId??null,electionId:campaign.raceId??campaign.id,title,institution:campaign.racePlace?institutionName(INSTITUTION_OF[campaign.electionType],campaign.racePlace):campaign.electionType==='comunale'?`Comune di ${player.municipality}`:campaign.electionType==='provinciale'?institutionName('provincia',{...homePlace(currentState),municipality:player.municipality}):campaign.electionType==='regionale'?`Regione ${player.region}`:campaign.electionType==='europee'?'Parlamento europeo':'Repubblica italiana',level:campaign.electionType,side:aftermath.office.side??null,via:aftermath.office.via??null,politicianId:player.id,territoryId:territorialRace?.territoryId??territorialRace?.territory?.id??campaign.territoryId,startDate:campaign.currentDate,endDate:null,endReason:null,source:DATA_SOURCES.SIMULATION};
    dataset={...dataset,offices:[...dataset.offices,office],politicians:dataset.politicians.map(item=>item.id===player.id?{...item,roleId:office.id}:item)};
    career.status='elected';
  }
  // A local or European vote moves the level of the career (a seat in Parliament stays the reference while it lasts).
  if(LOCAL_LEVELS[campaign.electionType]&&!career.parliamentContext) {
    const level=localCareerLevel(dataset.offices,player.id);
    if(level||Object.values(LOCAL_LEVELS).includes(career.currentLevel)) career.currentLevel=level;
  }
  // Calendar, party and relationships react to the vote.
  const rows=(report.runoff?.length?report.runoff:report.groups).filter(row=>!row.others&&Number.isFinite(row.percent)).map(row=>({label:row.label,value:Math.round(row.percent*10)/10,mine:Boolean(row.player)})).sort((a,b)=>b.value-a.value);
  let game=currentState.game?markElectionHeld(currentState.game,campaign.id,{percent:result.playerShare,personalMandate:result.personalMandate,outcome:outcome.code??null}):currentState.game;
  if(game) {
    game=deepCopy(game);
    if(campaign.nomination.status==='approved') game.flags={...game.flags,candidacy:true};
    if(campaign.candidacyRoute&&result.personalMandate) game.flags={...game.flags,wonAlone:true};
    // a real win is marked once, discreetly (core/celebration.js); a defeat or a consolation seat is not
    if(electionWin(result,outcome)) celebrate(game,{id:`elezione-${campaign.id}`,kind:'elezione',title:outcome.label??'Eletto',body:`${campaign.electionLabel??'Elezione'}: ${Number.isFinite(result.playerShare)?`${String(Math.round(result.playerShare*10)/10).replace('.',',')}% dei voti`:'risultato confermato'}.`,date:campaign.currentDate});
    // the official result, told once at the centre of the page (core/celebration.js): percentage, position and mandate won or missed
    {
      const tone=electionTone(result,outcome);
      const pct=Number.isFinite(result.playerShare)?`${String(Math.round(result.playerShare*10)/10).replace('.',',')}%`:'n.d.';
      const wonTitle=aftermath.office?.title??null;
      const top=rows.slice(0,4),shown=top.some(row=>row.mine)?top:[...rows.slice(0,3),...rows.filter(row=>row.mine)];
      announceOutcome(game,{id:`esito-elezione-${campaign.id}`,kind:'elezione',tone,verdict:electionVerdict(result,outcome,rows),data:{rows:shown,unit:'%',seats:result.playerSeats??null,level:campaign.electionType},
        title:campaign.electionLabel??'Elezione',
        headline:tone==='win'?(outcome.label??'Vittoria'):tone==='partial'?`${outcome.label??'Seggio ottenuto'}: non è una vittoria piena`:(outcome.label??'Sconfitta'),
        lines:[`Risultato: ${pct} dei voti`,outcome.positionLabel?`Posizione: ${outcome.positionLabel}`:(outcome.position?`Posizione: ${outcome.position}ª`:null),
          result.personalMandate?`Mandato conquistato${wonTitle?`: ${wonTitle}`:''}`:'Mandato mancato: non ottieni il seggio',
          Number.isFinite(result.playerSeats)&&result.playerSeats>0?`Seggi della lista: ${result.playerSeats}`:null,
          tone==='partial'?(outcome.code==='eletto-opposizione'?'Siedi all’opposizione: il seggio c’è, la corsa è persa.':'Il seggio c’è, ma non per la via di una vittoria.'):null].filter(Boolean),
        date:campaign.currentDate,celebrationId:tone==='win'?`elezione-${campaign.id}`:null});
    }
    if(game.party&&aftermath.party) {
      game.party={...game.party,support:Math.max(0,Math.min(100,game.party.support+aftermath.party.support))};
      const currents=aftermath.party.currents;
      if(currents) game.party.currents=game.party.currents.map(item=>{const delta=item.id===game.party.alignedCurrentId?currents.aligned:currents.others;const value=Math.max(0,Math.min(100,(item.value??item.relation??50)+delta));return {...item,value,relation:value};});
    }
    game.resources={...game.resources,politicalCapital:Math.max(0,Math.min(100,(game.resources.politicalCapital??0)+(aftermath.capital??0)))};
    // The result stays in the political memory: a victory opens doors for years, a defeat is thrown back at you.
    remember(game,{date:campaign.currentDate,kind:aftermath.memory.kind,text:`${campaign.electionLabel}: ${String(Math.round(result.playerShare*10)/10).replace('.',',')}% · ${outcome.label??(result.personalMandate?'mandato conquistato':'nessun mandato')}`,region:['comunale','provinciale','regionale'].includes(campaign.electionType)?player.region:null,weight:aftermath.memory.weight});
    game.relations=game.relations.map(item=>item.id==='leadership'&&aftermath.party?{...item,value:Math.max(0,Math.min(100,item.value+aftermath.party.leadership))}:item);
    game.log=[{id:`diario-voto-${campaign.id}`,week:game.week.index,date:campaign.currentDate,kind:'elezioni',title:`${campaign.electionLabel}: ${outcome.label??(result.personalMandate?'mandato conquistato':'nessun mandato')}`,lines:[`${String(Math.round(result.playerShare*10)/10).replace('.',',')}% · ${outcome.positionLabel??''}${outcome.expectationLabel?` · ${outcome.expectationLabel.toLowerCase()}`:''}`,...aftermath.lines,result.objectiveMet?'Obiettivo raggiunto':'Obiettivo mancato'].filter(Boolean),tone:aftermath.tone==='good'?'good':aftermath.tone==='neutral'?'neutral':'bad',source:'simulation'},...game.log].slice(0,40);
    // The committees of the territory feel the vote.
    if(game.party?.org?.committees?.length) {
      const home=homePlace(currentState);
      const territory=committeesAfterVote(game.party.org,{mandate:Boolean(result.personalMandate),electionType:campaign.electionType,region:home.region,provinceCode:home.provinceCode,municipality:home.municipality,week:game.week.index,cadres:game.party.life?.cadres??[]});
      if(territory.length) game.log[0]={...game.log[0],lines:[...game.log[0].lines,...territory.slice(0,2)]};
    }
    // What the vote opens: the giunta, the opposition, an appeal, the reckoning in the party, the government.
    for(const event of aftermath.events) game=addSituationEvent(game,event.id,event.params,event.id==='dopo-voto-vittoria'||event.id==='dopo-voto-sconfitta',{holdUntil:advanceDays(campaign.currentDate,7)});
  }
  // A parliamentary seat won in the campaign opens (or confirms) the mandate; losing it ends the mandate.
  let parliament=currentState.parliament;
  const chamber=PARLIAMENTARY_CAMPAIGN_ROLES[campaign.candidacy.role];
  const previousContext=currentState.career.parliamentContext??null;
  // After a general election on the real map the Chambers are new: the player sits with the group of the own party.
  const newLegislature=campaign.electionType==='politiche'&&campaign.national?.resultId&&parliament?.legislature?.resultId===campaign.national.resultId;
  if(result.personalMandate&&chamber&&newLegislature) {
    // An independent elected by the own campaign sits in the Misto as a component of one.
    if(!campaign.national.forceId&&!(parliament.chambers[chamber].groups??[]).some(item=>item.outsider)) {   // (the seat of who won outside every list is already in the count of the vote: seatOutsider)
      const groupId=`leg${parliament.legislature.number}-${chamber}-misto-indipendenti`;
      const existing=(parliament.chambers[chamber].groups??[]).find(item=>item.groupId===groupId);
      const groups=existing?parliament.chambers[chamber].groups.map(item=>item.groupId===groupId?{...item,simulatedSeats:item.simulatedSeats+1}:item):[...parliament.chambers[chamber].groups,{groupId,officialName:'Misto – indipendenti',chamber,simulatedSeats:1,partyId:null,independent:true,component:true,position:null,axis:0,color:null,legislature:parliament.legislature.number,simulated:true,reference:{memberCount:1,leaderPoliticianId:null,countAsOf:campaign.currentDate,source:DATA_SOURCES.SIMULATION,verified:false,sourceUrl:null,sourceName:'Composizione simulata dopo il voto'},source:DATA_SOURCES.SIMULATION}];
      parliament={...parliament,chambers:{...parliament.chambers,[chamber]:{...parliament.chambers[chamber],groups}},relations:{...parliament.relations,[groupId]:parliament.relations?.[groupId]??{value:70,source:DATA_SOURCES.SIMULATION}}};
    }
    const group=campaign.national.forceId?groupOfParty(parliament,chamber,campaign.national.forceId):(parliament.chambers[chamber].groups??[]).find(item=>item.independent)??null;
    career.currentLevel=chamber==='camera'?'deputato':'senatore';
    career.parliamentContext={mode:'real-context',chamber,groupId:group?.groupId??null,territoryName:player.region,via:'campaign',since:campaign.currentDate,legislature:parliament.legislature.number,source:DATA_SOURCES.SIMULATION};
    if(previousContext) career.pastParliamentContexts=[...(career.pastParliamentContexts??[]),{...previousContext,endedAt:campaign.currentDate,reason:`Fine della legislatura: rieletto${previousContext.chamber===chamber?'':' nell’altra Camera'}`}];
    parliament=seatPlayer(parliament,{politicianId:player.id,chamber,groupId:group?.groupId??null,territoryName:player.region,date:campaign.currentDate});
  } else if(result.personalMandate&&chamber) {
    const sameChamber=previousContext?.chamber===chamber;
    career.currentLevel=chamber==='camera'?'deputato':'senatore';
    career.parliamentContext={mode:'real-context',chamber,groupId:sameChamber?(parliament?.player?.groupId??previousContext.groupId??null):null,territoryName:player.region,via:'campaign',since:campaign.currentDate,source:DATA_SOURCES.SIMULATION};
    if(previousContext&&!sameChamber) career.pastParliamentContexts=[...(career.pastParliamentContexts??[]),{...previousContext,endedAt:campaign.currentDate,reason:'Elezione nell’altra Camera'}];
    if(parliament?.chambers?.camera?.groups?.length) parliament=enterParliament(parliament,{politicianId:player.id,chamber,groupId:career.parliamentContext.groupId,territoryName:player.region,currentDate:campaign.currentDate});
  } else if(campaign.electionType==='politiche'&&previousContext) {
    career.currentLevel=null;
    career.parliamentContext=null;
    career.pastParliamentContexts=[...(career.pastParliamentContexts??[]),{...previousContext,endedAt:campaign.currentDate,reason:'Seggio non confermato alle elezioni'}];
    if(parliament?.player) parliament=leaveParliament(parliament,campaign.currentDate,'Seggio non confermato alle elezioni politiche');
  }
  if (campaign.electionType === 'politiche' && parliament?.government?.primeMinister === 'player') {
    const government = parliament.government;
    parliament = recordParliament({ ...parliament, government: { ...government, status: 'caretaker', primeMinister: null, endedAt: campaign.currentDate, endedByElection: true } }, campaign.currentDate, 'governo-fine-mandato', 'Il mandato del Governo termina con le elezioni politiche; il Governo resta in ordinaria amministrazione fino alla nuova formazione.', { governmentId: government.id, source: DATA_SOURCES.SIMULATION });
    dataset = closeOffices(dataset, [`incarico-premier-${government.id}`], campaign.currentDate, result.personalMandate ? 'scadenza' : 'non rieletto');
  }
  const world=currentState.world?applyWorldSignals(currentState.world,[{type:'election',electionType:campaign.electionType,label:campaign.electionLabel,share:result.playerShare,mandate:result.personalMandate,pollShare:report.pollShare??null}],campaign.currentDate):currentState.world;
  let next={...currentState,dataset,career,game,world,parliament:withCapital(currentState.parliament,game)};
  // The council (or the European Parliament) where the vote seats the player; a lost vote ends the previous term.
  const kind=INSTITUTION_OF[campaign.electionType];
  // A race held in another territory does not end the term of the player's own: the seat is taken only when the vote is won (and replaces the one of the same place); a lost vote ends the term of the place of the vote only.
  let seated=null;
  if(kind) {
    if(result.personalMandate&&aftermath.office) { seated=institutionFromResult(next,campaign,result); next=withInstitution(next,seated); }
    else if(!campaign.racePlace) next=closeInstitution(next,kind,campaign.currentDate,'concluso',institutionTarget(kind,campaignPlaceOf(currentState,campaign)));
  }
  // The office won excludes some of those held (a regional seat the Chambers, a Chamber the European Parliament...): they lapse.
  // The office actually won (a mayoral candidate may enter the council from the opposition benches), not the one run for.
  const wonOffice=campaign.electionType==='politiche'?(chamber?(chamber==='camera'?'deputato':'senatore'):null):institutionOffice(seated?localOf(next).institutions.find(item=>item.id===seated.id&&item.status==='active'):null);
  if(result.personalMandate&&aftermath.office) next=lapseConflicts(next,wonOffice,campaign.currentDate,seated);
  if(parliament===currentState.parliament) return withObjectives(next);
  // Route the parliamentary change through the shared bookkeeping (history, offices, events).
  return withObjectives(computeParliamentUpdate(next,withCapital(parliament,game),currentState.ui.toast));
}
// Everything above is defined now: the saved career gets its form of State, its role and its votes aligned (prepareState did not do it on the first pass).
storeReady = true;
if (!saveLock && state?.regime) state = syncRegime(relabelAltStart(state), state.clock?.currentDate);
