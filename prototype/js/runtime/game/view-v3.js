import { remainingFloating } from "./cognitive-load.js";
import { applyVitalDelta, legacyClimateDelta, readImpact } from "./action-cost.js";
import { findConcept, liveStars, starMetrics } from "./concept-graph.js";
import { previewNextDecay, reviewAvailable } from "./decay-v3.js";
import { finaleOptions } from "./endings.js";
import { placeOf } from "./growth.js";
import { canListen, isEmergenceCatalyzed, loopSleeping, scanLoops } from "./loops.js";
import { canClaimInstrument, instrumentNames, prepareResonance } from "./profile-v3.js";
import { hydBand, hydLabels, pressBand, pressLabels, readFullness, readMembrane, readStability, readTexture, readSeasonNote } from "./readings.js";
import { sceneBeats, sceneContext, sceneLocation, sceneSelection } from "./scenes-v3.js";
import { cycleOfV3 } from "./season-v3.js";
export function readStar(web, node) {
    const { id, name, role, alive, isInstinctBase, parentIds } = node;
    const { spectrum, reinforcement, isMind, satellites } = starMetrics(web, id);
    const stability = readStability(reinforcement);
    return {
        id, name: id === 'identity' && role === 'fruit' ? '我是谁' : name,
        role, alive, isInstinctBase, ...(node.yumaNote ? { yumaNote: node.yumaNote } : {}), parentIds: [...parentIds], isMind, spectrum,
        halo: stability.kind === 'rooted' ? 3 : stability.kind === 'steady' ? 2 : 1,
        satelliteIds: satellites.map(sat => sat.id), fullness: readFullness(spectrum),
        texture: readTexture(spectrum), stability,
    };
}
export function contextForGrowth(state, seasonFallback = false) {
    const { run } = state;
    const turn = run.turn;
    if ((run.phase !== 'theatre' && !(seasonFallback && run.phase === 'web_step')) || !turn?.script || turn.choice === null || turn.special)
        return null;
    const ctx = sceneContext(run);
    const branchFocus = sceneSelection(turn.script, turn.choice)?.nodeId;
    const selected = seasonFallback ? run.snapshots.at(-1)?.nodeId ?? branchFocus : branchFocus;
    const ids = [...new Set([selected, ...ctx.focus1HopSubgraph.nodes])].filter(id => id && run.web.nodes[id]?.alive).slice(0, 6);
    const focus = ids.map(id => readStar(run.web, run.web.nodes[id]));
    const satelliteIds = new Set(focus.flatMap(node => node.satelliteIds));
    const satellites = Object.values(run.web.satellites).filter(sat => satelliteIds.has(sat.id));
    return { slice: run.slice, cycle: run.cycle, place: placeOf(turn.target), branch: turn.choice,
        script: structuredClone(turn.script), focus, satellites: structuredClone(satellites) };
}
function readScene(state) {
    const { run } = state;
    const turn = run.turn;
    if (!turn?.script)
        return null;
    const options = turn.script.beats.at(-1)?.choices ?? [];
    const selected = sceneSelection(turn.script, turn.choice);
    return {
        id: turn.script.id, where: turn.script.where, beat: turn.beat, choice: turn.choice,
        decisions: turn.decisions ?? (selected && turn.choice !== null
            ? [{ afterBeat: turn.script.beats.length - 1, index: turn.choice, label: selected.label }] : []),
        beats: sceneBeats(turn.script, selected),
        target: turn.target, location: sceneLocation(turn, run.cycle), outing: turn.outing ?? null,
        choices: selected ? [] : options.map((choice, index) => {
            const hasResonance = prepareResonance(state, choice);
            const press = hasResonance && (choice.press ?? 0) > 0 ? (choice.press ?? 0) / 2 : choice.press;
            const chosen = applyVitalDelta(run.vitals, { hyd: choice.hyd, press: turn.loadPlan ? 0 : press });
            const settled = turn.loadPlan
                ? applyVitalDelta({ ...chosen, press: chosen.basePress }, { press: remainingFloating(turn.loadPlan, press) })
                : applyVitalDelta(chosen, legacyClimateDelta(run, turn.target));
            return {
                index, label: choice.label, ...(choice.tendency ? { tendency: choice.tendency } : {}), ...(choice.think ? { think: choice.think } : {}), hint: choice.hint.split('·').map(part => part.trim())
                    .filter(part => !/(凝润|压力|灵感)\s*[+−-]?\d/u.test(part)).join(' · '),
                impact: readImpact(run.vitals, chosen, settled),
            };
        }),
    };
}
function forecastFields({ slice: _slice, ...forecast }) {
    return forecast;
}
export function readGame(state, summarizeMemories = false) {
    const { run, profile } = state;
    const { web, vitals } = run;
    const hyd = hydBand(vitals), press = pressBand(vitals);
    const decay = previewNextDecay(state);
    const actionOpen = run.phase === 'brief' || run.phase === 'choose';
    const catalyzed = isEmergenceCatalyzed(run);
    const nodes = Object.values(web.nodes).map(node => readStar(web, node));
    return structuredClone({
        runIndex: run.runIndex, cycle: run.cycle, phase: run.phase, air: run.air, inspiration: run.inspiration,
        brief: { title: run.seasonBrief.title, note: readSeasonNote(run.seasonBrief.id, run.seasonBrief.summary) },
        vitals: { hydration: { kind: hyd, label: hydLabels[hyd] }, pressure: { kind: press, label: pressLabels[press] },
            hydrationFill: vitals.hyd / vitals.hydCap, pressureFill: vitals.press / vitals.pressCap },
        scene: readScene(state), nodes, unresolvedLoads: run.unresolvedLoads,
        satellites: Object.values(web.satellites).map(({ id, name, status, source, attachment, promotedTo }) => ({ id, name, status, source, attachment, ...(promotedTo ? { promotedTo } : {}) })),
        edges: Object.values(web.edges),
        ...(run.brewingPool ? { brewingPool: run.brewingPool } : {}),
        loops: scanLoops(web).map(loop => ({ key: loop.key, nodeIds: loop.nodeIds, membrane: readMembrane(loop, catalyzed),
            sleeping: loopSleeping(web, loop, catalyzed), budId: web.buds.find(bud => bud.loopKey === loop.key)?.id })),
        buds: web.buds.map(bud => ({
            id: bud.id, parentIds: bud.parentIds, status: bud.status, title: bud.concept.name,
            ...(bud.fruitId && { fruitId: bud.fruitId }),
            available: canListen(run, bud),
        })),
        decay: decay && forecastFields(decay),
        lastDecay: run.lastDecay, reviewAvailable: reviewAvailable(state),
        memories: run.snapshots.map(({ id, slice, nodeId, room, quote, location, outing, replay }) => ({
            id, slice, cycle: cycleOfV3(slice), nodeId, room, quote, location: location ?? null, outing: outing ?? null,
            replay: summarizeMemories ? null : replay ?? null,
            ...(summarizeMemories && replay?.beats.length && { replaySummary: {
                    where: replay.where, sceneId: replay.sceneId, label: replay.choice.label,
                } }),
        })),
        snapshotCount: run.snapshots.length, items: run.items,
        metaUnlocked: run.runIndex > 1 || !!run.ending || profile.cabinet.length > 0 ||
            profile.wildArchive.length > 0 || Object.values(profile.canonArchive).some(records => records.length > 0),
        cabinet: profile.cabinet.map(({ id, name, runIndex, isMind, isWild, parentAnchors, spectrum, snapshot }) => ({ id, name, runIndex, isMind, isWild, parentAnchors, spectrum, snapshot })),
        cradle: run.cradle.map(({ coreId, status, awakenedNodeId, usedAnchors }) => {
            const core = profile.cabinet.find(entry => entry.id === coreId);
            return {
                coreId, status, awakenedNodeId, name: core?.name ?? '', usedAnchorCount: usedAnchors.length,
                litAnchorNodeIds: liveStars(web).filter(node => core?.parentAnchors.includes(node.semanticKey)).map(node => node.id),
                reunionAvailable: actionOpen && run.cycle >= 4 && status === 'ready_to_awaken' &&
                    findConcept(web, core?.name ?? '')?.alive !== false,
            };
        }),
        canonArchive: profile.canonArchive, wildArchive: profile.wildArchive,
        instruments: run.research.eligible.map(id => ({
            id, name: instrumentNames[id], canClaim: canClaimInstrument(run, id), claimed: run.research.claimed.includes(id),
        })),
        finale: run.phase === 'summary' ? finaleOptions(state) : null,
    });
}
export function diffAnimations(previous, next) {
    if (previous === next || previous.run.runIndex !== next.run.runIndex)
        return [];
    return changes(previous.run, next.run);
}
function animationState(view) {
    const byId = (items) => Object.fromEntries(items.map(item => [item.id, item]));
    return {
        web: { nodes: byId(view.nodes), satellites: byId(view.satellites), edges: byId(view.edges), buds: view.buds },
        cradle: view.cradle, lastDecay: view.lastDecay, ending: view.finale?.ending ?? null,
    };
}
export function diffViewAnimations(previous, next) {
    if (previous === next || previous.runIndex !== next.runIndex)
        return [];
    return changes(animationState(previous), animationState(next));
}
function changes(before, after) {
    const events = [];
    const a = before.web;
    const b = after.web;
    const decay = after.lastDecay && after.lastDecay.slice !== before.lastDecay?.slice ? after.lastDecay : null;
    if (a !== b) {
        const bornNodeIds = Object.values(b.nodes).filter(node => node.alive && !Object.hasOwn(a.nodes, node.id)).map(node => node.id);
        const bornSatelliteIds = Object.values(b.satellites).filter(sat => sat.status === 'attached' && !Object.hasOwn(a.satellites, sat.id)).map(sat => sat.id);
        const lostSatelliteIds = Object.values(b.satellites).filter(sat => sat.status === 'lost' && a.satellites[sat.id]?.status === 'attached' &&
            !decay?.extinguishedSatelliteIds.includes(sat.id)).map(sat => sat.id);
        const addedEdgeIds = Object.values(b.edges).filter(edge => edge.status === 'live' && a.edges[edge.id]?.status !== 'live').map(edge => edge.id);
        const removedEdgeIds = Object.values(a.edges).filter(edge => edge.status === 'live' && b.edges[edge.id]?.status !== 'live' &&
            !decay?.brokenEdgeIds.includes(edge.id)).map(edge => edge.id);
        const promotions = Object.values(b.satellites).flatMap(sat => sat.promotedTo && a.satellites[sat.id]?.status === 'attached'
            ? [{ satelliteId: sat.id, nodeId: sat.promotedTo }] : []);
        if (bornNodeIds.length || bornSatelliteIds.length || lostSatelliteIds.length || addedEdgeIds.length || removedEdgeIds.length || promotions.length) {
            events.push({ type: 'graph_changed', bornNodeIds, bornSatelliteIds, lostSatelliteIds, addedEdgeIds, removedEdgeIds, promotions });
        }
        const ids = b.buds.filter(bud => bud.status === 'pending' && !a.buds.some(entry => entry.id === bud.id)).map(bud => bud.id);
        if (ids.length)
            events.push({ type: 'bud_ready', ids });
    }
    if (decay)
        events.push({ type: 'decay_applied', outcome: decay });
    const used = (slot) => 'usedAnchors' in slot ? slot.usedAnchors.length : slot.usedAnchorCount;
    for (const slot of after.cradle) {
        const old = before.cradle.find(entry => entry.coreId === slot.coreId);
        if (!old)
            continue;
        if (used(slot) > used(old))
            events.push({ type: 'core_resonance', coreId: slot.coreId, kind: 'deja_vu' });
        if (slot.status === 'awakened' && old.status !== 'awakened')
            events.push({ type: 'core_resonance', coreId: slot.coreId, kind: 'awakened' });
    }
    if (after.ending && !before.ending)
        events.push({ type: 'ending_ready', stageId: after.ending.stage.stageId });
    return structuredClone(events);
}
