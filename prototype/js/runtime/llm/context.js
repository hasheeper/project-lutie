import { sceneLocation } from "../game/scenes-v3.js";
import { DESTINATIONS } from "../game/outings.js";
import { hydBand, pressBand } from "../game/readings.js";
import { cycleOfV3 } from "../game/season-v3.js";
import { ROOMS } from "../game/state.js";
import { placeOf } from "../game/growth.js";
import { hydCues, pressureCues } from "./prompts.js";
const rooms = { pool: '观察窗', living: '客厅', dining: '餐厨', support: '培育区', office: '错层观察室' };
export function lostWords(run) {
    if (run.cycle < 7)
        return [];
    const nodes = Object.values(run.web.nodes), satellites = Object.values(run.web.satellites);
    const remembered = new Set([...nodes.filter(n => n.alive), ...satellites.filter(s => s.status === 'attached')].map(n => n.name));
    return [...new Set([...nodes.filter(n => !n.alive), ...satellites.filter(s => s.status === 'lost')]
            .map(n => n.name).filter(name => name && !remembered.has(name)))].sort((a, b) => b.length - a.length);
}
function rememberedText(text, lost) {
    for (const word of lost)
        text = text.replaceAll(word, '……');
    return text;
}
export function compileEventChronicle(run, lost = lostWords(run)) {
    const history = new Map(run.history.map(entry => [entry.slice, entry]));
    const memories = new Map(run.snapshots.map(memory => [memory.slice, memory]));
    const promoted = new Map();
    for (const sat of Object.values(run.web.satellites)) {
        const star = sat.promotedTo && run.web.nodes[sat.promotedTo];
        if (star)
            promoted.set(star.bornSlice, [...(promoted.get(star.bornSlice) ?? []), star.id]);
    }
    const lines = [];
    for (const slice of [...new Set([...history.keys(), ...memories.keys()])].filter(Number.isFinite).sort((a, b) => a - b)) {
        const entry = history.get(slice), memory = memories.get(slice);
        const outing = entry?.outing ?? memory?.outing;
        let scene;
        if (outing?.mode === 'solo') {
            const item = run.items.find(i => i.id === entry?.itemId || i.slice === slice);
            scene = ['我在观察窗等 Yuma 回来', ...(item ? ['Yuma 带回了' + item.name] : [])];
        }
        else {
            const place = outing ? '随 Yuma 提箱去了' + DESTINATIONS[outing.dest] :
                memory?.replay?.where ?? rooms[(entry?.room ?? memory?.room)] ?? '观察窗';
            const choices = memory?.replay?.decisions?.map(d => d.label).join('、') || entry?.choice;
            scene = [place, choices, memory?.quote ?? entry?.quote].filter((s) => typeof s === 'string' && !!s);
        }
        const gained = new Set([...(Array.isArray(entry?.gained) ? entry.gained : []), ...(promoted.get(slice) ?? [])]);
        for (const id of gained) {
            const name = run.web.nodes[id]?.name;
            if (name && !lost.includes(name))
                scene.push('记起了' + name);
        }
        if (entry?.lost?.length)
            scene.push('有些词想不起来了');
        lines.push('第' + cycleOfV3(slice) + '年 · ' + rememberedText(scene.join(' · '), lost));
    }
    return lines;
}
export function compilePhysiologyCue(run) {
    return [hydCues[hydBand(run.vitals)], pressureCues[pressBand(run.vitals)]];
}
const senses = {
    touch: '指腹能试出边缘和表面的纹理', light: '转过一点，映在水面的亮斑就挪了一点',
    taste: '靠近时，水里有一丝味道', sound: '轻轻碰一下，细小的振动顺着水传过来',
    ether: '靠近它，身体里有一处跟着微微发亮',
};
export function compileItemSensory(item) {
    return item.name + ' · ' + senses[item.kind];
}
function hosts(run, satellite) {
    const at = satellite.attachment;
    return at.kind === 'star' ? [at.starId] : run.web.edges[at.edgeId]?.ends ?? [];
}
export function compileWhisperContext(run, place, input) {
    const room = place || 'pool';
    const lost = lostWords(run);
    const recent = (run.whispersThisSlice ?? []).map(w => ({ input: rememberedText(w.input, lost), reply: rememberedText(w.reply, lost) }));
    const topic = [input, recent.at(-1)?.input, recent.at(-1)?.reply].join(' ');
    const stars = Object.values(run.web.nodes).filter(n => n.alive);
    const satellites = Object.values(run.web.satellites).filter(s => s.status === 'attached');
    const related = new Set(stars.filter(n => topic.includes(n.name)).map(n => n.id));
    for (const sat of satellites)
        if (topic.includes(sat.name))
            for (const id of hosts(run, sat))
                related.add(id);
    return {
        地点: rooms[room], 身体: compilePhysiologyCue(run), 共同经历: compileEventChronicle(run, lost),
        想起的词: stars.filter(n => related.has(n.id)).map(n => rememberedText(n.name, lost)),
        相连的印象: satellites.filter(s => hosts(run, s).some(id => related.has(id))).map(s => rememberedText(s.name, lost)),
        身边的东西: run.items.filter(i => i.room === room).map(i => rememberedText(compileItemSensory(i), lost)),
        这一季说过的话: recent, 已经想不起的词: lost,
    };
}
export function compileStarDirectory(run) {
    return Object.values(run.web.nodes).filter(n => n.alive).map(n => ({ 名称: n.name, 编号: n.id, 地点: n.place }));
}
function currentRoom(run) {
    const shot = run.turn && sceneLocation(run.turn, run.cycle);
    return shot?.kind === 'room' ? shot.room : 'pool';
}
export function sceneSetting(run) {
    const turn = run.turn, target = turn?.target;
    const shot = turn && sceneLocation(turn, run.cycle);
    const special = turn?.special;
    const bud = special?.kind === 'bud' ? run.web.buds.find(b => b.id === special.budId) : null;
    const lost = lostWords(run);
    const last = run.lastDecay;
    const recentLoss = last && last.slice >= run.slice - 1 ? [...last.extinguishedNodeIds.map(id => run.web.nodes[id]?.name),
        ...last.extinguishedSatelliteIds.map(id => run.web.satellites[id]?.name)].filter(word => word && lost.includes(word)) : [];
    return {
        地点: shot?.kind === 'outing' ? DESTINATIONS[shot.dest] : rooms[currentRoom(run)],
        ...(target && Object.hasOwn(rooms, target) && { 原本想去: rooms[target] }),
        ...(bud && { 顿悟: { 念头: bud.concept.name, 主题: bud.theme, 亲星: bud.parentIds.flatMap(id => run.web.nodes[id]?.alive ? [run.web.nodes[id].name] : []) } }),
        ...(special?.kind === 'reunion' && { 重逢: '一个熟悉的触感又靠近了。' }),
        ...(run.cycle >= 7 && { 上次退潮刚失去的词: recentLoss }),
        ...(run.slice === 42 && { 池边水箱: run.caseRecalled ? '我已在池边提起水箱回望。' : '水箱还搁在亲水台边。' }),
    };
}
export function compileEndingContext({ run }, stage) {
    const choice = run.pendingEnding?.choice ?? run.turn?.finale?.choice;
    const lost = lostWords(run);
    return { 标题: stage.title, 副题: stage.subtitleNode?.name, 氛围: stage.visualTheme, 语气: stage.toneGuardrail,
        留影: stage.keySnapshots.map(s => ({ 文字: rememberedText(s.quote, lost), 来源: s.source === 'fallback' ? '舞台意象' : '共同经历' })),
        封存的星: choice?.nodeIds.map(id => run.web.nodes[id]?.name), 意向: choice?.intent,
        共同经历: compileEventChronicle(run, lost), 已经想不起的词: lost, 身体: compilePhysiologyCue(run),
        起手: run.pendingEnding?.sceneBrief ?? run.turn?.sceneBrief };
}
export function roomSenses(run) {
    const items = run.items.filter(i => i.id === run.turn?.itemId || i.room === currentRoom(run));
    return [...new Map(items.map(i => [i.id, i])).values()].map(compileItemSensory);
}
export function compileRoomSceneContext(run) {
    const room = currentRoom(run);
    const lost = lostWords(run);
    const related = run.turn?.sceneBrief?.relatedStars;
    const focus = run.turn?.sceneBrief?.focus;
    const names = new Set([...(Array.isArray(related) ? related : []), focus, ROOMS[room]?.focus]);
    const stars = Object.values(run.web.nodes).filter(n => n.alive && (names.has(n.name) || names.has(n.id) ||
        (n.place === placeOf(room) && n.bornSlice > 0)));
    const ids = new Set(stars.map(n => n.id));
    const brief = run.turn?.sceneBrief;
    const publicCue = (value) => typeof value === 'string' ? rememberedText(value, lost) : undefined;
    // The reunion GM read the previous run's cabinet. Only its choice of present-day
    // live stars crosses into the writer's context, alongside the sensory cue.
    const writerBrief = run.turn?.special?.kind === 'reunion' && brief ? {
        relatedStars: stars.filter(n => names.has(n.name) || names.has(n.id)).map(n => n.name),
    } : brief && lost.length ? {
        focus: publicCue(focus), direction: publicCue(brief.direction), tone: publicCue(brief.tone),
        relatedStars: Array.isArray(related) ? related.filter(v => typeof v === 'string' && !lost.includes(v)) : [],
    } : brief;
    return { ...sceneSetting(run), 工况: run.air, 起手: writerBrief,
        身体: compilePhysiologyCue(run),
        共同经历: compileEventChronicle(run, lost), 想起的词: stars.map(n => n.name),
        相连的印象: Object.values(run.web.satellites).filter(s => s.status === 'attached' && hosts(run, s).some(id => ids.has(id))).map(s => s.name),
        身边的东西: roomSenses(run).map(text => rememberedText(text, lost)), 已经想不起的词: lost };
}
export function compileWordContext(run, ids) {
    const lost = lostWords(run);
    return { 星: ids.map(id => ({ 名称: run.web.nodes[id].name, 印象: Object.values(run.web.satellites)
                .filter(s => s.status === 'attached' && hosts(run, s).includes(id)).map(s => rememberedText(s.name, lost)) })),
        共同经历: compileEventChronicle(run, lost), 已经想不起的词: lost };
}
export function compileSeasonIncrement(run) {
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
    return { 切面: run.slice, 新连线: Object.values(run.web.edges).filter(e => e.bornSlice === run.slice),
        低语: run.whispersThisSlice ?? [], 待点化: placeholders.map(s => ({ id: s.id, name: s.name, attachment: s.attachment, source: s.source })),
        退化: run.lastDecay?.slice === run.slice ? run.lastDecay : null };
}
