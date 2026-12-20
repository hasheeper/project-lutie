import { rebase } from "./cognitive-load.js";
import { semanticKey, nodeWord, addSatellite, compareId, liveEdges, liveStar, liveStars, starMetrics, INSTINCT_POINTS } from "./concept-graph.js";
import { eventPoints } from "./growth.js";
import { EPS, reinforcementOf, spectrumOf, totalPoints } from "./spectrum.js";
const legacyBudgets = [5, 7, 9, 11, 13, 16, 20, 25, 30, 36];
const weights = [5, 7, 9, 11, 12, 13, 14, 14, 13, 10];
function bareCapacity(node) {
    const r = reinforcementOf(spectrumOf(node.intrinsic), 0, 0, node.repeatCount);
    return Math.max(2, Math.min(9, Math.round(2 + 1.8 * Math.log2(Math.max(1, r)))));
}
export function startTides(web) {
    const learned = liveStars(web).filter(node => !node.isInstinctBase);
    const shells = Object.values(web.satellites).filter(sat => sat.status === 'attached' && sat.source !== 'review');
    const defense = learned.reduce((sum, node) => sum + bareCapacity(node), shells.length);
    return { version: 2, defense, learned: learned.length };
}
export function decayBudget(slice, tides) {
    if (!tides)
        return legacyBudgets[slice - 33] ?? 0;
    const weight = weights[slice - 33];
    if (!weight)
        return 0;
    const scale = Math.min(tides.defense + 22, .85 * tides.defense + 38);
    return Math.max(slice === 33 ? 5 : 1, Math.round(scale * weight / 100));
}
const bodyCapacity = (reinforcement) => Math.max(2, Math.ceil(2 * reinforcement - EPS));
export function simulateDecay(initial, slice, review, tides) {
    let remaining = decayBudget(slice, tides);
    const manual = review?.slice === slice ? review : undefined;
    const protectedId = tides?.protectedId;
    const guarded = manual ? (tides || manual.kind === 'block_lethal' ? manual.nodeId : undefined) : protectedId;
    let blockedId;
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
        ...(protectedId && { protectedId }), ...(blockedId && { blockedId }),
        ...(blockedId && !manual && { automatic: true }),
    });
    function loseSatellite(id) {
        const sat = web.satellites[id];
        if (!sat || sat.status !== 'attached')
            return;
        extinguishedSatelliteIds.push(id);
        web = { ...web, satellites: { ...web.satellites, [id]: { ...sat, status: 'lost', shield: 0 } } };
    }
    function shell(sat) {
        return tides && sat.source !== 'review' ? 1 : sat.shield;
    }
    function strike(id) {
        const node = liveStar(web, id);
        if (!node || remaining <= 0 || spared.has(id))
            return;
        if (tides && extinguishedNodeIds.length >= 3)
            return;
        hitNodeIds.add(id);
        const shields = starMetrics(web, id).satellites.sort((a, b) => Number(a.attachment.kind === 'edge') - Number(b.attachment.kind === 'edge') ||
            shell(a) - shell(b) || compareId(a.id, b.id));
        for (const sat of shields) {
            if (remaining === 0)
                return;
            const used = Math.min(shell(sat), remaining);
            remaining -= used;
            hitSatelliteIds.add(sat.id);
            if (used === shell(sat))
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
        const shield = node.bodyShield ?? (tides ? bareCapacity(node) : bodyCapacity(starMetrics(web, id).reinforcement));
        const lost = Math.min(shield, remaining);
        remaining -= lost;
        if (lost < shield) {
            web = { ...web, nodes: { ...web.nodes, [id]: { ...node, bodyShield: shield - lost } } };
            return;
        }
        if (guarded === id) {
            if (tides)
                blockedId = id;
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
    while (remaining > 0 && (!tides || extinguishedNodeIds.length < 3)) {
        const edges = liveEdges(web);
        const candidates = liveStars(web).filter(node => !spared.has(node.id)).map(node => ({
            node, ...starMetrics(web, node.id), degree: edges.filter(edge => edge.ends.includes(node.id)).length,
        }));
        const weakest = (a, b) => a.degree - b.degree || a.reinforcement - b.reinforcement || compareId(a.node.id, b.node.id);
        const ordinary = candidates.filter(entry => !entry.node.isInstinctBase);
        const target = ordinary.sort((a, b) => (tides ? Number(b.node.bodyShield !== undefined) - Number(a.node.bodyShield !== undefined) : 0) ||
            b.points.m - a.points.m || b.points.k - a.points.k || weakest(a, b))[0];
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
// Only the opening graph contributes to the forecast. Keep any new impression
// that lost its host as a faded record so replay can still mask its words.
export function settleTide(state, grown) {
    const { web, slice, review, tides } = state.run;
    if (!tides)
        return { ...simulateDecay(grown, slice, review), tides };
    const { web: after, report } = simulateDecay(web, slice, review, tides);
    const nodes = { ...grown.nodes };
    for (const id of report.hitNodeIds) {
        const struck = after.nodes[id];
        if (!struck.alive || report.resetInstinctIds.includes(id))
            nodes[id] = struck;
        else if (struck.bodyShield !== undefined)
            nodes[id] = { ...nodes[id], bodyShield: struck.bodyShield };
    }
    const edges = { ...grown.edges };
    for (const edge of Object.values(edges)) {
        if (edge.ends.every(id => nodes[id].alive))
            continue;
        if (edge.status === 'live')
            edges[edge.id] = { ...edge, status: 'broken' };
        if (edge.status === 'pending')
            edges[edge.id] = { ...edge, status: 'expired' };
    }
    const satellites = { ...grown.satellites, ...after.satellites };
    for (const sat of Object.values(satellites)) {
        if (web.satellites[sat.id])
            continue;
        const host = sat.attachment;
        if (host.kind === 'star' ? !nodes[host.starId].alive : edges[host.edgeId]?.status !== 'live') {
            satellites[sat.id] = { ...sat, status: 'lost', shield: 0 };
        }
    }
    const pendingReveal = grown.pendingReveal.filter(id => nodes[id].alive);
    const lostGuard = tides.protectedId && !nodes[tides.protectedId]?.alive;
    let next = tides;
    if (report.automatic || lostGuard) {
        const { protectedId: _guard, lastReview, ...baseline } = tides;
        next = report.automatic ? { ...baseline, spent: true } : { ...baseline, lastReview };
    }
    return { web: { ...grown, nodes, edges, satellites, pendingReveal }, report, tides: next };
}
export function reviewAvailable(state) {
    const { run } = state;
    return decayBudget(run.slice, run.tides) > 0 && run.lastDecay?.slice !== run.slice &&
        run.review?.slice !== run.slice && ['brief', 'choose', 'prelude', 'theatre'].includes(run.phase);
}
export function previewNextDecay(state) {
    const { run } = state;
    if (run.phase === 'summary')
        return null;
    const slice = run.phase === 'settle' || run.phase === 'web_step' ? run.slice + 1 : run.slice;
    // Before the season GM settles S32 this is only a provisional forecast.
    const tides = run.slice === 32 && slice === 33 ? startTides(run.web) : run.tides;
    if (!decayBudget(slice, tides))
        return null;
    return simulateDecay(run.web, slice, run.review, tides).report;
}
export function reviewPlan(state, id) {
    if (!reviewAvailable(state))
        return;
    const web = state.run.web, node = liveStar(web, id);
    if (!node)
        return;
    const metrics = starMetrics(web, id);
    const { tides, slice } = state.run;
    const capacity = tides ? bareCapacity(node) : bodyCapacity(metrics.reinforcement);
    const preview = previewNextDecay(state);
    const hit = !!preview?.hitNodeIds.includes(id);
    if (tides && !hit)
        return;
    // Choosing a star suspends the automatic rescue, even when choosing a different star.
    const risk = tides && preview?.automatic ? simulateDecay(web, slice, null, { ...tides, protectedId: undefined }).report : preview;
    const kind = risk?.extinguishedNodeIds.includes(id) ? 'block_lethal'
        : node.bodyShield !== undefined && node.bodyShield < capacity ? 'repair_body' : 'grow_shield';
    const count = 2 - metrics.satellites.filter(sat => sat.source === 'review').length;
    if (kind === 'grow_shield' && count <= 0)
        return;
    return { node, kind, count, capacity, hit };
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
    let tides = run.tides;
    if (tides && !tides.spent) {
        const last = tides.lastReview;
        const consecutive = last?.nodeId === id && last.slice === run.slice - 1;
        tides = { ...tides, lastReview: { slice: run.slice, nodeId: id },
            ...(consecutive && !node.isInstinctBase && { protectedId: id }) };
    }
    if (tides && satelliteIds.length) {
        const satellites = { ...web.satellites };
        for (const key of satelliteIds)
            satellites[key] = { ...satellites[key], shield: 2 };
        web = { ...web, satellites };
    }
    return { ...state, run: { ...run, web, ...(tides && { tides }), vitals: rebase({ ...run, web }), review: { slice: run.slice, nodeId: id, kind, added: satelliteIds.length,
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
