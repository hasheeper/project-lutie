import { NODES } from "./catalog.js";
import { activeStar, liveStars, realCompanion, birthStar, compareId, connect, currentName, findConcept, liveEdges, liveStar, reinforce, semanticKey, starMetrics } from "./concept-graph.js";
export const instrumentNames = {
    soundproof_carrier: '隔音手提罐',
    local_mist_seat: '局部微雾座',
    ether_tuning_fork: '以太稳频音叉',
};
export const newProfile = () => ({
    cabinet: [], researchFacts: [], wildArchive: [],
    canonArchive: { STILL_WATER: [], LETTING_GO: [], PRIVATE_GARDEN: [], NORLENS: [], FOG_SEA: [], REVERSAL: [] },
});
export function researchFor(_profile) {
    return { eligible: [], claimed: [] };
}
export function recordResearch(state, fact) {
    if (state.profile.researchFacts.includes(fact))
        return state;
    return { ...state, profile: { ...state.profile, researchFacts: [...state.profile.researchFacts, fact] } };
}
export function claimInstrument(state, _id) {
    return state;
}
const entryFor = (id) => NODES.find(entry => entry.id === id);
export function currentCore(core) {
    const [a, b, c] = core.parentAnchors;
    const parentAnchors = c === undefined
        ? [currentName(a), currentName(b)] : [currentName(a), currentName(b), currentName(c)];
    return { ...core, name: currentName(core.name), parentAnchors };
}
export function liveAnchors(web, core) {
    const keys = new Set(core?.parentAnchors.map(currentName));
    return Object.values(web.nodes).filter(node => activeStar(node) && keys.has(currentName(node.semanticKey)));
}
export function branchAnchors(run, choice, after) {
    // A room fallback is enough to index a snapshot, but cannot on its own awaken a core.
    const focus = after && run.turn?.settlement ? run.turn.settlement.nodeId : choice.nodeId;
    const ids = focus ? [focus] : [];
    if (after) {
        for (const star of Object.values(after.nodes)) {
            if (star.repeatCount > (run.web.nodes[star.id]?.repeatCount ?? 0))
                ids.push(star.id);
        }
        for (const edge of liveEdges(after)) {
            if (run.web.edges[edge.id]?.status !== 'live')
                ids.push(...edge.ends);
        }
    }
    for (const effect of choice.effects ?? []) {
        if ('hostId' in effect)
            ids.push(effect.hostId);
        if ('nodeId' in effect)
            ids.push(effect.nodeId);
    }
    const anchors = new Map();
    for (const id of ids) {
        const node = liveStar(after ?? run.web, id);
        const entry = entryFor(id);
        if (node || (!after && entry))
            anchors.set(currentName(node?.semanticKey ?? semanticKey(entry.zh)), id);
    }
    return anchors;
}
function findAnchors(run, nodeId) {
    const node = run.web.nodes[nodeId];
    const related = liveEdges(run.web).filter(edge => edge.ends.includes(nodeId)).flatMap(edge => edge.ends);
    const keys = new Set();
    for (const id of [...node.parentIds, ...related.sort(compareId)]) {
        const key = run.web.nodes[id]?.semanticKey;
        if (key && key !== node.semanticKey)
            keys.add(key);
    }
    for (const memory of run.snapshots) {
        if (memory.nodeId !== nodeId)
            continue;
        for (const key of memory.anchorKeys)
            if (key !== node.semanticKey)
                keys.add(key);
    }
    if (keys.size < 2) {
        const past = Object.values(run.web.edges).filter(e => e.status === 'broken' && e.ends.includes(nodeId))
            .flatMap(e => e.ends).sort(compareId);
        for (const id of past) {
            const key = run.web.nodes[id]?.semanticKey;
            if (key && key !== node.semanticKey)
                keys.add(key);
            if (keys.size >= 2)
                break;
        }
    }
    return [...keys].slice(0, 3);
}
export function sealCandidates(run, at) {
    const stars = liveStars(run.web);
    const ordinary = stars.flatMap(n => {
        const core = buildCore(run, n.id, at);
        return core ? [{ id: n.id, core, echo: false }] : [];
    });
    if (ordinary.length || run.pendingEnding && run.pendingEnding.policyVersion !== 3)
        return ordinary;
    const bases = stars.filter(n => n.isInstinctBase);
    const used = new Set();
    return bases.sort((a, b) => compareId(a.id, b.id)).flatMap(n => {
        const { spectrum, satellites } = starMetrics(run.web, n.id);
        const score = (p) => p.p + p.k + p.m;
        const material = satellites.filter(s => realCompanion(run.web, s) && !bases.some(b => b.semanticKey === s.semanticKey))
            .sort((a, b) => score(b.contribution) - score(a.contribution) || (b.originSlice ?? 0) - (a.originSlice ?? 0) || compareId(a.id, b.id));
        const best = material.find(s => !used.has(s.semanticKey));
        if (best)
            used.add(best.semanticKey);
        const [a, b] = bases.filter(node => node !== n).map(node => node.semanticKey);
        if (!a || !b || (!material.length && n.repeatCount < 3))
            return [];
        const id = 'echo-' + n.id, name = best?.name ?? n.name + '的余韵';
        const memory = run.snapshots.find(m => m.slice === best?.originSlice) ?? [...run.snapshots].reverse().find(m => m.nodeId === n.id);
        const core = { id: 'core-' + run.runIndex + '-' + id, runIndex: run.runIndex, name, isWild: false, isMind: false,
            spectrum, soilGene: { ...n.soilGene }, parentAnchors: [a, b], createdAt: at,
            snapshot: memory ? { quote: memory.quote, memoryId: memory.id, ...(memory.location && { location: memory.location }) } : { quote: name } };
        return [{ id, core, echo: true }];
    });
}
export function buildCore(run, nodeId, createdAt) {
    const node = liveStar(run.web, nodeId);
    if (!node || node.isInstinctBase)
        return null;
    const [a, b, c] = findAnchors(run, nodeId);
    if (!a || !b)
        return null;
    const { isMind, spectrum } = starMetrics(run.web, nodeId);
    const memory = run.snapshots.slice().reverse().find(entry => entry.nodeId === nodeId);
    return {
        id: 'core-' + run.runIndex + '-' + nodeId, runIndex: run.runIndex, name: node.name,
        spectrum, isWild: isMind && node.role === 'dynamic', isMind, soilGene: { ...node.soilGene },
        parentAnchors: c ? [a, b, c] : [a, b],
        snapshot: memory ? { quote: memory.quote, memoryId: memory.id, ...(memory.location && { location: memory.location }) }
            : { quote: entryFor(nodeId)?.note.zh ?? '她在芒光将熄前，轻轻说了「' + node.name + '」。' },
        createdAt,
    };
}
export function prepareResonance(state, choice, anchors = branchAnchors(state.run, choice)) {
    const { run, profile } = state;
    if (run.cycle >= 7 || run.turn?.special)
        return undefined;
    for (const slot of run.cradle) {
        if (slot.status === 'awakened')
            continue;
        const core = profile.cabinet.find(entry => entry.id === slot.coreId);
        const used = slot.usedAnchors.map(currentName);
        const anchor = core?.parentAnchors.map(currentName).find(key => anchors.has(key) && !used.includes(key) &&
            liveStar(run.web, anchors.get(key)));
        if (core && anchor)
            return { coreId: core.id, anchor, nodeId: anchors.get(anchor) };
    }
}
function awakenCore(run, web, core, place) {
    const previous = findConcept(web, core.name);
    if (previous)
        return activeStar(previous) ? { web: reinforce(web, previous.id), nodeId: previous.id } : null;
    const parents = liveAnchors(web, core).map(node => node.id);
    const knowledge = parents.filter(id => {
        const { points } = starMetrics(web, id);
        return points.k > points.p;
    }).length;
    const points = core.isMind ? { p: 2, k: 6, m: 30 }
        : knowledge * 2 >= parents.length ? { p: 8, k: 25, m: 0 } : { p: 27, k: 6, m: 0 };
    let next = birthStar(web, { name: currentName(core.name), points }, place, parents, run.slice, run.runIndex, { soilGene: core.soilGene });
    const node = findConcept(next, core.name);
    if (node)
        for (const parent of parents)
            next = connect(next, parent, node.id, undefined, undefined, run.slice);
    return node ? { web: next, nodeId: node.id } : null;
}
export function settleCradle(state, initial, choice, place, resonance = state.run.turn?.resonance, anchors = branchAnchors(state.run, choice)) {
    const { run, profile } = state;
    let web = initial;
    const special = run.turn?.special;
    if (!run.cradle.length || (run.cycle >= 7 && special?.kind !== 'reunion'))
        return { web, cradle: run.cradle };
    const cradle = run.cradle.map((slot) => {
        if (slot.status === 'awakened')
            return slot;
        const core = profile.cabinet.find(entry => entry.id === slot.coreId);
        if (!core)
            return slot;
        const contacted = resonance?.coreId === core.id ? { ...slot, usedAnchors: [...slot.usedAnchors, resonance.anchor] } : slot;
        const reunion = special?.kind === 'reunion' && special.coreId === core.id && slot.status === 'ready_to_awaken';
        const touched = !special && core.parentAnchors.some(key => anchors.has(currentName(key)));
        if (reunion || (touched && !core.isMind && run.cycle >= 2)) {
            const awakened = awakenCore(run, web, core, place);
            if (awakened) {
                web = awakened.web;
                return { ...contacted, status: 'awakened', awakenedNodeId: awakened.nodeId };
            }
        }
        if (touched && core.isMind && run.cycle >= 4) {
            return { ...contacted, status: 'ready_to_awaken' };
        }
        return contacted;
    });
    return { web, cradle };
}
