import { FIRST_MEETING, lockedImpression } from "../game/nursery-memory.js";
import { compileEndingNotebook, compileRunFactSummary, compileStarGroundTruth } from "../game/chronicle.js";
import { currentKnot, isMature, knotCandidates } from "../game/waning.js";
import { sceneItemBudget } from "../game/scene-items.js";
import { liveAnchors, sealCandidates } from "../game/profile-v3.js";
import { activeStar, activeSatellite, currentName, liveStars, starMetrics } from "../game/concept-graph.js";
import { previewNextDecay } from "../game/decay-v3.js";
import { sliceTimeline } from "../game/season-v3.js";
import { hasObservationGlass, sceneBeats, sceneLocation, scenePlace, sceneSelection } from "../game/scenes-v3.js";
import { endingLocation } from "../game/endings.js";
import { readStar } from "../game/view-v3.js";
import { eventById, eventPremise } from "../game/event-director.js";
import { DESTINATIONS, itemTarget, OUTING_MODES } from "../game/outings.js";
import { gmReliefLimit } from "../game/cognitive-load.js";
import { fruitDirection, fruitName, fruitTheme } from "../game/fruits.js";
import { budCadenceStatus } from "../game/loops.js";
import { pressBand, pressLabels } from "../game/readings.js";
import { isRoom, ROOM_NAMES as rooms } from "../game/state.js";
import { sceneVoice } from "../game/cognitive-tier.js";
import { performanceMatrixFor } from "./prompts.js";
import { priorRunFilter, reunionFilter, writerFields, yumaPerspectiveFields } from "./perception.js";
import { readMemory } from "./state-vfs.js";
export { lostWords, writerText, sceneDialogueText, yumaPerspectiveText, presentedUnrecognizedItem, loreTextFilter, compilePhysiologyCue, compileItemSensory } from "./perception.js";
function publicBrief(brief) {
    if (!brief)
        return;
    return {
        focus: typeof brief.focus === 'string' ? currentName(brief.focus) : undefined,
        direction: typeof brief.direction === 'string' ? brief.direction : undefined,
        tone: typeof brief.tone === 'string' ? brief.tone : undefined,
        relatedStars: Array.isArray(brief.relatedStars) ? brief.relatedStars.filter(s => typeof s === 'string').map(currentName) : [],
    };
}
const gestures = [
    ['贴掌', /贴掌|叠掌|(?:手掌|掌心|手心).{0,6}(?:贴|叠|按)|(?:贴|叠|按).{0,6}(?:手掌|掌心|手心)/u],
    ['敲玻璃', /(?:敲|叩).{0,6}(?:玻璃|窗)|(?:玻璃|窗).{0,6}(?:敲|叩)/u],
    ['呵雾画圈', /呵.{0,5}(?:气|雾)|(?:雾|玻璃|窗).{0,8}画.{0,3}圈|画圈/u],
    ['隔窗拉钩', /拉[钩勾]|勾.{0,3}小指/u],
];
export function glassReminder(run, input = '') {
    if (!run.turn || run.turn.finale || !hasObservationGlass(run))
        return '';
    const scenes = run.snapshots.filter(m => m.location ? m.location.kind === 'window' : m.room === 'pool').slice(-2);
    const lines = scenes.map(m => [...m.replay?.beats.map(b => b.text) ?? [m.quote],
        ...m.replay?.decisions?.map(d => d.label) ?? []].join('\n'));
    const current = run.turn.decisions?.map(d => d.label).join('\n') ?? '';
    const repeated = gestures.filter(([, pattern]) => !pattern.test(input) &&
        (pattern.test(current) || lines.length === 2 && lines.every(line => pattern.test(line))));
    const avoid = repeated.slice(0, 2).map(([word]) => word);
    return avoid.length
        ? '本轮优先顺着眼前的具体话题或光线变化推进，不必重复「' + avoid.join('、') + '」（也无需在正文里反向强调未做该动作；玩家主动要求时优先）。'
        : '';
}
const styleCliches = [
    {
        pattern: /(?:这句话|这话|这句)(?:稳|我不接|接[得的]漂亮|我记下了|我收下了|我留着)|(?:这个账|这笔账)我记住了|行[，,]我认|认得实|收不回去|(?:你自己|你)掂量|我不拦|我不催|睡吧[，,]我守着|你去[，,]我跟|问别人还是问自己/gu,
        minCount: 1,
        hint: '若前文带出评判接话、记账认账或控场口吻，本轮可回到眼前具体小事直白接茬',
    },
    {
        pattern: /(?:声音|话音|尾音|语气|这句|这话).{0,6}比(?:刚才|之前|上回|上次)(?:都|还|更)?(?:稳|轻|重|平|沉|强)|声音没抖/gu,
        minCount: 1,
        hint: '若前文出现“比刚才更稳/轻/重/平”类声态刻度比较，本轮可直接写此刻的声音与动作',
    },
    {
        pattern: /(?:眼神|目光|眉梢|心口).{0,6}晃.{0,12}(?:稳|平|收)/gu,
        minCount: 1,
        hint: '若前文出现抽象部位先晃再稳的微表情套路，本轮可改写具体举动或停顿',
    },
    {
        pattern: /没有[^，。！？\n]{1,8}[，,](?:反而|只是|而是)/gu,
        minCount: 2,
        hint: '上一轮“没有A，反而/只是B”句式已出现多次，本轮可直接写实际动作',
    },
    {
        pattern: /(?:伞缘|伞帽|触须|发梢|流光)[^。！？\n]{0,8}晃/gu,
        minCount: 2,
        hint: '上一轮伞缘或发梢微晃的过渡动作已较多，本轮可直接切入神情、实动或开口',
    },
    {
        pattern: /轻轻/gu,
        minCount: 4,
        hint: '上一轮“轻轻”出现较密，本轮动词可直接落笔，不必每步都垫柔和副词',
    },
    {
        pattern: /稳稳|落定|踩稳/gu,
        minCount: 2,
        hint: '上一轮稳重类修饰出现较密，本轮可换用放、搁、停、靠等直白动词',
    },
];
export function styleCadenceReminder(run, input = '') {
    const turn = run.turn;
    if (!turn || turn.finale || !turn.script?.beats.length)
        return '';
    const beats = turn.script.beats;
    // Only check the latest performed turn so clean follow-up turns immediately drop back to zero tokens.
    const start = (turn.decisions?.at(-1)?.afterBeat ?? -1) + 1;
    const recent = beats.slice(start);
    if (!recent.length)
        return '';
    const body = recent.map(b => b.text).join('\n');
    const hints = [];
    for (const rule of styleCliches) {
        if (input && new RegExp(rule.pattern.source, 'u').test(input))
            continue;
        const count = body.match(rule.pattern)?.length ?? 0;
        if (count >= rule.minCount) {
            hints.push(rule.hint);
            if (hints.length >= 2)
                break;
        }
    }
    return hints.length
        ? '（程序自动复读检测，仅供参考；若当前戏境确有需要或属程序误判，以自然演出为准：' + hints.join('；') + '。）'
        : '';
}
export function scenePerformance(run) {
    return performanceMatrixFor(run.turn?.voice ?? sceneVoice(run), hasObservationGlass(run));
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
        ...(run.cycle === 8 && turn && !turn.finale && { 眼下的她: (turn.voice ?? sceneVoice(run)).tier >= 2
                ? '第 8 年她的身形与双手比从前明显轻薄。日常照常相处，不必每场重复描写外貌；只在对话自然涉及将来或旧习惯时，借细节呈现这份变化，不要主动把话题引向旧愿望。'
                : '第 8 年她的身形与双手更加轻薄，仍会做出熟悉的举动。不必每场重复描写外貌，按眼前能理解的小事回应。' }),
        隔窗: acrossGlass, 同室: !acrossGlass && shot?.kind === 'room',
        ...(target && target !== place && target !== 'pool' && !turn.finale && Object.hasOwn(rooms, target) && { 原本想去: rooms[target] }),
        ...(turn?.anchor && { 牵挂: run.web.nodes[turn.anchor.nodeId]?.frozenSlice
                ? '只剩触感与停顿，词已模糊，不能说出原名。' : starLabel(run, turn.anchor.nodeId),
            ...(currentKnot(run)?.nodeId === turn.anchor.nodeId && { 直面: '开场时露缇神志清醒，只是退潮后力不从心，越想紧紧守着这件事越吃力。只借眼前一件小事起手。后续以玩家的实际选择为准，已经解决的心结别再演一遍。' }) }),
        ...(bud && { 顿悟: { 念头: bud.fruitId ? fruitName(bud.fruitId) : bud.concept.name, 主题: bud.fruitId ? fruitTheme(bud.fruitId) : bud.theme, 亲星: bud.parentIds.flatMap(id => activeStar(run.web.nodes[id]) ? [starLabel(run, id)] : []) } }),
    };
}
function endingSetting(run, stage) {
    const choice = run.pendingEnding?.choice ?? run.turn?.finale?.choice;
    const cores = choice?.nodeIds.length ? sealCandidates(run, 0) : [];
    const shot = run.turn?.finale?.location ?? endingLocation(stage);
    const project = stage.stageId !== 'STILL_WATER' && stage.endingGenre ? yumaPerspectiveFields : writerFields;
    return project(run, { 标题: stage.title, 体裁: stage.endingGenre, 发言: stage.allowLutieSpeech, 演法: stage.wildStyle, 副题: stage.subtitleNode?.name, 氛围: stage.visualTheme, 语气: stage.toneGuardrail,
        地点: shot.kind === 'outing' ? DESTINATIONS[shot.dest] : shot.kind === 'room' ? rooms[shot.room] : '观察窗',
        隔窗: shot.kind === 'window', 同室: shot.kind === 'room', 舱外: shot.kind === 'outing',
        留影: stage.keySnapshots.map(s => ({ 文字: s.quote, 来源: s.source === 'fallback' ? '舞台意象' : '共同经历' })),
        封存的星: stage.stageId === 'STILL_WATER' ? [] : choice?.nodeIds.map(id => cores.find(c => c.id === id)?.core.name ?? starLabel(run, id)), 意向: choice?.intent,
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
    const notebook = stage.stageId !== 'STILL_WATER' && stage.endingGenre ? compileEndingNotebook(run, stage) : undefined;
    const context = { ...endingSetting(run, stage), ...(notebook && { 手记旧页: yumaPerspectiveFields(run, notebook) }), ...writerMemory(memory) };
    if (stage.stageId !== 'STILL_WATER' || !stage.endingGenre)
        return context;
    return { ...context, 共同经历: [], 想起的词: [], 前景: [], 重逢: [], 这一季说过的话: [], 身边的东西: [] };
}
export function writerSceneBrief(run, value, profile, drafts) {
    const brief = publicBrief(value);
    if (!brief)
        return;
    if (run.turn?.special?.kind !== 'reunion') {
        const clean = profile ? priorRunFilter(run, profile, drafts) : (s) => s;
        const result = {
            focus: clean(brief.focus ?? ''), direction: clean(brief.direction ?? ''), tone: clean(brief.tone ?? ''), relatedStars: brief.relatedStars,
        };
        return run.nurseryMemory ? writerFields(run, result) : result;
    }
    const live = liveStars(run.web).map(star => currentName(star.name));
    const clean = profile ? reunionFilter(run, profile, drafts) : () => '';
    return {
        focus: clean(brief.focus ?? ''), tone: clean(brief.tone ?? ''),
        direction: clean(brief.direction ?? '') || '一个熟悉的触感又靠近了。',
        relatedStars: brief.relatedStars.filter(name => live.includes(name)),
    };
}
function roomFocusStarIds(run, relatedStars = []) {
    const ids = [];
    if (run.turn?.anchor?.nodeId)
        ids.push(run.turn.anchor.nodeId);
    const presented = run.items.find(i => i.id === run.turn?.presentedItemId);
    const target = presented && itemTarget(presented);
    if (target && activeStar(run.web.nodes[target]))
        ids.push(target);
    for (const label of relatedStars) {
        const match = Object.values(run.web.nodes).find(n => activeStar(n) && (n.id === label || currentName(n.name) === label));
        if (match)
            ids.push(match.id);
    }
    return [...new Set(ids)];
}
function roomStarOrigins(run, relatedStars, lens = []) {
    const suppressed = lens.filter(entry => entry.mode === 'suppress');
    if (suppressed.some(entry => entry.target === 'book' && entry.id === 'memory'))
        return;
    const hidden = new Set(suppressed.filter(entry => entry.target === 'path').map(entry => entry.id));
    const visible = (id) => !hidden.has('/graph/nodes/' + id);
    const focus = roomFocusStarIds(run, relatedStars).filter(visible);
    const cores = new Set();
    if (run.cycle >= 7 && !run.turn?.finale && run.turn?.special?.kind !== 'reunion') {
        const anchors = new Set(run.waningAnchors?.map(anchor => anchor.nodeId));
        for (const node of liveStars(run.web)) {
            if (node.isInstinctBase || !visible(node.id))
                continue;
            if (anchors.has(node.id) || isMature(run.web, node.id) ||
                (node.role === 'dynamic' && starMetrics(run.web, node.id).isMind))
                cores.add(node.id);
        }
    }
    if (!focus.length && !cores.size)
        return;
    const source = hidden.size ? {
        ...run,
        snapshots: run.snapshots.filter(m => !hidden.has('/memories/' + m.id)),
        promises: run.promises?.filter(p => !hidden.has('/promises/' + p.id)),
    } : run;
    return compileStarGroundTruth(source, focus, cores);
}
export function compileRoomSceneContext(run, input = '', recent, lens, coveredScenePaths, profile) {
    const memory = readMemory(run, { input, recent, lens, coveredScenePaths, profile }, 'writer');
    const writerBrief = writerSceneBrief(run, run.turn?.sceneBrief, profile);
    const premise = eventPremise(run);
    const starOrigin = roomStarOrigins(run, writerBrief?.relatedStars, lens);
    return {
        ...writerFields(run, { ...sceneSetting(run), 起手: writerBrief, ...(premise && { 现场: premise }) }),
        ...(starOrigin && { Yuma记得的旧事: yumaPerspectiveFields(run, starOrigin) }),
        ...writerMemory(memory),
    };
}
export function compileWordContext(run, ids) {
    const memory = readMemory(run, { review: ids.slice(0, 1) }, 'writer');
    const stars = ids.map((id, index) => {
        const view = index === 0 ? memory : readMemory(run, { review: [id] }, 'writer');
        return { 名称: starLabel(run, id), 印象: view.common.相连的印象 };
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
function starLabel(run, id) {
    return currentName(run.web.nodes[id]?.name ?? id);
}
function satelliteLabel(run, id) {
    const sat = run.web.satellites[id];
    if (!sat)
        return id;
    if (sat.attachment.kind === 'star') {
        const host = starLabel(run, sat.attachment.starId);
        return host ? `${host} · ${sat.name}` : sat.name;
    }
    const edge = run.web.edges[sat.attachment.edgeId];
    const ends = edge?.ends.map(end => starLabel(run, end)).join(' — ');
    return ends ? `${ends}：${sat.name}` : sat.name;
}
function describeDecay(run, report) {
    const extinguished = new Set(report.extinguishedNodeIds);
    const survived = report.hitNodeIds.filter(id => !extinguished.has(id)).map(id => starLabel(run, id));
    return {
        切面: report.slice,
        熄灭主星: report.extinguishedNodeIds.map(id => starLabel(run, id)),
        消散伴星: report.extinguishedSatelliteIds.map(id => satelliteLabel(run, id)),
        受损未灭: survived,
        断裂星线数: report.brokenEdgeIds.length,
        ...(report.blockedId && { 护住的星: starLabel(run, report.blockedId) }),
    };
}
function compileTideSituation(game, timeline) {
    const { run } = game;
    if (run.cycle < 7)
        return undefined;
    const settledThisSlice = run.lastDecay?.slice === run.slice;
    const learnedNow = liveStars(run.web).filter(node => !node.isInstinctBase).length;
    const review = run.review?.slice === run.slice ? run.review : undefined;
    const reviewKind = review?.kind === 'guard' ? '续护 · 本潮安全' : review?.kind === 'block_lethal' ? '挡下本潮熄灭'
        : review?.kind === 'repair_body' ? '修补星体护盾'
            : '重温加固伴星护盾';
    const forecast = previewNextDecay(game);
    return {
        ...(run.tides?.version === 3 && {
            已立锚: run.waningAnchors?.map(a => a.nodeId) ?? [], 待唤醒: Object.values(run.web.nodes).filter(n => n.frozenSlice).map(n => [n.id, n.name]),
            本场携念: run.turn?.anchor, 心结: currentKnot(run), 释怀层数: run.waningReliefStacks ?? 0,
        }),
        潮次: `第 ${timeline.tideIndex}/${timeline.totalTides} 潮`,
        本季潮水: settledThisSlice ? '本季已落潮结算' : '本季潮水尚未落下（将在本场结算时冲刷）',
        留存概况: run.tides?.learned ? `后天活星 ${learnedNow}/${run.tides.learned} 颗` : `后天活星 ${learnedNow} 颗`,
        ...(review && { 本季玩家温习: `「${starLabel(run, review.nodeId)}」（${reviewKind}）` }),
        ...(forecast && {
            下潮预报: {
                目标切面: forecast.slice,
                受冲刷: forecast.hitNodeIds.map(id => starLabel(run, id)),
                将结霜: forecast.frozenNodeIds?.map(id => starLabel(run, id)),
                可能熄灭: forecast.extinguishedNodeIds.map(id => starLabel(run, id)),
                ...(forecast.blockedId && { 护星生效: starLabel(run, forecast.blockedId) }),
            },
        }),
        ...(settledThisSlice && run.lastDecay && { 本季潮损: describeDecay(run, run.lastDecay) }),
    };
}
export function compileDirectorContext({ run, profile }, scope = {}) {
    const game = { version: 3, run, profile };
    const memory = readMemory(run, { ...scope, profile }, 'gm');
    const special = run.turn?.special;
    const fruit = special?.kind === 'bud' && run.web.buds.find(b => b.id === special.budId)?.fruitId;
    const core = special?.kind === 'reunion' ? memory.cores.find(c => c.id === special.coreId) : undefined;
    const scene = scope.stage ? endingSetting(run, scope.stage) : { ...sceneSetting(run), 起手: publicBrief(run.turn?.sceneBrief) };
    const soloThisSlice = run.items.find(i => i.mode === 'solo' && i.slice === run.slice);
    const card = !scope.season ? eventById(run.turn?.eventId) : undefined;
    const activeEvent = card?.id === FIRST_MEETING && run.nurseryMemory
        ? { ...card, teaser: run.activeEventCue?.teaser, writerContext: eventPremise(run),
            brief: '用眼前的水与动作接住这一次相处。停在玩家能接手的地方，露缇只依感官回应。' }
        : card;
    const pBand = pressBand(run.vitals);
    const reliefCap = run.turn?.loadPlan?.reliefCap ?? gmReliefLimit(run.vitals);
    const pressureStatus = `${pressLabels[pBand]}（${run.vitals.press}/${run.vitals.pressCap}，底压 ${run.vitals.basePress} + 浮压 ${run.vitals.press - run.vitals.basePress}${pBand === 'strained' || pBand === 'overload' ? `；高压显著安抚上限 -${reliefCap}` : ''}）`;
    const timeline = sliceTimeline(run.slice);
    const tideSituation = compileTideSituation(game, timeline);
    return {
        周目: run.runIndex,
        ...(memory.lineage && { 周目档案: memory.lineage }),
        ...(run.promises?.length && { 未了事项: run.promises
                .filter(row => row.status === 'open' || row.status === 'echoed')
                .map(({ id, kind, summary, status }) => ({ id, kind, summary, status })) }),
        年: run.cycle, 切面: run.slice,
        时序: { 进度: timeline.progressLabel, 阶段: timeline.stageLabel, ...(timeline.nextTransition && { 跨季跃迁: timeline.nextTransition }) },
        ...(run.phase === 'web_step' && run.slice >= 32 && run.slice < 42 && { 下季心结候选: knotCandidates(run).map(k => ({
                ID: k.nodeId, 念头: starLabel(run, k.nodeId), ...(k.special && { 叩问: '明明还想留住，身体却越来越装不下。' })
            })) }),
        ...(tideSituation && { 退潮局势: tideSituation }),
        活星: memory.stars, 信物: memory.items, 经历: memory.experiences,
        ...(scope.stage && (scope.settlement || scope.stage.stageId !== 'STILL_WATER') && { 本局事实摘要: compileRunFactSummary(game, scope.stage) }),
        ...(scope.settlement && !scope.stage && !special && !run.turn?.outing && { 场内留念: sceneItemBudget(run) }),
        ...(memory.settled.length && { 已沉淀的默契: memory.settled }),
        已有星线: memory.pairs, 待印证: memory.pending, 近期焦点: run.snapshots.slice(-3).map(s => s.nodeId),
        场景: { ...scene, ...memory.common, ...(!scope.season && { 这一季说过的话: memory.whispers }) },
        ...(fruit && !scope.season && !scope.settlement && { 顿悟导演参考: fruitDirection(fruit, scenePlace(run)) }),
        ...(core && { 晶核: core, 当下活锚点: liveAnchors(run.web, core).map(n => currentName(n.name)) }),
        本季: {
            入场认知阶位: memory.tier, 气质: memory.persona,
            未消化心事: memory.loads, 压力状态: pressureStatus, 底压: run.vitals.basePress, 浮压: run.vitals.press - run.vitals.basePress,
            初次独行重逢: run.firstSolo,
            ...(run.turn?.loadPlan && !scope.season && { 本场负荷预期: run.turn.loadPlan }),
            备忘: memory.memo, ...(memory.directorSeeds?.length && { 戏剧种子: memory.directorSeeds }), 酝酿池: memory.brewing, 星蕾: memory.buds,
            ...(soloThisSlice?.dest && !scope.season && { 本季独行: { 目的地: DESTINATIONS[soloThisSlice.dest], 带回: soloThisSlice.name, 存放: rooms[soloThisSlice.room] } }),
            ...(activeEvent && { 本场事件: { id: activeEvent.id, 类型: activeEvent.kind === 'fixed' ? '作者固定事件（世界观切片）' : '轻度突发事件', 标题: activeEvent.title, 预告: activeEvent.teaser, ...(activeEvent.writerContext && { 现场背景: activeEvent.writerContext }), 导演参考: activeEvent.brief } }),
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
        if (!host || !activeStar(host))
            return false;
        if (s.source === 'review')
            return run.review?.slice === run.slice && run.review.nodeId === host.id && s.name === host.name.slice(0, 110) + '的重温';
        return s.source === 'old_dream' && run.turn?.resonance?.nodeId === host.id && s.name === host.name + '的旧梦';
    });
    const alreadyPromoted = Object.values(run.web.satellites).some(s => s.status === 'promoted' && s.promotedTo && run.web.nodes[s.promotedTo]?.bornSlice === run.slice);
    const freshSatellites = new Set();
    const settlement = run.turn?.settlement;
    if (settlement) {
        for (const child of settlement.insightCompanions ?? [])
            freshSatellites.add(child.name);
        for (const sat of settlement.satellites ?? [])
            freshSatellites.add(sat.concept.name);
        for (const ep of settlement.episodes ?? []) {
            for (const sat of ep.satellites ?? [])
                freshSatellites.add(sat.concept.name);
        }
    }
    const promotedLastSlice = Object.values(run.web.nodes).some(n => activeStar(n) && n.role === 'dynamic' && n.bornSlice === run.slice - 1);
    const recentFocus = new Set(run.snapshots.slice(-3).map(s => s.nodeId));
    const scoredCandidates = [];
    if (run.cycle < 7 && !alreadyPromoted) {
        for (const sat of Object.values(run.web.satellites)) {
            if (!activeSatellite(run.web, sat) || lockedImpression(run, sat.id) || sat.catalyst || sat.source === 'distillation')
                continue;
            const pts = sat.contribution.p + sat.contribution.k + sat.contribution.m;
            if (sat.attachment.kind === 'edge') {
                const edge = run.web.edges[sat.attachment.edgeId];
                if (!edge || edge.status !== 'live' || edge.bornSlice === undefined || edge.bornSlice >= run.slice)
                    continue;
                const [a, b] = edge.ends.map(id => run.web.nodes[id]);
                if (!a || !b || !activeStar(a) || !activeStar(b))
                    continue;
                const focusBonus = recentFocus.has(a.id) || recentFocus.has(b.id) ? 6 : 0;
                scoredCandidates.push({
                    score: pts + sat.shield * 3 + 4 + focusBonus,
                    entry: { id: sat.id, 名称: sat.name, 宿主: currentName(a.name) + ' — ' + currentName(b.name) },
                });
            }
            else {
                const host = run.web.nodes[sat.attachment.starId];
                if (!host || !activeStar(host) || host.bornSlice === run.slice && sat.source === 'emergence' || freshSatellites.has(sat.name))
                    continue;
                const view = readStar(run.web, host);
                if (view.fullness.kind === 'hollow' || view.satelliteIds.length < 2)
                    continue;
                const focusBonus = recentFocus.has(host.id) ? 6 : 0;
                scoredCandidates.push({
                    score: pts + sat.shield * 3 + focusBonus,
                    entry: { id: sat.id, 名称: sat.name, 宿主: currentName(host.name) },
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
    const timeline = sliceTimeline(run.slice);
    return { 切面: run.slice, 阶段节点: timeline.nextTransition ?? timeline.stageLabel,
        新连线: Object.values(run.web.edges).filter(e => e.bornSlice === run.slice),
        ...(outing && { 外出: outing }),
        ...(trip && soloItem?.dest && { 本季独行: { 目的地: DESTINATIONS[soloItem.dest], 带回: soloItem.name, 存放: rooms[soloItem.room] } }),
        低语: whispers, 待点化: placeholders.map(s => ({ id: s.id, name: s.name, attachment: s.attachment, source: s.source })),
        可升职候选: promotionCandidates, 升职节奏: cadence, 星蕾节奏: budCadence,
        退化: run.lastDecay?.slice === run.slice ? describeDecay(run, run.lastDecay) : null };
}
