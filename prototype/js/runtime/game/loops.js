import { addSatellite, birthStar, companionLine, compareId, connect, findConcept, liveEdges, liveStar, liveStars, nodeWord, reinforce, semanticKey, starMetrics, validName } from "./concept-graph.js";
import { inheritSoil } from "./soil.js";
import { isFruitName, ripenFruit } from "./fruits.js";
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
    if (source === 'local' && web.buds.filter(bud => !bud.fruitId && bud.status !== 'crystallized').length >= 2)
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
            (isFruitName(verdict.concept.name) || findConcept(web, verdict.concept.name) || web.buds.some(bud => semanticKey(bud.concept.name) === semanticKey(verdict.concept.name)));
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
export function canListen(run, bud) {
    if (bud.status !== 'pending' || (run.phase !== 'brief' && run.phase !== 'choose'))
        return false;
    const existing = findConcept(run.web, bud.concept.name);
    return bud.fruitId ? run.cycle >= 4 && run.cycle < 7 && !existing : existing?.alive !== false;
}
export function crystallizeBud(state, id) {
    const { run } = state;
    const bud = run.web.buds.find(entry => entry.id === id && entry.status === 'reserved');
    if (!bud)
        return run.web;
    const companions = [...bud.companions ?? [], ...run.turn?.settlement?.insightCompanions ?? []];
    const seen = new Set([semanticKey(bud.concept.name)]);
    const unique = companions.filter(child => {
        const key = semanticKey(child.name);
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    }).slice(0, 2);
    if (bud.fruitId)
        return ripenFruit(run, bud, unique);
    const existing = findConcept(run.web, bud.concept.name);
    if (existing && !existing.alive)
        return run.web;
    let web = existing ? reinforce(run.web, existing.id) : birthStar(run.web, bud.concept, bud.place, bud.parentIds, run.slice, run.runIndex, { soilGene: bud.soilGene, companions: unique });
    const node = findConcept(web, bud.concept.name);
    if (!node)
        return run.web;
    if (existing)
        for (const child of unique) {
            web = addSatellite(web, existing.id, { originSlice: run.slice, ...child }, 'emergence');
        }
    for (const parent of bud.parentIds) {
        if (liveStar(web, parent))
            web = connect(web, parent, node.id, { zh: '一同想起' }, undefined, run.slice);
    }
    return {
        ...web, buds: web.buds.map(entry => entry === bud ? { ...entry, status: 'crystallized' } : entry),
        completedLoops: [...web.completedLoops, bud.loopKey],
    };
}
export const BUD_COOLDOWN_SLICES = 4;
export function budCadenceStatus(run) {
    if (run.web.buds.filter(entry => !entry.fruitId && entry.status !== 'crystallized').length >= 2)
        return 'full';
    // In old saves an automatic fruit and a real loop could share a slice.
    const fruitSlices = new Set(run.web.buds.flatMap(bud => bud.fruitId ? [run.web.fruitMaturedAt[bud.fruitId]] : []));
    const lastBudInsight = run.history.reduce((max, entry) => entry.room === 'bud_insight' && !fruitSlices.has(entry.slice) ? Math.max(max, entry.slice) : max, -99);
    const lastBudAt = Math.max(run.lastLoopReviewSlice ?? -99, lastBudInsight);
    return run.slice - lastBudAt < BUD_COOLDOWN_SLICES ? 'cooling' : 'ready';
}
export function companionOrigin(run, child) {
    for (let i = run.snapshots.length - 1; i >= 0; i--) {
        const { slice: originSlice, replay, quote } = run.snapshots[i];
        if (!replay) {
            if (semanticKey(quote).includes(semanticKey(child.name)))
                return { originSlice };
            continue;
        }
        const turns = (replay.decisions?.length ?? 0) + 1;
        for (let turn = turns; turn > 0; turn--) {
            if (companionLine(child.name, replay.beats, replay.decisions, turn))
                return { originSlice, evidenceTurn: turn };
        }
    }
}
export function addBud(state, bud) {
    const { run } = state, { web } = run;
    if (run.phase !== 'web_step' || run.lastLoopReviewSlice === run.slice ||
        !validName(bud?.concept?.name) || isFruitName(bud.concept.name) || !validPoints(bud.concept.points) || !validName(bud.theme) ||
        (bud.companions !== undefined && (!Array.isArray(bud.companions) ||
            bud.companions.length > 2 || !bud.companions.every(c => nodeWord(c?.name) && validPoints(c.points)) ||
            new Set([bud.concept, ...bud.companions].map(c => semanticKey(c.name))).size !== bud.companions.length + 1)) ||
        !Array.isArray(bud.parentIds) || bud.parentIds.length < 2 || new Set(bud.parentIds).size !== bud.parentIds.length ||
        !bud.parentIds.every(id => liveStar(web, id)) || findConcept(web, bud.concept.name) ||
        web.buds.some(b => semanticKey(b.concept.name) === semanticKey(bud.concept.name)))
        return state;
    const place = web.nodes[bud.parentIds[0]].place, id = 'bud-' + web.nextId;
    const companions = (bud.companions ?? []).flatMap(child => {
        const origin = companionOrigin(run, child);
        return origin ? [{ name: child.name.trim(), points: clampPoints(child.points, 10, 15), ...origin }] : [];
    });
    const entry = { id, loopKey: 'pool-' + id, parentIds: [...bud.parentIds], eventId: 'insight-' + id,
        status: 'pending', place, soilGene: inheritSoil(place, bud.parentIds.map(i => web.nodes[i])),
        ...(companions.length && { companions }),
        concept: { name: bud.concept.name.trim(), points: clampPoints(bud.concept.points, 25, 40) }, theme: bud.theme.trim() };
    return { ...state, run: { ...run, lastLoopReviewSlice: run.slice, web: { ...web, nextId: web.nextId + 1, buds: [...web.buds, entry] } } };
}
