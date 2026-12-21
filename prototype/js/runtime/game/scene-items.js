import { isRoom } from "./state.js";
import { itemTemplate, placement, SENSE_GLYPHS } from "./outings.js";
import { currentName, liveStars, semanticKey } from "./concept-graph.js";
import { DEMO_START_SLICE, WANING_START_SLICE } from "./season-v3.js";
const limit = 6;
const interval = 3;
export function sceneItemBudget(run) {
    const kept = run.items.filter(item => item.source === 'scene');
    const next = Math.max(DEMO_START_SLICE, ...kept.map(item => (item.slice ?? 0) + interval));
    const remaining = Math.max(0, limit - kept.length);
    return {
        剩余名额: remaining,
        冷却剩余切面: Math.max(0, next - run.slice),
        可留念: remaining > 0 && run.cycle < 7 && run.slice >= next && run.slice < WANING_START_SLICE,
    };
}
const short = (s, min, max) => typeof s === 'string' && !/[<>\r\n]/u.test(s) && [...s.trim()].length >= min && [...s].length <= max;
export function validItemProposal(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    const v = value;
    return short(v.name, 2, 32) && !!semanticKey(v.name) && typeof v.kind === 'string' && Object.hasOwn(SENSE_GLYPHS, v.kind) &&
        (v.room === undefined || isRoom(v.room)) && short(v.sensory, 15, 30) && short(v.originLabel, 2, 22) &&
        short(v.linkedStar, 1, 128) && Number.isSafeInteger(v.evidenceTurn) && v.evidenceTurn > 0;
}
const disposable = /茶杯|毛巾|温度计|铅笔|观察本|营养冻|滴管|培养柱|培育柱|过滤器|水泵|纸巾|药剂|试剂|注射器|工作台|水杯|烧杯|热茶|茶水|饼干|糖果|面包|布丁|便当|饮料/u;
const refusal = /交还|送回|还了回去|没要|没有要|拒绝|拒收|没收下|未收|没收到|不肯收|不收|没送|并未|不曾|不打算|不送|不要了|不想要|没留下|不留|没能|没有.{0,6}(?:收|送|给|留)|还给|归还|放回原处|带走了|拿走了|收回了|扔掉|丢掉|吃掉|借(?:来|用|看|给|我|她)|只是提到/u;
// Explicitly giving the item to somebody outside the room is not a keepsake.
const givenAway = /(?:送给|赠予|赠给|留给|转交给)了?(?!了|我|她|你|露缇|咱们|[Yy]uma)[\p{L}]/u;
const imagined = /原来想|说到|提到|想起|记得|如果|假如|打算|准备|以后再|将要|将会|以后会|想留|想收|将来|下次再|希望|想要|想把|想送|想给|说起|提起|听说|会送|答应|明天|改天|有一天|曾经|要是|要不要|[吗？?]/u;
const retained = /赠(?:予|给|送)|送(?:给|了|来|我|她|你|露缇|我们)|留(?:下|给|着|作|做|在|存)|收(?:下|好|起|进|入|在|着|藏)|珍藏|保存|当作纪念|当纪念|做纪念|作纪念|保管|夹进|珍重地放进/u;
const refersBack = (s) => /^(?:「|“)?(?:我|她|露缇|我们|Yuma|便|就|把)?(?:又|也|轻轻|小心地)?(?:把它|将它|它|这是送|留着|收下了?[。！]|收好[。！])/u.test(s);
// Keep proof local to one performed turn. A player's selection starts the following turn.
function evidence(scene, item) {
    const picks = scene.decisions ?? [];
    const n = item.evidenceTurn;
    if (n > picks.length + 1)
        return;
    const pick = picks[n - 2];
    const start = pick ? pick.afterBeat + 1 : 0;
    const end = picks[n - 1] ? picks[n - 1].afterBeat + 1 : scene.beats.length;
    const lines = scene.beats.slice(start, end).map(b => b.text);
    if (pick)
        lines.unshift(pick.label);
    const simplify = (text) => semanticKey(text).replace(/[小只枚张个的折好]/gu, '');
    const key = simplify(item.name);
    const mentions = (s) => semanticKey(s).includes(semanticKey(item.name)) ||
        (key.length >= 2 && simplify(s).includes(key));
    const parts = lines.flatMap(line => line.split(/(?<=[。！？!?；])/u)).filter(Boolean);
    const later = [
        ...scene.beats.slice(end).map(b => b.text),
        ...picks.slice(n - 1).map(p => p.label),
    ];
    for (const [i, line] of parts.entries()) {
        if (!mentions(line) || imagined.test(line) || refusal.test(line) || givenAway.test(line))
            continue;
        const clauses = line.split(/[，,。；;！!]/u);
        const following = parts[i + 1];
        const adjacent = clauses.some((part, index) => {
            if (!mentions(part))
                return false;
            const next = clauses[index + 1] || following;
            const previous = clauses[index - 1];
            return retained.test(part) ||
                (!!next && !imagined.test(next) && !refusal.test(next) && !givenAway.test(next) && retained.test(next) &&
                    (refersBack(next) || /^(?:留作|作为纪念|留给|留着|珍藏|收好)/u.test(next))) ||
                (!!previous && /(?:送给|送了|送来|赠给|递给).{0,3}$/u.test(previous) && /^一/u.test(part));
        });
        if (!adjacent)
            continue;
        const proof = following && refersBack(following) ? line + following : line;
        if ([...parts.slice(i + 1), ...later].some(s => (refusal.test(s) || givenAway.test(s)) && (mentions(s) || /它|拒收|还给|归还|没收下/u.test(s))))
            return;
        return proof;
    }
}
function existing(run, name) {
    const key = semanticKey(name);
    // Strip references to the held object, preserving qualifiers that identify a different one.
    const shortName = key.replace(/^(?:[这那][只枚个把颗件本条块瓶]?|刚?带回来的|原来的|已有的|小)+/u, '');
    return run.items.some(item => {
        if (typeof item.name === 'string' && semanticKey(item.name) === key)
            return true;
        const template = itemTemplate(item);
        return template && [template.name, ...template.aliases].some(alias => {
            const term = semanticKey(alias);
            return term === key || term === shortName;
        });
    });
}
export function assessSceneItem(run, web, scene, value, focus) {
    const turn = run.turn;
    if (!turn?.script || turn.finale || turn.special || turn.outing || turn.choice === null || !isRoom(turn.target))
        return '仅普通房间场后可留念';
    if (!sceneItemBudget(run).可留念)
        return '已过成长期、名额用尽或距上件不足三个切面';
    if (!validItemProposal(value))
        return '请核对物名、感官、摆放地点、来历与轮次';
    if (existing(run, value.name))
        return '已持有同名信物或同一件固定信物';
    const proof = evidence(scene, value);
    if (!proof || disposable.test(value.name))
        return '该轮缺少同一件纪念物的实演与留存证据';
    const ref = value.linkedStar.trim();
    const key = currentName(semanticKey(ref));
    const matches = liveStars(web).filter(node => node.id === ref || currentName(node.semanticKey) === key);
    if (matches.length !== 1)
        return '关联星未点亮或不唯一';
    const [star] = matches;
    const prior = run.web.nodes[star.id];
    const touched = star.id === focus || !prior?.alive || star.repeatCount > prior.repeatCount || proof.includes(star.name) ||
        Object.values(web.edges).some(e => e.status === 'live' && e.ends.includes(star.id) && run.web.edges[e.id]?.status !== 'live') ||
        Object.values(web.satellites).some(s => !run.web.satellites[s.id] && s.attachment.kind === 'star' && s.attachment.starId === star.id);
    if (!touched)
        return '关联星未在本场触及';
    const { name, kind, room, sensory, originLabel, iconHint, evidenceTurn } = value;
    return { name: name.trim(), kind, room: room ?? turn.target, sensory: sensory.trim(), originLabel: originLabel.trim(),
        linkedStar: star.id, evidenceTurn, ...(short(iconHint, 2, 4) && /^[\p{Script=Han}]+$/u.test(iconHint) && { iconHint }) };
}
export function placeSceneItem(run, proposal, memoryId) {
    const { linkedStar: linkedNodeId, room = 'living', ...details } = proposal;
    return { ...details, id: 'scene-' + run.runIndex + '-' + run.slice, source: 'scene', memoryId, linkedNodeId,
        slice: run.slice, room, tags: [], at: placement(room, run.items.filter(i => i.room === room).length) };
}
export function validSceneItems(run) {
    const kept = run.items.filter(i => i.source === 'scene');
    if (kept.length > limit)
        return false;
    let previous = DEMO_START_SLICE - interval;
    for (const item of kept) {
        const { slice, linkedNodeId, memoryId } = item;
        if (slice === undefined || !Number.isInteger(slice) || slice < previous + interval || slice >= WANING_START_SLICE ||
            slice > run.slice || !linkedNodeId || !Object.hasOwn(run.web.nodes, linkedNodeId) ||
            item.id !== 'scene-' + run.runIndex + '-' + slice || item.dest || item.templateId || item.mode || item.tags.length)
            return false;
        const memory = run.snapshots.find(m => m.id === memoryId && m.slice === slice);
        const proposal = { ...item, linkedStar: linkedNodeId };
        if (!memory?.replay || !isRoom(memory.room) || !isRoom(item.room) || memory.outing ||
            !run.history.some(h => h.id === memoryId && h.room === memory.room && h.slice === slice) ||
            !validItemProposal(proposal) || !evidence(memory.replay, proposal))
            return false;
        previous = slice;
    }
    return true;
}
