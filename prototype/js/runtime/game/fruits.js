import { birthStar, compareId, findConcept, liveStars, semanticKey, starMetrics } from "./concept-graph.js";
import { cycleOfV3 } from "./season-v3.js";
import { FRUIT_AXES, inheritSoil } from "./soil.js";
import { EPS } from "./spectrum.js";
// The same small situation seeds the online scene and its offline performance.
const events = {
    boundary: {
        name: '边界', threshold: 4.5,
        opening: '指尖在玻璃外画了半个圈。里面跟过来的小手停在半路，往回缩了一点。',
        question: '……能不能，停在这里？',
        answers: [
            ['在她停下的地方也停住', '我停住手指。那半个圈就这样空着。', '嗯。隔一点点，就能看见两只手了。'],
            ['把手放低，等她挑一个位置', '我把手放低了些。她沿着掌心的边缘找了一会儿。', '这次，露缇想贴这边。'],
        ],
        close: '她在两只手之间留了一小道透着光的缝。',
    },
    home: {
        name: '依恋', threshold: 4,
        opening: '椅脚挪动了一下。水里的光忽然跟着偏了偏，停在椅子原来的位置。',
        question: '今天……还坐这儿吗？',
        answers: [
            ['把椅子挪回那片光里', '我把椅子往回挪了挪。刚坐稳，膝上就漾开了一圈光。', '嗯。坐下来的时候，水会轻轻响一下。露缇喜欢那个。'],
            ['挪到另一边，拍拍身旁的位置', '我在另一边坐下，拍了拍身侧。那片光慢慢游了过来。', '啊，原来……换个地方，也还是想挨着 Yuma。'],
        ],
        close: '椅子安静下来。玻璃另一侧，她也选好了自己的位置。',
    },
    identity: {
        name: '我是谁', threshold: 3.5,
        opening: '玻璃上交叠着两道浅影。两只手同时抬起，又同时落下，像在玩一个无声的游戏。',
        question: '要是动作都一样……怎么认出哪一个是露缇？',
        answers: [
            ['把下一步交给她', '我收回手，等她来带下一拍。', '那……这次露缇偏要慢一下。看，刚才是露缇自己选的。'],
            ['轻轻叫一声她的名字', '我朝那两道影子轻轻叫了声「露缇」。', '……嗯！明明有两道影子，答应的只有露缇。'],
        ],
        close: '这次，小手先挥了起来。我慢了半拍才跟上。',
    },
    freedom: {
        name: '远方', threshold: 3,
        opening: '远处有一阵长长的低鸣，沿着玻璃传到水里。余音散了，她还朝着声音消失的方向。',
        question: '听不见了……它还在往前走吗？',
        answers: [
            ['循着声音比一条长长的线', '我顺着余音在玻璃上划过去，一直划到了窗框。', '那，手指够不到的地方……也还有路。'],
            ['问她想把这声音送到哪里', '我把耳朵贴近玻璃，问她想让这阵声音去哪儿。', '送到比窗子还远的地方。等它回来，听听它沾了什么声音。'],
        ],
        close: '她的指尖在玻璃边沿又向外划了一小截。',
    },
};
const ids = Object.keys(events);
export function isFruitId(id) {
    return typeof id === 'string' && Object.hasOwn(events, id);
}
export function fruitName(id) {
    return events[id].name;
}
export function isFruitName(name) {
    const key = semanticKey(name);
    return key === '自我' || ids.some(id => semanticKey(events[id].name) === key);
}
export function fruitScene(bud, id) {
    const event = events[id];
    const choices = event.answers.map(([label, action, reply]) => ({
        label, hint: '', effects: [], nodeId: bud.parentIds[0], snapshotQuote: reply,
        then: [
            { speaker: 'inner', text: action },
            { speaker: 'lutie', text: reply, expression: 'gentle', body: 'sway', glow: 'warm' },
        ],
    }));
    return {
        id: bud.eventId, where: '观察窗 · ' + event.name,
        beats: [
            { speaker: 'inner', text: event.opening },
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
    if (previous.some(at => slice - at < 4))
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
        theme: events[id].opening + ' 她想问「' + events[id].question + '」',
    };
    return { ...web, buds: [...web.buds, bud] };
}
export function ripenFruit(run, bud) {
    const { turn, web } = run;
    const id = bud.fruitId;
    if (!id || run.phase !== 'theatre' || run.cycle < 4 || run.cycle >= 7 || web.fruitMaturedAt[id] !== undefined ||
        bud.status !== 'reserved' || turn?.target !== 'bud_insight' || turn.special?.kind !== 'bud' ||
        turn.special.budId !== bud.id || turn.script?.id !== bud.eventId || turn.choice === null || turn.settlement === null)
        return web;
    const grown = birthStar(web, bud.concept, bud.place, bud.parentIds, run.slice, run.runIndex, { id, role: 'fruit', soilGene: bud.soilGene });
    if (grown === web)
        return web;
    return {
        ...grown, fruitMaturedAt: { ...grown.fruitMaturedAt, [id]: run.slice },
        buds: grown.buds.map(b => b.id === bud.id ? { ...b, status: 'crystallized' } : b),
    };
}
