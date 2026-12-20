import { hasObservationGlass, sceneBeats, sceneLocation, scenePlace, sceneSelection } from "../game/scenes-v3.js";
import { endingLocation } from "../game/endings.js";
import { readStar } from "../game/view-v3.js";
import { eventById, eventPremise } from "../game/event-director.js";
import { DESTINATIONS, OUTING_MODES } from "../game/outings.js";
import { gmReliefLimit } from "../game/cognitive-load.js";
import { budCadenceStatus } from "../game/loops.js";
import { pressBand, pressLabels } from "../game/readings.js";
import { isRoom, ROOM_NAMES as rooms } from "../game/state.js";
import { sceneVoice } from "../game/cognitive-tier.js";
import { performanceMatrixFor } from "./prompts.js";
import { writerFields } from "./perception.js";
import { readMemory } from "./state-vfs.js";
export { lostWords, writerText, sceneDialogueText, presentedUnrecognizedItem, loreTextFilter, compilePhysiologyCue, compileItemSensory } from "./perception.js";
function publicBrief(brief) {
    if (!brief)
        return;
    return { focus: typeof brief.focus === 'string' ? brief.focus : undefined, direction: typeof brief.direction === 'string' ? brief.direction : undefined,
        tone: typeof brief.tone === 'string' ? brief.tone : undefined, relatedStars: Array.isArray(brief.relatedStars) ? brief.relatedStars.filter(s => typeof s === 'string') : [] };
}
export function scenePerformance(run) {
    const matrix = performanceMatrixFor(run.turn?.voice ?? sceneVoice(run));
    return hasObservationGlass(run) ? matrix
        : matrix.replace(/^  glass:.*$/m, '  当前镜头中露缇与 Yuma 之间没有观察窗，省略 glass 并让双手自然放松。');
}
export function sceneSetting(run) {
    const turn = run.turn, target = turn?.target;
    const shot = turn && sceneLocation(turn, run.cycle);
    const special = turn?.special;
    const bud = special?.kind === 'bud' ? run.web.buds.find(b => b.id === special.budId) : null;
    const place = scenePlace(run);
    const acrossGlass = hasObservationGlass(run);
    return {
        地点: shot?.kind === 'outing' ? DESTINATIONS[shot.dest] : isRoom(place) ? rooms[place] : '观察窗',
        ...(shot?.kind === 'outing' && { 舱外: true }),
        隔窗: acrossGlass, 同室: !acrossGlass && shot?.kind === 'room',
        ...(target && target !== place && target !== 'pool' && !turn.finale && Object.hasOwn(rooms, target) && { 原本想去: rooms[target] }),
        ...(bud && { 顿悟: { 念头: bud.concept.name, 主题: bud.theme, 亲星: bud.parentIds.flatMap(id => run.web.nodes[id]?.alive ? [run.web.nodes[id].name] : []) } }),
        ...(run.slice === 42 && shot?.kind === 'window' && { 池边水箱: run.caseRecalled ? 'Yuma 已在池边提起水箱回望。' : '水箱还搁在亲水台边。' }),
    };
}
function endingSetting(run, stage) {
    const choice = run.pendingEnding?.choice ?? run.turn?.finale?.choice;
    const shot = run.turn?.finale?.location ?? endingLocation(stage);
    return writerFields(run, { 标题: stage.title, 副题: stage.subtitleNode?.name, 氛围: stage.visualTheme, 语气: stage.toneGuardrail,
        地点: shot.kind === 'outing' ? DESTINATIONS[shot.dest] : shot.kind === 'room' ? rooms[shot.room] : '观察窗',
        隔窗: shot.kind === 'window', 同室: shot.kind === 'room', 舱外: shot.kind === 'outing',
        留影: stage.keySnapshots.map(s => ({ 文字: s.quote, 来源: s.source === 'fallback' ? '舞台意象' : '共同经历' })),
        封存的星: choice?.nodeIds.map(id => run.web.nodes[id]?.name), 意向: choice?.intent,
        起手: publicBrief(run.pendingEnding?.sceneBrief ?? run.turn?.sceneBrief) });
}
export const memoryUsage = Symbol('memoryUsage');
function writerMemory(memory) {
    const { 已认识的信物: _knownItems, ...common } = memory.common;
    return { [memoryUsage]: memory.used, ...common, 想起的词: memory.groups, 共同经历: memory.experiences,
        ...(memory.foreground.length && { 前景: memory.foreground }),
        身边的东西: memory.senses, 这一季说过的话: memory.whispers, 重逢: memory.familiarity };
}
export function compileWhisperContext(run, place, input, recent, coveredScenePaths) {
    const room = place || 'pool';
    const memory = readMemory(run, { whisper: room, input, recent, coveredScenePaths }, 'writer');
    return { 地点: room === 'pool' ? '观察窗' : rooms[room], ...writerMemory(memory) };
}
export function compileEndingContext({ run }, stage, input = '', recent, lens, coveredScenePaths) {
    const memory = readMemory(run, { stage, input, recent, lens, coveredScenePaths }, 'writer');
    return { ...endingSetting(run, stage), ...writerMemory(memory) };
}
export function compileRoomSceneContext(run, input = '', recent, lens, coveredScenePaths) {
    const memory = readMemory(run, { input, recent, lens, coveredScenePaths }, 'writer');
    const brief = publicBrief(run.turn?.sceneBrief);
    // A reunion brief can contain private cabinet evidence. Only current live words cross over.
    const writerBrief = run.turn?.special?.kind === 'reunion' && brief
        ? { relatedStars: memory.stars.filter(s => brief.relatedStars.includes(s.名称)).map(s => s.名称) } : brief;
    const premise = eventPremise(run);
    return { ...writerFields(run, { ...sceneSetting(run), 起手: writerBrief, ...(premise && { 现场: premise }) }), ...writerMemory(memory) };
}
export function compileWordContext(run, ids) {
    const memory = readMemory(run, { review: ids.slice(0, 1) }, 'writer');
    const stars = ids.map((id, index) => {
        const view = index === 0 ? memory : readMemory(run, { review: [id] }, 'writer');
        return { 名称: run.web.nodes[id].name, 印象: view.common.相连的印象 };
    });
    return { 星: writerFields(run, stars), 共同经历: memory.experiences, 已经想不起的词: memory.common.已经想不起的词 };
}
export function compileEventChronicle(run) {
    return readMemory(run, {}, 'writer').experiences;
}
export function gmItemContext(run) {
    return readMemory(run, {}, 'gm').items;
}
export function sceneRecap(turn) {
    if (!turn?.script)
        return;
    const chosen = sceneSelection(turn.script, turn.choice);
    const beats = sceneBeats(turn.script, chosen);
    const decisions = turn.decisions ?? [];
    return {
        轮次: Array.from({ length: decisions.length + 1 }, (_, index) => ({
            轮: index + 1,
            玩家: decisions[index - 1]?.label,
            对白: beats.slice(index ? decisions[index - 1].afterBeat + 1 : 0, decisions[index] ? decisions[index].afterBeat + 1 : undefined),
        })),
        留影: chosen?.snapshotQuote,
        手记: turn.script.journal,
    };
}
export function compileDirectorContext({ run, profile }, scope = {}) {
    const memory = readMemory(run, { ...scope, profile }, 'gm');
    const special = run.turn?.special;
    const core = special?.kind === 'reunion' ? memory.cores.find(c => c.id === special.coreId) : undefined;
    const scene = scope.stage ? endingSetting(run, scope.stage) : { ...sceneSetting(run), 起手: publicBrief(run.turn?.sceneBrief) };
    const soloThisSlice = run.items.find(i => i.mode === 'solo' && i.slice === run.slice);
    const activeEvent = !scope.season ? eventById(run.turn?.eventId) : undefined;
    const pBand = pressBand(run.vitals);
    const reliefCap = run.turn?.loadPlan?.reliefCap ?? gmReliefLimit(run.vitals);
    const pressureStatus = `${pressLabels[pBand]}（${run.vitals.press}/${run.vitals.pressCap}，底压 ${run.vitals.basePress} + 浮压 ${run.vitals.press - run.vitals.basePress}${pBand === 'strained' || pBand === 'overload' ? `；高压显著安抚上限 -${reliefCap}` : ''}）`;
    return {
        ...(run.promises?.length && { 未了事项: run.promises
                .filter(row => row.status === 'open' || row.status === 'echoed')
                .map(({ id, kind, summary, status }) => ({ id, kind, summary, status })) }),
        年: run.cycle, 切面: run.slice, 活星: memory.stars, 信物: memory.items, 经历: memory.experiences,
        ...(memory.settled.length && { 已沉淀的默契: memory.settled }),
        已有星线: memory.pairs, 待印证: memory.pending, 近期焦点: run.snapshots.slice(-3).map(s => s.nodeId),
        场景: { ...scene, ...memory.common, ...(!scope.season && { 这一季说过的话: memory.whispers }) },
        ...(core && { 晶核: core, 当下活锚点: Object.values(run.web.nodes)
                .filter(n => n.alive && core.parentAnchors.includes(n.semanticKey)).map(n => n.name) }),
        本季: {
            入场认知阶位: memory.tier, 气质: memory.persona,
            未消化心事: memory.loads, 压力状态: pressureStatus, 底压: run.vitals.basePress, 浮压: run.vitals.press - run.vitals.basePress,
            初次独行重逢: run.firstSolo,
            ...(run.turn?.loadPlan && !scope.season && { 本场负荷预期: run.turn.loadPlan }),
            备忘: memory.memo, 酝酿池: memory.brewing, 星蕾: memory.buds,
            ...(soloThisSlice?.dest && !scope.season && { 本季独行: { 目的地: DESTINATIONS[soloThisSlice.dest], 带回: soloThisSlice.name, 存放: rooms[soloThisSlice.room] } }),
            ...(activeEvent && { 本场事件: { id: activeEvent.id, 类型: activeEvent.kind === 'fixed' ? '作者固定事件（世界观切片）' : '轻度突发事件', 标题: activeEvent.title, 预告: activeEvent.teaser, 导演参考: activeEvent.brief } }),
            摇篮: memory.slots.map(slot => ({ ...slot, 晶核: memory.cores.find(c => c.id === slot.coreId && c !== core) })),
            ...(scope.season && { 增量: compileSeasonIncrement(run, memory.whispers) }),
        },
    };
}
export function compileSeasonIncrement(run, whispers = run.whispersThisSlice ?? []) {
    const entry = run.history.at(-1);
    const trip = entry?.slice === run.slice && entry.outing;
    const item = trip && run.items.find(i => i.id === entry.itemId);
    const soloItem = run.items.find(i => i.mode === 'solo' && i.slice === run.slice && i.id !== entry?.itemId);
    const outing = trip
        ? { 目的地: DESTINATIONS[trip.dest], 方式: OUTING_MODES[trip.mode], ...(item && { 带回: item.name, 存放: rooms[item.room] }) }
        : soloItem?.dest
            ? { 目的地: DESTINATIONS[soloItem.dest], 方式: OUTING_MODES.solo, 带回: soloItem.name, 存放: rooms[soloItem.room] }
            : undefined;
    const placeholders = Object.values(run.web.satellites).filter(s => {
        if (s.status !== 'attached' || s.attachment.kind !== 'star')
            return false;
        const host = run.web.nodes[s.attachment.starId];
        if (!host?.alive)
            return false;
        if (s.source === 'review')
            return run.review?.slice === run.slice && run.review.nodeId === host.id && s.name === host.name.slice(0, 110) + '的重温';
        return s.source === 'old_dream' && run.turn?.resonance?.nodeId === host.id && s.name === host.name + '的旧梦';
    });
    const alreadyPromoted = Object.values(run.web.satellites).some(s => s.status === 'promoted' && s.promotedTo && run.web.nodes[s.promotedTo]?.bornSlice === run.slice);
    const freshSatellites = new Set();
    const settlement = run.turn?.settlement;
    if (settlement) {
        for (const sat of settlement.satellites ?? [])
            freshSatellites.add(sat.concept.name);
        for (const ep of settlement.episodes ?? []) {
            for (const sat of ep.satellites ?? [])
                freshSatellites.add(sat.concept.name);
        }
    }
    const promotedLastSlice = Object.values(run.web.nodes).some(n => n.alive && n.role === 'dynamic' && n.bornSlice === run.slice - 1);
    const recentFocus = new Set(run.snapshots.slice(-3).map(s => s.nodeId));
    const scoredCandidates = [];
    if (run.cycle < 7 && !alreadyPromoted) {
        for (const sat of Object.values(run.web.satellites)) {
            if (sat.status !== 'attached' || sat.catalyst || sat.source === 'distillation')
                continue;
            const pts = sat.contribution.p + sat.contribution.k + sat.contribution.m;
            if (sat.attachment.kind === 'edge') {
                const edge = run.web.edges[sat.attachment.edgeId];
                if (!edge || edge.status !== 'live' || edge.bornSlice === undefined || edge.bornSlice >= run.slice)
                    continue;
                const [a, b] = edge.ends.map(id => run.web.nodes[id]);
                if (!a?.alive || !b?.alive)
                    continue;
                const focusBonus = recentFocus.has(a.id) || recentFocus.has(b.id) ? 6 : 0;
                scoredCandidates.push({
                    score: pts + sat.shield * 3 + 4 + focusBonus,
                    entry: { id: sat.id, 名称: sat.name, 宿主: a.name + ' — ' + b.name },
                });
            }
            else {
                const host = run.web.nodes[sat.attachment.starId];
                if (!host?.alive || freshSatellites.has(sat.name))
                    continue;
                const view = readStar(run.web, host);
                if (view.fullness.kind === 'hollow' || view.satelliteIds.length < 2)
                    continue;
                const focusBonus = recentFocus.has(host.id) ? 6 : 0;
                scoredCandidates.push({
                    score: pts + sat.shield * 3 + focusBonus,
                    entry: { id: sat.id, 名称: sat.name, 宿主: host.name },
                });
            }
        }
    }
    scoredCandidates.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
    const promotionCap = promotedLastSlice ? 3 : 10;
    const promotionCandidates = scoredCandidates.slice(0, promotionCap).map(item => item.entry);
    const cadence = run.cycle >= 7
        ? '晚年退潮期不升职主星'
        : alreadyPromoted
            ? '本季已完成升职'
            : !promotionCandidates.length
                ? '本季暂无沉淀达标的升职候选，以巩固与酝酿为主'
                : promotedLastSlice
                    ? '上季刚有伴星升职，本季以沉淀巩固为主，非极鲜明跨季回响可暂缓升职'
                    : '可从「可升职候选」中择优提议至多 1 颗沉淀概念无损升职为主星（无合适时可留空）';
    const budStatus = budCadenceStatus(run);
    const budCadence = budStatus === 'full'
        ? '待倾听星蕾已满两颗，本季留空'
        : budStatus === 'cooling'
            ? '距上次星蕾不足 4 季仍在沉淀冷却中，本季留空'
            : '仅当跨场不同经历碰撞出新层次念头时偶发凝出 1 颗，平时留空';
    return { 切面: run.slice, 新连线: Object.values(run.web.edges).filter(e => e.bornSlice === run.slice),
        ...(outing && { 外出: outing }),
        ...(trip && soloItem?.dest && { 本季独行: { 目的地: DESTINATIONS[soloItem.dest], 带回: soloItem.name, 存放: rooms[soloItem.room] } }),
        低语: whispers, 待点化: placeholders.map(s => ({ id: s.id, name: s.name, attachment: s.attachment, source: s.source })),
        可升职候选: promotionCandidates, 升职节奏: cadence, 星蕾节奏: budCadence,
        退化: run.lastDecay?.slice === run.slice ? run.lastDecay : null };
}
