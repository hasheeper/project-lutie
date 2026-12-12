import { DESTINATIONS, DISTANT_WORD } from "./outings.js";
import { NODES } from "./catalog.js";
const rooms = {
    pool: '主水池',
    wetdeck: '浅水平台',
    bedroom: '卧室',
    office: '观察室',
    support: '培育区',
    living: '客厅',
    dining: '餐厨',
};
const soloLetters = {
    street: [
        '我把法叶街的纸包放在门槛上时，她还贴着观察窗，手指正描着门缝的那道光。',
        '……你带回来，面包房的气味。',
        '……我记得你开门的那一声。',
    ],
    shoal: [
        '浅滩的雾还挂在我的衣角。她从池边抬起头，好像认出了舱门开启时涌进来的咸气。',
        '……你把雾带进来了。',
        '……水声留在你的袖口。',
    ],
    institute: [
        '我出门时，她用指尖贴住观察窗；等研究所的印章和我一起回来，那个小手印已经干了。',
        '……我等到那个小铜扣又响了。',
        '……东西到了。你也到了。',
    ],
};
const trips = {
    street: [
        '黄铜水箱搭上街角的小车，隔着箱盖的气孔，成百上千道脚步声从我们身旁走过。',
        '……这么多，都是一个一个的吗？',
        '……他们各自走。我听得到你。',
        '……人群里面，也能找到一个人。',
    ],
    shoal: [
        '我把二十公斤的黄铜水箱稳稳放在浅滩，打开半边挡板。潮线从我们脚边一路伸到雾里。',
        '……这里的水，没有玻璃边吗？',
        '……真正的海，一直在往外去。',
        '……原来水可以没有墙。',
    ],
    institute: [
        '我提着水箱经过研究所的连廊，在露天的平台停下。箱口上方的蓝色一直延伸到白云深处。',
        '……上面，没有顶？',
        '……天这么高。我的手够不到。',
        '……从这只箱子，也能看见整片天空。',
    ],
};
export function outingScene(outing, item) {
    const { dest, mode } = outing, solo = mode === 'solo';
    const where = DESTINATIONS[dest], table = rooms[item.room];
    const [opening, question, first, second] = solo
        ? [soloLetters[dest][0], '……你不在的时候，门为什么一直安静？', ...soloLetters[dest].slice(1)]
        : trips[dest];
    const outside = NODES.find(n => n.id === DISTANT_WORD[dest]);
    const decisions = solo
        ? [
            ['把信物递到她手边', '等待 · 一起拆开', first],
            ['先在门边静静坐下', '等待 · 听她说完', second],
        ]
        : [
            ['掀开箱盖，让她再看一会儿', '观测 · ' + outside.zh, first],
            ['扶稳箱沿，陪她记住这一刻', '观测 · ' + outside.zh, second],
        ];
    return {
        id: `outing-${dest}-${mode}`,
        where: (solo ? '舱门留守 · ' : '提箱同行 · ') + where,
        beats: [
            { speaker: 'inner', text: opening, expression: solo ? 'curious' : 'sparkle', body: 'peek' },
            { speaker: 'lutie', text: question, expression: 'puzzled', body: 'pause' },
            {
                speaker: 'inner',
                text: solo
                    ? '我解开手中盛着「' + item.name + '」的纸包，坐到她看得见的地方。'
                    : '「' + item.name + '」已收进提箱的侧袋。她的伞缘贴在箱沿，还舍不得收回来。',
                expression: 'curious',
                choices: decisions.map(([label, hint, quote], i) => ({
                    label,
                    hint,
                    nodeId: solo ? 'name' : DISTANT_WORD[dest],
                    snapshotQuote: quote,
                    press: i === 0 ? 2 : -3,
                    effects: solo ? [{ kind: 'ambient', hostId: 'name', zh: '等到的', en: 'waited for' }] : [],
                    then: [
                        {
                            speaker: 'lutie',
                            text: quote,
                            expression: i === 0 ? 'sparkle' : 'happy',
                            body: i === 0 ? 'peek' : 'nod',
                        },
                    ],
                })),
            },
        ],
        close: [
            {
                speaker: 'inner',
                text: '我们把「' + item.name + '」安放在' + table + '。下次走到这里，还能取下来一起看。',
                expression: 'calm',
                body: 'rest',
            },
        ],
        journal: { entry: (solo ? '我独自去了' : '水箱陪我们一起到了') + where + '，带回「' + item.name + '」。' },
    };
}
export function itemScene(item, seed, room = item.room) {
    const node = NODES.find((n) => n.id === seed.targetKnowledgeId);
    const reveals = {
        touch: '她先沿外缘摸了一圈，忽然握住我的手，让我也从同一个地方摸起。',
        light: '她在掌心接住移过来的光，转向我示意再来一次。',
        taste: '她尝了一点，等那股味道慢慢散开，又回头找起桌上的小碟。',
        sound: '声音落下后，她把指尖贴在能传来余响的地方，等最后一下。',
        ether: '微小的光粒沿伞缘亮了一周，她又把手放回刚才共振的位置。',
    };
    const cue = '「' + item.name + '」';
    const answers = ['……和那次一样。我知道了，是' + node.zh + '。', '……' + node.zh + '。这次，我自己认出来了。'];
    return {
        id: 'item-' + item.id + '-' + node.id,
        where: rooms[room] + ' · 信物观察',
        beats: [
            {
                speaker: 'inner',
                text: '我们来到' + rooms[room] + '。我循着桌面的全息引线，取下先前带回的' + cue + '。',
                expression: 'curious',
                body: 'open',
            },
            { speaker: 'lutie', text: '……像我上次，快要认出来的那个。', expression: 'puzzled', body: 'peek' },
            {
                speaker: 'inner',
                text: reveals[item.kind],
                expression: 'sparkle',
                choices: answers.map((quote, i) => ({
                    label: i === 0 ? '陪她再观察一遍' + cue : '把' + cue + '轻轻递给她',
                    hint: '催化种子 ◎' + node.zh,
                    nodeId: node.id,
                    snapshotQuote: quote,
                    effects: [{ kind: 'promote', hostId: seed.hostId, nodeId: node.id }],
                    then: [{ speaker: 'lutie', text: quote, expression: 'sparkle', body: 'nod' }],
                })),
            },
        ],
        close: [
            {
                speaker: 'inner',
                text: '她把信物放回引线指着的位置。这一次，它已经有了自己的名字。',
                expression: 'happy',
            },
        ],
        journal: { entry: cue + '让依附在感知上的种子长成了知识「' + node.zh + '」。' },
    };
}
export function withOutingFrame(play, outing, item) {
    if (play.id.startsWith('outing-'))
        return { ...play, outingItem: item };
    const intro = outing.mode === 'solo'
        ? '我从' + DESTINATIONS[outing.dest] + '带着「' + item.name + '」回来。露缇早就守在舱门这一头。'
        : '我们从' + DESTINATIONS[outing.dest] + '提箱回舱，刚把「' + item.name + '」从侧袋取出。';
    return {
        ...play,
        outingItem: item,
        beats: [{ ...play.beats[0], text: intro + play.beats[0].text }, ...play.beats.slice(1)],
    };
}
