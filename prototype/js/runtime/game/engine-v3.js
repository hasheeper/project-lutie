import { actionPhase, actionProblem, applyVitalDelta, climateDelta, entryDelta } from "./action-cost.js";
import { addSatellite, findConcept, lightSeed, liveStar, liveStars, newWeb, playerLink, semanticKey, validName, reinforce } from "./concept-graph.js";
import { simulateDecay } from "./decay-v3.js";
import { applyGrowth, eventPoints, localGrowth, placeOf, promoteCatalyst, resolveLive, seedCompanion } from "./growth.js";
import { addBud, crystallizeBud, eligibleLoops, isEmergenceCatalyzed, localLoopVerdicts, matureFruits, reviewLoops } from "./loops.js";
import { DISTANT_WORD, itemSeed } from "./outings.js";
import { branchAnchors, newProfile, prepareResonance, recordResearch, researchFor, settleCradle } from "./profile-v3.js";
import { pressBand } from "./readings.js";
import { parseGame, validBeat, validJournal, validPool, validScript } from "./save-v3.js";
import { prepareScene, sceneBeats, sceneLocation } from "./scenes-v3.js";
import { AIR, ROOMS, basePressure, briefOf, capOf, startNewRun as initialV2 } from "./state.js";
import { contextForGrowth, readStar } from "./view-v3.js";
import { carryForward, cycleOfV3, DEMO_START_SLICE, inspirationSupply } from "./season-v3.js";
export { carryForward, carryLimit, cycleOfV3, DEMO_START_SLICE, inspirationSupply } from "./season-v3.js";
export { addBud } from "./loops.js";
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
export function playScene(state, customScript) {
    const { run } = state;
    if (run.phase !== 'prelude' || !run.turn)
        return state;
    if (customScript && (!validScript(customScript) || customScript.beats[2].choices.length > 3))
        return state;
    const script = customScript ? structuredClone(customScript) : prepareScene(state);
    return script ? updateRun(state, { phase: 'theatre', turn: { ...run.turn, script, ...(customScript ? { externalScript: true } : {}) } }) : state;
}
export function setBeat(state, beat) {
    const { phase, turn } = state.run;
    if (phase !== 'theatre' || !turn?.script || !Number.isInteger(beat) || beat < 0 || beat === turn.beat)
        return state;
    const choice = turn.choice === null ? undefined : turn.script.beats[2]?.choices?.[turn.choice];
    if (choice ? beat >= turn.script.beats.length + (choice.then?.length ?? 0) + (turn.script.close?.length ?? 0) : beat > 2)
        return state;
    return updateRun(state, { turn: { ...turn, beat } });
}
function resolvedItem(base, item) {
    if (!item || !validName(item.name) || !['touch', 'light', 'taste', 'sound', 'ether'].includes(item.kind) ||
        !Object.hasOwn(ROOMS, item.room) || !Array.isArray(item.tags) || !item.tags.every(validName))
        return base;
    // Keep the local ID, origin, coordinates and catalyst template.
    return { ...base, name: item.name.trim(), kind: item.kind, room: item.room, tags: [...item.tags] };
}
export function applyChoice(state, pick, resolution) {
    const { run } = state;
    const turn = run.turn;
    if (run.phase !== 'theatre' || !turn?.script || turn.choice !== null)
        return state;
    let script = turn.script;
    const options = script.beats[2]?.choices ?? [];
    const custom = typeof pick !== 'number';
    const index = custom ? options.length : pick;
    if (custom ? !pick || pick.kind !== 'custom' || typeof pick.text !== 'string' || !pick.text.trim() || pick.text.length > 240 || !resolution : !Number.isInteger(index) || !options[index])
        return state;
    let choice = custom ? { label: pick.text.trim(), nodeId: 'water', hint: '' } : options[index];
    if (turn.externalScript && !resolution && choice.then && choice.snapshotQuote && script.close && script.journal) {
        resolution = { then: choice.then, close: script.close, snapshotQuote: choice.snapshotQuote, journal: script.journal };
    }
    const quota = { added: run.review?.added ?? 0, promoted: false };
    let next = state, extra = 0;
    if (resolution) {
        if (!Array.isArray(resolution.then) || !resolution.then.every(b => validBeat(b) && b.choices === undefined) ||
            !Array.isArray(resolution.close) || !resolution.close.every(b => validBeat(b) && b.choices === undefined) ||
            !(resolution.then.length + resolution.close.length) || typeof resolution.snapshotQuote !== 'string' ||
            !resolution.snapshotQuote.trim() || !validJournal(resolution.journal))
            return state;
        resolution = structuredClone(resolution);
        const local = turn.externalScript ? prepareScene(state) : script;
        const localOptions = local?.beats[2]?.choices;
        // A free-form answer in an institute scene needs an explicit report decision.
        if (custom && local?.id.startsWith('institute-') && resolution.fixedChoice === undefined)
            return state;
        const fixedIndex = custom ? resolution.fixedChoice ?? 0 : index;
        if (!local || !localOptions?.length || !Number.isInteger(fixedIndex) || fixedIndex < 0)
            return state;
        const fixed = localOptions[Math.min(fixedIndex, localOptions.length - 1)];
        choice = { ...choice, nodeId: resolveLive(run.web, choice.nodeId) ?? fixed.nodeId, hyd: fixed.hyd,
            press: fixed.press, effects: fixed.effects ?? [], then: resolution.then, snapshotQuote: resolution.snapshotQuote };
        const choices = [...options];
        choices[index] = choice;
        const beats = script.beats.map((beat, i) => i === 2 ? { ...beat, choices } : beat);
        script = { ...script, id: local.id.startsWith('institute-') || local.id.startsWith('wane-') ? local.id : script.id,
            beats, close: resolution.close, journal: resolution.journal,
            outingItem: turn.outing && local.outingItem ? resolvedItem(local.outingItem, resolution.outingItem) : undefined };
        extra = Number.isFinite(resolution.pressureDelta) ? Math.max(-5, Math.min(5, resolution.pressureDelta)) : 0;
        if (resolution.satellite) {
            next = withWeb(next, applyGrowth(state, run.web, selectedPlace(run), [{ ...resolution.satellite, kind: 'add_satellite' }], quota));
        }
    }
    else if (turn.externalScript || !choice.then || !choice.effects || !choice.snapshotQuote || !script.close || !script.journal)
        return state;
    const resonance = prepareResonance(state, choice);
    const press = resonance && (choice.press ?? 0) > 0 ? (choice.press ?? 0) / 2 : choice.press;
    next = changeVitals(next, { hyd: choice.hyd, press });
    if (extra)
        next = changeVitals(next, { press: extra });
    return updateRun(next, { turn: { ...turn, script, choice: index, beat: 3,
            ...(resolution ? { growthQuota: quota } : {}), ...(resonance ? { resonance } : {}) } });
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
    if (!choice?.effects || !choice.snapshotQuote)
        return state;
    const place = selectedPlace(run);
    const oldIds = new Set(liveStars(run.web).map(node => node.id));
    const anchors = [...branchAnchors(run, choice).keys()];
    const changes = [];
    const quota = { ...(turn.growthQuota ?? { added: run.review?.added ?? 0, promoted: false }) };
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
            const proposals = (growth ?? (turn.externalScript || turn.growthQuota ? [] : localGrowth(ctx))).filter(proposal => proposal?.kind !== 'reinforce' || proposal.nodeId !== turn.resonance?.nodeId);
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
        phase: 'settle', turn: { ...turn, growthQuota: quota }, snapshots: [...run.snapshots, { ...memory, location: sceneLocation(turn), replay }],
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
export function recordWhisper(state, input, reply) {
    if (!['brief', 'choose', 'web_step'].includes(state.run.phase) || typeof input !== 'string' ||
        !input.trim() || input.length > 112 || typeof reply !== 'string' || !reply.trim() || reply.length > 1000)
        return state;
    return updateRun(state, { whispersThisSlice: [...(state.run.whispersThisSlice ?? []), { input, reply }] });
}
export function updateEdgeBridge(state, edgeId, bridge) {
    const { web } = state.run, edge = web.edges[edgeId];
    const zh = typeof bridge === 'string' ? bridge : bridge?.zh;
    if (edge?.status !== 'live' || !validName(zh) || !edge.ends.every(id => liveStar(web, id)))
        return state;
    const en = typeof bridge === 'string' ? undefined : bridge.en;
    const satellite = edge.satelliteId ? web.satellites[edge.satelliteId] : undefined;
    const satellites = satellite?.status === 'attached'
        ? { ...web.satellites, [satellite.id]: { ...satellite, name: zh.trim(), semanticKey: semanticKey(zh) } } : web.satellites;
    return updateRun(state, { web: { ...web, satellites, edges: { ...web.edges, [edgeId]: { ...edge, bridgeZh: zh.trim(), bridgeEn: validName(en) ? en.trim() : undefined } } } });
}
function seasonSettlement(state, settlement) {
    const { run } = state;
    // Old web-step saves predate the quota ledger. Their already-settled scene may have spent the entire quota.
    const quota = { ...(run.turn?.growthQuota ?? { added: 2, promoted: true }) };
    let web = applyGrowth(state, run.web, selectedPlace(run), Array.isArray(settlement.growth) ? settlement.growth : [], quota);
    for (const rename of Array.isArray(settlement.rename) ? settlement.rename : []) {
        const sat = web.satellites[rename?.satelliteId];
        if (sat?.status !== 'attached' || sat.attachment.kind !== 'star' || !liveStar(web, sat.attachment.starId) ||
            (run.cycle >= 7 && (sat.source !== 'review' || sat.attachment.starId !== run.review?.nodeId)) ||
            sat.catalyst || !['review', 'old_dream', 'event'].includes(sat.source) || !validName(rename.name))
            continue;
        web = { ...web, satellites: { ...web.satellites, [sat.id]: { ...sat, name: rename.name.trim(), semanticKey: semanticKey(rename.name) } } };
    }
    for (const note of Array.isArray(settlement.notes) ? settlement.notes : []) {
        const id = resolveLive(web, note?.nodeId);
        if (!id || typeof note.text !== 'string' || !note.text.trim())
            continue;
        web = { ...web, nodes: { ...web.nodes, [id]: { ...web.nodes[id], yumaNote: note.text.trim().slice(0, 240) } } };
    }
    const next = withWeb(state, web);
    const reunion = settlement.reunion;
    const cradle = reunion && typeof reunion.ready === 'boolean' && run.cycle >= 4 && run.cycle < 7
        ? run.cradle.map(slot => slot.coreId === reunion.coreId && slot.status !== 'awakened' &&
            state.profile.cabinet.some(c => c.id === slot.coreId && c.isMind) ?
            { ...slot, status: reunion.ready ? 'ready_to_awaken' : 'submerged' } : slot) : run.cradle;
    const result = updateRun(next, { cradle,
        ...(validPool(settlement.brewingPool, id => !!liveStar(web, id)) ? { brewingPool: structuredClone(settlement.brewingPool) } : {}),
        ...(typeof settlement.nextSeasonMemo === 'string' ? { nextSeasonMemo: settlement.nextSeasonMemo.trim().slice(0, 100) } : {}) });
    return settlement.bud ? addBud(result, settlement.bud) : result;
}
export function advanceSlice(state, input) {
    const { run } = state;
    if (run.phase !== 'web_step')
        return state;
    let next = state;
    if (input && !Array.isArray(input))
        next = seasonSettlement(state, input);
    else if (run.slice < 42) {
        const ctx = collectEligibleLoops(state);
        if (ctx)
            next = reviewLoops(state, ctx.place, ctx.candidates, input ?? localLoopVerdicts(ctx));
    }
    if (run.slice === 42)
        return updateRun(next, { phase: 'summary', turn: null, whispersThisSlice: undefined });
    const slice = run.slice + 1;
    const cap = capOf(slice);
    const basePress = basePressure(liveStars(next.run.web).map(node => node.id), cap);
    const vitals = applyVitalDelta({ ...next.run.vitals, basePress, hydCap: cap, pressCap: cap }, {});
    const supply = { cycle: cycleOfV3(slice), air: run.air, inspirationCarried: carryForward(run), inspirationBonus: 0 };
    return updateRun(next, { slice, ...supply, phase: 'brief', turn: null, review: null, vitals, ...(run.whispersThisSlice ? { whispersThisSlice: [] } : {}),
        seasonBrief: briefOf(slice), inspiration: inspirationSupply(supply), inspirationSpent: 0 });
}
