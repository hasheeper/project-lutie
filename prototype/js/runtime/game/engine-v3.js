import { actionPhase, actionProblem, applyVitalDelta, climateDelta, entryDelta } from "./action-cost.js";
import { addSatellite, findConcept, lightSeed, liveStar, liveStars, newWeb, playerLink, reinforce } from "./concept-graph.js";
import { simulateDecay } from "./decay-v3.js";
import { applyGrowth, eventPoints, localGrowth, placeOf, promoteCatalyst, seedCompanion } from "./growth.js";
import { crystallizeBud, eligibleLoops, isEmergenceCatalyzed, localLoopVerdicts, matureFruits, reviewLoops } from "./loops.js";
import { DISTANT_WORD, itemSeed } from "./outings.js";
import { branchAnchors, newProfile, prepareResonance, recordResearch, researchFor, settleCradle } from "./profile-v3.js";
import { pressBand } from "./readings.js";
import { parseGame } from "./save-v3.js";
import { prepareScene, sceneBeats, sceneLocation } from "./scenes-v3.js";
import { AIR, basePressure, briefOf, capOf, startNewRun as initialV2 } from "./state.js";
import { contextForGrowth, readStar } from "./view-v3.js";
import { carryForward, cycleOfV3, DEMO_START_SLICE, inspirationSupply } from "./season-v3.js";
export { carryForward, carryLimit, cycleOfV3, DEMO_START_SLICE, inspirationSupply } from "./season-v3.js";
export { forecastAction } from "./action-cost.js";
export { lingerReview, previewNextDecay } from "./decay-v3.js";
export { finalizeRun, previewEnding } from "./endings.js";
export { claimInstrument } from "./profile-v3.js";
export { readFullness, readMembrane, readStability, readTexture } from "./readings.js";
export { serializeGame } from "./save-v3.js";
export { contextForGrowth, readGame, diffAnimations } from "./view-v3.js";
function newRun(runIndex, profile, coreIds, nursery) {
    const base = initialV2();
    return {
        runIndex, slice: DEMO_START_SLICE, cycle: cycleOfV3(DEMO_START_SLICE), phase: base.phase, vitals: base.vitals, air: base.air,
        seasonBrief: briefOf(DEMO_START_SLICE), inspiration: 0, inspirationSpent: 0, inspirationCarried: 0, inspirationBonus: 0, institute: base.institute,
        web: newWeb(nursery), turn: null, items: [], snapshots: [], history: [], peakNodes: base.peakNodes, caseRecalled: false,
        cradle: coreIds.map(coreId => ({ coreId, status: 'submerged', usedAnchors: [] })),
        research: researchFor(profile), review: null, lastDecay: null, ending: null,
    };
}
export function startNewRun(nursery) {
    const profile = newProfile();
    return { version: 3, run: newRun(1, profile, [], nursery), profile };
}
export function restoreGame(json) {
    return parseGame(json) ?? startNewRun();
}
export function startNextRun(state, coreIds, nursery) {
    if (!state.run.ending || !Array.isArray(coreIds) || coreIds.length > 3 || new Set(coreIds).size !== coreIds.length ||
        coreIds.some(id => !state.profile.cabinet.some(core => core.id === id)))
        return state;
    return { ...state, run: newRun(state.run.runIndex + 1, state.profile, coreIds, nursery) };
}
function updateRun(state, patch) {
    return { ...state, run: { ...state.run, ...patch } };
}
function withWeb(state, web) {
    if (web === state.run.web)
        return state;
    const { vitals } = state.run;
    const ids = liveStars(web).map(node => node.id);
    const basePress = basePressure(ids, vitals.pressCap);
    return updateRun(state, {
        web, vitals: { ...vitals, basePress, press: Math.max(basePress, vitals.press) },
        peakNodes: Math.max(state.run.peakNodes, ids.length),
    });
}
function changeVitals(state, delta, carrying = state.run.turn?.outing?.mode === 'carry') {
    const { run } = state;
    const vitals = applyVitalDelta(run.vitals, delta);
    let next = updateRun(state, { vitals });
    if (vitals.hyd === 0 && run.vitals.hyd > 0) {
        next = recordResearch(next, 'dried_out');
        if (run.cycle < 7) {
            const satellites = Object.fromEntries(Object.values(run.web.satellites).map(sat => [sat.id,
                sat.status === 'attached' && sat.attachment.kind === 'star' ? { ...sat, status: 'lost', shield: 0 } : sat]));
            next = withWeb(next, lightSeed({ ...next.run.web, satellites }, 'thirst', run.slice, placeOf(run.turn?.target)));
        }
    }
    const pressure = pressBand(vitals);
    if (carrying && (pressure === 'strained' || pressure === 'overload'))
        next = recordResearch(next, 'outing_strain');
    if (run.cycle < 7 && !run.vitals.overloadTriggered && vitals.overloadTriggered) {
        next = withWeb(next, lightSeed(next.run.web, 'sting', run.slice, placeOf(run.turn?.target)));
    }
    return next;
}
export function chooseAction(state) {
    return state.run.phase === 'brief' ? updateRun(state, { phase: 'choose' }) : state;
}
export function selectAir(state, air) {
    const { run } = state;
    if (!actionPhase(run.phase) || !Object.hasOwn(AIR, air) || air === run.air)
        return state;
    return updateRun(state, { air, inspiration: Math.max(0, inspirationSupply({ ...run, air }) - run.inspirationSpent) });
}
export function commitAction(state, action) {
    const { run } = state;
    if (!action || actionProblem(run, action))
        return state;
    const target = action.kind === 'room' ? action.room : 'outing';
    const turn = {
        target, script: null, beat: 0, choice: null, before: { hyd: run.vitals.hyd, press: run.vitals.press },
        ...(action.kind === 'room' && action.itemId ? { itemId: action.itemId } : {}),
        ...(action.kind === 'outing' ? { outing: { dest: action.dest, mode: action.mode } } : {}),
    };
    return changeVitals(updateRun(state, { phase: 'prelude', turn }), entryDelta(run, action));
}
export function reserveBud(state, id) {
    const { run } = state;
    const bud = run.web.buds.find(entry => entry.id === id && entry.status === 'pending');
    if (!actionPhase(run.phase) || run.cycle >= 7 || !bud || findConcept(run.web, bud.concept.name)?.alive === false)
        return state;
    return updateRun(state, {
        phase: 'prelude', web: { ...run.web, buds: run.web.buds.map(entry => entry === bud ? { ...entry, status: 'reserved' } : entry) },
        turn: { target: 'bud_insight', special: { kind: 'bud', budId: id }, script: null, beat: 0, choice: null,
            before: { hyd: run.vitals.hyd, press: run.vitals.press } },
    });
}
export function reserveReunion(state, id) {
    const { run } = state;
    if (!actionPhase(run.phase) || run.cycle < 4 || run.cycle >= 7 ||
        !run.cradle.some(slot => slot.coreId === id && slot.status === 'ready_to_awaken'))
        return state;
    const core = state.profile.cabinet.find(entry => entry.id === id);
    if (!core || findConcept(run.web, core.name)?.alive === false)
        return state;
    return updateRun(state, {
        phase: 'prelude', turn: { target: 'core_reunion', special: { kind: 'reunion', coreId: id },
            script: null, beat: 0, choice: null, before: { hyd: run.vitals.hyd, press: run.vitals.press } },
    });
}
export function playScene(state) {
    const { run } = state;
    if (run.phase !== 'prelude' || !run.turn)
        return state;
    const script = prepareScene(state);
    return script ? updateRun(state, { phase: 'theatre', turn: { ...run.turn, script } }) : state;
}
export function setBeat(state, beat) {
    const { phase, turn } = state.run;
    if (phase !== 'theatre' || !turn?.script || !Number.isInteger(beat) || beat < 0 || beat === turn.beat)
        return state;
    const choice = turn.choice === null ? undefined : turn.script.beats[2]?.choices?.[turn.choice];
    if (choice ? beat >= turn.script.beats.length + choice.then.length + turn.script.close.length : beat > 2)
        return state;
    return updateRun(state, { turn: { ...turn, beat } });
}
export function applyChoice(state, index) {
    const { run } = state;
    const turn = run.turn;
    const choice = turn?.script?.beats[2]?.choices?.[index];
    if (run.phase !== 'theatre' || !turn || turn.choice !== null || !choice || !Number.isInteger(index))
        return state;
    const resonance = prepareResonance(state, choice);
    const press = resonance && (choice.press ?? 0) > 0 ? (choice.press ?? 0) / 2 : choice.press;
    const next = changeVitals(state, { hyd: choice.hyd, press });
    return updateRun(next, { turn: { ...turn, choice: index, beat: 3, ...(resonance ? { resonance } : {}) } });
}
function selectedPlace(run) {
    const special = run.turn?.special;
    if (special?.kind === 'bud')
        return run.web.buds.find(entry => entry.id === special.budId)?.place ?? 'pool';
    return placeOf(run.turn?.target ?? run.history.at(-1)?.room);
}
export function settleSlice(state, growth) {
    const { run } = state;
    const turn = run.turn;
    if (run.phase !== 'theatre' || !turn?.script || turn.choice === null)
        return state;
    const choice = turn.script.beats[2]?.choices?.[turn.choice];
    if (!choice)
        return state;
    const place = selectedPlace(run);
    const oldIds = new Set(liveStars(run.web).map(node => node.id));
    const anchors = [...branchAnchors(run, choice).keys()];
    const changes = [];
    const quota = { added: 0, promoted: false };
    let next = changeVitals(state, climateDelta(run, turn.target));
    let web = next.run.web;
    function seed(hostId, nodeId) {
        if (quota.added >= 2)
            return;
        const added = seedCompanion(web, hostId, nodeId);
        if (added !== web) {
            quota.added++;
            web = added;
        }
    }
    function ordinary(hostId, name, source = 'event') {
        if (quota.added >= 2 || !liveStar(web, hostId))
            return;
        const added = addSatellite(web, hostId, { name, points: eventPoints(web, hostId) }, source);
        if (added !== web) {
            quota.added++;
            web = added;
        }
    }
    if (run.cycle < 7 && turn.resonance && liveStar(web, turn.resonance.nodeId)) {
        const { nodeId } = turn.resonance;
        web = reinforce(web, nodeId, 2);
        ordinary(nodeId, web.nodes[nodeId].name + '的旧梦', 'old_dream');
        changes.push('既视感');
    }
    for (const effect of choice.effects) {
        if (effect.kind === 'lookback' && run.slice === 42) {
            next = updateRun(next, { caseRecalled: true });
            changes.push('最后一次提箱');
        }
        if (effect.kind === 'report' && turn.script.id === 'institute-' + effect.year &&
            next.run.institute.reports[effect.year] === null) {
            const { institute } = next.run;
            const reported = effect.decision === 'report';
            next = changeVitals(updateRun(withWeb(next, web), {
                institute: { ...institute, reports: { ...institute.reports, [effect.year]: effect.decision },
                    supportLevel: institute.supportLevel + Number(reported), scrutiny: institute.scrutiny + Number(reported) },
            }), { press: reported ? 12 : -8 });
            web = next.run.web;
            if (!reported && run.cycle < 7)
                ordinary('name', '只告诉你的');
            changes.push(reported ? '如实上报' : '隐瞒智慧');
        }
        if (run.cycle >= 7)
            continue;
        if (effect.kind === 'light')
            web = liveStar(web, effect.nodeId) && turn.resonance?.nodeId !== effect.nodeId
                ? reinforce(web, effect.nodeId) : lightSeed(web, effect.nodeId, run.slice, place);
        if (effect.kind === 'seed')
            seed(effect.hostId, effect.nodeId);
        if (effect.kind === 'ambient')
            ordinary(effect.hostId, effect.zh);
        if (effect.kind === 'promote' && !quota.promoted) {
            const grown = promoteCatalyst(state, web, effect.nodeId, effect.hostId, place);
            if (grown !== web) {
                web = grown;
                quota.promoted = true;
            }
        }
    }
    const item = turn.script.outingItem;
    if (turn.outing && item) {
        next = updateRun(next, { items: [...next.run.items, item] });
        if (run.cycle < 7) {
            web = lightSeed(web, turn.outing.mode === 'solo' ? 'pulse' : DISTANT_WORD[turn.outing.dest], run.slice, place);
            if (turn.outing.mode === 'solo')
                ordinary('pulse', '等门外的脚步');
            const catalyst = itemSeed(structuredClone(item));
            if (catalyst)
                seed(catalyst.hostId, catalyst.nodeId);
        }
        changes.push('带回 · ' + item.name);
    }
    const special = turn.special;
    if (run.cycle < 7) {
        if (special?.kind === 'bud') {
            web = crystallizeBud(withWeb(next, web), special.budId);
            changes.push('顿悟');
        }
        const ctx = !special && !turn.script.id.startsWith('institute-') ? contextForGrowth(withWeb(next, web)) : null;
        if (ctx) {
            const proposals = (growth ?? localGrowth(ctx)).filter(proposal => proposal?.kind !== 'reinforce' || proposal.nodeId !== turn.resonance?.nodeId);
            web = applyGrowth(state, web, place, proposals, quota);
        }
        const cradle = settleCradle(state, web, choice, place);
        next = updateRun(next, { cradle: cradle.cradle });
        web = matureFruits(withWeb(next, cradle.web), place);
    }
    else if (run.lastDecay?.slice !== run.slice) {
        const result = simulateDecay(web, run.slice, run.review);
        web = result.web;
        next = updateRun(next, { lastDecay: result.report });
        if (run.cycle === 7)
            next = recordResearch(next, 'cycle_7_decay');
    }
    const gained = liveStars(web).map(node => node.id).filter(id => !oldIds.has(id));
    const lost = next.run.lastDecay?.slice === run.slice ? next.run.lastDecay.extinguishedNodeIds : [];
    const newBud = special?.kind === 'bud' ? run.web.buds.find(bud => bud.id === special.budId) : undefined;
    const nodeId = newBud ? findConcept(web, newBud.concept.name)?.id ?? choice.nodeId
        : special?.kind === 'reunion' ? next.run.cradle.find(slot => slot.coreId === special.coreId)?.awakenedNodeId ?? choice.nodeId
            : choice.nodeId;
    const memory = { id: 'memory-' + run.runIndex + '-' + run.slice, slice: run.slice, room: turn.target,
        nodeId, quote: choice.snapshotQuote, anchorKeys: anchors, ...(turn.outing ? { outing: turn.outing } : {}) };
    const replay = structuredClone({
        sceneId: turn.script.id, where: turn.script.where,
        choice: { index: turn.choice, label: choice.label },
        beats: sceneBeats(turn.script, choice),
    });
    const firstInsight = !run.web.completedLoops.length && web.completedLoops.length > 0;
    const promoted = quota.promoted && Object.values(web.satellites).some(sat => sat.status === 'promoted' && run.web.satellites[sat.id]?.status !== 'promoted');
    const milestone = firstInsight || promoted || next.run.institute.supportLevel > run.institute.supportLevel;
    const bonus = run.cycle < 7 && milestone ? 1 : run.inspirationBonus;
    return updateRun(withWeb(next, web), {
        inspirationBonus: bonus, inspiration: Math.max(0, inspirationSupply({ ...run, inspirationBonus: bonus }) - run.inspirationSpent),
        phase: 'settle', snapshots: [...run.snapshots, { ...memory, location: sceneLocation(turn), replay }],
        history: [...run.history, { ...memory, choice: choice.label, gained, lost, changes,
                ...(item ? { itemId: item.id } : {}) }],
    });
}
export function enterWebStep(state) {
    return state.run.phase === 'settle' ? updateRun(state, { phase: 'web_step' }) : state;
}
export function addLink(state, from, to, bridge) {
    const { run } = state;
    if (run.cycle >= 7 || run.inspiration <= 0 || (!actionPhase(run.phase) && run.phase !== 'web_step'))
        return state;
    const web = playerLink(run.web, from, to, bridge);
    if (web === run.web)
        return state;
    return updateRun(withWeb(state, web), { inspiration: run.inspiration - 1, inspirationSpent: run.inspirationSpent + 1 });
}
export function revealWeb(state) {
    if (!state.run.web.pendingReveal.length || state.run.phase === 'summary')
        return state;
    return withWeb(state, { ...state.run.web, pendingReveal: [] });
}
export function collectEligibleLoops(state) {
    const { run } = state;
    if (run.phase !== 'web_step' || run.cycle >= 7 || run.lastLoopReviewSlice === run.slice)
        return null;
    const candidates = eligibleLoops(run.web, isEmergenceCatalyzed(run));
    if (!candidates.length)
        return null;
    const ids = [...new Set(candidates.flatMap(loop => loop.nodeIds))];
    return { place: selectedPlace(run), candidates, nodes: ids.map(id => readStar(run.web, run.web.nodes[id])) };
}
export function advanceSlice(state, verdicts) {
    const { run } = state;
    if (run.phase !== 'web_step')
        return state;
    if (run.slice === 42)
        return updateRun(state, { phase: 'summary', turn: null });
    const loopContext = collectEligibleLoops(state);
    const next = loopContext ? reviewLoops(state, loopContext.place, loopContext.candidates, verdicts ?? localLoopVerdicts(loopContext)) : state;
    const slice = run.slice + 1;
    const cap = capOf(slice);
    const basePress = basePressure(liveStars(next.run.web).map(node => node.id), cap);
    const vitals = applyVitalDelta({ ...next.run.vitals, basePress, hydCap: cap, pressCap: cap }, {});
    const supply = { cycle: cycleOfV3(slice), air: run.air, inspirationCarried: carryForward(run), inspirationBonus: 0 };
    return updateRun(next, { slice, ...supply, phase: 'brief', turn: null, review: null, vitals,
        seasonBrief: briefOf(slice), inspiration: inspirationSupply(supply), inspirationSpent: 0 });
}
