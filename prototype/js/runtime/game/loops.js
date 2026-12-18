import { birthStar, compareId, connect, findConcept, liveEdges, liveStar, liveStars, reinforce, semanticKey, starMetrics, validName } from "./concept-graph.js";
import { FRUIT_AXES, inheritSoil } from "./soil.js";
import { clampPoints, dimensionCount, dominantAxis, effectiveMask, EPS, validPoints } from "./spectrum.js";
export function scanLoops(web) {
    const neighbors = new Map(liveStars(web).map(node => [node.id, new Set()]));
    for (const { ends: [a, b] } of liveEdges(web)) {
        if (!neighbors.has(a) || !neighbors.has(b))
            continue;
        neighbors.get(a).add(b);
        neighbors.get(b).add(a);
    }
    const metrics = new Map([...neighbors.keys()].map(id => [id, starMetrics(web, id)]));
    const loops = [];
    function add(path) {
        if (compareId(path[1], path.at(-1)) >= 0)
            return;
        const values = path.map(id => metrics.get(id));
        loops.push({
            key: JSON.stringify(path), nodeIds: path,
            mean: values.reduce((sum, node) => sum + node.reinforcement, 0) / path.length,
            minimum: Math.min(...values.map(node => node.reinforcement)),
            effectiveDimensions: values.map(node => effectiveMask(node.spectrum)),
        });
    }
    for (const a of neighbors.keys()) {
        const first = neighbors.get(a);
        for (const b of first) {
            if (compareId(b, a) <= 0)
                continue;
            const second = neighbors.get(b);
            for (const c of second) {
                if (compareId(c, a) <= 0)
                    continue;
                if (first.has(c)) {
                    add([a, b, c]);
                    continue;
                }
                for (const d of neighbors.get(c)) {
                    if (d !== b && compareId(d, a) > 0 && first.has(d) && !second.has(d))
                        add([a, b, c, d]);
                }
            }
        }
    }
    return loops.sort((a, b) => b.mean - a.mean || compareId(a.key, b.key));
}
export const isEmergenceCatalyzed = (run) => run.air === 'tide' || (run.seasonBrief.modifiers.budChargeBonus ?? 0) > 0;
export function loopSleeping(web, loop, catalyzed = false) {
    const old = web.loopCooldowns[loop.key];
    const factor = catalyzed ? 1.2 : 1.35;
    if (old === undefined || loop.mean + EPS >= old * factor)
        return false;
    return !loop.effectiveDimensions.some((mask, i) => dimensionCount(mask) > 1 && (mask & ~(web.loopCooldownDimensions[loop.key]?.[i] ?? 0)) !== 0);
}
export const readyLoop = (loop, catalyzed = false) => loop.mean + EPS >= (catalyzed ? 3.4 : 4) && loop.minimum + EPS >= (catalyzed ? 1.8 : 2);
export function eligibleLoops(web, catalyzed = false, source = 'local') {
    if (source === 'local' && web.buds.filter(bud => bud.status !== 'crystallized').length >= 2)
        return [];
    const occupied = new Set([...web.completedLoops, ...web.buds.map(bud => bud.loopKey)]);
    const eligible = scanLoops(web)
        .filter(loop => readyLoop(loop, catalyzed) && !occupied.has(loop.key) && !loopSleeping(web, loop, catalyzed));
    return source === 'local' ? eligible.slice(0, catalyzed ? 4 : 3) : eligible;
}
export function localLoopVerdicts({ candidates, nodes }) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    return candidates.map(loop => {
        const stars = loop.nodeIds.map(id => byId.get(id));
        const axes = new Set(stars.map(node => dominantAxis(node.spectrum)));
        if (axes.size < 2 || !loop.effectiveDimensions.some(mask => dimensionCount(mask) > 1)) {
            return { key: loop.key, kind: 'PASS' };
        }
        const [a, b] = stars.slice().sort((x, y) => Number(x.role === 'dynamic') - Number(y.role === 'dynamic'));
        const shortName = (name) => name.split(/[与的]/u)[0].slice(0, 8) || name.slice(0, 8);
        const endings = ['之间', '的余响', '的回声', '的另一面'];
        const variant = Array.from(loop.key).reduce((sum, ch) => sum + ch.codePointAt(0), 0) % endings.length;
        return {
            key: loop.key, kind: 'EMERGE',
            concept: { name: shortName(a.name) + '与' + shortName(b.name) + endings[variant], points: { p: 5, k: 7, m: 25 } },
            theme: '原本分开的感觉，在同一处有了回声。',
        };
    });
}
export function reviewLoops(state, place, candidates, verdicts) {
    const { run } = state;
    if (!candidates.length || run.lastLoopReviewSlice === run.slice)
        return state;
    let web = run.web;
    let approved = false;
    for (const loop of candidates) {
        const verdict = verdicts.find(entry => entry?.key === loop.key);
        if (!verdict)
            continue;
        const duplicate = verdict.kind === 'EMERGE' && validName(verdict.concept?.name) &&
            (findConcept(web, verdict.concept.name) || web.buds.some(bud => semanticKey(bud.concept.name) === semanticKey(verdict.concept.name)));
        if (verdict.kind === 'PASS' || duplicate) {
            web = {
                ...web, loopCooldowns: { ...web.loopCooldowns, [loop.key]: loop.mean },
                loopCooldownDimensions: { ...web.loopCooldownDimensions, [loop.key]: loop.effectiveDimensions },
            };
        }
        else if (!approved && verdict.kind === 'EMERGE' &&
            validName(verdict.concept?.name) && validPoints(verdict.concept?.points) &&
            validName(verdict.theme)) {
            const id = 'bud-' + web.nextId;
            web = {
                ...web, nextId: web.nextId + 1,
                buds: [...web.buds, {
                        id, loopKey: loop.key, parentIds: loop.nodeIds, eventId: 'insight-' + id, status: 'pending',
                        place, soilGene: inheritSoil(place, loop.nodeIds.map(nodeId => web.nodes[nodeId])),
                        concept: { name: verdict.concept.name.trim(), points: clampPoints(verdict.concept.points, 25, 40) },
                        theme: verdict.theme.trim(),
                    }],
            };
            approved = true;
        }
    }
    return { ...state, run: { ...run, web, lastLoopReviewSlice: run.slice } };
}
export function crystallizeBud(state, id) {
    const { run } = state;
    const bud = run.web.buds.find(entry => entry.id === id && entry.status === 'reserved');
    if (!bud)
        return run.web;
    const existing = findConcept(run.web, bud.concept.name);
    if (existing && !existing.alive)
        return run.web;
    let web = existing ? reinforce(run.web, existing.id) : birthStar(run.web, bud.concept, bud.place, bud.parentIds, run.slice, run.runIndex, { soilGene: bud.soilGene });
    const node = findConcept(web, bud.concept.name);
    if (!node)
        return run.web;
    for (const parent of bud.parentIds) {
        if (liveStar(web, parent))
            web = connect(web, parent, node.id, { zh: '一同想起' }, undefined, run.slice);
    }
    return {
        ...web, buds: web.buds.map(entry => entry === bud ? { ...entry, status: 'crystallized' } : entry),
        completedLoops: [...web.completedLoops, bud.loopKey],
    };
}
export function matureFruits(state, place) {
    const { run } = state;
    if (run.cycle < 4 || run.cycle >= 7)
        return run.web;
    const inputs = liveStars(run.web).filter(node => !node.isInstinctBase && node.role !== 'fruit').map(node => ({
        node, metrics: starMetrics(run.web, node.id),
    }));
    const names = { boundary: '边界', home: '依恋', identity: '自我', freedom: '远方' };
    let web = run.web;
    for (const id of Object.keys(FRUIT_AXES)) {
        if (web.fruitMaturedAt[id] !== undefined)
            continue;
        const axis = FRUIT_AXES[id];
        const scored = inputs.map(({ node, metrics }) => ({
            node, score: node.soilGene[axis] * metrics.reinforcement * (metrics.isMind && node.role === 'dynamic' ? 2 : 1),
        }));
        if (scored.reduce((sum, entry) => sum + entry.score, 0) + EPS < 12)
            continue;
        const parents = scored.filter(entry => entry.score > 0).sort((a, b) => b.score - a.score || compareId(a.node.id, b.node.id))
            .slice(0, 3).map(entry => entry.node.id);
        const grown = birthStar(web, { name: names[id], points: { p: 0, k: 10, m: 30 } }, place, parents, run.slice, run.runIndex, { id, role: 'fruit' });
        if (grown !== web)
            web = { ...grown, fruitMaturedAt: { ...grown.fruitMaturedAt, [id]: run.slice } };
    }
    return web;
}
export const BUD_COOLDOWN_SLICES = 4;
export function budCadenceStatus(run) {
    if (run.web.buds.filter(entry => entry.status !== 'crystallized').length >= 2)
        return 'full';
    const lastBudInsight = run.history.reduce((max, entry) => entry.room === 'bud_insight' ? Math.max(max, entry.slice) : max, -99);
    const lastBudAt = Math.max(run.lastLoopReviewSlice ?? -99, lastBudInsight);
    return run.slice - lastBudAt < BUD_COOLDOWN_SLICES ? 'cooling' : 'ready';
}
export function addBud(state, bud) {
    const { run } = state, { web } = run;
    if (run.phase !== 'web_step' || run.lastLoopReviewSlice === run.slice ||
        !validName(bud?.concept?.name) || !validPoints(bud.concept.points) || !validName(bud.theme) ||
        !Array.isArray(bud.parentIds) || bud.parentIds.length < 2 || new Set(bud.parentIds).size !== bud.parentIds.length ||
        !bud.parentIds.every(id => liveStar(web, id)) || findConcept(web, bud.concept.name) ||
        web.buds.some(b => semanticKey(b.concept.name) === semanticKey(bud.concept.name)))
        return state;
    const place = web.nodes[bud.parentIds[0]].place, id = 'bud-' + web.nextId;
    const entry = { id, loopKey: 'pool-' + id, parentIds: [...bud.parentIds], eventId: 'insight-' + id,
        status: 'pending', place, soilGene: inheritSoil(place, bud.parentIds.map(i => web.nodes[i])),
        concept: { name: bud.concept.name.trim(), points: clampPoints(bud.concept.points, 25, 40) }, theme: bud.theme.trim() };
    return { ...state, run: { ...run, lastLoopReviewSlice: run.slice, web: { ...web, nextId: web.nextId + 1, buds: [...web.buds, entry] } } };
}
