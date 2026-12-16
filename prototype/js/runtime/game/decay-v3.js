import { rebase } from "./cognitive-load.js";
import { semanticKey, nodeWord, addSatellite, compareId, liveEdges, liveStar, liveStars, starMetrics, INSTINCT_POINTS } from "./concept-graph.js";
import { eventPoints } from "./growth.js";
import { EPS, totalPoints } from "./spectrum.js";
const budgets = [5, 7, 9, 11, 13, 16, 20, 25, 30, 36];
export const decayBudget = (slice) => budgets[slice - 33] ?? 0;
const bodyCapacity = (reinforcement) => Math.max(2, Math.ceil(2 * reinforcement - EPS));
export function simulateDecay(initial, slice, review) {
    let remaining = decayBudget(slice);
    let web = initial;
    const hitNodeIds = new Set();
    const extinguishedNodeIds = [];
    const hitSatelliteIds = new Set();
    const extinguishedSatelliteIds = [];
    const brokenEdgeIds = [];
    const resetInstinctIds = [];
    const spared = new Set();
    const report = () => ({
        slice, hitNodeIds: [...hitNodeIds], extinguishedNodeIds, hitSatelliteIds: [...hitSatelliteIds],
        extinguishedSatelliteIds, brokenEdgeIds, resetInstinctIds,
    });
    function loseSatellite(id) {
        const sat = web.satellites[id];
        if (!sat || sat.status !== 'attached')
            return;
        extinguishedSatelliteIds.push(id);
        web = { ...web, satellites: { ...web.satellites, [id]: { ...sat, status: 'lost', shield: 0 } } };
    }
    function strike(id) {
        const node = liveStar(web, id);
        if (!node || remaining <= 0 || spared.has(id))
            return;
        hitNodeIds.add(id);
        const shields = starMetrics(web, id).satellites.sort((a, b) => Number(a.attachment.kind === 'edge') - Number(b.attachment.kind === 'edge') ||
            a.shield - b.shield || compareId(a.id, b.id));
        for (const sat of shields) {
            if (remaining === 0)
                return;
            const used = Math.min(sat.shield, remaining);
            remaining -= used;
            hitSatelliteIds.add(sat.id);
            if (used === sat.shield)
                loseSatellite(sat.id);
            else
                web = { ...web, satellites: { ...web.satellites, [sat.id]: { ...sat, shield: sat.shield - used } } };
        }
        if (remaining === 0)
            return;
        if (node.isInstinctBase) {
            resetInstinctIds.push(id);
            web = { ...web, nodes: { ...web.nodes, [id]: { ...node, intrinsic: INSTINCT_POINTS, repeatCount: 0 } } };
            remaining--;
            return;
        }
        const shield = node.bodyShield ?? bodyCapacity(starMetrics(web, id).reinforcement);
        const lost = Math.min(shield, remaining);
        remaining -= lost;
        if (lost < shield) {
            web = { ...web, nodes: { ...web.nodes, [id]: { ...node, bodyShield: shield - lost } } };
            return;
        }
        if (review?.slice === slice && review.nodeId === id && review.kind === 'block_lethal') {
            spared.add(id);
            web = { ...web, nodes: { ...web.nodes, [id]: { ...node, bodyShield: 1 } } };
            return;
        }
        extinguishedNodeIds.push(id);
        for (const edge of Object.values(web.edges)) {
            if (edge.status === 'pending' && edge.ends.includes(id)) {
                web = { ...web, edges: { ...web.edges, [edge.id]: { ...edge, status: 'expired' } } };
            }
        }
        for (const edge of liveEdges(web).filter(edge => edge.ends.includes(id)).sort((a, b) => compareId(a.id, b.id))) {
            if (edge.satelliteId)
                loseSatellite(edge.satelliteId);
            web = { ...web, edges: { ...web.edges, [edge.id]: { ...edge, status: 'broken' } } };
            brokenEdgeIds.push(edge.id);
        }
        web = {
            ...web, nodes: { ...web.nodes, [id]: { ...node, alive: false, bodyShield: 0 } },
            pendingReveal: web.pendingReveal.filter(starId => starId !== id),
        };
    }
    while (remaining > 0) {
        const edges = liveEdges(web);
        const candidates = liveStars(web).filter(node => !spared.has(node.id)).map(node => ({
            node, ...starMetrics(web, node.id), degree: edges.filter(edge => edge.ends.includes(node.id)).length,
        }));
        const weakest = (a, b) => a.degree - b.degree || a.reinforcement - b.reinforcement || compareId(a.node.id, b.node.id);
        const ordinary = candidates.filter(entry => !entry.node.isInstinctBase);
        const target = ordinary.sort((a, b) => b.points.m - a.points.m || b.points.k - a.points.k || weakest(a, b))[0];
        if (!target) {
            const base = candidates.filter(({ node, satellites }) => node.isInstinctBase &&
                (satellites.length || node.repeatCount || totalPoints(node.intrinsic) !== 30 || node.intrinsic.p !== 30)).sort(weakest)[0];
            if (!base)
                break;
            strike(base.node.id);
            continue;
        }
        const adjacent = new Set(edges.filter(edge => edge.ends.includes(target.node.id)).flatMap(edge => edge.ends));
        const peripheral = ordinary.filter(entry => entry !== target && adjacent.has(entry.node.id)).sort(weakest)[0];
        if (peripheral)
            strike(peripheral.node.id);
        strike(target.node.id);
    }
    return { web, report: report() };
}
export function reviewAvailable(state) {
    const { run } = state;
    return decayBudget(run.slice) > 0 && run.lastDecay?.slice !== run.slice &&
        run.review?.slice !== run.slice && ['brief', 'choose', 'prelude', 'theatre'].includes(run.phase);
}
export function previewNextDecay(state) {
    const { run } = state;
    if (run.phase === 'summary')
        return null;
    const slice = run.phase === 'settle' || run.phase === 'web_step' ? run.slice + 1 : run.slice;
    return decayBudget(slice) ? simulateDecay(run.web, slice, run.review).report : null;
}
export function reviewPlan(state, id) {
    if (!reviewAvailable(state))
        return;
    const web = state.run.web, node = liveStar(web, id);
    if (!node)
        return;
    const metrics = starMetrics(web, id);
    const capacity = bodyCapacity(metrics.reinforcement);
    const preview = previewNextDecay(state);
    const kind = preview?.extinguishedNodeIds.includes(id) ? 'block_lethal'
        : node.bodyShield !== undefined && node.bodyShield < capacity ? 'repair_body' : 'grow_shield';
    const count = 2 - metrics.satellites.filter(sat => sat.source === 'review').length;
    if (kind === 'grow_shield' && count <= 0)
        return;
    return { node, kind, count, capacity, hit: !!preview?.hitNodeIds.includes(id) };
}
export function lingerReview(state, id, customLabel) {
    const plan = reviewPlan(state, id);
    if (!plan)
        return state;
    const { kind, node, count, capacity } = plan;
    const { run } = state;
    let web = run.web;
    const before = web.satellites;
    if (kind === 'repair_body' && node.bodyShield !== undefined) {
        web = { ...web, nodes: { ...web.nodes, [id]: { ...node, bodyShield: Math.min(capacity, node.bodyShield + 2) } } };
    }
    else if (kind === 'grow_shield') {
        const name = nodeWord(customLabel) ?? node.name.slice(0, 110) + '的重温';
        for (let i = 0; i < count; i++) {
            web = addSatellite(web, id, { name, points: eventPoints(web, id) }, 'review');
        }
    }
    const satelliteIds = Object.keys(web.satellites).filter(key => !Object.hasOwn(before, key));
    return { ...state, run: { ...run, web, vitals: rebase({ ...run, web }), review: { slice: run.slice, nodeId: id, kind, added: satelliteIds.length,
                ...(satelliteIds.length && { satelliteIds }) } } };
}
export function updateReviewLabel(state, satelliteIds, label) {
    const { run } = state, { review, web } = run;
    const word = nodeWord(label);
    if (run.phase === 'summary' || !word || review?.kind !== 'grow_shield' || review.slice !== run.slice ||
        run.turn?.seasonEndRequested || !liveStar(web, review.nodeId))
        return state;
    const satellites = { ...web.satellites };
    let changed = false;
    for (const id of satelliteIds) {
        const sat = satellites[id];
        if (!review.satelliteIds?.includes(id) || sat?.source !== 'review' || sat.status !== 'attached' ||
            sat.attachment.kind !== 'star' || sat.attachment.starId !== review.nodeId || sat.name === word)
            continue;
        satellites[id] = { ...sat, name: word, semanticKey: semanticKey(word) };
        changed = true;
    }
    return changed ? { ...state, run: { ...run, web: { ...web, satellites } } } : state;
}
