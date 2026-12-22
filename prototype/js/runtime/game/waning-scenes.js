import { NODES } from "./catalog.js";
const caseLine = '过去，装满她的黄铜水箱足有二十公斤。如今在亲水台边托起它，轻如一捧水。舱门仍合着，我把箱口贴回池面。';
function remembers(ctx, id) {
    return ctx.knownWhitelist.includes(id);
}
// Yuma may name a loss in his notebook. Lutie can call only what is still
// recognisable to her. Name recognition includes the personal names it taught.
function speech(ctx, known, fallback = '……') {
    return known.find(([id]) => remembers(ctx, id))?.[1] ?? fallback;
}
function quietVoice(ctx) {
    return speech(ctx, [
        ['name', '……Yuma。'],
        ['touch', '……再碰一下。'],
        ['light', '……光。'],
        ['water', '……水。'],
    ]);
}
function lookbackChoice() {
    return {
        label: '在池边再提一次水箱',
        hint: '舱内回望 · 凝润无消耗',
        nodeId: 'water',
        snapshotQuote: '昔日二十公斤的重量，如今轻如一捧水。',
        effects: [{ kind: 'lookback' }],
        then: [
            { speaker: 'inner', text: caseLine, expression: 'teary', body: 'droop' },
            { speaker: 'yuma', text: '昔日二十公斤的重量，如今轻如一捧水。', body: 'nestle' },
        ],
    };
}
function lossScene(ctx, id) {
    if (id === 'glass')
        return {
            id,
            opening: '咚。她又撞到了观察窗。那块玻璃昨晚还被她熟练地绕开，今天却像一段突然变硬的水。',
            notice: speech(ctx, [
                ['water', '……水，变硬了？'],
                ['touch', '……碰到了。'],
            ]),
            prompt: '她在透明的阻碍前停住，把伞缘轻轻抵在我掌心对面。',
            gesture: '把掌心贴在她碰到的地方',
            reply: speech(ctx, [
                ['touch', '……碰到了。'],
                ['water', '……水，在这边。'],
                ['name', '……Yuma，在那边。'],
            ]),
            memory: '她再次遇到了窗面。我把手留在她碰得到的另一边。',
        };
    if (id === 'pudding')
        return {
            id,
            opening: '我从储物格取来一小勺布丁，带到池边。她没有去找小碟，只把融开的甜水从勺沿抿走。',
            notice: remembers(ctx, 'sweet') && remembers(ctx, 'water')
                ? '……甜的水。'
                : speech(ctx, [
                    ['sweet', '……甜的。'],
                    ['water', '……水。'],
                ]),
            prompt: '勺中的软食仍有熟悉的香气。她认出的只剩这次入口的感觉。',
            gesture: '把勺子放低，让她慢慢尝',
            reply: speech(ctx, [
                ['sweet', '……还是甜的。'],
                ['water', '……再一点水。'],
                ['name', '……Yuma。'],
            ]),
            memory: '她接住勺沿的一滴，已记不起那道甜点的名字。',
        };
    if (id === 'name')
        return {
            id,
            opening: '我在池边叫了她一声。她望着水纹，直到我把手伸到伞缘旁才转过来；她没有再叫我的名字。',
            notice: speech(ctx, [
                ['light', '……光，在这里。'],
                ['touch', '……碰一下。'],
            ]),
            prompt: '我把名牌翻到背面。她不必读出它，也可以在这里停一会儿。',
            gesture: '放下名牌，让她凭感觉靠近',
            reply: speech(ctx, [
                ['warmth', '……温热。'],
                ['touch', '……我碰得到。'],
                ['water', '……水。'],
            ]),
            memory: '称呼远去了，伞缘仍在我靠近时轻轻张开。',
        };
    if (id === 'familiar')
        return {
            id,
            opening: '她已经把好些事情留在过去，却仍在我走到浅台前时抬了抬手。',
            notice: '……Yuma？',
            prompt: '我没有出声。她等了一会儿，又用熟悉的节奏叫了我的名字。',
            gesture: '回应她的呼唤',
            reply: '……Yuma，还在。',
            memory: '今天她还认得我的名字。',
        };
    if (id === 'case')
        return {
            id,
            opening: caseLine,
            notice: quietVoice(ctx),
            prompt: '我没有打开外舱门。水箱就在浅台上，露缇的微光从箱口映到我的手背。',
            gesture: '托稳箱沿，把水接回池中',
            reply: quietVoice(ctx),
            memory: '这一次，我们留在原处，重新提起了曾经走过很远的水箱。',
        };
    return {
        id,
        opening: '我坐在浅台边等了一会儿。她没有应声，只朝水面的微光慢慢舒展。',
        notice: quietVoice(ctx),
        prompt: '她不需要回答。我把记录本放下，跟着她伞缘的起伏呼吸。',
        gesture: '和她一起静静留在水边',
        reply: quietVoice(ctx),
        memory: '我记下的，是一段无需名字的安静。',
    };
}
function topic(ctx) {
    if (ctx.legacyLookback && ctx.slice === 42 && ctx.caseRecalled)
        return 'case';
    const keys = ['glass', 'pudding', 'name'];
    const latest = ctx.extinguishedThisSlice.find((id) => keys.includes(id));
    if (latest)
        return latest;
    if (!ctx.knownWhitelist.length)
        return 'silent';
    const past = keys.filter((id) => ctx.extinguishedNodes.includes(id));
    if (past.length)
        return past[(ctx.slice - 1) % past.length];
    return remembers(ctx, 'name') ? 'familiar' : 'quiet';
}
export function waningScript(ctx) {
    const e = lossScene(ctx, topic(ctx));
    const subject = e.id === 'case' ? 'water' : e.id;
    const nodeId = NODES.some((n) => n.id === subject)
        ? subject
        : ctx.knownWhitelist.includes('name')
            ? 'name'
            : (ctx.knownWhitelist[0] ?? ctx.extinguishedThisSlice[0] ?? ctx.extinguishedNodes[0] ?? 'water');
    // Even when every word is gone, the researcher can keep the gesture that
    // happened on this branch. A silent child is never assigned a fabricated quote.
    const choices = [
        [e.gesture, e.reply, e.memory],
        ['先不教她，把手留在原处', quietVoice(ctx), '我把手留在那里，等她自己靠近。'],
    ].map(([label, voice, note], i) => ({
        label,
        hint: i === 0 ? '陪她辨认眼前的感觉' : '安静陪伴 · 压力 −3',
        nodeId,
        press: i === 0 ? 0 : -3,
        effects: [],
        snapshotQuote: voice === '……' ? note : voice,
        then: [
            { speaker: 'inner', text: note },
            {
                speaker: 'lutie',
                text: voice,
                ...(ctx.knownWhitelist.length
                    ? { expression: 'teary', body: 'nestle' }
                    : { expression: 'blank', body: 'droop', glow: 'soft' }),
            },
        ],
    }));
    if (ctx.legacyLookback && ctx.slice === 42 && !ctx.caseRecalled)
        choices.push(lookbackChoice());
    return {
        id: 'wane-' + e.id,
        where: '水域观测 · 退潮期',
        beats: [
            {
                speaker: 'inner',
                text: e.opening,
                expression: e.id === 'glass' ? 'shock' : 'calm',
                body: e.id === 'glass' ? 'flinch' : 'rest',
            },
            {
                speaker: 'lutie',
                text: e.notice,
                ...(ctx.knownWhitelist.length
                    ? { expression: 'puzzled', body: 'pause' }
                    : { expression: 'blank', body: 'droop', glow: 'soft' }),
            },
            { speaker: 'inner', text: e.prompt, expression: 'teary', body: 'droop', choices },
        ],
        close: [
            { speaker: 'inner', text: '我把今天这一刻写在页边，等她安静地回到水里。' },
        ],
        journal: { entry: e.memory },
    };
}
/** Late singularities obey the same recognition limits as other waning scenes. */
export function latePresentation(script, ctx) {
    const forbidden = NODES.filter((n) => !ctx.knownWhitelist.includes(n.id)).map((n) => n.zh);
    if (!remembers(ctx, 'name'))
        forbidden.push('Yuma', 'YUMA', '露缇');
    function filtered(beat) {
        if (beat.speaker !== 'lutie')
            return beat;
        let line = beat.text;
        if (!ctx.knownWhitelist.length)
            line = '……';
        else if (forbidden.some((word) => line.includes(word)))
            line = quietVoice(ctx);
        return line === beat.text ? beat : { ...beat, text: line };
    }
    const beats = script.beats.map(filtered);
    // A singularity can ripen just before the life-support bay or the living
    // room closes. Bring its materials to the water rather than taking her out.
    if (ctx.singularity && ctx.actionTarget === 'pool') {
        const poolScenes = {
            boundary: '我靠在水下的那面观察窗外。她把手心慢慢移到与我相对的位置。',
            home: '我把她喜欢的那盏灯搬到浅台，又从餐厨端来一个小碟。她循着灯暖靠到我身旁。',
            identity: '我在亲水台给她看样本观察片。她看了看水中的自己，做了一个片里的同类没有做过的动作。',
            freedom: '绘本最后一页摊在池边。我打开舷窗的遮光帘，让天光照在画中的海上。',
        };
        beats[0] = { ...beats[0], text: poolScenes[ctx.singularity.targetMindId] ?? beats[0].text };
    }
    const original = script.beats.at(-1).choices;
    const choices = original.map((c) => {
        const then = c.then.map(filtered), i = c.then.findIndex((b) => b.text === c.snapshotQuote);
        let quote = then[i]?.text ?? c.snapshotQuote;
        if (quote === '……')
            quote = then.find((b) => b.speaker !== 'lutie')?.text ?? quote;
        return { ...c, then, snapshotQuote: quote };
    });
    if (ctx.legacyLookback && ctx.slice === 42 && !ctx.caseRecalled && ctx.singularity && choices.length === 2) {
        const earlier = choices[0];
        // The insight still occurs if the player takes the
        // optional last look here instead of selecting the case on the map.
        const memory = lookbackChoice();
        choices.push({
            ...earlier,
            label: earlier.label + '，再提一次水箱',
            hint: earlier.hint + ' · 舱内回望',
            effects: [...earlier.effects, { kind: 'lookback' }],
            snapshotQuote: earlier.snapshotQuote,
            then: [
                { speaker: 'inner', text: caseLine, expression: 'calm', body: 'nestle' },
                earlier.then.find((b) => b.text === earlier.snapshotQuote) ?? memory.then[1],
            ],
        });
    }
    if (ctx.legacyLookback && ctx.slice === 42 && ctx.caseRecalled && script.id !== 'wane-case') {
        beats[0] = { ...beats[0], text: caseLine + beats[0].text };
    }
    beats[beats.length - 1] = { ...beats.at(-1), choices };
    return { ...script, beats, close: script.close.map(filtered) };
}
