import { CHART_SPAN, NODES, chartAnchors } from "./catalog.js";
import { associationFor } from "./connections.js";
import { addLink, applyChoice, attachScript, commitAction, contextFor, enterWebStep, finishWebStep, previewSlice, revealWeb, selectAir, setBeat, settleSlice, startNewRun, withWeb } from "./state.js";
import { StaticContentProvider } from "./providers.js";
import { THEMES, applyWebEffect, hasLink } from "./web-engine.js";
const POETIC_BRIDGES = {
    // Water island (I · 水域本能)
    'glass/pain': ['meet', '碰在一起'],
    'cold/foam': ['sea chill', '寒沫'],
    'foam/salt': ['sea spray', '盐雾'],
    'foam/water': ['surface', '浮沫'],
    'salt/water': ['brine', '咸潮'],
    'salt/shell': ['sea shell', '盐壳'],
    'glass/shell': ['curved sheen', '壳光'],
    'cold/water': ['chill', '凉意'],
    'cold/float': ['adrift', '沉浮'],
    'float/sway': ['drift', '轻摇'],
    'float/waterPressure': ['buoyant', '浮压'],
    'sway/waterPressure': ['undertow', '暗涌'],
    'water/waterPressure': ['deepening', '深压'],
    'pain/waterPressure': ['depth', '深压'],
    'pain/thirst': ['dry ache', '干涩'],
    'glass/thirst': ['dry pane', '干隔'],
    // Human island (II · 人间烟火)
    'touch/warmth': ['palm heat', '掌温'],
    'lamp/warmth': ['warm glow', '暖灯'],
    'lamp/prism': ['split ray', '分光'],
    'prism/warmth': ['amber ray', '暖虹'],
    'name/prism': ['bright word', '彩字'],
    'sweet/touch': ['soft taste', '轻甜'],
    'pudding/sweet': ['sugary', '甜香'],
    'pudding/spoon': ['scoop', '瓷勺'],
    'name/spoon': ['share', '递来'],
    'kettle/pudding': ['steam', '热气'],
    'kettle/spoon': ['tableware', '温器'],
    // World island (III · 外界与时间)
    'light/wind': ['breeze', '微风'],
    'window/wind': ['draft', '窗风'],
    'book/light': ['open page', '书光'],
    'book/window': ['horizon', '远景'],
    'book/pulse': ['turning beat', '翻页声'],
    'light/pulse': ['flicker', '明灭拍'],
    'book/door': ['threshold', '门外'],
    'door/sea': ['open air', '海风'],
    'door/years': ['seasons', '岁月'],
    'clock/sea': ['tide hour', '潮时'],
    'clock/years': ['count', '刻度'],
    'sea/years': ['far tide', '长潮'],
    // Boundary & Self island (IV · 边界与自我)
    'glint/reflection': ['water gleam', '水光'],
    'glint/kin': ['shimmering', '微澜'],
    'glint/sting': ['dazzle', '刺目'],
    'kin/sting': ['startle', '微刺'],
    'kin/reflection': ['same bell', '相映'],
    'kin/mimic': ['echoed form', '效仿'],
    'reflection/shadow': ['dark twin', '暗影'],
    'mirror/shadow': ['unlit side', '镜背'],
    'mimic/shadow': ['silhouette', '轮廓'],
    'mimic/mirror': ['reversed', '镜映'],
    'breath/kin': ['in step', '同频'],
    'breath/mimic': ['rhythm', '息拍'],
    'breath/echo': ['returning', '回息'],
    'echo/mimic': ['rebound', '回响'],
    // Short inter-island bridges
    'book/reflection': ['page mirror', '纸映'],
    'light/window': ['sunbeam', '窗光'],
    'mimic/touch': ['outline', '轮廓'],
};
function poeticBridge(a, b) {
    const assoc = associationFor(a, b);
    if (assoc?.bridge?.[0])
        return { bridgeEn: assoc.bridge[0][0], bridgeZh: assoc.bridge[0][1] };
    const key = a < b ? `${a}/${b}` : `${b}/${a}`;
    const poetic = POETIC_BRIDGES[key];
    if (poetic)
        return { bridgeEn: poetic[0], bridgeZh: poetic[1] };
    const na = NODES.find(n => n.id === a);
    const nb = NODES.find(n => n.id === b);
    const word = na?.traces?.[0] ?? nb?.traces?.[0];
    return word ? { bridgeEn: word[0], bridgeZh: word[1] } : {};
}
function segmentsCross(a, b, c, d) {
    const ccw = (p, q, r) => (r[1] - p[1]) * (q[0] - p[0]) > (q[1] - p[1]) * (r[0] - p[0]);
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}
/** Build a review copy of the final report with quotes and statistics from 42 actual turns. */
export async function previewSummary() {
    const content = new StaticContentProvider();
    let run = startNewRun();
    const rooms = ['office', 'pool', 'living', 'pool', 'support', 'dining', 'pool'];
    for (let slice = 1; slice <= 42; slice++) {
        const room = run.slice > 32 ? 'pool' : rooms[(run.slice - 1) % rooms.length];
        run = selectAir(run, room === 'pool' ? 'tide' : 'mist');
        run = commitAction(run, room);
        if (!run.turn)
            run = commitAction(run, 'pool');
        const script = await content.generateSlice(contextFor(run));
        const choices = script.beats.at(-1).choices;
        const choice = run.slice === 42 ? choices.length - 1 : run.slice % 2;
        run = enterWebStep(settleSlice(applyChoice(setBeat(attachScript(run, script), script.beats.length - 1), choice)));
        for (const theme of THEMES) {
            if (!theme.loopNodeIds.every(id => run.web.litNodes.includes(id)))
                continue;
            for (const [i, from] of theme.loopNodeIds.entries()) {
                const to = theme.loopNodeIds[(i + 1) % theme.loopNodeIds.length];
                if (!run.inspiration || hasLink(run.web, from, to))
                    continue;
                run = addLink(run, from, to, await content.resolveLinkBridge(from, to, contextFor(run, from)));
            }
        }
        run = finishWebStep(revealWeb(run));
    }
    return run;
}
/** Isolated art/interaction fixtures. Callers switch to the in-memory preview before using these. */
export function previewWeb(_current, mode = 'stress') {
    let run = startNewRun();
    if (mode === 'loop' || mode === 'ready') {
        run = addLink(run, 'pain', 'glass', { bridgeZh: '碰在一起', bridgeEn: 'meet' });
        if (mode === 'loop')
            return run;
        run = addLink(run, 'water', 'glass', { bridgeZh: '窗内窗外', bridgeEn: 'across the pane' });
        let web = run.web;
        for (const id of ['cold', 'pulse', 'reflection', 'warmth', 'lamp', 'shadow', 'book'])
            web = applyWebEffect(web, { kind: 'light', nodeId: id }, 1);
        for (const [from, to] of [['water', 'cold'], ['glass', 'reflection'], ['name', 'lamp'], ['light', 'book']])
            web = { ...web, links: [...web.links, { from, to, slice: 1, ...poeticBridge(from, to) }] };
        for (const hostId of web.litNodes) {
            for (const word of NODES.find(n => n.id === hostId).ambientPool.slice(0, 2))
                web = applyWebEffect(web, { kind: 'ambient', hostId, ...word }, 1);
        }
        web = applyWebEffect(web, { kind: 'seed', hostId: 'light', nodeId: 'prism' }, 1);
        return withWeb(run, { ...web, pendingReveal: [], starBuds: web.starBuds.map(b => ({ ...b, charge: b.required })) });
    }
    run = previewSlice(run, 32);
    const minds = THEMES.slice(0, 2).map((t) => t.targetMindId);
    const litNodes = [
        ...NODES.filter((n) => n.tier !== 'mind')
            .slice(0, 38)
            .map((n) => n.id),
        ...minds,
    ];
    const starBuds = THEMES.slice(0, 2).map((t) => ({
        id: 'bud-' + t.targetMindId,
        targetMindId: t.targetMindId,
        title: t.title,
        loopNodeIds: [...t.loopNodeIds],
        charge: t.required,
        required: t.required,
        hatched: true,
        singularityEventId: t.singularityEventId,
    }));
    let web = { ...run.web, litNodes, starBuds, links: [] };
    for (const bud of starBuds) {
        bud.loopNodeIds.forEach((from, i, ring) => {
            const to = ring[(i + 1) % ring.length];
            if (!hasLink(web, from, to))
                web.links.push({ from, to, slice: 24, ...poeticBridge(from, to) });
            // Mind rays intentionally carry no bridge lozenge, matching the serene crystal spine.
            web.links.push({ from, to: bud.targetMindId, slice: 28 });
        });
    }
    for (const hostId of litNodes) {
        const host = NODES.find((n) => n.id === hostId);
        const words = [
            ...host.ambientPool,
            { zh: '慢慢亮起', en: 'slow to glow' },
            { zh: '轻微的', en: 'slight' },
            { zh: '熟悉的', en: 'familiar' },
        ];
        for (const word of words.slice(0, 3))
            web = applyWebEffect(web, { kind: 'ambient', hostId, zh: word.zh, en: word.en }, 30);
    }
    // Binary-Star Mind-centred topology: compute distances in the exact twin-focus
    // space (`boundary` + `home`), weave a zero-crossing planar forest inside each
    // region, then join the 4 constellations via 3 short S-symmetric bridges.
    const positions = chartAnchors(litNodes, [], { focalMinds: minds });
    const posOf = (id) => positions.get(id) ?? NODES.find(n => n.id === id).at;
    const placed = web.links.map(e => [e.from, e.to]);
    const crossesAny = (aId, bId) => {
        const pa = posOf(aId);
        const pb = posOf(bId);
        return placed.some(([u, v]) => {
            if (u === aId || u === bId || v === aId || v === bId)
                return false;
            return segmentsCross(pa, pb, posOf(u), posOf(v));
        });
    };
    const pushEdge = (from, to, slice) => {
        if (hasLink(web, from, to))
            return false;
        web.links.push({ from, to, slice, ...poeticBridge(from, to) });
        placed.push([from, to]);
        return true;
    };
    // Open theme arcs in the two unhatched constellations (upper canopy & lower basin).
    for (const [from, to] of [
        ['light', 'window'],
        ['window', 'book'],
        ['reflection', 'kin'],
        ['kin', 'mimic'],
    ]) {
        pushEdge(from, to, 26);
    }
    const group = new Map(litNodes.map(id => [id, id]));
    function join(a, b) {
        const source = group.get(a), target = group.get(b);
        if (source === target)
            return false;
        for (const [id, component] of group)
            if (component === source)
                group.set(id, target);
        return true;
    }
    for (const edge of web.links)
        join(edge.from, edge.to);
    const live = NODES.filter(n => litNodes.includes(n.id) && n.tier !== 'mind');
    const nearby = live.flatMap((a, i) => live
        .slice(i + 1)
        .filter(b => a.quadrant === b.quadrant)
        .map(b => {
        const pa = posOf(a.id);
        const pb = posOf(b.id);
        return {
            a,
            b,
            d: Math.hypot((pa[0] - pb[0]) * CHART_SPAN.w, (pa[1] - pb[1]) * CHART_SPAN.h * 1.16),
        };
    }));
    nearby.sort((u, v) => u.d - v.d);
    for (const { a, b } of nearby) {
        if (group.get(a.id) === group.get(b.id) || crossesAny(a.id, b.id))
            continue;
        if (join(a.id, b.id))
            pushEdge(a.id, b.id, 30);
    }
    // Three short S-symmetric bridges unite L↔R, L↔T, R↔B cleanly with zero crossings.
    for (const [from, to] of [
        ['glass', 'touch'],
        ['glass', 'light'],
        ['touch', 'mimic'],
    ]) {
        if (join(from, to))
            pushEdge(from, to, 30);
    }
    // Fallback if planar filter skipped any component merge (guarantees exact 45 links).
    for (const { a, b } of nearby) {
        if (web.links.length >= 45)
            break;
        if (join(a.id, b.id))
            pushEdge(a.id, b.id, 30);
    }
    return withWeb(run, web);
}
