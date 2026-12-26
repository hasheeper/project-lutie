import { rememberEncounter } from './nursery-encounter.ts';
import { FIRST_MEETING, freshMemory, inheritedItem } from './nursery-memory.ts';
import { choiceKnot, choiceKnotStage, nextKnot, plannedRescue, resolveWaning } from './waning.ts';
import { withKnotChoices } from './scenes-v3.ts';
import { assessSceneItem, placeSceneItem } from './scene-items.ts';
import { addConcern, afterDepletion, basePressure, concern, floating, reliefFactor, interactionSurge, loadPlan, rebase, floatingCost, incidentLoad, recognizedNowForLoad } from './cognitive-load.ts';
import { settlePromises } from './promises.ts';
import { outingArrival } from './outing-load.ts';
import { nextPersona, sceneVoice } from './cognitive-tier.ts';
import { entryAnchor, actionPhase, actionProblem, applyVitalDelta, legacyClimateDelta, entryDelta, type VitalDelta } from './action-cost.ts';
import { addSatellite, connect, findConcept, lightSeed, liveStar, liveStars, newWeb, playerLink, reserveLink, nodeWord, semanticKey, validName, reinforce, type LinkBridge } from './concept-graph.ts';
import type { Action, ChoicePick, ChoiceResolution, EndingStageSheet, FinaleChoice, ProactiveGreetSlots, SceneBrief, SceneEpisode, SceneResponse, SceneSettlement, SceneTurn, Frozen, GameV3, SeasonSettlement, GrowthProposal, Id, LoopContext, LoopVerdict, NurseryConfig, Place, Profile, RunV3, WebV3 } from './core-types.ts';
import { directedStage, endingPolicy, twoBeat, matchesEndingReservation, endingLocation, finishEndingScene, previewEnding, validEndingBeats } from './endings.ts';
import { airCue, eventBoundItem, eventById, itemEventCue, recognizableSceneItem, RETURN_EVENT, recordConsumedEvent, resolveRoomEvent, rollSliceCue } from './event-director.ts';
import { settleTide, startTides } from './decay-v3.ts';
import { applyGrowth, auditSettlement, eventPoints, localGrowth, validSatelliteProposal, placeOf, promoteCatalyst, resolveLive, seedCompanion, settlementGrowth } from './growth.ts';
import { addBud, canListen, crystallizeBud, eligibleLoops, isEmergenceCatalyzed, localLoopVerdicts, reviewLoops } from './loops.ts';
import { offerFruit } from './fruits.ts';
import { drawOutingItem, itemTemplate, placement, type Destination } from './outings.ts';
import { branchAnchors, newProfile, prepareResonance, recordResearch, researchFor, settleCradle } from './profile-v3.ts';
import { hydBand, pressBand } from './readings.ts';
import type { OpeningChoice, SliceScript } from './providers.ts';
import { parseGame, prepareSceneSettlement, validBeat, validBrewingEntry, validJournal, validSceneBrief, validScript } from './save-v3.ts';
import { insightLocation, localCare, prepareScene, sceneBeats, sceneContext, sceneLocation, sceneRecordTitle, sceneSelection } from './scenes-v3.ts';
import { AIR, ROOM_NAMES, ROOMS, clamp, briefOf, capOf, startNewRun as initialV2, type AirMode } from './state.ts';
import { contextForGrowth, readStar } from './view-v3.ts';
import { compileNurseryConfig, nurseryDecorIds } from './nursery.ts';

import { carryForward, cycleOfV3, DEMO_START_SLICE, inspirationSupply, openingInspirationDebit } from './season-v3.ts';
export { carryForward, carryLimit, cycleOfV3, DEMO_START_SLICE, inspirationSupply, openingInspirationDebit } from './season-v3.ts';
export { PENDING_LINK_LIMIT } from './concept-graph.ts';

export type * from './core-types.ts';
export { addBud } from './loops.ts';
export { forecastAction } from './action-cost.ts';
export { lingerReview, previewNextDecay, updateReviewLabel } from './decay-v3.ts';
export { finalizeRun, previewEnding } from './endings.ts';
export { claimInstrument } from './profile-v3.ts';
export { readFullness, readMembrane, readStability, readTexture } from './readings.ts';
export { serializeGame } from './save-v3.ts';
export { contextForGrowth, readGame, diffAnimations } from './view-v3.ts';

function nurseryFields(nursery?: NurseryConfig) {
  return {
    ...(nursery?.constitution && { constitution: nursery.constitution }),
    ...(nursery?.tank && { nurseryTank: { ...nursery.tank } }),
    ...(nursery?.tank?.version === 2 && { tuningRemainders: { hydration: 0, stimulus: 0 } }),
  };
}

function newRun(runIndex: number, profile: Profile, coreIds: readonly Id[], nursery?: NurseryConfig): RunV3 {
  const base = initialV2();
  const web = newWeb(nursery);
  const tank = nursery?.tank;
  const origin = runIndex >= 2 && tank?.version === 2 ? nursery?.origin : undefined;
  const item = origin && tank?.decorId ? inheritedItem(tank.decorId) : undefined;
  const run: RunV3 = {
    firstSolo: 'unseen', unresolvedLoads: [],
    runIndex, slice: DEMO_START_SLICE, cycle: cycleOfV3(DEMO_START_SLICE), phase: base.phase, vitals: base.vitals, air: base.air,
    seasonBrief: briefOf(DEMO_START_SLICE), inspiration: 0, inspirationSpent: 0, inspirationCarried: 0, inspirationBonus: 0, institute: base.institute,
    ...nurseryFields(nursery),
    ...(origin && tank?.sampleId && { nurseryMemory: freshMemory(origin, Object.keys(web.satellites)[0], tank.sampleId) }),
    web, turn: null, items: item ? [item] : [], snapshots: [], history: [], peakNodes: base.peakNodes, caseRecalled: false,
    persona: { archetype: 'none' },
    companionship: DEFAULT_COMPANIONSHIP,
    cradle: coreIds.map(coreId => ({ coreId, status: 'submerged', usedAnchors: [] })),
    research: researchFor(profile), review: null, lastDecay: null, ending: null,
  };
  return { ...run, vitals: rebase(run) };
}

function withSliceCue(state: GameV3): GameV3 {
  const cue = rollSliceCue(state);
  return cue ? updateRun(state, { activeEventCue: cue }) : updateRun(state, { activeEventCue: undefined });
}

export function startNewRun(nursery?: NurseryConfig): GameV3 {
  const profile = newProfile();
  return withSliceCue({ version: 3, run: newRun(1, profile, [], nursery), profile });
}

export function restoreGame(json: string | null): GameV3 {
  return parseGame(json) ?? startNewRun();
}

function cleanRunScopedSeenEvents(profile: Profile): Profile {
  if (!profile.seenEventIds?.length) return profile;
  const kept = profile.seenEventIds.filter((id) => eventById(id)?.scope !== 'run');
  if (kept.length === profile.seenEventIds.length) return profile;
  const { seenEventIds: _dropped, ...rest } = profile;
  return kept.length ? { ...rest, seenEventIds: kept } : rest;
}

export function startNextRun(state: GameV3, coreIds: readonly Id[], nursery?: NurseryConfig): GameV3 {
  if (!state.run.ending || !Array.isArray(coreIds) || coreIds.length > 3 || new Set(coreIds).size !== coreIds.length ||
      coreIds.some(id => !state.profile.cabinet.some(core => core.id === id))) return state;
  const tank = nursery?.tank;
  if (tank && !tank.skipped && !nurseryDecorIds(state.profile).includes(tank.decorId)) return state;
  const profile = cleanRunScopedSeenEvents(state.profile);
  return withSliceCue({ ...state, profile, run: newRun(state.run.runIndex + 1, profile, coreIds, nursery) });
}

export function restartObservation(state: GameV3): GameV3 {
  const { run } = state;
  if (run.ending) return startNextRun(state, []);
  const profile = cleanRunScopedSeenEvents(state.profile);
  // Older Hosted restarts kept the cabinet but reset the counter to one.
  const archived = [...profile.cabinet, ...profile.wildArchive, ...Object.values(profile.canonArchive).flat()];
  const index = archived.reduce((next, entry) => Math.max(next, entry.runIndex + 1), run.runIndex);
  const tank = run.nurseryTank;
  const memory = run.nurseryMemory;
  const nursery = tank ? compileNurseryConfig(tank.skipped ? { skipped: true } : tank,
    memory?.trace ?? null, memory?.impression) : undefined;
  const opening = newRun(index, profile, run.cradle.map(slot => slot.coreId), nursery);
  // Discoveries made in this run only become available after sealing it.
  const eligible = index === run.runIndex ? run.research.eligible : opening.research.eligible;
  return withSliceCue({ ...state, profile, run: { ...opening, research: { eligible, claimed: [] } } });
}

function updateRun(state: GameV3, patch: Partial<RunV3>): GameV3 {
  return { ...state, run: { ...state.run, ...patch } };
}

function withWeb(state: GameV3, web: WebV3): GameV3 {
  const run = { ...state.run, web };
  return updateRun(state, {
    web, vitals: rebase(run),
    peakNodes: Math.max(run.peakNodes, liveStars(web).length),
  });
}

function changeVitals(state: GameV3, delta: VitalDelta, carrying = state.run.turn?.outing?.mode === 'carry'): GameV3 {
  const { run } = state;
  const vitals = applyVitalDelta(run.vitals, delta);
  let next = updateRun(state, { vitals });
  if (vitals.hyd === 0 && run.vitals.hyd > 0) {
    next = recordResearch(next, 'dried_out');
    const dried = afterDepletion(run, run.turn?.target);
    next = withWeb(updateRun(next, { unresolvedLoads: dried.unresolvedLoads }), dried.web);
  }
  const pressure = pressBand(vitals);
  if (carrying && (pressure === 'strained' || pressure === 'overload')) next = recordResearch(next, 'outing_strain');
  if (!run.vitals.overloadTriggered && vitals.overloadTriggered) {
    next = { ...next, run: addConcern(next.run, concern('overload', run.slice)) };
    next = withWeb(next, run.cycle < 7 ? lightSeed(next.run.web, 'sting', run.slice, placeOf(run.turn?.target)) : next.run.web);
  }
  return next;
}

export function chooseAction(state: GameV3): GameV3 {
  return state.run.phase === 'brief' ? updateRun(state, { phase: 'choose' }) : state;
}

export function selectAir(state: GameV3, air: AirMode): GameV3 {
  const { run } = state;
  if (!actionPhase(run.phase) || !Object.hasOwn(AIR, air) || air === run.air) return state;
  const first = !run.airTransitions?.includes(air);
  const next = updateRun(state, { air, ...(first && { airTransitions: [...(run.airTransitions ?? []), air] }), inspiration: Math.max(0, inspirationSupply({ ...run, air }) - run.inspirationSpent) });
  if (run.firstSolo === 'pending') return withSliceCue(next);
  const priority = first && airCue(next);
  if (priority) return updateRun(next, { activeEventCue: priority });
  const cueCard = eventById(run.activeEventCue?.eventId);
  if (cueCard?.air?.length && !cueCard.air.includes(air)) return withSliceCue(next);
  return next;
}

function carryTuning(run: RunV3, key: 'hydration' | 'stimulus', remainder?: number) {
  if (remainder === undefined || !run.tuningRemainders) return {};
  return { tuningRemainders: { ...run.tuningRemainders, [key]: remainder } };
}

function spendSample(run: RunV3, used?: number) {
  const memory = run.nurseryMemory;
  return memory && used ? { nurseryMemory: { ...memory, reserve: memory.reserve - used } } : {};
}

export function soloOuting(state: GameV3, dest: Destination, rules?: 'narrative'): GameV3 {
  const { run } = state;
  const action: Action = { kind: 'outing', dest, mode: 'solo' };
  if (actionProblem(run, action)) return state;
  const item = drawOutingItem(dest, 'solo', { runIndex: run.runIndex, slice: run.slice, heldItems: run.items });
  const returned = outingArrival(run, action, item, rules === 'narrative');
  const arrived = withWeb({ ...state, run: returned }, returned.web);
  const cost = floatingCost(loadPlan(run, 'outing', action), 0, 0, 0,
    arrived.run.vitals.pressCap - arrived.run.vitals.basePress);
  let next = changeVitals(arrived, { press: cost.amount - floating(arrived.run.vitals) }, false);
  next = updateRun(next, {
    ...carryTuning(run, 'stimulus', cost.remainder), ...spendSample(run, cost.used),
    companionship: clampCompanionship(companionshipOf(next.run) + 10),
  });
  if (next.run.firstSolo === 'pending') return withSliceCue(next);
  if (rules === 'narrative' && !next.run.activeEventCue) {
    const cue = itemEventCue(next, item.templateId, item.room);
    if (cue) next = updateRun(next, { activeEventCue: cue });
  }
  return next;
}

export function commitAction(state: GameV3, action: Action, rules?: 'narrative'): GameV3 {
  const { run } = state;
  if (!action || actionProblem(run, action)) return state;
  const target = action.kind === 'room' ? action.room : 'outing';
  const anchor = action.kind==='room' && entryAnchor(run,action);
  const cue = action.kind === 'room' ? resolveRoomEvent(state, action.room, action.itemId) : undefined;
  const eventId = rules === 'narrative' || cue === RETURN_EVENT || (run.nurseryMemory && cue === FIRST_MEETING)
    ? cue : undefined;
  const turn: NonNullable<RunV3['turn']> = {
    voice: sceneVoice(run), loadPlan: loadPlan(run, target, action.kind === 'outing' ? action : undefined),
    ...(rules && {rules}), ...(eventId && {eventId}), ...(anchor && {anchor}), ...(action.kind === 'room' && {presentedItemId:run.cycle < 7 || anchor ? action.itemId ?? null : null}),
    target, script: null, beat: 0, choice: null, before: { hyd: run.vitals.hyd, press: run.vitals.press },
    ...(action.kind === 'room' && action.itemId ? { itemId: action.itemId } : {}),
    ...(action.kind === 'outing' ? { outing: { dest: action.dest, mode: action.mode } } : {}),
  };
  const entry = entryDelta(run, action);
  return changeVitals(updateRun(state, { phase: 'prelude', turn, ...carryTuning(run, 'hydration', entry.remainder), ...spendSample(run, entry.used) }), entry);
}

// At the last slice even a special reservation has no later room to return to.
function lastReturn(run: RunV3) {
  return run.slice === 42 && run.firstSolo === 'pending' ? {eventId: RETURN_EVENT} : {};
}

export function reserveBud(state: GameV3, id: Id): GameV3 {
  const { run } = state;
  const bud = run.web.buds.find(entry => entry.id === id);
  if (!bud || !canListen(run, bud)) return state;
  return changeVitals(updateRun(state, {
    phase: 'prelude', web: { ...run.web, buds: run.web.buds.map(entry => entry === bud ? { ...entry, status: 'reserved' } : entry) },
    turn: { ...lastReturn(run), voice: sceneVoice(run), loadPlan: loadPlan(run, 'bud_insight'), target: 'bud_insight', specialLocation: insightLocation(run, bud),
      special: { kind: 'bud', budId: id }, script: null, beat: 0, choice: null,
      before: { hyd: run.vitals.hyd, press: run.vitals.press } },
  }), entryDelta(run, {kind:'room', room:'pool'}));
}

export function reserveReunion(state: GameV3, id: Id): GameV3 {
  const { run } = state;
  if (!actionPhase(run.phase) || run.cycle < 4 ||
      !run.cradle.some(slot => slot.coreId === id && slot.status === 'ready_to_awaken')) return state;
  const core = state.profile.cabinet.find(entry => entry.id === id);
  if (!core || findConcept(run.web, core.name)?.alive === false) return state;
  return changeVitals(updateRun(state, {
    phase: 'prelude', turn: { ...lastReturn(run), voice: sceneVoice(run), loadPlan: loadPlan(run, 'core_reunion'), target: 'core_reunion', specialLocation: insightLocation(run, core),
      special: { kind: 'reunion', coreId: id },
      script: null, beat: 0, choice: null, before: { hyd: run.vitals.hyd, press: run.vitals.press } },
  }), entryDelta(run, {kind:'room', room:'pool'}));
}

function externalSceneId(localId: Id, suppliedId: Id): Id {
  // These IDs select a camera or an authored event in the live scene and its replay.
  const reserved = /^(?:wane-|outing-.+-carry$)/;
  return reserved.test(localId) || reserved.test(suppliedId) ? localId : suppliedId;
}

export function cacheSceneBrief(state: GameV3, brief: SceneBrief): GameV3 {
  const turn = state.run.turn;
  if (state.run.phase !== 'prelude' || !turn || turn.sceneBrief || !validSceneBrief(brief)) return state;
  return updateRun(state, { turn: { ...turn, sceneBrief: structuredClone(brief) } });
}

export function playScene(state: GameV3, customScript?: Frozen<SliceScript>, sceneBrief?: SceneBrief): GameV3 {
  const { run } = state;
  if (run.phase !== 'prelude' || !run.turn) return state;
  if ((customScript && !validScript(customScript)) || (sceneBrief !== undefined && !validSceneBrief(sceneBrief))) return state;
  let script;
  if (customScript && run.turn.target in ROOMS &&
      !run.turn.special && !/^(?:wane-|outing-.+-carry$)/.test(customScript.id)) {
    // Ordinary online scenes interpret the room's items as sensory cues.
    script = { ...structuredClone(customScript), outingItem: undefined };
  } else {
    const local = prepareScene(state);
    if (!local) return state;
    script = customScript ? { ...structuredClone(customScript), id: run.turn.special ? local.id : externalSceneId(local.id, customScript.id),
      outingItem: local.outingItem } : local;
  }
  return updateRun(state, { phase: 'theatre', turn: { ...run.turn, script:customScript ? withKnotChoices(run,script) : script, ...(customScript ? { externalScript:true } : {}),
    ...(sceneBrief !== undefined && { sceneBrief: structuredClone(sceneBrief) }) } });
}

export function reserveEnding(state: GameV3, choice: FinaleChoice, createdAt: number): GameV3 {
  const stage=previewEnding(state,choice);
  if (state.run.pendingEnding || !Number.isFinite(createdAt) || createdAt < 0 || !stage) return state;
  return updateRun(state, { pendingEnding: { choice: structuredClone(choice), policyVersion:3, ...endingPolicy(stage), createdAt } });
}

export function cacheEndingBrief(state: GameV3, brief: SceneBrief): GameV3 {
  const pending = state.run.pendingEnding;
  if (state.run.phase !== 'summary' || !pending || pending.sceneBrief || !validSceneBrief(brief)) return state;
  const stage=previewEnding(state,pending.choice);
  if (!stage) return state;
  return updateRun(state, { pendingEnding: { ...pending, ...endingPolicy(directedStage(stage,brief)), sceneBrief: structuredClone(brief) } });
}

// The opening projection and the committed performance use the same shot.
export function endingTurn(run: RunV3, stage: EndingStageSheet, choice: FinaleChoice, createdAt: number): SceneTurn {
  const { hyd, press } = run.vitals;
  return { voice: sceneVoice(run), target: 'pool', before: { hyd, press }, script: null, externalScript: true, beat: 0, choice: null,
    finale: { choice: structuredClone(choice), policyVersion:run.pendingEnding ? run.pendingEnding.policyVersion : 3, ...endingPolicy(stage), createdAt, location: endingLocation(stage), visualTheme:stage.visualTheme } };
}

export function beginEndingScene(state: GameV3, choice: FinaleChoice, createdAt: number, script: Frozen<SliceScript>,
  sceneBrief?: SceneBrief): GameV3 {
  const stage = previewEnding(state, choice);
  if (!stage || !matchesEndingReservation(state, choice, createdAt) || !Number.isFinite(createdAt) || createdAt < 0 || !validScript(script) ||
      (sceneBrief !== undefined && !validSceneBrief(sceneBrief))) return state;
  const directed=directedStage(stage,state.run.pendingEnding?.sceneBrief ?? sceneBrief);
  if (directed.allowLutieSpeech===false && script.beats.some(b=>b.speaker==='lutie')) return state;
  if (twoBeat(directed) && (script.beats.at(-1)?.choices?.length ?? 0)>2) return state;
  const { pendingEnding, ...run } = state.run;
  sceneBrief ??= pendingEnding?.sceneBrief;
  return updateRun({ ...state, run }, { phase: 'theatre', turn: {
    ...endingTurn(state.run, directed, choice, createdAt), script: structuredClone(script),
    ...(sceneBrief !== undefined && { sceneBrief: structuredClone(sceneBrief) }) } });
}

export function setBeat(state: GameV3, beat: number): GameV3 {
  const { phase, turn } = state.run;
  if (phase !== 'theatre' || !turn?.script || !Number.isInteger(beat) || beat < 0 || beat === turn.beat) return state;
  const choice = sceneSelection(turn.script, turn.choice);
  const last = turn.decisions?.at(-1);
  if (turn.journalRequested) return state;
  if (last && (turn.choice === null || turn.settlement !== undefined) && beat <= last.afterBeat) return state;
  if (choice ? beat >= turn.script.beats.length + (choice.then?.length ?? 0) + (turn.script.close?.length ?? 0) : beat >= turn.script.beats.length) return state;
  return updateRun(state, { turn: { ...turn, beat } });
}

function resolvedItem(base: Frozen<NonNullable<SliceScript['outingItem']>>, item: ChoiceResolution['outingItem'], heldItems: RunV3['items']) {
  if (!item || !validName(item.name) || !['touch','light','taste','sound','ether'].includes(item.kind) ||
      !Object.hasOwn(ROOMS,item.room) || !Array.isArray(item.tags) || !item.tags.every(validName)) return base;
  const at = item.room === base.room ? base.at : placement(item.room, heldItems.filter(held => held.room === item.room).length);
  return { ...base, name:item.name.trim(), kind:item.kind, room:item.room, at, tags:[...item.tags] };
}
export function closeSceneWithResponse(state: GameV3, label: string, response: Extract<SceneResponse, {kind:'close'}>): GameV3 {
  return applySceneResponse(state, {kind:'custom',text:label}, response, true);
}

function applySceneResponse(state: GameV3, pick: ChoicePick, response: SceneResponse, explicitExit = false): GameV3 {
  const turn = state.run.turn;
  if (state.run.phase !== 'theatre' || !turn?.script || turn.choice !== null) return state;
  const { script } = turn;
  const afterBeat = script.beats.length - 1;
  if (response.afterBeat !== afterBeat || turn.beat !== afterBeat) return state;
  const options = script.beats[afterBeat].choices!;
  const custom = typeof pick !== 'number';
  if (twoBeat(turn.finale) && (custom || explicitExit || response.kind!=='close' || turn.decisions?.length)) return state;
  if (turn.finale?.allowLutieSpeech===false && response.beats.some(b=>b.speaker==='lutie')) return state;
  const index = custom ? options.length : pick;
  if (custom ? !pick || pick.kind !== 'custom' || typeof pick.text !== 'string' || !pick.text.trim()
    : !Number.isInteger(index) || !options[index]) return state;
  const label = custom ? pick.text : options[index].label;
  const knot = custom ? undefined : choiceKnot(options[index]);
  const knotStage = knot ? choiceKnotStage(options[index]) : undefined;
  const decisions = [...turn.decisions ?? [], { afterBeat, index, label, ...(custom && !explicitExit ? { custom: true as const } : {}), ...(knot ? { knot, ...(knotStage && { knotStage }) } : {}) }];
  const beat = script.beats.length;
  if (response.kind === 'continue') {
    if (!validScript({ id: script.id, where: script.where, beats: response.beats })) return state;
    const beats = [...sceneBeats(script), ...structuredClone(response.beats)];
    return updateRun(state, { turn: { ...turn, beat, decisions, script: withKnotChoices(state.run,{ ...script, beats, suggestClose:response.suggestClose, close: undefined, journal: undefined },decisions) } });
  }
  if (response.kind !== 'close' || !validEndingBeats(response.beats) || !validJournal(response.journal) ||
      typeof response.snapshotQuote !== 'string' || !response.snapshotQuote.trim()) return state;
  const settlement = response.settlement == null ? undefined : prepareSceneSettlement(response.settlement, {...turn,decisions});
  if (response.settlement != null && !settlement) return state;
  // Writer choices carry dialogue only. The scene settlement supplies the final focus and effects.
  const focus = options[index]?.nodeId ?? options[0].nodeId;
  const roomFocus = !turn.finale && turn.target in ROOMS && sceneContext(state.run).focus1HopSubgraph.focus;
  const localFocus = turn.finale ? turn.finale.choice.nodeIds[0] ?? 'water'
    : roomFocus || prepareScene(state)?.beats.at(-1)?.choices?.[0].nodeId;
  const nodeId = resolveLive(state.run.web, focus) ?? localFocus;
  if (!nodeId) return state;
  const chosen = { label, hint: '', nodeId,
    effects: [], then: structuredClone(response.beats), snapshotQuote: response.snapshotQuote };
  const choices = [...options];
  if (!explicitExit) choices[index] = chosen;
  const beats = explicitExit ? script.beats : [...script.beats.slice(0, -1), { ...script.beats[afterBeat], choices }];
  return updateRun(state, { turn: { ...turn, script: { ...script, beats, ...(explicitExit && {exitChoice:chosen}),
    suggestClose:undefined, close: [], journal: structuredClone(response.journal) },
    beat, choice: index, decisions, settlement: settlement ?? (turn.finale && response.settlement === undefined ? {} : null) } });
}

export const LOOKBACK_INTENT = '在池边提箱回望';
// Kept for clients reopening a checkpoint created with the retired control.
export function canRecallAtWindow(_run: RunV3): boolean {
  return false;
}

export function applyLookbackChoice(state: GameV3, _response: SceneResponse): GameV3 {
  return state;
}

// Beat advancement retains the decision list. Restoring or replacing the turn creates a new one.
export type EpisodeObserver = (episode: SceneEpisode, after: GameV3) => void;
export function supplySceneSettlement(state: GameV3, closingTurn: SceneTurn | string, settlement: SceneSettlement,
    floorId?: Id, onEpisode?: EpisodeObserver): GameV3 {
  const turn = state.run.turn;
  if (state.run.phase !== 'theatre' || turn?.settlement !== null || !closingTurn ||
      (typeof closingTurn === 'string' ? closingTurn !== turn.closingDecisionId : closingTurn.decisions !== turn.decisions)) return state;
  const accepted = prepareSceneSettlement(settlement, turn);
  if (!accepted) return state;
  const ready = updateRun(state, { turn: { ...turn, settlement: accepted, journalRequested: undefined } });
  return turn.journalRequested ? settleSlice(ready,undefined,floorId,onEpisode) : ready;
}

export function applyChoice(state: GameV3, pick: ChoicePick, resolution?: ChoiceResolution | SceneResponse): GameV3 {
  if (resolution !== undefined && (!resolution || typeof resolution !== 'object')) return state;
  if (resolution && 'kind' in resolution) return applySceneResponse(state, pick, resolution);
  const { run } = state;
  const turn = run.turn;
  if (run.phase !== 'theatre' || !turn?.script || turn.choice !== null || turn.decisions?.length || turn.finale) return state;
  let script = turn.script;
  const options = script.beats.at(-1)?.choices ?? [];
  const custom = typeof pick !== 'number';
  const index = custom ? options.length : pick;
  if (custom ? !pick || pick.kind !== 'custom' || typeof pick.text !== 'string' || !pick.text.trim() || !resolution
    : !Number.isInteger(index) || !options[index]) return state;
  let choice: Frozen<OpeningChoice> = options[index];
  if (choice?.effects?.some(e=>e.kind==='lookback')) return state;
  if (turn.externalScript && !resolution && choice?.then && choice.snapshotQuote && script.close && script.journal) {
    resolution = {then:choice.then,close:script.close,snapshotQuote:choice.snapshotQuote,journal:script.journal};
  }
  const quota = { added:0, promoted:false };
  let next = state, extra = 0;
  if (resolution) {
    if (!Array.isArray(resolution.then) || !resolution.then.every(b=>validBeat(b) && b.choices === undefined) ||
        !Array.isArray(resolution.close) || !resolution.close.every(b=>validBeat(b) && b.choices === undefined) ||
        !(resolution.then.length + resolution.close.length) || typeof resolution.snapshotQuote !== 'string' ||
        !resolution.snapshotQuote.trim() || !validJournal(resolution.journal) ||
        (resolution.pressureDelta !== undefined && !Number.isFinite(resolution.pressureDelta))) return state;
    resolution = structuredClone(resolution);
    const local = turn.externalScript ? prepareScene(state) : script;
    const localOptions = local?.beats.at(-1)?.choices;
    const fixedIndex = custom ? resolution.fixedChoice ?? 0 : index;
    if (!local || !localOptions || !Number.isInteger(fixedIndex) || fixedIndex < 0 || fixedIndex >= localOptions.length) return state;
    const fixed = localOptions[fixedIndex];
    const selected = custom ? { label:pick.text.trim(), hint:'', nodeId:resolution.nodeId ?? fixed.nodeId } : choice;
    choice = { ...selected, nodeId:resolveLive(run.web,selected.nodeId) ?? fixed.nodeId, hyd:fixed.hyd,
      press:fixed.press, effects:fixed.effects ?? [], then:resolution.then, snapshotQuote:resolution.snapshotQuote };
    const choices = [...options]; choices[index] = choice;
    const beats = script.beats.map((beat,i) => i === script.beats.length - 1 ? {...beat,choices} : beat);
    script = { ...script,
      beats, close:resolution.close, journal:resolution.journal,
      outingItem:turn.outing && local.outingItem ? resolvedItem(local.outingItem,resolution.outingItem,run.items) : undefined };
    extra = resolution.pressureDelta ?? 0;
    if (resolution.satellite && !run.tides) {
      next = withWeb(next,applyGrowth(state,run.web,selectedPlace(run),[{...resolution.satellite,kind:'add_satellite'}],quota));
    }
  } else if (turn.externalScript || !choice.then || !choice.effects || !choice.snapshotQuote || !script.close || !script.journal) return state;
  const resonance = prepareResonance(state, choice);
  const press = resonance && (choice.press ?? 0) > 0 ? (choice.press ?? 0) / 2 : choice.press;
  const surge = interactionSurge(run.web, next.run.web);
  next = changeVitals(next, { hyd: choice.hyd, press: turn.loadPlan ? 0 : press });
  if (!turn.loadPlan && extra) next = changeVitals(next, {press:extra});
  const knot = custom ? undefined : choiceKnot(choice);
  const knotStage = knot ? choiceKnotStage(choice) : undefined;
  return updateRun(next, { turn: { ...turn, script, choice:index, beat:script.beats.length,
    ...(turn.loadPlan && { choicePressure: press ?? 0, choiceAdjustment: extra, interactionSurge: surge }),
    decisions: [{ afterBeat:script.beats.length - 1, index, label:choice.label, ...(custom ? { custom:true as const } : {}), ...(knot ? { knot, ...(knotStage && { knotStage }) } : {}) }],
    ...(run.tides && resolution && validSatelliteProposal(resolution.satellite) && { choiceSatellite: resolution.satellite }),
    ...(resolution ? { growthQuota:quota } : {}), ...(resonance ? { resonance } : {}) } });
}

function selectedPlace(run: RunV3): Place {
  const special = run.turn?.special;
  if (special?.kind === 'bud') return run.web.buds.find(entry => entry.id === special.budId)?.place ?? 'pool';
  return placeOf(run.turn?.target ?? run.history.at(-1)?.room);
}

function promotedBetween(before: WebV3, after: WebV3) {
  return before.satellites !== after.satellites && Object.values(after.satellites).some(sat =>
    sat.status === 'promoted' && before.satellites[sat.id]?.status === 'attached');
}

function firstInsightSettled(run: RunV3) {
  const special = run.turn?.special;
  return special?.kind === 'bud' && run.web.completedLoops.length === 1 &&
    run.web.buds.some(bud => !bud.fruitId && bud.id === special.budId && bud.status === 'crystallized');
}

function recognizeItem(state: GameV3, itemId: Id | undefined, memoryId: Id, floorId?: Id) {
  const {run} = state;
  const item = recognizableSceneItem(run, itemId);
  const template = itemTemplate(item);
  if (!item || !template || run.recognitions?.some(r=>r.templateId === template.templateId)) return state;
  const recognition = {templateId:template.templateId,itemId:item.id,memoryId,
    ...(item.id !== run.turn?.presentedItemId && {eventId:run.turn?.eventId}), ...(floorId && {floorId})};
  let web = run.web;
  if (run.cycle < 7) {
    const grown = lightSeed(web, template.target, run.slice, selectedPlace(run));
    if (grown !== web) {
      web = liveStar(grown, template.hostId)
        ? connect(grown, template.hostId, template.target, undefined, undefined, run.slice)
        : grown;
    } else if (liveStar(web, template.target)) {
      web = reinforce(web, template.target);
    }
  }
  return updateRun(withWeb(state, web),{recognitions:[...(run.recognitions ?? []),recognition]});
}

function applySceneEpisodes(state: GameV3, episodes: readonly SceneEpisode[], memoryId: Id, floorId: Id | undefined,
    quota: {added:number; promoted:boolean}, onEpisode?: EpisodeObserver) {
  const place = selectedPlace(state.run);
  for (const episode of episodes) {
    const web = applyGrowth(state,state.run.web,place,settlementGrowth(episode),quota);
    state = recognizeItem(withWeb(state,web),episode.recognizedItemId,memoryId,floorId);
    onEpisode?.(episode,state);
  }
  return state;
}

export function settleSlice(state: GameV3, growth?: readonly GrowthProposal[], floorId?: Id, onEpisode?: EpisodeObserver): GameV3 {
  const { run } = state;
  const turn = run.turn;
  if (run.phase !== 'theatre' || !turn?.script || turn.choice === null) return state;
  const branch = sceneSelection(turn.script, turn.choice);
  if (!branch) return state;
  const delivery = turn.settlement;
  if (delivery !== undefined && turn.beat !== turn.script.beats.length + (branch.then?.length ?? 0) + (turn.script.close?.length ?? 0) - 1) return state;
  if (delivery === null) return turn.journalRequested ? state : updateRun(state, { turn: { ...turn, journalRequested: true } });
  if (turn.finale) return finishEndingScene(state);
  const memoryId = 'memory-' + run.runIndex + '-' + run.slice;
  const quota = { ...(turn.growthQuota ?? { added:0, promoted:false }) };
  const {episodes, ...scene} = delivery ?? {};
  const settlement = delivery && scene;
  const focus = resolveLive(run.web, settlement?.nodeId);
  if (settlement?.nodeId && !focus) auditSettlement('nodeId', 'target is not live');
  const choice = focus ? { ...branch, nodeId: focus } : branch;
  if (!choice.nodeId || !choice.effects || !choice.snapshotQuote) return state;
  const evolved = episodes ? applySceneEpisodes(state,episodes,memoryId,floorId,quota,onEpisode) : state;
  const place = selectedPlace(run);
  const oldIds = new Set(Object.keys(run.web.nodes));
  const changes: string[] = [];
  let next = evolved;
  if (!turn.loadPlan) {
    if (settlement) next = changeVitals(next, { press: settlement.pressureDelta });
    next = changeVitals(next, legacyClimateDelta(run, turn.target));
  }
  let web = next.run.web;

  if (turn.choiceSatellite) web = applyGrowth(state, web, place, [{ ...turn.choiceSatellite, kind: 'add_satellite' }], quota);
  if (settlement) web = applyGrowth(state, web, place, settlementGrowth(settlement), quota);
  const contacts = branchAnchors(run, choice, settlement ? web : undefined);
  const resonance = settlement ? prepareResonance(withWeb(next, web), choice, contacts) : turn.resonance;
  const addedBeforeAuthored = quota.added;

  function seed(hostId: Id, nodeId: Id) {
    if (quota.added - addedBeforeAuthored >= 2) return;
    const added = seedCompanion(web, hostId, nodeId, run.slice);
    if (added !== web) {
      quota.added++;
      web = added;
    }
  }
  function ordinary(hostId: Id, name: string) {
    if (quota.added - addedBeforeAuthored >= 2 || !liveStar(web, hostId)) return;
    const added = addSatellite(web, hostId, { name, points: eventPoints(web, hostId), originSlice:run.slice }, 'event');
    if (added !== web) {
      quota.added++;
      web = added;
    }
  }
  if (run.cycle < 7 && resonance && liveStar(web, resonance.nodeId)) {
    const { nodeId } = resonance;
    web = reinforce(web, nodeId, 2);
    changes.push('既视感');
  }

  for (const effect of choice.effects) {
    if (run.cycle >= 7) continue;
    if (effect.kind === 'light') web = liveStar(web, effect.nodeId) && resonance?.nodeId !== effect.nodeId
      ? reinforce(web, effect.nodeId) : lightSeed(web, effect.nodeId, run.slice, place);
    if (effect.kind === 'seed') seed(effect.hostId, effect.nodeId);
    if (effect.kind === 'ambient') ordinary(effect.hostId, effect.zh);
    if (effect.kind === 'promote' && !quota.promoted) {
      const grown = promoteCatalyst(state, web, effect.nodeId, effect.hostId, place);
      if (grown !== web) {
        web = grown;
        quota.promoted = true;
      }
    }
  }

  const local = localCare(run);
  const recognition = turn.rules === 'narrative' ? settlement?.recognizedItemId : local.recognizedItemId;
  next = recognizeItem(withWeb(next, web), recognition, memoryId, floorId);
  web = next.run.web;
  // Close the interaction window before granting automatic items, crystallization,
  // offline fill-ins, cradle rewards, fruit, or periodic decay.
  let surge = (turn.interactionSurge ?? 0) + interactionSurge(run.web, web);
  const item = turn.script.outingItem;
  if (turn.outing && item) {
    next = { ...next, run: outingArrival(next.run, turn.outing, structuredClone(item) as Parameters<typeof outingArrival>[2], turn.rules === 'narrative') };
    web = next.run.web;
    changes.push('带回 · ' + item.name);
  }
  if (settlement?.newItem) {
    const checked = assessSceneItem(run, web, { beats:sceneBeats(turn.script, branch), decisions:turn.decisions },
      settlement.newItem, focus);
    if (typeof checked === 'string') {
      auditSettlement('newItem', checked);
    } else {
      const kept = placeSceneItem(run, checked, memoryId);
      next = updateRun(next, {items:[...next.run.items, kept]});
      changes.push('留念 · ' + kept.name + ' · ' + ROOM_NAMES[kept.room]);
    }
  }
  const special = turn.special;
  if (special?.kind === 'bud') {
    const before = web.nextId;
    web = crystallizeBud(withWeb(next, web), special.budId);
    if (web.nextId !== before) quota.added += settlement?.insightCompanions?.length ?? 0;
    changes.push('顿悟');
  }
  if (growth) {
    const grown = applyGrowth(state, web, place, growth, quota);
    surge += interactionSurge(web, grown);
    web = grown;
  } else if (run.cycle < 7 && settlement === undefined && !turn.externalScript && !turn.growthQuota) {
    const ctx = contextForGrowth(withWeb(next, web));
    if (ctx) {
      web = applyGrowth(state, web, place, localGrowth(ctx).filter(proposal =>
        proposal.kind !== 'reinforce' || proposal.nodeId !== resonance?.nodeId), quota, 'local');
    }
  }
  const cradle = settleCradle(state, web, choice, place, resonance, contacts);
  next = updateRun(next, { cradle: cradle.cradle });
  web = cradle.web;
  if (run.cycle < 7) {
    web = offerFruit({ ...next.run, web }, place);
  } else if (run.lastDecay?.slice !== run.slice) {
    const rescue = plannedRescue(run);
    const result = settleTide(state, web,rescue);
    web = result.web;
    const resolved = run.tides?.version===3 ? resolveWaning(run,web,rescue,changes) : {};
    next = updateRun(next, { ...resolved, lastDecay: result.report, ...(result.tides && { tides: result.tides }) });
    if (run.cycle === 7) next = recordResearch(next, 'cycle_7_decay');
  }

  next = withWeb(next, web);
  if (turn.loadPlan) {
    if (settlement?.hydDelta) next = changeVitals(next, { hyd: clamp(settlement.hydDelta, -10, 10) });
    const resolved = new Set(settlement?.resolveLoadIds ?? local.resolveLoadIds);
    resolved.delete("waning_knot");
    const cleared = run.unresolvedLoads.filter(load => resolved.has(load.id));
    if (cleared.length) {
      const before = basePressure(next.run);
      const unresolvedLoads = next.run.unresolvedLoads.filter(load => !resolved.has(load.id));
      next = updateRun(next, { unresolvedLoads });
      const relief = before - basePressure(next.run);
      changes.push('已化解 · ' + cleared.map(load => load.label).join('、') + (relief ? ' · 底压 −' + relief : ' · 底压仍达上限'));
    }
    const incident = incidentLoad(run, settlement?.flagAcuteLoad);
    if (incident) next = { ...next, run: addConcern(next.run, incident) };
    if (next.run.lastDecay?.slice === run.slice && next.run.lastDecay.extinguishedNodeIds.some(id=>!next.run.lastDecay?.releasedNodeIds?.includes(id)) &&
        !run.history.some(h => h.lost?.some(id=>!run.knots?.some(k=>k.nodeId===id && k.outcome==='release')))) {
      next = { ...next, run: addConcern(next.run, concern('life_shock', run.slice)) };
    }
    const vitals = rebase(next.run, 0);
    const cost = floatingCost({...turn.loadPlan,reliefFactor:reliefFactor(next.run)}, turn.choicePressure,
      settlement?.pressureDelta ?? turn.choiceAdjustment, surge, vitals.pressCap - vitals.basePress);
    if (cost.used) next = updateRun(next, spendSample(next.run, cost.used));
    next = changeVitals(updateRun(next, { vitals, ...carryTuning(next.run, 'stimulus', cost.remainder) }), { press: cost.amount });
    web = next.run.web;
    if (recognizedNowForLoad(run, next.run)) changes.push('认出了信物 · 今后独行等待更轻松');
  }
  const gained = liveStars(web).map(node => node.id).filter(id => !oldIds.has(id));
  const lost = next.run.lastDecay?.slice === run.slice ? next.run.lastDecay.extinguishedNodeIds : [];
  const newBud = special?.kind === 'bud' ? run.web.buds.find(bud => bud.id === special.budId) : undefined;
  const nodeId = newBud ? findConcept(web, newBud.concept.name)?.id ?? choice.nodeId
    : special?.kind === 'reunion' ? next.run.cradle.find(slot => slot.coreId === special.coreId)?.awakenedNodeId ?? choice.nodeId
      : choice.nodeId;
  const memory = { id: memoryId, slice: run.slice, room: turn.target,
    nodeId, quote: choice.snapshotQuote, anchorKeys: [...contacts.keys()], ...(turn.outing ? { outing: turn.outing } : {}),
    ...(settlement?.gmNote !== undefined && { gmNote: settlement.gmNote }) };
  const replay = structuredClone({
    sceneId: turn.script.id, where: turn.script.where,
    choice: { index: turn.choice, label: choice.label },
    decisions: turn.decisions ?? [{ afterBeat: turn.script.beats.length - 1, index: turn.choice, label: choice.label }],
    beats: sceneBeats(turn.script, choice),
  });
  const firstInsight = !run.web.completedLoops.length && web.completedLoops.length > 0;
  const milestone = firstInsight || promotedBetween(run.web, web);
  const bonus = run.inspirationBonus + Number(milestone && run.inspiration < 4);
  const decisions = turn.decisions ?? [];
  const recognizedNow = (next.run.recognitions?.length ?? 0) > (run.recognitions?.length ?? 0);
  const companionshipGain = (decisions.length >= 2 ? 10 : 0) + (decisions.some(d => d.custom) ? 8 : 0) +
    (gained.length > 0 || recognizedNow || milestone ? 8 : 0);
  const focused = eventBoundItem(run);
  const settled = updateRun(withWeb(next, web), {
    ...(settlement?.promises?.length && {promises:settlePromises(run,replay,settlement.promises).rows}),
    inspirationBonus: bonus, inspiration: Math.max(0, inspirationSupply({ ...run, inspirationBonus: bonus }) - run.inspirationSpent),
    companionship: clampCompanionship(companionshipOf(next.run) + companionshipGain),
    phase: 'settle', activeEventCue: undefined, turn:{...turn, ...(episodes && {settlement}), ...(resonance && {resonance}), growthQuota:quota}, snapshots: [...run.snapshots, { ...memory, location: sceneLocation(turn, run.cycle), replay }],
    history: [...run.history, { ...memory, ...(turn.anchor && {anchor:turn.anchor}), ...(turn.eventId && {eventId:turn.eventId}),
      ...(focused && {focusedItemId:focused.id}), ...(turn.presentedItemId !== undefined && {presentedItemId:turn.presentedItemId}),
      choice: sceneRecordTitle(choice.label, turn.decisions, episodes), gained, lost, changes,
      ...(item ? { itemId: item.id } : {}) }],
  });
  return recordConsumedEvent(rememberEncounter(settled, replay, memoryId), turn.eventId);
}

export function enterWebStep(state: GameV3): GameV3 {
  return state.run.phase === 'settle' ? updateRun(state, { phase: 'web_step' }) : state;
}

function canEditLinks(run: RunV3) {
  return !run.turn?.seasonEndRequested && (actionPhase(run.phase) || run.phase === 'web_step');
}

export function withdrawLink(state: GameV3, edgeId: Id): GameV3 {
  const { run } = state;
  if (!canEditLinks(run) || run.web.edges[edgeId]?.status !== 'pending') return state;
  // Pending lines have no satellites. Retire the ID and keep the original spend.
  const edges = { ...run.web.edges };
  delete edges[edgeId];
  return updateRun(state, { web: { ...run.web, edges } });
}

export function addLink(state: GameV3, from: Id, to: Id, bridge?: LinkBridge, rules?: 'narrative'): GameV3 {
  const { run } = state;
  if (!canEditLinks(run) || run.inspiration <= 0) return state;
  const web = rules === 'narrative' ? reserveLink(run.web,from,to,run.slice) : playerLink(run.web, from, to, bridge, run.slice);
  if (web === run.web) return state;
  return updateRun(withWeb(state, web), { inspiration: run.inspiration - 1, inspirationSpent: run.inspirationSpent + 1 });
}

export function revealWeb(state: GameV3): GameV3 {
  if (!state.run.web.pendingReveal.length || state.run.phase === 'summary') return state;
  return withWeb(state, { ...state.run.web, pendingReveal: [] });
}

export function collectEligibleLoops(state: GameV3, source: 'local' | 'external' = 'local'): LoopContext | null {
  const { run } = state;
  if (run.phase !== 'web_step' || (source === 'local' && run.cycle >= 7) || run.lastLoopReviewSlice === run.slice) return null;
  const candidates = eligibleLoops(run.web, isEmergenceCatalyzed(run), source);
  if (!candidates.length) return null;
  const ids = [...new Set(candidates.flatMap(loop => loop.nodeIds))];
  return { place: selectedPlace(run), candidates, nodes: ids.map(id => readStar(run.web, run.web.nodes[id])) };
}

export const DEFAULT_COMPANIONSHIP = 40;
export const clampCompanionship = (value: number): number => Math.max(0, Math.min(100, Math.round(value)));
export const companionshipOf = (run: Pick<RunV3, 'companionship'>): number =>
  typeof run.companionship === 'number' && Number.isFinite(run.companionship) ? clampCompanionship(run.companionship) : DEFAULT_COMPANIONSHIP;

export const PROACTIVE_GREET_REASONS = ['season', 'hover_glass', 'outing_return', 'after_scene','anchor_guard'] as const;
export type ProactiveGreetReason = (typeof PROACTIVE_GREET_REASONS)[number];
const proactiveGreetLabels: Record<ProactiveGreetReason, string> = {
  anchor_guard:'（Yuma 刚在水边护住一颗星）',
  season: '（新的观测切面开始，Yuma 走回观察窗前）',
  hover_glass: '（Yuma 把手静静停在观察窗玻璃外侧没有移开）',
  outing_return: '（Yuma 独自出门带回新信物，回到观察窗前）',
  after_scene: '（本季相处刚结束，Yuma 回到观察窗前）',
};

export function recordWhisper(state: GameV3, input: string, reply: string): GameV3 {
  if (!['brief','choose','web_step'].includes(state.run.phase) || state.run.turn?.seasonEndRequested || typeof input !== 'string' ||
      !input.trim() || typeof reply !== 'string' || !reply.trim()) return state;
  const playerCount = (state.run.whispersThisSlice ?? []).filter(entry => entry.source === 'player').length;
  const gain = playerCount < 2 ? 14 : 6;
  return updateRun(state, {
    companionship: clampCompanionship(companionshipOf(state.run) + gain),
    whispersThisSlice: [...(state.run.whispersThisSlice ?? []), { source:'player', input, reply }],
  });
}

type ProactiveRunInput = Pick<RunV3,
  'runIndex' | 'slice' | 'cycle' | 'phase' | 'vitals' | 'items' | 'history' | 'turn' | 'proactiveGreetSlice' | 'proactiveGreetSlots' | 'companionship'
> & Readonly<{ seasonEndRequested?: boolean; review?:RunV3['review'] }>;

export function proactiveSlotsOf(
  run: Pick<RunV3, 'slice' | 'proactiveGreetSlice' | 'proactiveGreetSlots'>,
): ProactiveGreetSlots {
  if (run.proactiveGreetSlots && run.proactiveGreetSlots.slice === run.slice) return run.proactiveGreetSlots;
  return { slice: run.slice, ...(run.proactiveGreetSlice === run.slice ? { pre: true } : {}) };
}

export function canProactiveGreet(run: ProactiveRunInput, reason: ProactiveGreetReason): boolean {
  if (!PROACTIVE_GREET_REASONS.includes(reason) || run.seasonEndRequested || run.turn?.seasonEndRequested) return false;
  const slots = proactiveSlotsOf(run);
  switch (reason) {
    case 'anchor_guard':
      return actionPhase(run.phase) && run.review?.kind==='guard' && run.review.slice===run.slice && !run.review.replied;
    case 'season':
      return actionPhase(run.phase) && !slots.pre;
    case 'hover_glass':
      return (actionPhase(run.phase) && !slots.pre) || (run.phase === 'web_step' && !slots.post);
    case 'outing_return':
      return actionPhase(run.phase) && !slots.outing && run.items.some(item => item.mode === 'solo' && item.slice === run.slice);
    case 'after_scene':
      return run.phase === 'web_step' && !slots.post && run.history.some(entry => entry.slice === run.slice);
  }
}

function proactiveRoll(runIndex: number, slice: number, reason: ProactiveGreetReason): number {
  const key = `${runIndex}:${slice}:${reason}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

export function shouldProactiveGreet(
  run: ProactiveRunInput,
  reason: ProactiveGreetReason,
): Readonly<{ trigger: boolean; probability: number; pity: boolean }> {
  if (!canProactiveGreet(run, reason)) return { trigger: false, probability: 0, pity: false };
  if (reason==='anchor_guard' || reason === 'hover_glass' || reason === 'outing_return') return { trigger: true, probability: 1, pity: false };
  const hyd = hydBand(run.vitals);
  const press = pressBand(run.vitals);
  let score = companionshipOf(run);
  if ((hyd === 'brim' || hyd === 'steady') && (press === 'calm' || press === 'lively')) score += 8;
  if (hyd === 'parched' || press === 'strained') score -= 18;
  if (hyd === 'critical' || press === 'overload') score -= 30;
  if (run.cycle >= 7) score -= 15;
  if (reason === 'after_scene') score += 6;
  const normalized = Math.max(0, Math.min(100, score)) / 100;
  let probability = 0.25 + normalized * (0.78 - 0.25);
  let prevSlice: number | undefined;
  for (let i = run.history.length - 1; i >= 0; i--) {
    if (run.history[i].slice < run.slice) {
      prevSlice = run.history[i].slice;
      break;
    }
  }
  const slots = proactiveSlotsOf(run);
  const lastGreetSlice = run.proactiveGreetSlice ?? 0;
  const quietTwoSlots = prevSlice !== undefined && lastGreetSlice < prevSlice && (reason === 'season' || !slots.pre);
  const pity = quietTwoSlots && hyd !== 'critical' && press !== 'overload';
  if (pity) probability = Math.max(probability, 0.86);
  const roll = proactiveRoll(run.runIndex, run.slice, reason);
  return { trigger: roll < probability, probability, pity };
}

export function recordProactiveWhisper(state: GameV3, reason: ProactiveGreetReason, reply: string): GameV3 {
  const { run } = state;
  if (!canProactiveGreet(run, reason) || typeof reply !== 'string' || !reply.trim()) return state;
  if (reason==='anchor_guard' && run.review) {
    return updateRun(state,{review:{...run.review,replied:true},whispersThisSlice:[...run.whispersThisSlice ?? [],
      {source:reason,input:proactiveGreetLabels[reason],reply:reply.trim()}]});
  }
  const prev = proactiveSlotsOf(run);
  const isPre = reason === 'season' || (reason === 'hover_glass' && run.phase !== 'web_step');
  const isPost = reason === 'after_scene' || (reason === 'hover_glass' && run.phase === 'web_step');
  const slots: ProactiveGreetSlots = {
    ...prev,
    ...(isPre ? { pre: true } : {}),
    ...(isPost ? { post: true } : {}),
    ...(reason === 'outing_return' ? { outing: true } : {}),
  };
  return updateRun(state, {
    proactiveGreetSlots: slots,
    ...(isPre || isPost ? { proactiveGreetSlice: run.slice } : {}),
    ...(reason === 'hover_glass' ? { companionship: clampCompanionship(companionshipOf(run) + 4) } : {}),
    whispersThisSlice: [...(run.whispersThisSlice ?? []), { source:reason, input: proactiveGreetLabels[reason], reply: reply.trim() }],
  });
}

export function updateEdgeBridge(state: GameV3, edgeId: Id, bridge: LinkBridge | string): GameV3 {
  const { web } = state.run, edge = web.edges[edgeId];
  const zh = nodeWord(typeof bridge === 'string' ? bridge : bridge?.zh);
  if (edge?.status !== 'live' || !validName(zh) || !edge.ends.every(id=>liveStar(web,id))) return state;
  const en = typeof bridge === 'string' ? undefined : bridge.en;
  const satellite = edge.satelliteId ? web.satellites[edge.satelliteId] : undefined;
  const satellites = satellite?.status === 'attached'
    ? { ...web.satellites,[satellite.id]:{...satellite,name:zh.trim(),semanticKey:semanticKey(zh)} } : web.satellites;
  return updateRun(state,{ web:{ ...web,satellites,edges:{...web.edges,[edgeId]:{...edge,bridgeZh:zh.trim(),bridgeEn:validName(en) ? en.trim() : undefined}} } });
}

function promotedThisSlice(run: RunV3) {
  return Object.values(run.web.satellites).some(sat =>
    sat.status === 'promoted' && sat.promotedTo && run.web.nodes[sat.promotedTo]?.bornSlice === run.slice);
}

function seasonSettlement(state: GameV3, settlement: SeasonSettlement): GameV3 {
  const { run } = state;
  // Recover the promotion quota from the graph for old web-step saves without the turn ledger.
  const quota = { ...(run.turn?.growthQuota ?? { added: 0, promoted: promotedThisSlice(run) }) };
  let web = applyGrowth(state, run.web, selectedPlace(run), settlementGrowth(settlement), quota);
  for (const rename of Array.isArray(settlement.rename) ? settlement.rename : []) {
    const sat = web.satellites[rename?.satelliteId], label = nodeWord(rename?.name);
    if (sat?.status !== 'attached' || sat.attachment.kind !== 'star' || !liveStar(web,sat.attachment.starId) ||
        sat.id === run.nurseryMemory?.satelliteId || sat.catalyst || !['review','old_dream','event'].includes(sat.source) || !label) {
      auditSettlement('rename', 'invalid satellite or name');
      continue;
    }
    web = {...web,satellites:{...web.satellites,[sat.id]:{...sat,name:label,semanticKey:semanticKey(label)}}};
  }
  for (const note of Array.isArray(settlement.notes) ? settlement.notes : []) {
    const id = resolveLive(web,note?.nodeId);
    if (!id || typeof note.text !== 'string' || !note.text.trim()) {
      auditSettlement('notes', 'invalid star or note');
      continue;
    }
    web = {...web,nodes:{...web.nodes,[id]:{...web.nodes[id],yumaNote:note.text.trim()}}};
  }
  const next = withWeb(state,web);
  const reunion = settlement.reunion;
  let cradle = run.cradle;
  if (reunion) {
    const target = run.cradle.find(slot => slot.coreId === reunion.coreId && slot.status !== 'awakened');
    if (target && typeof reunion.ready === 'boolean' && run.cycle >= 4 &&
        state.profile.cabinet.some(core => core.id === target.coreId && core.isMind)) {
      cradle = run.cradle.map(slot => slot !== target ? slot :
        { ...slot, status: reunion.ready ? 'ready_to_awaken' : 'submerged' });
    } else {
      auditSettlement('reunion', 'ineligible cradle or reunion decision');
    }
  }
  const poolIds = new Set<Id>();
  const brewingPool = Array.isArray(settlement.brewingPool) ? settlement.brewingPool.filter(entry => {
    if (!validBrewingEntry(entry, id => !!liveStar(web, id)) || poolIds.has(entry.id)) {
      auditSettlement('brewingPool', 'invalid entry or duplicate id');
      return false;
    }
    poolIds.add(entry.id);
    return true;
  }) : undefined;
  const directorSeeds = Array.isArray(settlement.directorSeeds)
    ? settlement.directorSeeds
        .filter((s): s is string => typeof s === 'string' && !!s.trim())
        .map(s => s.trim())
        .slice(0, 3)
    : undefined;
  const result = updateRun(next, { cradle,
    ...(brewingPool && (brewingPool.length || !settlement.brewingPool?.length) && { brewingPool: structuredClone(brewingPool) }),
    ...(typeof settlement.nextSeasonMemo === 'string' && settlement.nextSeasonMemo.trim() &&
      { nextSeasonMemo: settlement.nextSeasonMemo.trim() }),
    ...(directorSeeds !== undefined && { directorSeeds }),
  });
  if (!settlement.bud) return result;
  const planted = addBud(result, settlement.bud);
  if (planted === result) auditSettlement('bud', 'invalid parents or concept, or a bud already settled');
  return planted;
}
export function requestSeasonEnd(state: GameV3): GameV3 {
  const turn = state.run.turn;
  if (state.run.phase !== 'web_step' || !turn || turn.seasonEndRequested) return state;
  return updateRun(state, { turn: { ...turn, seasonEndRequested: true } });
}

export function advanceSlice(state: GameV3, input?: readonly LoopVerdict[] | SeasonSettlement): GameV3 {
  const { run } = state;
  if (run.phase !== 'web_step') return state;
  let next = revealWeb(state);
  const settlement = input && !Array.isArray(input) ? input as SeasonSettlement : undefined;
  if (settlement) next = seasonSettlement(next, settlement);
  else if (run.slice < 42) {
    if (input === undefined && run.turn?.externalScript && run.turn.sceneBrief && run.turn.settlement && run.cycle < 7) {
      const ctx = contextForGrowth(next, true);
      const quota = { ...(run.turn.growthQuota ?? { added: 0, promoted: false }) };
      if (ctx) next = withWeb(next, applyGrowth(next, next.run.web, selectedPlace(next.run), localGrowth(ctx), quota, 'local'));
    }
    const ctx = collectEligibleLoops(next, input === undefined ? 'local' : 'external');
    if (ctx) next = reviewLoops(next,ctx.place,ctx.candidates,(input as readonly LoopVerdict[] | undefined) ?? localLoopVerdicts(ctx));
  }
  next = updateRun(next, { persona: nextPersona(run, settlement?.personaSignal) });
  if (next.run.proactiveGreetSlots !== undefined) {
    const { proactiveGreetSlots: _, ...withoutSlots } = next.run;
    next = { ...next, run: withoutSlots };
  }
  if (run.slice === 42) return updateRun(next, { phase:'summary', turn:null, activeEventCue:undefined, whispersThisSlice:undefined });
  const slice = run.slice + 1;
  const cap = capOf(slice);
  const cycle = cycleOfV3(slice);
  next = updateRun(next,nextKnot(next.run,settlement?.waningKnot,input===undefined));
  const resized = { ...next.run.vitals, hydCap: cap, pressCap: cap };
  const prior = next.run.vitals;
  const carried = cap < prior.pressCap ? Math.round(floating(prior) * cap / prior.pressCap) : floating(prior);
  const vitals = applyVitalDelta(rebase({ ...next.run, vitals: resized, cycle, turn: null }, carried), {});
  const promotion = promotedBetween(run.web, next.run.web);
  const delta = settlement?.inspirationDelta ?? 0;
  if (delta !== 0 && delta !== 1) auditSettlement('inspirationDelta', 'invalid inspiration amount');
  const earned = (promotion || delta === 1) && !firstInsightSettled(run) && !promotedThisSlice(run);
  const inspirationSpent = openingInspirationDebit(slice);
  const inspirationCarried = carryForward(run);
  // Honor the full carry, including old tuning forks, and leave room to switch to tide.
  const tideBalance = inspirationSupply({ cycle, air: 'tide', inspirationCarried, inspirationBonus: 0 }) - inspirationSpent;
  const supply = { cycle, air: run.air, inspirationCarried, inspirationBonus: Number(earned && tideBalance < 4) };
  return withSliceCue(updateRun(next, { slice, ...supply, phase: 'brief', turn: null, review: null, vitals,
    ...(slice === 15 && next.run.nurseryMemory && { nurseryMemory: { ...next.run.nurseryMemory, reserve: 0 } }),
    ...(slice === 33 && { tides: startTides(next.run.web) }),
    companionship: clampCompanionship(Math.round(companionshipOf(next.run) * 0.65 + 10)),
    ...(run.whispersThisSlice ? {whispersThisSlice:[]} : {}),
    seasonBrief: briefOf(slice), inspiration: inspirationSupply(supply) - inspirationSpent, inspirationSpent }));
}
