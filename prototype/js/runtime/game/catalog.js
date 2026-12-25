import { COMMON_WORDS, CHART_SPAN, CONSTELLATIONS, HINTS, SEEDS } from "./constellations.js";
export { THEMES, QUADRANTS, CHART_SPAN } from "./constellations.js";
export const TIERS = {
    perception: { en: 'PERCEPTION', zh: '感知' },
    knowledge: { en: 'KNOWLEDGE', zh: '知识' },
    mind: { en: 'MIND', zh: '心智' },
};
const original = [
    /* Perception */
    {
        id: 'water', tier: 'perception', en: 'Water', zh: '水', at: [0.205, 0.225], lit: true,
        traces: [['flow', '流动'], ['bubble', '气泡'], ['surface', '水面'], ['warm', '温'], ['drink', '喝'], ['float', '漂']],
        latent: [['ripple', '涟漪'], ['deep', '深处']],
        note: { en: 'The first thing she knew. It holds her up.', zh: '她最早认得的东西。托着她。' },
    },
    {
        id: 'pain', tier: 'perception', en: 'Pain', zh: '痛', at: [0.245, 0.44], lit: true,
        traces: [['sting', '刺'], ['bump', '撞'], ['edge', '边缘'], ['tense', '发紧'], ['stop', '停住']],
        latent: [['sharp', '尖锐'], ['afraid', '害怕']],
        note: { en: 'Something stopped her, and it stayed.', zh: '有什么挡住了她，留下了感觉。' },
    },
    {
        id: 'light', tier: 'perception', en: 'Light', zh: '光', at: [0.595, 0.225], lit: true,
        traces: [['glow', '微光'], ['shimmer', '闪烁'], ['ray', '光束'], ['warmth', '暖'], ['shadow', '影子']],
        latent: [['flicker', '明灭'], ['reflection', '反光']],
        note: { en: 'What she reads the room by.', zh: '她用来读懂房间的东西。' },
    },
    {
        id: 'touch', tier: 'perception', en: 'Touch', zh: '触碰', at: [0.312, 0.612], lit: true,
        traces: [['palm', '掌心'], ['press', '按'], ['smooth', '滑'], ['contact', '贴着']],
        latent: [['hold', '握住'], ['warmth', '温度']],
        note: { en: 'Something meets her skin and does not leave.', zh: '有东西贴上来，没有走开。' },
    },
    {
        id: 'cold', tier: 'perception', en: 'Cold', zh: '冰凉', at: [0.111, 0.205], by: 'water',
        traces: [['chill', '凉意'], ['current', '水流'], ['shiver', '颤'], ['numb', '麻']],
        note: { en: 'Water moving faster than she does.', zh: '比她流得更快的水。' },
    },
    {
        id: 'pulse', tier: 'perception', en: 'Sound', zh: '声音', at: [0.59, 0.425], by: 'knock',
        traces: [['beat', '拍'], ['knock', '敲'], ['rhythm', '节奏'], ['near', '靠近']],
        note: { en: 'A sound through the glass, again and again. Someone is there.', zh: '隔着玻璃一下一下传过来的声音。有人在。' },
    },
    /* Knowledge */
    {
        id: 'glass', tier: 'knowledge', en: 'Glass', zh: '玻璃', at: [0.415, 0.342], lit: true,
        traces: [['clear', '透明'], ['hard', '坚硬'], ['reflection', '倒影'], ['tap', '叩'], ['fog', '雾气']],
        latent: [['chill', '冰面'], ['face', '脸']],
        note: { en: 'Clear, hard, and between us.', zh: '透明，坚硬，在我们之间。' },
    },
    {
        id: 'pudding', tier: 'knowledge', en: 'Pudding', zh: '布丁', at: [0.405, 0.768], lit: true,
        traces: [['sweet', '甜'], ['soft', '软'], ['wobble', '晃动'], ['spoon', '勺子'], ['gift', '递来'], ['yellow', '黄色']],
        latent: [['jelly', '果冻'], ['spoonful', '一口']],
        note: { en: 'Soft food passed in from my side.', zh: '从我这边递进去的软东西。' },
    },
    {
        id: 'lamp', tier: 'knowledge', en: 'Lamp', zh: '灯', at: [0.069, 0.699], lit: true,
        traces: [['switch', '开关'], ['bulb', '灯泡'], ['night', '夜'], ['hum', '嗡鸣']],
        latent: [['warm light', '暖光'], ['dark', '熄灭']],
        note: { en: 'Light that people turn on and off.', zh: '人可以打开、关上的光。' },
    },
    {
        id: 'name', tier: 'knowledge', en: 'Name', zh: '名字', at: [0.212, 0.885], lit: true,
        traces: [['Lutie', '露缇'], ['Yuma', 'Yuma'], ['call', '呼唤'], ['letters', '字']],
        latent: [['answer', '回应'], ['mine', '我的']],
        note: { en: 'A sound that means her.', zh: '一个指的是她的声音。' },
    },
    {
        id: 'clock', tier: 'knowledge', en: 'Clock', zh: '时钟', at: [0.945, 0.315],
        traces: [['tick', '滴答'], ['hour', '小时'], ['dawn', '清晨'], ['repeat', '重复']],
        note: { en: 'The lamps keep their own hours.', zh: '灯有自己的作息。' },
    },
    {
        id: 'years', tier: 'knowledge', en: '8 Years', zh: '八年', at: [0.945, 0.468],
        traces: [['count', '计数'], ['season', '季节'], ['cycle', '轮回'], ['end', '终点']],
        note: { en: 'How long one turn of her lasts.', zh: '她一轮生命的长度。' },
    },
    {
        id: 'window', tier: 'knowledge', en: 'Window', zh: '窗', at: [0.755, 0.09],
        traces: [['frame', '窗框'], ['view', '景'], ['latch', '窗扣']],
        note: { en: 'Glass that people look out of.', zh: '人从里面往外看的玻璃。' },
    },
    { id: 'thirst', tier: 'perception', en: 'Thirst', zh: '干渴',
        traces: [['dry', '干的'], ['faint', '发轻']], note: { en: 'The air draws water out of her.', zh: '她在干燥的空气里缩小了。' } },
    { id: 'sting', tier: 'perception', en: 'Sting', zh: '刺痛',
        traces: [['sharp', '尖的'], ['curl', '蜷缩']], note: { en: 'Too many sensations at once.', zh: '挤在一起的感觉也会刺痛。' } },
    { id: 'prism', tier: 'knowledge', en: 'Prism', zh: '棱镜',
        traces: [['spectrum', '彩虹'], ['edge', '棱边']], note: { en: 'One ray becomes a ribbon of colours.', zh: '转动这块透明的小东西，一束光就会在掌心分开。' } },
    { id: 'reflection', tier: 'knowledge', en: 'Reflection', zh: '倒影',
        traces: [['double', '成双'], ['ripple', '晃动']], note: { en: 'The twin moves with her.', zh: '她向左，水里另一个她也向左。' } },
    { id: 'book', tier: 'knowledge', en: 'Picture book', zh: '绘本',
        traces: [['paper', '纸页'], ['ink', '墨迹']], note: { en: 'A world she can turn over.', zh: '翻开薄薄的一页，眼前就换了地方。' } },
    { id: 'spoon', tier: 'knowledge', en: 'Cutlery', zh: '餐具',
        traces: [['silver', '银亮'], ['handle', '长柄']], note: { en: 'A little pool of sweet water in a hand.', zh: '勺子也能托住一小汪甜水。' } },
    { id: 'kin', tier: 'knowledge', en: 'Kindred', zh: '同类',
        traces: [['bell', '伞缘'], ['colony', '群体']], note: { en: 'The other bell moves like hers.', zh: '两边伞缘收缩的节拍很像。' } },
    { id: 'mimic', tier: 'knowledge', en: 'Mimicry', zh: '拟态',
        traces: [['shape', '轮廓'], ['copy', '仿效']], note: { en: 'Her shape remembers another.', zh: '她能让自己的轮廓记住另一种样子。' } },
    /* Mind */
    {
        id: 'boundary', tier: 'mind', en: 'Boundary', zh: '边界', at: [0.292, 0.332],
        traces: [['inside', '里面'], ['outside', '外面'], ['self', '自己'], ['membrane', '膜']],
        note: {
            en: 'Pain stops at the glass. For the first time she tells "me" from "outside".',
            zh: '痛停在玻璃这一边',
        },
    },
    {
        id: 'finite', tier: 'mind', en: 'Finite', zh: '有限', at: [0.867, 0.23], sealed: true,
        traces: [['last', '最后'], ['fade', '消褪'], ['remain', '留下']],
        note: { en: 'Every sound is one of a number.', zh: '每一下声响，都在一个数字里。' },
    },
    {
        id: 'home', tier: 'mind', en: 'Home', zh: '依恋', at: [0.305, 0.755],
        traces: [['return', '回来'], ['stay', '停留'], ['together', '一起']],
        note: { en: 'Where the warm hand is.', zh: '温暖的手所在的地方。' },
    },
];
const additions = [
    ['glint', 'perception', 'Glint', '波光', '把光斑引到浅台的波峰，等她发现它会碎成许多小点。', ['scattered', '碎银似的'], ['fleeting', '一闪的'], ['rippling', '颤亮的']],
    ['waterPressure', 'perception', 'Water pressure', '水压', '请她把掌心放低一层台阶，比较两处水把手托起的力道。', ['pressing', '推挤的'], ['deepening', '往下重的'], ['even', '匀匀的']],
    ['sway', 'perception', 'Sway', '摇晃', '拨一下水面，等她分清是水在摇还是自己在动。', ['rocking', '摇摇的'], ['slow swing', '摆得慢的'], ['unsteady', '不稳的']],
    ['salt', 'perception', 'Salt', '咸', '把一滴海盐水放进清水，看看她的伞缘会追去哪边。', ['briny', '咸涩的'], ['ocean scent', '带海味的'], ['gritty', '细粒的']],
    ['float', 'perception', 'Buoyancy', '漂浮', '慢慢松开掌心，记录她第一次任水托起身体的位置。', ['buoyant', '往上托的'], ['weightless', '没重量的'], ['loose', '松开的']],
    ['warmth', 'perception', 'Warmth', '温热', '暖流和热杯壁都留下一点余温。她会先贴近哪一个？', ['tepid', '温温的'], ['lingering', '余温未散的'], ['close', '靠着的']],
    ['sweet', 'perception', 'Sweet', '甜', '把同样一勺糖分别溶进水里、拌进布丁，看看她是否还认得。', ['sugary', '甜丝丝的'], ['mellow', '柔和的'], ['sticky', '黏着的']],
    ['echo', 'perception', 'Echo', '回声', '先敲一下空管，等回来的那一下。它从哪一边响起？', ['returning', '折回的'], ['distant', '听着远的'], ['hollow', '空空的']],
    ['shadow', 'perception', 'Shadow', '影子', '沿着伞缘移灯，观察她在什么时候认出墙上跟着转的影子。', ['dim', '暗暗的'], ['elongated', '拖长的'], ['soft-edge', '边缘软的']],
    ['breath', 'perception', 'Breath', '呼吸', '换气时把掌心贴近她的伞缘，让呼气和张合暂时同拍。', ['pulsing', '一起一伏的'], ['gentle', '柔缓的'], ['rhythmic', '有节奏的']],
    ['wind', 'perception', 'Breeze', '风', '把通气窗拉开一指宽。她看不见，为什么发梢却先动了？', ['brushing', '掠过的'], ['invisible', '看不见的'], ['cooling', '带走热的']],
    ['foam', 'perception', 'Foam', '泡沫', '等一小团白泡靠岸，数它在她指间留下几个空圈。', ['frothy', '带白沫的'], ['bursting', '会破的'], ['tiny', '细小的']],
    ['shell', 'knowledge', 'Shell', '贝壳', '把贝壳分别放在水里和耳边，记录她认出同一种形状的瞬间。', ['ridged', '有纹的'], ['curved', '弯弯的'], ['resonant', '有回音的']],
    ['mirror', 'knowledge', 'Mirror', '镜子', '让她同时面对镜面和样本缸，看看哪一边会回应她的挥手。', ['silver', '银亮的'], ['reversed', '左右颠倒的'], ['polished', '滑亮的']],
    ['door', 'knowledge', 'Door', '舱门', '低声说一声回来，再开门。她是否听得出门闩落下和抬起？', ['hinged', '会转开的'], ['latched', '扣住的'], ['threshold', '隔一线的']],
    ['kettle', 'knowledge', 'Kettle', '水壶', '轻碰冷却的黄铜壶，再指一指蒸汽从哪里冒出来。', ['brass', '黄铜色的'], ['steaming', '冒汽的'], ['whistling', '会鸣的']],
    ['mark', 'knowledge', 'Mark', '记号', '递给她一支水下耐水记号笔，看她怎样在湿纸或水下玻璃内壁留下不会被水冲散的痕迹。', ['line', '细线'], ['trace', '笔迹'], ['sign', '签名']],
    ['sea', 'knowledge', 'Open sea', '真正的海', '海鸟或列车余声越过窗框，第一次意识到世界还在往前延伸。', ['boundless', '望不到头的'], ['swelling', '涌起的'], ['salty air', '有咸气的']],
    ['sky', 'knowledge', 'Sky', '天空', '从窗前抬头。哪一块蓝色不会像舱顶那样留下水滴？', ['open', '开阔的'], ['pale', '淡蓝的'], ['high', '很高的']],
    ['crowd', 'knowledge', 'Crowd', '人群', '在散去的人声里再叫她的名字，等她分出那个熟悉的声源。', ['many voices', '许多声音的'], ['passing', '擦身的'], ['warm air', '暖烘烘的']],
    ['identity', 'mind', 'Self', '自我', '把她亲手选出的姿势留给样本缸的倒影。她如何辨认自己？', ['mine', '是我的'], ['different', '有一点不同的'], ['chosen', '自己选的']],
    ['freedom', 'mind', 'The far shore', '远方', '让她自己翻过绘本的最后一页，听听她还想往哪里去。', ['beyond', '还在更远的'], ['unfolding', '向外展开的'], ['possible', '还可以的']],
];
const extra = additions.map(([id, tier, en, zh, hint, ...traces]) => ({
    id, tier, en, zh, traces, note: { en, zh: hint },
}));
const definitions = [...original, ...extra];
const quadrants = new Map(Object.entries(CONSTELLATIONS).flatMap(([q, ids]) => ids.map(id => [id, q])));
const LAYOUT_GROUPS = [
    {
        mind: 'boundary',
        quadrant: 'water',
        loop: ['water', 'pain', 'glass'],
        peers: ['cold', 'waterPressure', 'float', 'sway', 'foam', 'salt', 'thirst', 'shell'],
    },
    {
        mind: 'home',
        quadrant: 'human',
        loop: ['touch', 'name', 'pudding'],
        peers: ['lamp', 'warmth', 'sweet', 'spoon', 'prism', 'kettle', 'mark'],
    },
    {
        mind: 'freedom',
        quadrant: 'world',
        loop: ['light', 'book', 'window'],
        peers: ['pulse', 'wind', 'door', 'clock', 'years', 'sea', 'sky', 'crowd', 'finite'],
    },
    {
        mind: 'identity',
        quadrant: 'boundary',
        loop: ['reflection', 'kin', 'mimic'],
        peers: ['mirror', 'shadow', 'glint', 'sting', 'breath', 'echo'],
    },
];
const GROUP_BY_MIND = new Map(LAYOUT_GROUPS.map(g => [g.mind, g]));
// Single-Sun (0 or 1 active Mind): focal Mind crowned dead-centre [0.50, 0.48],
// its 3 major parents forming a generous centroid triangle around it, and the
// other 3 themes resting cleanly in balanced outer arcs clearing corner HUDs.
const SINGLE_SEEDS = {
    C: {
        box: { x0: 0.06, x1: 0.68, y0: 0.14, y1: 0.72 },
        heart: [0.5, 0.48],
        loop: [[0.39, 0.34], [0.43, 0.65], [0.64, 0.45]],
        peers: [[0.23, 0.27], [0.27, 0.44], [0.12, 0.31], [0.16, 0.48], [0.3, 0.14], [0.42, 0.16], [0.34, 0.56], [0.55, 0.31], [0.07, 0.43]],
    },
    O0: {
        box: { x0: 0.055, x1: 0.44, y0: 0.56, y1: 0.91 },
        heart: [0.24, 0.77],
        loop: [[0.27, 0.65], [0.24, 0.89], [0.39, 0.82]],
        peers: [[0.08, 0.64], [0.16, 0.68], [0.36, 0.72], [0.34, 0.9], [0.13, 0.8], [0.43, 0.9], [0.06, 0.75], [0.29, 0.78], [0.43, 0.74]],
    },
    O1: {
        box: { x0: 0.5, x1: 0.945, y0: 0.075, y1: 0.46 },
        heart: [0.74, 0.25],
        loop: [[0.58, 0.16], [0.8, 0.34], [0.75, 0.09]],
        peers: [[0.85, 0.19], [0.64, 0.08], [0.86, 0.38], [0.94, 0.3], [0.93, 0.44], [0.72, 0.27], [0.83, 0.09], [0.94, 0.17], [0.86, 0.14]],
    },
    O2: {
        box: { x0: 0.54, x1: 0.945, y0: 0.56, y1: 0.91 },
        heart: [0.76, 0.74],
        loop: [[0.73, 0.65], [0.65, 0.86], [0.86, 0.75]],
        peers: [[0.89, 0.61], [0.83, 0.59], [0.58, 0.69], [0.56, 0.88], [0.76, 0.9], [0.92, 0.84], [0.94, 0.68], [0.65, 0.74], [0.86, 0.87]],
    },
};
// Binary-Star (2 active Minds): gentle diagonal twin foci [0.34, 0.46] and [0.66, 0.52]
// with left/right wing arms and upper/lower outer canopy arcs for the unawakened themes.
const BINARY_SEEDS = {
    L: {
        box: { x0: 0.055, x1: 0.455, y0: 0.155, y1: 0.8 },
        heart: [0.34, 0.46],
        loop: [[0.245, 0.34], [0.305, 0.63], [0.455, 0.41]],
        peers: [[0.145, 0.26], [0.155, 0.43], [0.065, 0.34], [0.085, 0.52], [0.225, 0.17], [0.21, 0.54], [0.16, 0.67], [0.065, 0.69], [0.12, 0.78]],
    },
    R: {
        box: { x0: 0.545, x1: 0.945, y0: 0.18, y1: 0.835 },
        heart: [0.66, 0.52],
        loop: [[0.545, 0.57], [0.695, 0.35], [0.755, 0.64]],
        peers: [[0.845, 0.35], [0.845, 0.53], [0.94, 0.44], [0.925, 0.64], [0.78, 0.47], [0.845, 0.75], [0.915, 0.8], [0.84, 0.23], [0.935, 0.28]],
    },
    T: {
        box: { x0: 0.22, x1: 0.88, y0: 0.075, y1: 0.265 },
        heart: [0.54, 0.165],
        loop: [[0.44, 0.19], [0.63, 0.21], [0.55, 0.085]],
        peers: [[0.34, 0.1], [0.35, 0.23], [0.45, 0.08], [0.66, 0.085], [0.74, 0.18], [0.77, 0.085], [0.25, 0.09], [0.85, 0.16], [0.52, 0.25]],
    },
    B: {
        box: { x0: 0.195, x1: 0.83, y0: 0.72, y1: 0.912 },
        heart: [0.47, 0.835],
        loop: [[0.37, 0.79], [0.47, 0.905], [0.57, 0.8]],
        peers: [[0.27, 0.785], [0.24, 0.9], [0.35, 0.905], [0.57, 0.905], [0.66, 0.79], [0.68, 0.905], [0.77, 0.885], [0.2, 0.83], [0.48, 0.735]],
    },
};
const layoutCache = new Map();
function solveMindLayout(focalMinds) {
    const valid = [...new Set(focalMinds.filter(id => GROUP_BY_MIND.has(id)))].slice(0, 2);
    const key = valid.join(',') || 'boundary';
    const cached = layoutCache.get(key);
    if (cached)
        return cached;
    const mode = valid.length >= 2 ? 'binary' : 'single';
    const f0 = GROUP_BY_MIND.get(valid[0] ?? 'boundary') ?? LAYOUT_GROUPS[0];
    const f1 = mode === 'binary' ? GROUP_BY_MIND.get(valid[1]) : null;
    const rest = LAYOUT_GROUPS.filter(g => g !== f0 && g !== f1);
    const roles = mode === 'binary'
        ? [
            ['L', f0, BINARY_SEEDS.L, true],
            ['R', f1, BINARY_SEEDS.R, true],
            ['T', rest[0], BINARY_SEEDS.T, false],
            ['B', rest[1], BINARY_SEEDS.B, false],
        ]
        : [
            ['C', f0, SINGLE_SEEDS.C, true],
            ['O0', rest[0], SINGLE_SEEDS.O0, false],
            ['O1', rest[1], SINGLE_SEEDS.O1, false],
            ['O2', rest[2], SINGLE_SEEDS.O2, false],
        ];
    const pts = new Map();
    const boxOf = new Map();
    const pinned = new Set();
    const chords = [];
    for (const [, group, seed, isFocal] of roles) {
        pts.set(group.mind, [seed.heart[0], seed.heart[1]]);
        boxOf.set(group.mind, seed.box);
        if (isFocal)
            pinned.add(group.mind);
        group.loop.forEach((id, i) => {
            pts.set(id, [seed.loop[i][0], seed.loop[i][1]]);
            boxOf.set(id, seed.box);
            if (isFocal)
                pinned.add(id);
        });
        if (isFocal) {
            const [a, b, c] = group.loop;
            chords.push([a, b], [b, c], [c, a], [a, group.mind], [b, group.mind], [c, group.mind]);
        }
        group.peers.forEach((id, i) => {
            const p = seed.peers[i] ?? seed.heart;
            pts.set(id, [p[0], p[1]]);
            boxOf.set(id, seed.box);
        });
    }
    const keys = [...pts.keys()];
    const wx = CHART_SPAN.w * 1.85;
    const wy = CHART_SPAN.h * 1.16 * 1.85;
    for (let iter = 0; iter < 140; iter++) {
        for (const k of keys) {
            if (pinned.has(k))
                continue;
            let fx = 0;
            let fy = 0;
            const pk = pts.get(k);
            const px = pk[0] * wx;
            const py = pk[1] * wy;
            const kMind = GROUP_BY_MIND.has(k);
            for (const o of keys) {
                if (o === k)
                    continue;
                const po = pts.get(o);
                const dx = px - po[0] * wx;
                const dy = py - po[1] * wy;
                const minD = kMind || GROUP_BY_MIND.has(o) ? 315 : 262;
                const d2 = dx * dx + dy * dy;
                if (d2 < minD * minD) {
                    const d = Math.sqrt(d2) || 1;
                    const push = (minD - d) * 0.12;
                    fx += (dx / d) * push;
                    fy += (dy / d) * push;
                }
            }
            for (const [a, b] of chords) {
                if (k === a || k === b)
                    continue;
                const pa = pts.get(a);
                const pb = pts.get(b);
                const ax = pa[0] * wx;
                const ay = pa[1] * wy;
                const vx = pb[0] * wx - ax;
                const vy = pb[1] * wy - ay;
                const l2 = vx * vx + vy * vy || 1;
                const s = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
                const dx = px - (ax + s * vx);
                const dy = py - (ay + s * vy);
                const d2 = dx * dx + dy * dy;
                if (d2 < 105 * 105) {
                    const d = Math.sqrt(d2) || 1;
                    const push = (105 - d) * 0.16;
                    fx += (dx / d) * push;
                    fy += (dy / d) * push;
                }
            }
            if (mode === 'binary') {
                const dx = px - 0.5 * wx;
                const dy = py - 0.5 * wy;
                const d2 = dx * dx + dy * dy;
                if (d2 < 155 * 155) {
                    const d = Math.sqrt(d2) || 1;
                    const push = (155 - d) * 0.16;
                    fx += (dx / d) * push;
                    fy += (dy / d) * push;
                }
            }
            const b = boxOf.get(k);
            let nx = Math.max(b.x0, Math.min(b.x1, pk[0] + fx / wx));
            let ny = Math.max(b.y0, Math.min(b.y1, pk[1] + fy / wy));
            if (nx < 0.215 && ny < 0.205) {
                if (0.215 - nx < 0.205 - ny)
                    nx = 0.215;
                else
                    ny = 0.205;
            }
            if (nx < 0.195 && ny > 0.84) {
                if (0.195 - nx < ny - 0.84)
                    nx = 0.195;
                else
                    ny = 0.84;
            }
            if (nx > 0.845 && ny < 0.165)
                ny = 0.165;
            if (nx > 0.875 && ny > 0.855)
                ny = 0.855;
            pk[0] = nx;
            pk[1] = ny;
        }
    }
    const out = new Map();
    for (const [id, [x, y]] of pts)
        out.set(id, [+x.toFixed(4), +y.toFixed(4)]);
    layoutCache.set(key, out);
    return out;
}
// Mind-centred dynamic chart composition: centres 1 active Mind dead-centre
// (Single-Sun) or 2 active Minds on subtle diagonal twin foci (Binary-Star),
// preserving the 16 original slots on chart and falling back to spiral only for
// unforeseen IDs.
export function chartAnchors(ids, links, options) {
    const solved = solveMindLayout(options?.focalMinds ?? ['boundary']);
    const at = new Map();
    for (const n of definitions) {
        if (n.at)
            at.set(n.id, solved.get(n.id) ?? n.at);
    }
    for (const id of ids) {
        if (at.has(id))
            continue;
        const curated = solved.get(id);
        if (curated) {
            at.set(id, curated);
            continue;
        }
        const near = links.filter(e => e.from === id || e.to === id).map(e => e.from === id ? e.to : e.from);
        const host = [...near,
            ...definitions.filter(n => SEEDS[n.id]?.some(s => s.targetKnowledgeId === id)).map(n => n.id),
            ...[...at.keys()].filter(n => quadrants.get(n) === quadrants.get(id)),
        ].find(n => at.has(n));
        const centre = at.get(host ?? '') ?? [.5, .5];
        let best = centre, cost = Infinity;
        const occupied = [...at.values()];
        for (let i = 1; i <= 240; i++) {
            const angle = i * Math.PI * (3 - Math.sqrt(5));
            const radius = 53 * Math.sqrt(i);
            const x = centre[0] + Math.cos(angle) * radius / CHART_SPAN.w;
            const y = centre[1] + Math.sin(angle) * radius / CHART_SPAN.h;
            if (x < .055 || x > .945 || y < .065 || y > .935)
                continue;
            const gap = Math.min(...occupied.map(p => Math.hypot((x - p[0]) * CHART_SPAN.w, (y - p[1]) * CHART_SPAN.h)));
            const score = radius + 14 * Math.max(0, 150 - gap);
            if (score < cost) {
                best = [x, y];
                cost = score;
            }
        }
        at.set(id, best);
    }
    return at;
}
const fullChart = chartAnchors(definitions.map(n => n.id), []);
const fieldWords = {
    water: [['held in water', '浸润的'], ['lapping', '轻轻拍来的'], ['fluid', '游移的'], ['unhurried', '缓缓的']],
    boundary: [['near the rim', '贴着边缘的'], ['opposite', '隔面相对的'], ['following', '跟着我的'], ['distinct', '分得清的']],
    human: [['familiar', '熟悉的'], ['within reach', '伸手可及的'], ['offered', '递来的'], ['beside me', '在身边的']],
    world: [['farther', '更远的'], ['passing by', '经过的'], ['returning', '又一次来的'], ['beyond the pane', '在窗外的']],
};
export const NODES = definitions.map(n => ({
    ...n, at: fullChart.get(n.id), originalAnchor: !!n.at, quadrant: quadrants.get(n.id),
    common: COMMON_WORDS.includes(n.id),
    baseShield: n.tier === 'mind' ? 4 : n.tier === 'knowledge' ? 1 : 0,
    yumaHint: HINTS[n.id] ?? n.note.zh,
    ambientPool: [...n.traces, ...fieldWords[quadrants.get(n.id)]].map(([en, zh]) => ({ en, zh })),
    seedDefs: SEEDS[n.id] ?? [],
}));
// Threads already in her notes at the start of the afternoon.
// Two small trees, one each side, and nothing yet across the middle: the gap a mind will fill.
export const LINKS = [
    ['water', 'light'],
    ['water', 'pain'],
    ['pain', 'touch'],
    ['glass', 'lamp'],
    ['glass', 'pudding'],
    ['pudding', 'name'],
];
// A perception and a piece of knowledge that, brought together, give rise to a mind.
export const RECIPES = [
    { from: ['pain', 'glass'], to: 'boundary' },
    { from: ['pulse', 'years'], to: 'finite' },
    { from: ['touch', 'name'], to: 'home' },
];
// What two concepts call up in each other, when they are not a recipe. A lit pair missing here
// (light and name, pudding and lamp; cold or pulse with anything) is left unresolved.
export const ASSOCIATIONS = [
    { pair: ['water', 'pain'], wake: ['deep'], bridge: [['pressure', '水压']] },
    { pair: ['water', 'light'], wake: ['ripple', 'reflection'], bridge: [['glint', '波光']] },
    { pair: ['water', 'touch'], wake: ['warmth'], bridge: [['stroke', '抚过']] },
    { pair: ['water', 'glass'], wake: ['chill'], bridge: [['droplet', '水珠']] },
    { pair: ['water', 'pudding'], wake: ['jelly'], bridge: [['melt', '化开']] },
    { pair: ['water', 'lamp'], wake: ['warm light'], bridge: [['caustic', '水纹光']] },
    { pair: ['water', 'name'], wake: ['answer'], bridge: [['muffled', '闷闷的声音']] },
    { pair: ['pain', 'light'], wake: ['flicker', 'sharp'], bridge: [['glare', '刺眼']] },
    { pair: ['pain', 'touch'], wake: ['sharp'], bridge: [['flinch', '发紧']] },
    { pair: ['pain', 'pudding'], wake: ['spoonful'], bridge: [['comfort', '安慰']] },
    { pair: ['pain', 'lamp'], wake: ['dark'], bridge: [['too bright', '太亮']] },
    { pair: ['pain', 'name'], wake: ['afraid'], bridge: [['worry', '担心']] },
    { pair: ['light', 'lamp'], wake: ['warm light'], bridge: [['lit', '亮起']] },
    { pair: ['light', 'glass'], wake: ['reflection'], bridge: [['gleam', '闪光']] },
    { pair: ['light', 'touch'], wake: ['warmth'], bridge: [['sunlit', '被照着']] },
    { pair: ['light', 'pudding'], bridge: [['amber', '琥珀色']] },
    { pair: ['touch', 'glass'], wake: ['face'], bridge: [['palm print', '掌印']] },
    { pair: ['touch', 'pudding'], wake: ['jelly'], bridge: [['feed', '喂']] },
    { pair: ['touch', 'name'], wake: ['hold', 'answer'], bridge: [['that hand', '那只手']] },
    { pair: ['touch', 'lamp'], bridge: [['warm', '温热']] },
    { pair: ['glass', 'pudding'], bridge: [['behind glass', '隔着玻璃']] },
    { pair: ['glass', 'lamp'], wake: ['chill'], bridge: [['pane light', '窗影']] },
    { pair: ['glass', 'name'], wake: ['face'], bridge: [['other side', '那一边']] },
    { pair: ['pudding', 'name'], wake: ['mine'], bridge: [['treat', '奖励']] },
    { pair: ['lamp', 'name'], wake: ['answer'], bridge: [['goodnight', '晚安']] },
];
