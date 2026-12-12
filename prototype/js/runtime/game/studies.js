import { NODES } from "./catalog.js";
const rows = [
    [
        'glint',
        'water',
        'pool',
        '一缕水光跳上浅台。她追到脚边，光已经去了池底。',
        '……亮的，怎么碎开了？',
        '用掌心挡住一半波光',
        '……这半边也在跳。',
    ],
    [
        'float',
        'water',
        'pool',
        '我托起她，又一点点把手抽开。她在原处停了好一会儿。',
        '……你已经松手了吗？',
        '把手举出水面给她看',
        '……是水，接住我了。',
    ],
    [
        'sway',
        'water',
        'pool',
        '浅台上的水漫过脚踝又退去。她的裙边跟着来回摆动。',
        '……我动了，还是水动了？',
        '静下来等第三道水纹',
        '……这次，我没有动。',
    ],
    [
        'cold',
        'water',
        'pool',
        '冷水从石阶缝里涌出来，碰到她的一缕凝胶头发。',
        '……这一缕，和别的不一样。',
        '把指尖停在交汇的两股水里',
        '……凉的，只在这儿。',
    ],
    [
        'foam',
        'water',
        'pool',
        '几粒白泡挤在湿台的边沿，露缇还没碰到，它们就少了一粒。',
        '……小白点，去了哪里？',
        '接住一粒等它破开',
        '……回到水里了。',
    ],
    [
        'salt',
        'water',
        'pool',
        '取样勺里留了一小撮晒干的海盐。我让它在清水里慢慢化开。',
        '……看不到了，还在吗？',
        '让她尝一滴化开的水',
        '……尝得到海。',
    ],
    [
        'waterPressure',
        'water',
        'pool',
        '我和她把手一齐从第一层踏步沉到第三层。',
        '……下面，推得更用力。',
        '再慢慢升回第一层',
        '……轻了，我能感觉出来。',
    ],
    [
        'shell',
        'water',
        'pool',
        '我把旧贝壳的凹面贴到水上。一小圈涟漪从壳的边缘散开。',
        '……里面也住着水吗？',
        '换个方向，让她摸摸壳纹',
        '……它的外面，是一圈一圈的。',
    ],
    [
        'reflection',
        'water',
        'pool',
        '水静下来，露缇看见另一个自己趴在浅台下。',
        '……我一伸手，她也伸手。',
        '用指尖轻轻碰一下水面',
        '……那个我，会散开。',
    ],
    [
        'pulse',
        'glass',
        'office',
        '我在她身旁轻敲了两下桌面，把第三下留给露缇。',
        '……刚才，还有一下？',
        '等她在空拍上敲回来',
        '……两下是你，这下是我。',
    ],
    [
        'window',
        'glass',
        'office',
        '舷窗下沿罩着一圈水汽。她的目光正好穿过被擦亮的一小块。',
        '……这块亮的，通到哪里？',
        '沿窗框替她擦出一个完整的圆',
        '……外面还接着外面。',
    ],
    [
        'shadow',
        'glass',
        'office',
        '灯在她身后，观察壁上就跟来第二圈伞缘。',
        '……有个暗的，在跟我走。',
        '让她把伞缘翘起来',
        '……它也翘起来了。',
    ],
    [
        'echo',
        'glass',
        'office',
        '我轻敲空心铜管，回来的声音比敲下去的声音更远。',
        '……刚才，是谁又敲了一下？',
        '把下一声交给她来敲',
        '……是我的声音，回来得晚。',
    ],
    [
        'clock',
        'pulse',
        'office',
        '计时器在小桌上滴答，露缇每次都比它早眨一下眼。',
        '……我能等到它。',
        '请她闭上眼，报出下一拍',
        '……现在。听，到了。',
    ],
    [
        'years',
        'clock',
        'office',
        '我把两年前的同一天和今天的温度记录并在一起。',
        '……两盏一样的灯，为什么不是同一天？',
        '翻过中间那些写满字的页',
        '……中间，有这么多次你。',
    ],
    [
        'door',
        'pulse',
        'office',
        '气闸在远处落下，管道把那一下轻响送到观察窗前。',
        '……谁回来了？',
        '陪她辨一辨开门与关门的声音',
        '……这一声，是进来。',
    ],
    [
        'mirror',
        'glass',
        'office',
        '小镜子靠在窗沿。她望着银面，慢慢把伞缘歪向左边。',
        '……跟着我的，是谁？',
        '转一下镜面，让映像离开再回来',
        '……这次，没有别人走进来。',
    ],
    [
        'wind',
        'light',
        'office',
        '通风叶片转了半圈，垂在窗边的细纸条浮了起来。',
        '……谁抬着它？',
        '伸手挡住再放开这股风',
        '……看不见，也能推。',
    ],
    [
        'kin',
        'water',
        'support',
        '培育柱里，小小的水凝体正顺着循环水打转。她久久看着那副轮廓。',
        '……它的边，跟我的一样。',
        '把两种伞缘的轮廓描在一起',
        '……像我，又不是我。',
    ],
    [
        'mimic',
        'kin',
        'support',
        '露缇试着把伞缘压成样本的模样。隔着玻璃，两张轮廓叠在一起。',
        '……变成这样，你还认得吗？',
        '请她用自己的节奏动一动',
        '……它能像我。我还是我。',
    ],
    [
        'breath',
        'touch',
        'support',
        '培育井边的气阀一开一合，她的伞缘也渐渐跟上那个节奏。',
        '……它停下，我也要停吗？',
        '关小气阀，等她自己舒展开',
        '……我可以，慢一点。',
    ],
    [
        'prism',
        'light',
        'living',
        '桌上的棱镜在她掌心投下两条彩带。',
        '……光，碎成了，好多颜色。',
        '转动棱镜，让彩虹落进她掌心',
        '……抓住了。暖暖的。',
    ],
    [
        'book',
        'light',
        'living',
        '我把绘本翻到海岸。她的指尖走到纸页边缘，停了一下。',
        '……再往前，是不是还有水？',
        '把下一页交给她亲手翻开',
        '……一张纸，装了这么远。',
    ],
    [
        'lamp',
        'light',
        'living',
        '我按了一下灯钮，茶几上的光圈收成一颗小亮点。',
        '……它睡着了吗？',
        '让她自己拨一次灯钮',
        '……是我，把光叫醒了。',
    ],
    [
        'pudding',
        'water',
        'dining',
        '布丁放到餐碟里时轻轻晃了一下。她伸过来的指尖也跟着晃。',
        '……这个，能吃一口吗？',
        '舀一勺递到她唇边',
        '……甜的，是给我的。',
    ],
    [
        'spoon',
        'touch',
        'dining',
        '我把空勺子放进她手心，把盛着水的瓷碟移近了一点。',
        '……它能把水送过去？',
        '扶住勺柄，让她自己舀一口',
        '……水跟着我的手来了。',
    ],
    [
        'kettle',
        'warmth',
        'dining',
        '黄铜壶盖抬了抬，壶嘴送出一小缕白汽。',
        '……是热的水，在说话吗？',
        '等壶凉一些，沿着壶身找水的去向',
        '……从这里进去，从那里出来。',
    ],
    [
        'sweet',
        'water',
        'dining',
        '我把糖水和布丁放在两只碟子里。它们的轮廓一点也不像。',
        '……里面有一样的东西？',
        '各尝一点，再闭上眼回想',
        '……都是甜甜的。',
    ],
    [
        'warmth',
        'touch',
        'dining',
        '杯子挪开后，桌面还留着一个温热的小圆。露缇把手掌覆在上面。',
        '……杯子走了，热还在？',
        '陪她等桌面慢慢凉下来',
        '……现在，只剩我的手温了。',
    ],
];
export const STUDIES = rows.map(([node, host, room, observation, question, gesture, answer]) => ({
    node,
    host,
    room,
    observation,
    question,
    gesture,
    answer,
}));
const labels = {
    pool: '01 主水池',
    wetdeck: '01 浅水平台',
    bedroom: '04 人类生活区 · 卧室',
    office: '02 错层观察室',
    support: '03 维生与培育区',
    living: '04 人类生活区 · 客厅',
    dining: '04 人类生活区 · 餐厨',
};
// The early hand-written scenes and the rotating observations share the same
// two encounters. The context is captured before a choice changes the web.
function firstScenes(ctx, script) {
    const beats = script.beats.map(beat => {
        if (!beat.choices)
            return beat;
        const choices = beat.choices.map(choice => {
            const effects = [];
            for (const effect of choice.effects) {
                if (effect.kind === 'promote')
                    continue;
                if (effect.kind === 'seed') {
                    if (ctx.knownWhitelist.includes(effect.nodeId) || !ctx.knownWhitelist.includes(effect.hostId))
                        continue;
                    const old = ctx.activeSeeds.find(s => s.targetKnowledgeId === effect.nodeId);
                    if (old && old.triggerRooms?.includes(ctx.actionTarget)) {
                        effects.push({ ...effect, kind: 'promote', hostId: old.hostId });
                    }
                    else if (!old) {
                        const hostId = effect.nodeId === 'kin' || effect.nodeId === 'spoon' ? ctx.focus1HopSubgraph.focus : effect.hostId;
                        effects.push({ ...effect, hostId });
                    }
                }
                else {
                    effects.push(effect);
                }
            }
            return { ...choice, effects };
        });
        return { ...beat, choices };
    });
    return { ...script, beats };
}
export function seasonalStudy(ctx, original, preferIntro = false) {
    const roomStudies = STUDIES.filter(s => s.room === ctx.actionTarget);
    const candidates = roomStudies.filter(s => ctx.knownWhitelist.includes(s.host));
    const fresh = candidates.filter(s => !ctx.knownWhitelist.includes(s.node) && !ctx.extinguishedNodes.includes(s.node));
    const seed = ctx.activeSeeds.find(s => roomStudies.some(row => row.node === s.targetKnowledgeId)
        && (s.triggerRooms?.includes(ctx.actionTarget) || !s.triggerRooms?.length));
    if (((preferIntro || ctx.slice <= 2) && !seed) || !candidates.length)
        return firstScenes(ctx, original);
    const study = roomStudies.find(s => s.node === seed?.targetKnowledgeId)
        ?? fresh[0] ?? candidates[(ctx.slice - 1) % candidates.length];
    const def = NODES.find(n => n.id === study.node);
    const hostId = seed?.hostId ?? ctx.focus1HopSubgraph.focus;
    const effects = [];
    if (def.tier === 'perception')
        effects.push({ kind: 'light', nodeId: def.id });
    else if (!ctx.knownWhitelist.includes(def.id))
        effects.push({ kind: seed ? 'promote' : 'seed', nodeId: def.id, hostId });
    effects.push({ kind: 'charge', hostId: study.host });
    const later = '……下次，也一起看。';
    return {
        id: ctx.actionTarget,
        where: labels[ctx.actionTarget],
        beats: [
            { speaker: 'inner', text: study.observation, expression: 'calm', body: 'open' },
            { speaker: 'lutie', text: study.question, expression: 'puzzled', body: 'peek' },
            {
                speaker: 'inner',
                text: seed
                    ? '她先认出了上次留下的那点感觉，又看向了我的手。'
                    : '她把那一点好奇留在我们中间，等我和她一起看。',
                expression: 'curious',
                choices: [
                    {
                        label: study.gesture,
                        hint: (NODES.find((n) => n.id === study.host)?.zh ?? '') + ' → ' + def.zh,
                        nodeId: def.id,
                        snapshotQuote: study.answer,
                        press: 3,
                        effects,
                        then: [{ speaker: 'lutie', text: study.answer, expression: 'sparkle', body: 'nod' }],
                    },
                    {
                        label: '先陪她安静一会儿',
                        hint: '保留这次感觉 · 压力 −5',
                        nodeId: study.host,
                        snapshotQuote: later,
                        press: -5,
                        effects: [{ kind: 'charge', hostId: study.host }],
                        then: [{ speaker: 'lutie', text: later, expression: 'calm', body: 'nestle' }],
                    },
                ],
            },
        ],
        close: [{ speaker: 'inner', text: '我记下她自己说出的那句话，合起了观察本。', expression: 'calm' }],
        journal: { entry: study.observation },
    };
}
const moments = {
    boundary: [
        '我的手和她的手隔着玻璃对齐。她看着这条看不见的分界，把手缩回一点，又伸了出来。',
        '……这里，是你到不了的地方？',
        '……我在这边。你在那边。我们能碰到这里。',
        '……隔开了，也能在一起。',
    ],
    home: [
        '我故意没去开客厅的灯。她却循着我放茶点的轻响，先把那盏灯打开了。',
        '……我可以，把这里叫作回来的地方吗？',
        '……因为你在，我想回来。',
        '……灯歇了，我也记得路。',
    ],
    identity: [
        '培育柱与玻璃镜里各有一副相似的轮廓。她不再跟着任何一边转动。',
        '……它们像我，哪个才是我？',
        '……这个动作，是我自己想做的。',
        '……叫我的时候，是我在答应。',
    ],
    freedom: [
        '露缇翻到绘本最后那片海，手却沿着纸页一直伸向窗外。',
        '……过了纸的边，还有可以去的地方吗？',
        '……我想去，我还没有看见的那边。',
        '……远方，是能自己选的方向。',
    ],
};
export function singularityScript(bud) {
    const [scene, question, first, second] = moments[bud.targetMindId];
    const name = NODES.find((n) => n.id === bud.targetMindId).zh;
    return {
        id: bud.singularityEventId,
        where: '奇点观测 · ' + name,
        beats: [
            { speaker: 'inner', text: scene, expression: 'curious', body: 'open' },
            { speaker: 'lutie', text: question, expression: 'puzzled', body: 'peek' },
            {
                speaker: 'inner',
                text: '她的微光在明灭之间停住了。这一次，要让她自己找到话语。',
                expression: 'calm',
                choices: [
                    [first, '握住她的手，听她说完'],
                    [second, '稍稍退开，把这一刻留给她'],
                ].map(([quote, label]) => ({
                    label,
                    hint: '见证心智 · ' + name,
                    nodeId: bud.targetMindId,
                    snapshotQuote: quote,
                    effects: [{ kind: 'hatch', budId: bud.id }],
                    then: [{ speaker: 'lutie', text: quote, expression: 'sparkle', body: 'nod' }],
                })),
            },
        ],
        close: [
            { speaker: 'inner', text: '那个词在她的光里慢慢停稳了。我把这一刻记在星图中央。', expression: 'happy' },
        ],
        journal: { entry: '她自己说出了「' + name + '」。这次观测将留在心智晶核旁。' },
    };
}
