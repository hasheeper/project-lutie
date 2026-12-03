const scripts = {
    office: {
        id: 'office', where: '02 错层观察室',
        beats: [
            {
                speaker: 'inner', text: '我刚把观察室的灯调暗一点，露缇就从池底慢悠悠浮了上来，停在离玻璃只有一掌远的地方。',
                expression: 'calm', body: 'open', pulse: true, glassTouch: false, glow: 'steady',
            },
            {
                speaker: 'lutie', text: '……凉的。Yuma，你在那边吗？',
                expression: 'curious', body: 'pause', glassTouch: { active: true, press: 0.92 }, glow: 'pulse',
            },
            {
                speaker: 'lutie', text: '……手，过不去。为什么？',
                expression: 'puzzled', body: 'pause', glassTouch: { active: true, press: 1.05 }, glow: 'pulse',
                choices: [
                    {
                        label: '把掌心隔着玻璃贴上去', hint: '玻璃 · 萌芽倒影 · 压力 +8',
                        nodeId: 'glass', snapshotQuote: '……碰到了。好像，又没有碰到。',
                        press: 8,
                        effects: [
                            { kind: 'light', nodeId: 'glass' },
                            { kind: 'seed', hostId: 'glass', nodeId: 'reflection' },
                            { kind: 'charge', hostId: 'glass' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '我把手掌正对着她的手贴上去。中间隔着十二毫米的厚玻璃，不过能感觉到她的荧光顺着手腕亮了一截。',
                                expression: 'curious', body: 'open', pulse: true, glassTouch: { active: true, press: 1.18 }, glow: 'flicker',
                            },
                            {
                                speaker: 'lutie', text: '……碰到了。好像，又没有碰到。',
                                expression: 'sparkle', body: 'bounce', pulse: true, glassTouch: { active: true, press: 1.12 }, glow: 'pulse',
                            },
                        ],
                    },
                    {
                        label: '对着玻璃呵口气，画个圆圈', hint: '玻璃 · 会起雾的 · 压力 +4',
                        nodeId: 'glass', snapshotQuote: '……我这边，画不出来。',
                        press: 4,
                        effects: [
                            { kind: 'light', nodeId: 'glass' },
                            { kind: 'ambient', hostId: 'glass', zh: '会起雾的', en: 'misted' },
                            { kind: 'charge', hostId: 'glass' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '我哈出一片白雾顺手画了个圈，她立刻把脸凑过来，学着我的样子在池里吐了一串小气泡。',
                                expression: 'sparkle', body: 'peek', pulse: true, glassTouch: { active: true, press: 0.78 }, glow: 'pulse',
                            },
                            {
                                speaker: 'lutie', text: '……我这边，画不出来。',
                                expression: 'puzzled', body: 'shake', glassTouch: { active: true, press: 0.82 }, glow: 'pulse',
                            },
                        ],
                    },
                    {
                        label: '轻轻敲两下，陪她静静待一会儿', hint: '鼓点 · 敲两下 · 压力 −6',
                        nodeId: 'pulse', snapshotQuote: '……嗯，还在。那就好。',
                        press: -6,
                        effects: [
                            { kind: 'light', nodeId: 'pulse' },
                            { kind: 'ambient', hostId: 'pulse', zh: '响了两次', en: 'twice' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '我照着平常的节奏轻敲两下。她没有着急游走，只是把五指慢慢张开，像水母一样稳稳浮在窗前。',
                                expression: 'calm', body: 'open', pulse: true, glassTouch: { active: true, press: 0.86 }, glow: 'steady',
                            },
                            {
                                speaker: 'lutie', text: '……嗯，还在。那就好。',
                                expression: 'happy', body: 'nod', glassTouch: { active: true, press: 0.9 }, glow: 'steady',
                            },
                        ],
                    },
                ],
            },
        ],
        close: [
            {
                speaker: 'inner', text: '过了一会儿她心满意足地挥了挥手，慢慢沉回水池深处，伞缘那圈微光一路亮到洞口。',
                expression: 'happy', body: 'open', pulse: true, glassTouch: false, glow: 'steady',
            },
        ],
        journal: { entry: '傍晚隔着玻璃和她待了很久。她反复试探着玻璃的厚度，回去时伞缘的荧光比平时亮了不少。' },
    },
    living: {
        id: 'living', where: '04 人类生活区 · 客厅',
        beats: [
            {
                speaker: 'inner', text: '移门合上后，客厅里只留了角落那盏落地灯。露缇坐在地毯边的沙发旁，离我比隔着观察窗时近得多。',
                expression: 'calm', body: 'rest', glassTouch: false, glow: 'steady',
            },
            {
                speaker: 'lutie', text: '……光，碎成了，好多颜色。',
                expression: 'sparkle', body: 'double', pulse: true, glow: 'pulse',
            },
            {
                speaker: 'lutie', text: '……书里画的这片海，和窗外那片，一样吗？',
                expression: 'curious', body: 'pause', glow: 'pulse',
                choices: [
                    {
                        label: '转动棱镜，让彩虹落进她掌心', hint: '光影 → 棱镜 · 压力 +4',
                        nodeId: 'prism', snapshotQuote: '……抓住了。暖暖的。',
                        press: 4,
                        effects: [
                            { kind: 'seed', hostId: 'light', nodeId: 'prism' },
                            { kind: 'promote', hostId: 'light', nodeId: 'prism' },
                            { kind: 'charge', hostId: 'light' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '我轻轻转了转棱镜，一道小小的七彩光带刚好滑进她摊开的手心。她屏住呼吸，一动都不敢动。',
                                expression: 'sparkle', body: 'open', glow: 'pulse',
                            },
                            {
                                speaker: 'lutie', text: '……抓住了。暖暖的。',
                                expression: 'happy', body: 'bounce', pulse: true, glow: 'pulse',
                            },
                        ],
                    },
                    {
                        label: '拿湿毛巾轻轻擦过她手背', hint: '触碰 · 温热的 · 凝润 +8 · 压力 −4',
                        nodeId: 'touch', snapshotQuote: '……Yuma 的手，很舒服。',
                        hyd: 8, press: -4,
                        effects: [
                            { kind: 'light', nodeId: 'touch' },
                            { kind: 'ambient', hostId: 'touch', zh: '温热的', en: 'warm to the touch' },
                            { kind: 'charge', hostId: 'touch' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '温凉的湿巾贴上去时，她自然地翻过手腕，顺着我的掌心慢慢贴稳，像只怕干掉的小动物。',
                                expression: 'happy', body: 'open', glow: 'steady',
                            },
                            {
                                speaker: 'lutie', text: '……Yuma 的手，很舒服。',
                                expression: 'squeeze', body: 'nestle', pulse: true, glow: 'steady',
                            },
                        ],
                    },
                    {
                        label: '翻开下一页，指给她看海浪', hint: '绘本 · 纸上的海 · 压力 −6',
                        nodeId: 'book', snapshotQuote: '……等我准备好了，一起去看吧。',
                        press: -6,
                        effects: [
                            { kind: 'seed', hostId: 'light', nodeId: 'book' },
                            { kind: 'promote', hostId: 'light', nodeId: 'book' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '绘本翻到跨页的大海，她转头看了看玻璃移门外的水池，又低头轻轻戳了戳画里的浪花。',
                                expression: 'curious', body: 'peek', glow: 'steady',
                            },
                            {
                                speaker: 'lutie', text: '……等我准备好了，一起去看吧。',
                                expression: 'happy', body: 'open', pulse: true, glow: 'steady',
                            },
                        ],
                    },
                ],
            },
        ],
        close: [
            {
                speaker: 'yuma', text: '差不多该回水里泡一泡了，明天晚上咱们接着看下一页。',
                expression: 'calm', body: 'rest', glow: 'steady',
            },
        ],
        journal: { entry: '请她上岸在客厅待了二十分钟。送她回亲水台时，她扶着门框回头看了一眼还亮着灯的沙发。' },
    },
    dining: {
        id: 'dining', where: '04 人类生活区 · 餐厨',
        beats: [
            {
                speaker: 'inner', text: '刚把从法叶街买回来的焦糖布丁摆上餐桌，露缇就探过半个身子，眼睛一眨不眨地盯着那个小瓷碟。',
                expression: 'curious', body: 'peek', glassTouch: false, glow: 'steady',
            },
            {
                speaker: 'yuma', text: '噗——别乱比喻啊，这是吃的。虽然从弹性上来说……好像确实有一点像。',
                expression: 'puzzled', body: 'pause', glow: 'steady',
            },
            {
                speaker: 'lutie', text: '……香香的。我可以，尝一口吗？',
                expression: 'yummy', body: 'open', glow: 'pulse',
                choices: [
                    {
                        label: '舀一小勺递到她唇边', hint: '味觉 → 布丁 · 压力 +4',
                        nodeId: 'pudding', snapshotQuote: '……甜的！……布，丁。',
                        press: 4,
                        effects: [
                            { kind: 'seed', hostId: 'water', nodeId: 'pudding' },
                            { kind: 'promote', hostId: 'water', nodeId: 'pudding' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '焦糖刚在舌尖化开，她整个人一下子愣住了，伞缘的光晕温柔地漾开一圈。',
                                expression: 'shock', body: 'pause', pulse: true, glow: 'pulse',
                            },
                            {
                                speaker: 'lutie', text: '……甜的！……布，丁。',
                                expression: 'sparkle', body: 'bounce', pulse: true, glow: 'pulse',
                            },
                        ],
                    },
                    {
                        label: '先把清水杯推到她手边', hint: '水 · 萌芽餐具 · 凝润 +8 · 压力 −4',
                        nodeId: 'water', snapshotQuote: '……凉凉的水，装在杯子里。',
                        hyd: 8, press: -4,
                        effects: [
                            { kind: 'seed', hostId: 'water', nodeId: 'spoon' },
                            { kind: 'ambient', hostId: 'water', zh: '一小口', en: 'a little sip' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '她两只手捧起玻璃水杯，先贴在脸颊上蹭了蹭凉意，才小心翼翼抿了一小口。',
                                expression: 'squeeze', body: 'nestle', glow: 'steady',
                            },
                            {
                                speaker: 'lutie', text: '……凉凉的水，装在杯子里。',
                                expression: 'happy', body: 'open', glow: 'steady',
                            },
                        ],
                    },
                    {
                        label: '把小银勺递给她，让她自己试', hint: '触碰 → 餐具 · 压力 −8',
                        nodeId: 'spoon', snapshotQuote: '……跑掉了。不过，不用隔着玻璃，真好。',
                        press: -8,
                        effects: [
                            { kind: 'light', nodeId: 'touch' },
                            { kind: 'seed', hostId: 'touch', nodeId: 'spoon' },
                            { kind: 'promote', hostId: 'touch', nodeId: 'spoon' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '小银勺在她手里有点打滑，第一下差点把布丁整个铲飞，她自己先不好意思地缩了缩肩膀。',
                                expression: 'shock', body: 'flinch', glow: 'pulse',
                            },
                            {
                                speaker: 'lutie', text: '……跑掉了。不过，不用隔着玻璃，真好。',
                                expression: 'happy', body: 'nestle', glow: 'steady',
                            },
                        ],
                    },
                ],
            },
        ],
        close: [
            {
                speaker: 'yuma', text: '下次路过法叶街，我再顺手多带两个回来。先回水里歇会儿吧。',
                expression: 'happy', body: 'open', glow: 'steady',
            },
        ],
        journal: { entry: '晚饭后带她在餐桌前尝了法叶街的焦糖布丁。这是她第一次把“甜”和具体的食物对应起来。' },
    },
    support: {
        id: 'support', where: '03 维生与培育区',
        beats: [
            {
                speaker: 'inner', text: '维生区只有换热锅炉低低的蒸汽声。露缇停在黄铜护栏前，一动不动地看着右边两根发蓝光的培育柱。',
                expression: 'curious', body: 'pause', glassTouch: false, glow: 'steady',
            },
            {
                speaker: 'lutie', text: '……它们，不看我，也不说话。',
                expression: 'blank', body: 'droop', glassTouch: false, glow: 'flicker',
            },
            {
                speaker: 'lutie', text: '……那，柱子里面，也是我吗？',
                expression: 'teary', body: 'droop', glow: 'flicker',
                choices: [
                    {
                        label: '轻声说：你和它们不一样', hint: '同类 · 萌芽拟态 · 压力 +10',
                        nodeId: 'kin', snapshotQuote: '……嗯。这里，有名字。我是，露缇。',
                        press: 10,
                        effects: [
                            { kind: 'seed', hostId: 'water', nodeId: 'kin' },
                            { kind: 'promote', hostId: 'water', nodeId: 'kin' },
                            { kind: 'seed', hostId: 'kin', nodeId: 'mimic' },
                            { kind: 'charge', hostId: 'kin' },
                        ],
                        then: [
                            {
                                speaker: 'yuma', text: '不一样的。它们只是顺着水漂，而你会记得布丁是甜的，也记得我的名字——你是露缇。',
                                expression: 'calm', body: 'open', pulse: true, glow: 'pulse',
                            },
                            {
                                speaker: 'lutie', text: '……嗯。这里，有名字。我是，露缇。',
                                expression: 'happy', body: 'nod', pulse: true, glow: 'pulse',
                            },
                        ],
                    },
                    {
                        label: '牵起她的手，先离开冷清的培育井', hint: '触碰 · 萌芽同类 · 压力 −6',
                        nodeId: 'touch', snapshotQuote: '……好。回池边去吧，这里有点冷。',
                        press: -6,
                        effects: [
                            { kind: 'light', nodeId: 'touch' },
                            { kind: 'seed', hostId: 'touch', nodeId: 'kin' },
                            { kind: 'ambient', hostId: 'touch', zh: '握紧的', en: 'held tight' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '看她压力涨得太快，我伸手握住她发凉的指尖，带她退开两步，远离那两道太刺眼的冷青光。',
                                expression: 'drowsy', body: 'nestle', glow: 'steady',
                            },
                            {
                                speaker: 'lutie', text: '……好。回池边去吧，这里有点冷。',
                                expression: 'drowsy', body: 'nod', glow: 'steady',
                            },
                        ],
                    },
                ],
            },
        ],
        close: [
            {
                speaker: 'inner', text: '往回走的时候，她一直低着头，一根一根悄悄数着自己的手指。',
                expression: 'calm', body: 'droop', glassTouch: false, glow: 'steady',
            },
        ],
        journal: { entry: '带她去维生区维护设备时，她第一次近距离看见野生水凝体样本。压力涨得很快，这间屋子暂时不宜久留。' },
    },
    pool: {
        id: 'pool', where: '01 水域与亲水台',
        beats: [
            {
                speaker: 'inner', text: '我脱掉鞋，把脚伸进浅台边的水里。露缇从我脚边浮上来，悄悄把裙边也舒展开。',
                expression: 'calm', body: 'open',
            },
            {
                speaker: 'lutie', text: '……脚趾，在水里，好多小影子。',
                expression: 'curious', body: 'peek',
            },
            {
                speaker: 'inner', text: '我刚动了一下脚趾，她就用手指轻轻拨了拨我的倒影。',
                expression: 'curious', body: 'rest',
                choices: [
                    {
                        label: '伸手与她一起拨开倒影', hint: '水面 → 倒影 · 压力 −5',
                        nodeId: 'reflection', snapshotQuote: '……碎掉了，还会回来。',
                        press: -5,
                        effects: [
                            { kind: 'seed', hostId: 'water', nodeId: 'reflection' },
                            { kind: 'promote', hostId: 'water', nodeId: 'reflection' },
                            { kind: 'charge', hostId: 'water' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '我们把手放到同一圈水纹里。两张脸散开，又慢慢浮回原处。',
                                expression: 'happy', body: 'open',
                            },
                            {
                                speaker: 'lutie', text: '……碎掉了，还会回来。',
                                expression: 'sparkle', body: 'nod',
                            },
                        ],
                    },
                    {
                        label: '让她靠着池沿安静漂一会儿', hint: '水 · 托着的 · 压力 −8',
                        nodeId: 'water', snapshotQuote: '……这里，可以歇着。',
                        press: -8,
                        effects: [
                            { kind: 'ambient', hostId: 'water', zh: '托着的', en: 'holding' },
                            { kind: 'charge', hostId: 'water' },
                        ],
                        then: [
                            {
                                speaker: 'inner', text: '水托住她的肩膀，我把声音也放轻。',
                                expression: 'calm', body: 'nestle',
                            },
                            {
                                speaker: 'lutie', text: '……这里，可以歇着。',
                                expression: 'drowsy', body: 'sleep',
                            },
                        ],
                    },
                ],
            },
        ],
        close: [
            {
                speaker: 'inner', text: '等她的伞缘重新变得透亮，我们才依依不舍地离开浅台。',
                expression: 'calm', body: 'rest',
            },
        ],
        journal: { entry: '陪她泡脚。她在水里松开手心，伞缘重新舒展开。' },
    },
};
export function roomScript(ctx) {
    return scripts[ctx.actionTarget] ?? scripts.office;
}
