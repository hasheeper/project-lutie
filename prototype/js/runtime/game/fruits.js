import { birthStar, compareId, connect, findConcept, liveStars, semanticKey, starMetrics } from "./concept-graph.js";
import { cycleOfV3 } from "./season-v3.js";
import { FRUIT_AXES, inheritSoil } from "./soil.js";
import { ROOM_NAMES } from "./state.js";
import { EPS } from "./spectrum.js";
// 《内容盘点》§3.3. Only the GM of this particular scene receives its director's note.
const directions = {
    boundary: '彻底告别“贴掌画圈老三样”。核心切口为从早年“撞玻璃觉得挡路”跃迁到主动在离玻璃半寸处停住——发觉贴太紧反而只剩模糊光影，留出半寸透水空隙才把窗外 Yuma 的整张脸与呼吸看清，懂了“水停在这里，陆地从那边开始”（埋下第 8 年《放归》首尾呼应）。清澈：干脆点破退半寸才分得清你我；黏近：忍住没贴死，轻声确认隔着这半寸也不会不见；均衡：静看水纹撞上玻璃轻柔折回。仅用必有观察窗与灯光，不瞎编信物。',
    home: '核心切口为第一次自我觉察到“偏心与习惯”——C4–C6 已能满屋选自己喜欢的角落，可傍晚 Yuma 只是顺手换了张矮凳坐或起身拉帘，她连手里的念头都没转完，脚步与微光便本能跟了过去，愣在半路忽然反应过来：让我安心的不是椅子和灯，而是你在的那一小块地方。清澈：先察觉自己跟过去的小动作，坦率又略不服气地嘀咕“明明没想换位置”；黏近：大方凑近暖灯边直白确认“你在哪边，哪边就像屋里”；均衡：轻声说出每次屋里静下来眼睛总会先找你。由 GM 核查 `run.items`，有旧物才自然带入。',
    identity: '把原版“隔窗镜子测试”升级为同源野生远亲对照——面对柱里发光颜色一模一样、却只顺水流漂浮、无名无记忆的野生远亲水母，她静看良久并试着做了一个柱内远亲绝不会回应的小举动，豁然贯通“它们只是顺着水走，我有记住的事、有自己选的方向——我是露缇”。清澈：目光对照蓝光与指尖，利落划清界线；黏近：闪过一瞬“若没遇见你我是不是也在柱里那样浮着”的轻后怕，回头确认此刻分量；均衡：平和接受“一样的光走出来后长成不一样的样子”。若降级至 `wetdeck / window`，切回水面倒影与日常习惯对照，绝不瞎编培育柱。',
    freedom: '核心切口不是“想逃离屋子”，而是心里头一次长出比观察舱更大的世界地图——海雾转薄的傍晚，高窗外掠过飞向海平线的海鸟或传来沿海雾海列车悠长低鸣，声音越过连她眼斑都追不尽的白雾远去，激起踏实又发痒的好奇：原来窗框不是尽头，外面有一整片活生生的大海正在自己往前流。清澈：眼睛发亮追问雾墙外海水滋味与列车去处；黏近：望海心里发痒又回头试探“那么远以后能不能一起看”；均衡：安安静静听完余音，觉察屋里暖灯与窗外辽阔并不冲突。由 GM 核查 `run.items`，有绘本/望远镜/深湾螺/漂流瓶才自然联动。',
};
export function fruitDirection(id, place) {
    if (place !== 'wetdeck' && place !== 'window' || id === 'boundary')
        return directions[id];
    if (id === 'identity')
        return '切回水面倒影与日常习惯对照，绝不瞎编培育柱。' +
            '我有记住的事、有自己选的方向——我是露缇。清澈：目光对照蓝光与指尖，利落划清界线；黏近：回头确认此刻分量；均衡：平和接受“一样的光走出来后长成不一样的样子”。';
    if (id === 'home')
        return '第一次自我觉察到“偏心与习惯”——Yuma 换了位置，她先跟过去，随后才意识到自己一直在找他。' +
            '清澈：先察觉自己跟过去的小动作，坦率又略不服气地嘀咕“明明没想换位置”；黏近：直白确认“你在哪边，哪边就像屋里”；均衡：轻声说出每次屋里静下来眼睛总会先找你。';
    return '海鸟或列车余声越过窗框，第一次意识到世界还在往前延伸。' +
        '清澈：眼睛发亮追问雾墙外海水滋味与列车去处；黏近：望海心里发痒又回头试探“那么远以后能不能一起看”；均衡：安安静静听完余音。由 GM 核查 run.items，有绘本/望远镜/深湾螺/漂流瓶才自然联动。';
}
const events = {
    boundary: { name: '边界', threshold: 4.5, theme: '从撞上玻璃到主动退开半寸，终于看清彼此。' },
    home: { name: '依恋', threshold: 4, theme: 'Yuma 换了位置，她先跟过去，随后才意识到自己一直在找他。' },
    identity: { name: '自我', threshold: 3.5, theme: '我有记住的事、有自己选的方向——我是露缇。' },
    freedom: { name: '远方', threshold: 3, theme: '海鸟或列车余声越过窗框，第一次意识到世界还在往前延伸。' },
};
function moment(id, place, voice) {
    const room = place.kind === 'room' && place.room;
    const tone = voice?.archetype;
    const simple = (voice?.tier ?? 3) < 2;
    switch (id) {
        case 'boundary': return {
            opening: '她游得很快。我正要提醒她小心，伞缘在离玻璃半寸的地方停住了。',
            detail: '从前她总要撞上来，才知道水到头了。今天她又往后让了让，直到我的脸整个映进她眼里。',
            question: simple ? '……看清了。你呢？' : tone === 'clingy' ? '隔着这半寸，Yuma 也不会不见吧？' :
                tone === 'candid' ? '刚才太近了，全是光。退半寸，才分得清你我。' : '刚才这里只有一团亮。现在……连你吸气都看得见。你呢？',
            answers: [
                ['也往后退半步', '我也退了半步。这下连她伞缘最末的一点蓝都看得见了。', '水停在这里，陆地从那边开始。'],
                ['告诉她看清了什么', '「看清了。你停下来了，水还在往前走。」', '……嗯。它碰到了，又回到我这边来了。'],
            ],
            close: '水纹撞上玻璃，轻柔地折回来。她留着那半寸，等水纹从身旁过去。',
        };
        case 'home': return {
            opening: room === 'living' ? '我把矮凳从暖灯底下挪到了帘边。刚坐下，脚边又亮起一点蓝。' :
                room ? '我沿着浅台换了个地方坐。还没坐稳，脚边又亮起一点蓝。' : '我沿着观察窗挪了两步。水里那点蓝光也跟着游了过来。',
            detail: room === 'living' ? '露缇低头看看迈出去的那只脚，又回头看了一眼空下来的灯影。' : '她忽然停住，回头看了看自己刚才待着的地方。',
            question: simple ? '咦……怎么跟过来了？' : tone === 'candid' ? '明明没想换位置。……怎么又跟过来了？' :
                tone === 'clingy' ? 'Yuma，你再换个地方试试？' : '……奇怪。刚才那里也很舒服呀？',
            answers: [
                ['再悄悄挪一点', '我又往旁边挪了一点。她已经转过脸来，自己先笑了。', '你在哪边，哪边就像屋里。'],
                ['问她刚才在找什么', '「刚才一安静下来，你先看了哪里？」', '……找你了。每次静下来，眼睛总会先找你。'],
            ],
            close: room === 'living' ? '暖灯还照着矮凳原先在的地方。她只往我这边靠了靠。' : '我停下来。那一点蓝光也在我身边安顿下来。',
        };
        case 'identity': {
            const column = room === 'support';
            return {
                opening: column ? '培育柱里，几只小水母顺着水流，一圈一圈地浮。它们亮起来的蓝，和她指尖的一模一样。' :
                    '水面静下来，露缇低头看自己的倒影。两点一模一样的蓝光，一起亮了起来。',
                detail: column ? '露缇静静地看了很久，等最小的那只游到面前，忽然冲它招了招手。它跟着水流转了过去。' :
                    '她照例要往我这边转，转到一半，又停下来。水里的那一个也停了。',
                question: simple ? '……露缇，想往这边走。' : column && tone === 'clingy' ? '要是没遇见你……我是不是也在柱子里那样浮着？' :
                    column ? '那边的水往右走。可是我……想往左边去。' : '它也往你这边看。它也记得，每天先找你吗？',
                answers: [
                    ['等她自己选方向', '我把伸到一半的手收了回来。她看了我一眼，自己选了另一边。', column && !simple ? '它们只是顺着水走，我有记住的事、有自己选的方向——我是露缇。' : '往哪边走，是露缇自己选的。'],
                    ['轻轻叫一声她的名字', '我轻轻叫了一声「露缇」。她立刻回过头来。', '嗯。是我。……听见你叫，就想答应。'],
                ],
                close: column ? '一样的光，走出来以后，长成了不一样的样子。' : '水面又起了波纹。她没再低头，自己先向我招了招手。',
            };
        }
        case 'freedom': return {
            opening: room === 'living' ? '高窗外的海雾薄了。雾海列车一声长鸣，从窗框的这一头走到了另一头。' :
                '一声长长的低鸣贴着海面传来，又一点点远去。是沿海的雾海列车。',
            detail: '声音已经轻得听不见了。她还朝着那个方向，像在等下一声。',
            question: simple ? '……还在往前走吗？' : tone === 'clingy' ? '那么远，以后能不能一起看？' :
                tone === 'candid' ? '列车穿过雾墙，往哪里去？那边的海水是什么味道？' : '我听不见了……它还在往前走吗？',
            answers: [
                ['和她听完最后一点余音', '我们都没出声。那一点低鸣散尽，远处又传来一声海鸟的叫声。', '原来那么远的地方，也正热闹着呢。'],
                ['顺着声音望向雾外', '「还在走。等我们吃过晚饭，它大概还在走。」', '……那边的海，也一直在往前流呀。'],
            ],
            close: room === 'living' ? '她回到暖灯下，把坐的位置转了个向。这样一抬眼，就能望见窗外。' : '她往我这边靠了靠，仍侧耳听着远处。',
        };
    }
}
const ids = Object.keys(events);
export function isFruitId(id) {
    return typeof id === 'string' && Object.hasOwn(events, id);
}
export function fruitTheme(id) {
    return events[id].theme;
}
export function fruitName(id) {
    return events[id].name;
}
export function isFruitName(name) {
    const key = semanticKey(name);
    return key === '我是谁' || ids.some(id => semanticKey(events[id].name) === key);
}
export function fruitScene(bud, id, place, voice) {
    const event = moment(id, place, voice);
    const choices = event.answers.map(([label, action, reply]) => ({
        label, hint: '', effects: [], nodeId: bud.parentIds[0], snapshotQuote: reply,
        then: [
            { speaker: 'inner', text: action },
            { speaker: 'lutie', text: reply, expression: 'humble', body: 'sway', glow: 'warm' },
        ],
    }));
    return {
        id: bud.eventId, where: (place.kind === 'window' ? '观察窗' : ROOM_NAMES[place.room]) + ' · ' + fruitName(id),
        beats: [
            { speaker: 'inner', text: event.opening },
            { speaker: 'inner', text: event.detail },
            { speaker: 'lutie', text: event.question, expression: 'curious', body: 'peek', choices },
        ],
        close: [{ speaker: 'inner', text: event.close }],
        journal: { entry: event.close },
    };
}
// Only the three actual parents contribute. Diminishing returns keep a heavily
// rehearsed hub from growing all four axes through its minor soil components.
export function offerFruit(run, place) {
    const { web, slice, cycle } = run;
    if (cycle < 4 || cycle >= 7)
        return web;
    if (cycleOfV3(slice + 1) >= 7) {
        const buds = web.buds.filter(b => !b.fruitId || b.status === 'crystallized');
        return buds.length === web.buds.length ? web : { ...web, buds };
    }
    const pending = web.buds.find(b => b.fruitId && b.status === 'pending');
    if (pending) {
        // A returning core can already have given this concept a home.
        if (!findConcept(web, pending.concept.name))
            return web;
        return { ...web, buds: web.buds.filter(b => b !== pending) };
    }
    if (web.buds.some(b => b.fruitId && b.status === 'reserved'))
        return web;
    const previous = Object.values(web.fruitMaturedAt);
    // A bud offered three seasons after a ripening can be heard the following season.
    if (previous.some(at => slice - at < 3))
        return web;
    // A varied route may reach year six without a dominant axis.
    const firstInYearSix = cycle === 6 && previous.length === 0;
    const inputs = liveStars(web).filter(n => !n.isInstinctBase && n.role !== 'fruit').map(node => {
        const { reinforcement, isMind } = starMetrics(web, node.id);
        return { node, weight: Math.log2(1 + reinforcement) * (node.role === 'dynamic' && isMind ? 2 : 1) };
    });
    const candidates = ids.flatMap(id => {
        const { name, threshold } = events[id];
        if (web.fruitMaturedAt[id] !== undefined || web.nodes[id] || findConcept(web, name) ||
            web.buds.some(b => semanticKey(b.concept.name) === semanticKey(name)))
            return [];
        const parents = inputs.map(({ node, weight }) => ({ node, score: node.soilGene[FRUIT_AXES[id]] * weight }))
            .filter(p => p.score > 0).sort((a, b) => b.score - a.score || compareId(a.node.id, b.node.id)).slice(0, 3);
        if (parents.length < 2)
            return [];
        const readiness = parents.reduce((sum, p) => sum + p.score, 0) / (firstInYearSix ? 3 : threshold);
        return readiness + EPS >= 1 ? [{ id, readiness, parents }] : [];
    });
    const next = candidates.sort((a, b) => b.readiness - a.readiness || compareId(a.id, b.id))[0];
    if (!next)
        return web;
    const { id, parents } = next;
    const bud = {
        id: 'fruit-' + id, fruitId: id, eventId: 'insight-fruit-' + id, loopKey: 'fruit-' + id,
        parentIds: parents.map(p => p.node.id), status: 'pending', place,
        soilGene: inheritSoil(place, parents.map(p => p.node)),
        concept: { name: events[id].name, points: { p: 0, k: 10, m: 30 } },
        theme: events[id].theme,
    };
    return { ...web, buds: [...web.buds, bud] };
}
export function ripenFruit(run, bud, companions = []) {
    const { turn, web } = run;
    const id = bud.fruitId;
    if (!id || run.phase !== 'theatre' || run.cycle < 4 || run.cycle >= 7 || web.fruitMaturedAt[id] !== undefined ||
        bud.status !== 'reserved' || turn?.target !== 'bud_insight' || turn.special?.kind !== 'bud' ||
        turn.special.budId !== bud.id || turn.script?.id !== bud.eventId || turn.choice === null || turn.settlement === null)
        return web;
    let grown = birthStar(web, { ...bud.concept, name: fruitName(id) }, bud.place, bud.parentIds, run.slice, run.runIndex, { id, role: 'fruit', soilGene: bud.soilGene, companions });
    if (grown === web)
        return web;
    for (const parent of bud.parentIds)
        grown = connect(grown, parent, id, undefined, undefined, run.slice);
    return {
        ...grown, fruitMaturedAt: { ...grown.fruitMaturedAt, [id]: run.slice },
        buds: grown.buds.map(b => b.id === bud.id ? { ...b, concept: { ...b.concept, name: fruitName(id) }, status: 'crystallized' } : b),
    };
}
