import { FIRST_MEETING, familiarSense } from "./nursery-memory.js";
import { meetingScript } from "./nursery-encounter.js";
import { choiceKnot, currentKnot, decisionKnot, nextKnotStage } from "./waning.js";
import { liveAnchors } from "./profile-v3.js";
import { currentName, liveEdges, liveStar, liveStars, starMetrics } from "./concept-graph.js";
import { RETURN_EVENT } from "./event-director.js";
import { activeCatalysts } from "./growth.js";
import { actionProblem } from "./action-cost.js";
import { fruitScene } from "./fruits.js";
import { drawOutingItem, itemTarget } from "./outings.js";
import { itemScene, outingScene, withOutingFrame } from "./outing-scenes.js";
import { roomScript } from "./scripts.js";
import { ROOM_NAMES, ROOMS } from "./state.js";
import { seasonalStudy } from "./studies.js";
import { latePresentation, waningScript } from "./waning-scenes.js";
// Preview and reservation must both use the hydration before the pool refill.
export function insightLocation(run, source) {
    const special = run.turn?.special;
    if (special && source?.id === (special.kind === 'bud' ? special.budId : special.coreId)) {
        return run.turn?.specialLocation ?? { kind: 'window' };
    }
    let room;
    if (source && 'parentAnchors' in source) {
        const anchors = liveAnchors(run.web, source);
        const places = anchors.map(node => node.place).filter(p => p !== 'pool' && p !== 'outing');
        room = places.find(p => !actionProblem(run, { kind: 'room', room: p })) ?? places[0];
    }
    else if (source?.fruitId && source.fruitId !== 'boundary') {
        room = source.fruitId === 'identity' ? 'support' : 'living';
    }
    if (room) {
        if (!actionProblem(run, { kind: 'room', room }))
            return { kind: 'room', room };
        if (!actionProblem(run, { kind: 'room', room: 'wetdeck' }))
            return { kind: 'room', room: 'wetdeck' };
    }
    return { kind: 'window' };
}
export function sceneFocus(run) {
    const turn = run.turn;
    const target = turn.target === 'bud_insight' || turn.target === 'core_reunion'
        ? turn.specialLocation?.kind === 'room' ? turn.specialLocation.room : 'pool'
        : turn.target;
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
        if (item.source === 'scene' || run.recognitions?.some(r => r.itemId === item.id))
            return [];
        const tags = [item.id, item.kind, ...item.tags];
        const targetId = itemTarget(item);
        const seed = seeds.find(entry => (!targetId || entry.targetKnowledgeId === targetId) && entry.triggerItems?.some(tag => tags.includes(tag)));
        return seed ? [{ item, seed }] : [];
    });
    return {
        runIndex: run.runIndex, slice: run.slice, cycle: run.cycle, actionTarget: target, air: run.air, outing: turn.outing ?? null,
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
    if (turn.special && turn.specialLocation)
        return turn.specialLocation;
    const { script, target, outing } = turn;
    // A waning script can take the stage in place of the selected action.
    if (script?.id.startsWith('wane-') || (cycle >= 7 && script?.id === RETURN_EVENT))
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
    if (turn.target === 'pool' && !turn.finale && !turn.script?.id.startsWith('wane-'))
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
    const name = bud?.concept.name ?? (core && currentName(core.name));
    if (!name)
        return null;
    const anchors = liveAnchors(run.web, core);
    const related = bud?.parentIds.find(id => liveStar(run.web, id)) ??
        anchors[0]?.id ?? 'water';
    const location = run.turn?.specialLocation ?? { kind: 'window' };
    if (bud?.fruitId)
        return fruitScene(bud, bud.fruitId, location, run.turn?.voice);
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
                    { speaker: 'yuma', text: '你刚才停住的时候，想到什么了？', expression: 'curious', body: 'peek' },
                    { speaker: 'lutie', text: `……${name}。原来它们，连在一起。`, expression: 'sparkle', body: 'open', pulse: true, glow: 'bright' },
                ],
            },
            {
                label: '轻轻念出这个正在成形的词',
                nodeId: related,
                hint: '隔着玻璃把声音借给她',
                snapshotQuote: `……${name}。这个声音，刚刚好。`,
                effects: [],
                then: [
                    { speaker: 'yuma', text: `像是「${name}」，对吗？`, expression: 'curious', body: 'peek' },
                    { speaker: 'lutie', text: `……${name}。这个声音，刚刚好。`, expression: 'happy', body: 'nod', pulse: true, glow: 'warm' },
                ],
            },
        ];
        return {
            id: bud.eventId,
            where: '顿悟',
            beats: [
                { speaker: 'inner', text: opening, expression: 'curious', body: 'sway', glow: 'soft' },
                { speaker: 'lutie', text: `……${parents[0] ?? '那边'}，和刚才不一样了。在发光。`, expression: 'puzzled', body: 'peek' },
                { speaker: 'inner', text: `我没有打断水流，只把笔搁在手记旁，等她把${parentText}拼成自己的词。`, choices },
            ],
            close: [
                { speaker: 'inner', text: `新凝成的微光在她额前停留了片刻，才缓缓沉进透明的伞盖。`, expression: 'happy', body: 'sway', glow: 'soft' },
                { speaker: 'inner', text: `我在空白页角写下「${name}」，墨迹干得很慢。` },
            ],
            journal: { entry: [opening, `她自己说出了「${name}」，那一瞬水里的光比平时更亮。`] },
        };
    }
    const names = anchors.slice(0, 2).map(node => currentName(node.name));
    const anchorText = names.length ? `「${names.join('」「')}」` : '几颗熟悉的星点';
    const place = location.kind === 'room' ? ROOM_NAMES[location.room] : '观察窗';
    const opening = location.kind === 'room'
        ? `在${place}，她忽然慢了半拍。说到${anchorText}的时候，我也下意识地停了下来。`
        : `池底忽然静了一拍。${anchorText}之间浮起一缕极轻的旧光，像某个尚未说出口的回声。`;
    const choices = [
        {
            label: '等她把刚才的动作做完', nodeId: related, hint: '把下一步交给她',
            snapshotQuote: '……嗯。这样就对了。', effects: [],
            then: [
                { speaker: 'inner', text: '我没有催她。她慢慢抬起指尖，沿着那点光走完了剩下的半圈。' },
                { speaker: 'lutie', text: '……嗯。这样就对了。', expression: 'happy', body: 'nestle', glow: 'warm' },
            ],
        },
        {
            label: '轻声唤她的名字', nodeId: related, hint: '用声音接住那点熟悉感',
            snapshotQuote: '你刚才……也停了一下。', effects: [],
            then: [
                { speaker: 'yuma', text: '露缇？' },
                { speaker: 'lutie', text: '你刚才……也停了一下。', expression: 'humble', body: 'nod', glow: 'bright' },
            ],
        },
    ];
    return {
        id: 'reunion-' + core.id, where: place + ' · 重逢',
        beats: [
            { speaker: 'inner', text: opening, expression: 'curious', body: 'pause', glow: 'soft' },
            { speaker: 'lutie', text: '……等等。刚才那一下，好像在哪里见过。', expression: 'puzzled', body: 'peek' },
            { speaker: 'inner', text: '她微微偏过头，指尖那一点光还停在半空。', choices },
        ],
        close: [{ speaker: 'inner', text: '那点熟悉的微光重新落稳在她身边。', expression: 'happy', glow: 'warm' }],
        journal: { entry: [opening, `我在手记上写下「${name}」。`] },
    };
}
function welcomeScene(run, ctx) {
    const first = run.turn?.eventId === RETURN_EVENT;
    const item = run.items.find(entry => entry.id === run.turn?.presentedItemId);
    const sameDay = run.items.find(entry => entry.mode === 'solo')?.slice === run.slice;
    const sense = familiarSense(run, item?.id);
    const opening = first
        ? (sameDay ? '门锁轻响。她朝着我的脚步靠过来，身上的光一闪一闪。' : '脚步声停下来。她朝我靠了靠，像上次等我回来时那样。')
        : sense ? '我把缸边的旧物递到她面前。' + sense + '她的指尖动了动，像是早就碰见过。'
            : item?.source === 'scene' ? '我把那天留下的「' + item.name + '」取了出来。' + item.sensory
                : '我拿出了带回来的小物件。她转过头，等我把它挪近。';
    const nodeId = first && liveStar(run.web, 'pulse') ? 'pulse' : ctx.focus1HopSubgraph.focus || 'water';
    const options = [];
    function option(id, label, text) {
        options.push({ id, label, hint: '', nodeId, effects: [], snapshotQuote: text,
            then: [{ speaker: 'inner', text }] });
    }
    if (item && (item.source === 'scene' || run.recognitions?.some(r => r.itemId === item.id))) {
        option('revisit', '和她再看看「' + item.name + '」', '她轻轻碰了碰「' + item.name + '」。' + (item.sensory ?? ''));
    }
    else if (item) {
        const show = item.source === 'nursery' ? '告诉她这件东西的名字' : '陪她认一认「' + item.name + '」';
        const noticed = item.source === 'nursery' ? '我在她手边说出「' + item.name + '」。她低头摸了摸，又慢慢念了一遍。'
            : '我说出名字。她又辨认了一遍，轻轻点头。';
        if (first)
            option('welcome-both', '告诉她我会回来，再' + show, '等她的光稳下来，' + noticed);
        option('notice-item', show, noticed);
    }
    if (first)
        option('welcome-soothe', '告诉她我回来了，陪她缓一缓', '我又走了两步。她跟着这两声轻响，慢慢松开了手。');
    option('wait', '先在一旁坐一会儿', '我坐在她看得见的地方，听水声一下一下响。');
    return {
        id: first ? RETURN_EVENT : 'notice-keepsake', where: first ? '门重新打开的时候' : '信物观察',
        beats: [{ speaker: 'inner', expression: 'curious', text: opening },
            ...(first && sameDay && !run.proactiveGreetSlots?.outing ? [{
                    speaker: 'lutie', expression: 'calm', text: '……回来了。'
                }] : []),
            { speaker: 'inner', text: '她的目光停在我手边。', choices: options }],
        close: [{ speaker: 'inner', text: '我们又一起待了一会儿。' }],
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
function knotOptions(id) {
    const keep = '她把散开的微光收了回来，在我的指腹下停了很久。';
    const release = '我松开手。那点光顺着水纹慢慢散开，水面安静下来。';
    return [
        { id: 'knot-keep', knot: 'keep', knotStage: 'commit', label: '只留住最要紧的那一小块，一起守着', hint: '把执念收轻，定下这枚小锚点', nodeId: id,
            effects: [], snapshotQuote: keep, then: [{ speaker: 'inner', text: keep }] },
        { id: 'knot-release', knot: 'release', knotStage: 'commit', label: '把那些旧事交给我记着，你先松开手', hint: '接住她的担心，陪她真正放下', nodeId: id,
            effects: [], snapshotQuote: release, then: [{ speaker: 'inner', text: release }] },
    ];
}
function knotProbeOptions(id) {
    const keep = '我顺着她刚才停住的地方，试着陪她再把那一小段接起来。';
    const release = '我让她先把紧绷的手松一松，别再硬把整件事往心里塞。';
    return [
        { id: 'knot-probe-keep', knot: 'keep', knotStage: 'probe', label: '顺着她卡住的地方，试着陪她留住', hint: '先往留住的方向聊聊，听她怎么说', nodeId: id,
            effects: [], snapshotQuote: keep, then: [{ speaker: 'inner', text: keep }] },
        { id: 'knot-probe-release', knot: 'release', knotStage: 'probe', label: '劝她先停下手，不必再硬攥着', hint: '先往放下的方向试探，听听她的顾虑', nodeId: id,
            effects: [], snapshotQuote: release, then: [{ speaker: 'inner', text: release }] },
    ];
}
export function withKnotChoices(run, script, decisions = run.turn?.decisions) {
    const id = run.turn?.anchor?.nodeId;
    const last = script.beats.at(-1);
    if (!last?.choices)
        return script;
    if (!id || currentKnot(run)?.nodeId !== id) {
        if (!last.choices.some(c => c.knot || c.knotStage))
            return script;
        const cleaned = last.choices.map(({ knot: _knot, knotStage: _stage, ...rest }) => rest);
        return { ...script, beats: [...script.beats.slice(0, -1), { ...last, choices: cleaned }] };
    }
    const decided = decisions?.some(d => decisionKnot(d) !== undefined);
    const raw = last.choices;
    const rest = raw.filter(c => !choiceKnot(c));
    if (decided) {
        const choices = rest.length ? rest : [{ label: '陪她坐一会儿', hint: '' }];
        return { ...script, beats: [...script.beats.slice(0, -1), { ...last, choices }] };
    }
    const stage = nextKnotStage(run, decisions) ?? 'probe';
    const [fallbackKeep, fallbackRelease] = stage === 'probe' ? knotProbeOptions(id) : knotOptions(id);
    const writerKeep = raw.find(c => choiceKnot(c) === 'keep');
    const writerRelease = raw.find(c => choiceKnot(c) === 'release');
    const keep = writerKeep
        ? { ...writerKeep, id: stage === 'probe' ? 'knot-probe-keep' : 'knot-keep', knot: 'keep', knotStage: stage, nodeId: id }
        : fallbackKeep;
    const release = writerRelease
        ? { ...writerRelease, id: stage === 'probe' ? 'knot-probe-release' : 'knot-release', knot: 'release', knotStage: stage, nodeId: id }
        : fallbackRelease;
    const choices = [keep, release, ...rest.slice(0, 1)];
    return { ...script, beats: [...script.beats.slice(0, -1), { ...last, choices }] };
}
function anchorScene(run) {
    const turn = run.turn;
    const { nodeId, itemId } = turn.anchor;
    const item = run.items.find(i => i.id === itemId);
    const node = run.web.nodes[nodeId];
    const knot = currentKnot(run);
    const facing = knot?.nodeId === nodeId;
    const cue = item ? '我把' + item.name + '带到水边。' : '我在水边坐下，想起了「' + currentName(node.name) + '」。';
    const notice = facing ? '明明还想留住，身体却越来越装不下。她一次次把散开的光拢到胸口。'
        : node.frozenSlice ? '她像是摸到了一小片冰，指尖停在那里，没有叫出名字。' : '一点熟悉的亮色从水底浮上来。';
    const rest = '我陪着她，等那圈细小的水纹慢慢停下来。';
    const wait = { label: facing ? '再陪她坐一会儿' : '把掌心留在她身边', hint: facing ? '暂不决定，本潮照常落下' : '完成本场后生效',
        nodeId, effects: [], snapshotQuote: rest, then: [{ speaker: 'inner', text: rest }] };
    return { id: 'anchor-' + nodeId, where: turn.target === 'office' ? '观察室' : turn.target === 'wetdeck' ? '浅水台' : '观察窗',
        beats: [{ speaker: 'inner', text: cue }, { speaker: 'inner', text: notice, expression: 'teary', choices: facing ? [...knotOptions(nodeId), wait] : [wait] }],
        close: [{ speaker: 'inner', text: '水面映着两个人的影子。' }], journal: { entry: cue + notice } };
}
export function prepareScene(state) {
    const ctx = sceneContext(state.run);
    if (state.run.turn?.anchor)
        return anchorScene(state.run);
    if (state.run.turn?.special) {
        const scene = specialScene(state);
        if (!scene || state.run.turn.eventId !== RETURN_EVENT)
            return scene;
        return { ...scene, beats: [{ speaker: 'inner', expression: 'calm',
                    text: '门重新打开的时候，她朝脚步声靠了过来。我在她身边停了一会儿。' }, ...scene.beats] };
    }
    const { run } = state;
    if (run.nurseryMemory && run.turn?.eventId === FIRST_MEETING)
        return meetingScript(run);
    const inherited = run.items.some(item => item.source === 'nursery' && item.id === run.turn?.presentedItemId);
    if (run.turn?.eventId === RETURN_EVENT || (!run.turn?.rules && run.turn?.presentedItemId && (!ctx.catalyst || inherited))) {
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
    const load = run.unresolvedLoads.find(load => load.source !== 'waning_knot');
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
export const CLOSE_SCENE_LABEL = '合上手记';
export function sceneRecordTitle(label, decisions, episodes) {
    const trimmed = (label || '').trim();
    if (trimmed && trimmed !== CLOSE_SCENE_LABEL)
        return label;
    const titles = (episodes ?? []).map(ep => (ep.title || '').trim()).filter(Boolean);
    if (titles.length)
        return titles.join(' · ');
    if (decisions) {
        for (let i = decisions.length - 1; i >= 0; i--) {
            const text = (decisions[i]?.label || '').trim();
            if (text && text !== CLOSE_SCENE_LABEL)
                return text;
        }
    }
    return '静潮留档';
}
export const defaultSceneClosing = {
    kind: 'close', beats: [{ speaker: 'inner', text: '我又陪她待了一会儿，才把这一页轻轻翻过去。' }],
    snapshotQuote: '我们一起待了一会儿。', journal: { entry: '我收起记录时，她还停在我身边。' }, settlement: {},
};
