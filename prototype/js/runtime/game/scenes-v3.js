import { liveEdges, liveStar, liveStars, starMetrics } from "./concept-graph.js";
import { RETURN_EVENT } from "./event-director.js";
import { activeCatalysts } from "./growth.js";
import { drawOutingItem } from "./outings.js";
import { itemScene, outingScene, withOutingFrame } from "./outing-scenes.js";
import { roomScript } from "./scripts.js";
import { ROOMS } from "./state.js";
import { seasonalStudy } from "./studies.js";
import { latePresentation, waningScript } from "./waning-scenes.js";
export function sceneFocus(run) {
    const turn = run.turn;
    const target = turn.target === 'bud_insight' || turn.target === 'core_reunion' ? 'pool' : turn.target;
    const preferred = target === 'outing' ? turn.outing?.mode === 'solo' ? 'pulse' : 'water' : ROOMS[target].focus;
    const focus = liveStar(run.web, preferred)?.id ?? liveStars(run.web)[0]?.id ?? '';
    return { target, focus };
}
export function sceneContext(run) {
    const turn = run.turn;
    const { target, focus } = sceneFocus(run);
    const live = liveStars(run.web);
    const edges = liveEdges(run.web);
    const nodes = [...new Set([focus, ...edges.filter(edge => edge.ends.includes(focus)).flatMap(edge => edge.ends)])].slice(0, 6);
    const seeds = activeCatalysts(run.web).flatMap(sat => sat.attachment.kind === 'star' && sat.catalyst ? [{
            id: sat.id, hostId: sat.attachment.starId, targetKnowledgeId: sat.catalyst.targetId, zh: sat.name,
            triggerRooms: [...sat.catalyst.rooms], triggerItems: [...sat.catalyst.itemTags], promoted: false,
        }] : []);
    const items = run.items.map(item => ({ ...item, at: [...item.at], tags: [...item.tags] }));
    const selected = turn.itemId ? items.filter(item => item.id === turn.itemId)
        : turn.presentedItemId === null ? [] : items.filter(item => item.room === target);
    const [catalyst] = selected.flatMap(item => {
        const tags = [item.id, item.kind, ...item.tags];
        const seed = seeds.find(entry => entry.triggerItems?.some(tag => tags.includes(tag)));
        return seed ? [{ item, seed }] : [];
    });
    return {
        slice: run.slice, cycle: run.cycle, actionTarget: target, air: run.air, outing: turn.outing ?? null,
        catalyst: target === 'outing' || turn.rules === 'narrative' ? null : catalyst ?? null,
        vitals: { ...run.vitals }, caseRecalled: run.caseRecalled,
        activeMinds: live.filter(node => starMetrics(run.web, node.id).isMind).map(node => node.id),
        knownWhitelist: live.map(node => node.id), activeSeeds: turn.rules === 'narrative' ? [] : seeds.filter(seed => nodes.includes(seed.hostId)), ambientSats: [], singularity: null,
        focus1HopSubgraph: {
            focus, nodes, links: edges.filter(edge => edge.ends.every(id => nodes.includes(id))).map(edge => ({
                from: edge.ends[0], to: edge.ends[1], slice: 0, bridgeZh: edge.bridgeZh, bridgeEn: edge.bridgeEn,
            })),
        },
        extinguishedThisSlice: [...(run.lastDecay?.extinguishedNodeIds ?? [])],
        extinguishedNodes: Object.values(run.web.nodes).filter(node => !node.alive).map(node => node.id),
        heldItems: items,
    };
}
export function sceneLocation(turn, cycle = 0) {
    if (turn.finale)
        return turn.finale.location;
    const { script, target, outing } = turn;
    // A waning script can take the stage in place of the selected action.
    if (script?.id.startsWith('wane-') || (cycle >= 7 && target in ROOMS && (!script || turn.eventId === RETURN_EVENT)))
        return { kind: 'window' };
    if (target === 'outing') {
        return outing?.mode === 'carry' && script?.id === 'outing-' + outing.dest + '-carry'
            ? { kind: 'outing', dest: outing.dest } : { kind: 'window' };
    }
    if (target === 'pool' || target === 'bud_insight' || target === 'core_reunion')
        return { kind: 'window' };
    return { kind: 'room', room: target };
}
// Both the default observation window and main pool visits view Lutie through the curved glass pane.
export function scenePlace({ turn, cycle }) {
    if (!turn)
        return 'window';
    const shot = sceneLocation(turn, cycle);
    if (shot.kind === 'room')
        return shot.room;
    if (shot.kind === 'outing')
        return shot.dest;
    if (turn.target === 'pool' && !turn.finale && cycle < 7 && !turn.script?.id.startsWith('wane-'))
        return 'pool';
    return 'window';
}
export function hasObservationGlass(run) {
    const place = scenePlace(run);
    return place === 'window' || place === 'pool';
}
export function sceneSelection(script, index) {
    if (index == null || !script)
        return undefined;
    const choices = script.beats.at(-1)?.choices;
    return index === choices?.length ? script.exitChoice : choices?.[index];
}
export function sceneBeats(script, choice) {
    const beats = choice ? [...script.beats, ...(choice.then ?? []), ...(script.close ?? [])] : script.beats;
    return beats.map(({ choices: _choices, ...beat }) => beat);
}
function specialScene(state) {
    const { run, profile } = state;
    const special = run.turn?.special;
    if (!special)
        return null;
    const bud = special.kind === 'bud' ? run.web.buds.find(entry => entry.id === special.budId) : undefined;
    const core = special.kind === 'reunion' ? profile.cabinet.find(entry => entry.id === special.coreId) : undefined;
    const name = bud?.concept.name ?? core?.name;
    if (!name)
        return null;
    const live = liveStars(run.web);
    const related = bud?.parentIds.find(id => liveStar(run.web, id)) ??
        live.find(node => core?.parentAnchors.includes(node.semanticKey))?.id ?? 'water';
    if (bud) {
        const parents = bud.parentIds.map(id => liveStar(run.web, id)?.name).filter((v) => !!v).slice(0, 3);
        const parentText = parents.length >= 2 ? `「${parents.join('」与「')}」` : parents[0] ? `「${parents[0]}」` : '几道微弱的光丝';
        const opening = bud.theme || `水底的折射慢了下来，${parentText}在她伞缘下悄悄合拢成一粒新光。`;
        const choices = [
            {
                label: '顺着那束合拢的光问下去',
                nodeId: related,
                hint: '把正在成形的念头留给她自己说出来',
                snapshotQuote: `……${name}。原来它们，连在一起。`,
                effects: [],
                then: [
                    { speaker: 'yuma', text: '你刚才停住的时候，想到什么了？', expression: 'curious', body: 'peek', glassTouch: { active: true, press: 0.78 } },
                    { speaker: 'lutie', text: `……${name}。原来它们，连在一起。`, expression: 'sparkle', body: 'open', pulse: true, glow: 'bright', glassTouch: { active: true, press: 0.92 } },
                ],
            },
            {
                label: '轻轻念出这个正在成形的词',
                nodeId: related,
                hint: '隔着玻璃把声音借给她',
                snapshotQuote: `……${name}。这个声音，刚刚好。`,
                effects: [],
                then: [
                    { speaker: 'yuma', text: `像是「${name}」，对吗？`, expression: 'curious', body: 'nod', glassTouch: { active: true, press: 0.82 } },
                    { speaker: 'lutie', text: `……${name}。这个声音，刚刚好。`, expression: 'happy', body: 'nestle', pulse: true, glow: 'warm', glassTouch: { active: true, press: 0.9 } },
                ],
            },
        ];
        return {
            id: bud.eventId,
            where: '顿悟',
            beats: [
                { speaker: 'inner', text: opening, expression: 'curious', body: 'sway', glow: 'soft' },
                { speaker: 'lutie', text: `……${parents[0] ?? '那边'}，和刚才不一样了。在发光。`, expression: 'puzzled', body: 'peek', glassTouch: { active: true, press: 0.74 } },
                { speaker: 'inner', text: `我没有打断水流，只把笔搁在手记旁，等她把${parentText}拼成自己的词。`, expression: 'curious', body: 'pause', choices },
            ],
            close: [
                { speaker: 'inner', text: `新凝成的微光在她额前停留了片刻，才缓缓沉进透明的伞盖。`, expression: 'happy', body: 'sway', glow: 'soft' },
                { speaker: 'inner', text: `我在空白页角写下「${name}」，墨迹干得很慢。`, expression: 'calm', body: 'rest' },
            ],
            journal: { entry: [opening, `她自己说出了「${name}」，那一瞬水里的光比平时更亮。`] },
        };
    }
    const anchors = live.filter(node => core?.parentAnchors.includes(node.semanticKey)).map(node => node.name).slice(0, 2);
    const anchorText = anchors.length ? `「${anchors.join('」「')}」` : '几颗熟悉的星点';
    const opening = `池底忽然静了一拍。${anchorText}之间浮起一缕极轻的旧光，像某个尚未说出口的回声。`;
    const choices = [
        {
            label: '把手掌贴回她停住的位置',
            nodeId: related,
            hint: '用温度接住那点熟悉感',
            snapshotQuote: `……${name}。以前，是不是也这样？`,
            effects: [],
            then: [
                { speaker: 'inner', text: '我隔着玻璃贴住她指尖落下的地方，水温顺着掌心微微回暖。', expression: 'curious', body: 'peek', glassTouch: { active: true, press: 0.88 } },
                { speaker: 'lutie', text: `……${name}。以前，是不是也这样？`, expression: 'sparkle', body: 'nestle', pulse: true, glow: 'warm', glassTouch: { active: true, press: 0.94 } },
            ],
        },
        {
            label: '轻声唤出那枚熟悉的词',
            nodeId: related,
            hint: '把旧日留影轻轻放回水里',
            snapshotQuote: `……${name}。我好像，一直记得。`,
            effects: [],
            then: [
                { speaker: 'yuma', text: `「${name}」——听起来耳熟吗？`, expression: 'puzzled', body: 'nod', glassTouch: { active: true, press: 0.8 } },
                { speaker: 'lutie', text: `……${name}。我好像，一直记得。`, expression: 'happy', body: 'open', pulse: true, glow: 'bright', glassTouch: { active: true, press: 0.9 } },
            ],
        },
    ];
    return {
        id: 'reunion-' + core.id,
        where: '重逢',
        beats: [
            { speaker: 'inner', text: opening, expression: 'curious', body: 'pause', glow: 'soft' },
            { speaker: 'lutie', text: '……等等。刚才那一下，好像在哪里见过。', expression: 'puzzled', body: 'peek', glassTouch: { active: true, press: 0.84 } },
            { speaker: 'inner', text: '她没有退开，只是偏过头，安静地隔着玻璃端详我的手。', expression: 'calm', body: 'sway', choices },
        ],
        close: [
            { speaker: 'inner', text: `那点跨越潮汐的微光重新落稳在她身边，像从来没有离开过。`, expression: 'happy', body: 'nestle', glow: 'warm' },
            { speaker: 'inner', text: `我合上手记，把「${name}」重返水中的时刻留在了这一页。`, expression: 'calm', body: 'rest' },
        ],
        journal: { entry: [opening, `在重逢的片刻里，她重新认出了「${name}」。`] },
    };
}
function welcomeScene(run, ctx) {
    const first = run.turn?.eventId === RETURN_EVENT;
    const item = run.items.find(entry => entry.id === run.turn?.presentedItemId);
    const sameDay = run.items.find(entry => entry.mode === 'solo')?.slice === run.slice;
    const opening = first
        ? (sameDay ? '门锁轻响。她朝着我的脚步靠过来，身上的光一闪一闪。' : '脚步声停下来。她朝我靠了靠，像上次等我回来时那样。')
        : '我拿出了带回来的小物件。她转过头，等我把它挪近。';
    const nodeId = first && liveStar(run.web, 'pulse') ? 'pulse' : ctx.focus1HopSubgraph.focus || 'water';
    const options = [];
    function option(id, label, text) {
        options.push({ id, label, hint: '', nodeId, effects: [], snapshotQuote: text,
            then: [{ speaker: 'inner', expression: 'calm', text }] });
    }
    if (item) {
        const show = '陪她认一认「' + item.name + '」';
        const noticed = '我说出名字。她又辨认了一遍，轻轻点头。';
        if (first)
            option('welcome-both', '告诉她我会回来，再' + show, '等她的光稳下来，' + noticed);
        option('notice-item', show, noticed);
    }
    if (first)
        option('welcome-soothe', '告诉她我回来了，陪她缓一缓', '我又走了两步。她跟着这两声轻响，慢慢松开了手。');
    option('wait', '先在一旁坐一会儿', '我坐在她看得见的地方，听水声一下一下响。');
    if (run.slice === 42 && !run.caseRecalled) {
        const recall = waningScript(ctx).beats.at(-1)?.choices?.find(c => c.effects.some(e => e.kind === 'lookback'));
        if (recall)
            options.push(recall);
    }
    return {
        id: first ? RETURN_EVENT : 'notice-keepsake', where: first ? '门重新打开的时候' : '信物观察',
        beats: [{ speaker: 'inner', expression: 'curious', text: opening },
            ...(first && sameDay && !run.proactiveGreetSlots?.outing ? [{
                    speaker: 'lutie', expression: 'calm', text: '……回来了。'
                }] : []),
            { speaker: 'inner', expression: 'calm', text: '她的目光停在我手边。', choices: options }],
        close: [{ speaker: 'inner', expression: 'calm', text: '我们又一起待了一会儿。' }],
        journal: { entry: opening },
    };
}
// Only these authored actions attest to recognition or comfort in local play.
export function localCare(run) {
    const turn = run.turn;
    if (!turn?.script || turn.externalScript || turn.rules || turn.choice === null)
        return {};
    const id = turn.script.beats.at(-1)?.choices?.[turn.choice]?.id;
    const recognize = id === 'welcome-both' || id === 'notice-item' || turn.script.id.startsWith('item-');
    const relief = id === 'welcome-both' || id === 'welcome-soothe' ? 'first_solo'
        : typeof id === 'string' && id.startsWith('comfort-') ? id.slice('comfort-'.length) : undefined;
    return { recognizedItemId: recognize ? turn.presentedItemId ?? undefined : undefined,
        resolveLoadIds: relief ? [relief] : [] };
}
export function prepareScene(state) {
    const ctx = sceneContext(state.run);
    if (state.run.turn?.special) {
        const scene = specialScene(state);
        if (!scene || state.run.turn.eventId !== RETURN_EVENT)
            return scene;
        return { ...scene, beats: [{ speaker: 'inner', expression: 'calm',
                    text: '门重新打开的时候，她朝脚步声靠了过来。我在她身边停了一会儿。' }, ...scene.beats] };
    }
    const { run } = state;
    if (run.turn?.eventId === RETURN_EVENT || (!run.turn?.rules && run.turn?.presentedItemId && !ctx.catalyst)) {
        const scene = welcomeScene(run, ctx);
        return run.cycle >= 7 ? latePresentation(scene, ctx) : scene;
    }
    const trip = ctx.outing;
    const item = trip ? drawOutingItem(trip.dest, trip.mode, ctx) : null;
    const firstVisit = ctx.actionTarget !== 'outing' && !state.run.history.some(entry => entry.room === ctx.actionTarget);
    let script = ctx.cycle >= 7 ? waningScript(ctx)
        : ctx.catalyst ? itemScene(ctx.catalyst.item, ctx.catalyst.seed, ctx.actionTarget === 'outing' ? undefined : ctx.actionTarget)
            : trip && item ? outingScene(trip, item)
                : seasonalStudy(ctx, roomScript(ctx), firstVisit);
    if (trip && item)
        script = withOutingFrame(script, trip, item);
    const load = run.unresolvedLoads[0];
    if (!trip && !run.turn?.rules && load && !ctx.catalyst) {
        const last = script.beats.at(-1);
        const text = '我停下来陪她。' + load.reliefHint + '她的微光渐渐稳下来。';
        const comfort = { id: 'comfort-' + load.id, label: '陪她聊聊「' + load.label + '」', hint: load.reliefHint,
            effects: [], nodeId: ctx.focus1HopSubgraph.focus || 'water', snapshotQuote: text,
            then: [{ speaker: 'inner', expression: 'calm', text }] };
        script = { ...script, beats: [...script.beats.slice(0, -1), { ...last, choices: [...(last.choices ?? []), comfort] }] };
    }
    return ctx.cycle >= 7 ? latePresentation(script, ctx) : script;
}
export function localSceneClosing(run) {
    if (run.turn?.eventId !== RETURN_EVENT || !run.unresolvedLoads.some(load => load.id === 'first_solo')) {
        return defaultSceneClosing;
    }
    const line = '我告诉她我回来了，陪她听了一会儿脚步声。她的微光慢慢稳下来。';
    return { kind: 'close', beats: [{ speaker: 'inner', expression: 'calm', text: line }], snapshotQuote: line,
        journal: { entry: line }, settlement: { resolveLoadIds: ['first_solo'] } };
}
export const defaultSceneClosing = {
    kind: 'close', beats: [{ speaker: 'inner', expression: 'calm', text: '我又陪她待了一会儿，才把这一页轻轻翻过去。' }],
    snapshotQuote: '我们一起待了一会儿。', journal: { entry: '我收起记录时，她还停在我身边。' }, settlement: {},
};
