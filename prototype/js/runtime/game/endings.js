import { itemTemplate } from "./outings.js";
import { durableItems } from "./nursery-memory.js";
import { computeCognitiveTier } from "./cognitive-tier.js";
import { buildRunChronicle } from "./chronicle.js";
import { recognitionEvidence } from "./event-director.js";
import { compareId, liveStars, starMetrics } from "./concept-graph.js";
import { validBeat } from "./providers.js";
import { sealCandidates } from "./profile-v3.js";
import { sceneBeats, sceneSelection } from "./scenes-v3.js";
import { EPS } from "./spectrum.js";
const legacyStages = {
    STILL_WATER: {
        title: '静水归初', theme: 'still-water',
        beats: [
            { speaker: 'inner', text: '最后一股水纹绕过了空置的手记，循环泵回到最轻的低鸣。', expression: 'drowsy', body: 'sway', glow: 'soft' },
            { speaker: 'inner', text: '她的伞缘随着水流缓慢开合，透明的边沿接住一丝淡蓝的天光。', expression: 'calm', body: 'rest' },
            { speaker: 'inner', text: '我把手贴回玻璃，她向那点熟悉的暖意慢慢转过身来。', expression: 'curious', body: 'peek', glassTouch: { active: true, press: 0.76 } },
            { speaker: 'lutie', text: '……光。暖暖的。', expression: 'calm', body: 'open', glow: 'soft', glassTouch: { active: true, press: 0.82 } },
            { speaker: 'inner', text: '窗外的亮色一点点落到水底，不再需要任何词去命名。', expression: 'drowsy', body: 'sleep' },
            { speaker: 'inner', text: '我在这里坐了很久，听水回到最初的声音。' },
        ],
    },
    LETTING_GO: {
        title: '释怀与余响', theme: 'afterglow',
        beats: [
            { speaker: 'inner', text: '我把写满八年的旧观测本摊在窗台灯下，翻到最后一张空白页，纸边还留着从前沾水卷起的细纹。', expression: 'calm', body: 'pause' },
            { speaker: 'inner', text: '翻开手记念到那一页时，我停了下来，听见池水拍过玻璃的回音。', expression: 'puzzled', body: 'peek', glow: 'soft' },
            { speaker: 'inner', text: '她在水里缓缓转了一圈，又停在曾经贴过手掌的那一小块光晕前。', expression: 'happy', body: 'sway', glassTouch: { active: true, press: 0.84 } },
            { speaker: 'lutie', text: '……还在。这里，我都记得一点。', expression: 'happy', body: 'nod', pulse: true, glow: 'warm', glassTouch: { active: true, press: 0.88 } },
            { speaker: 'inner', text: '我让那一页一直敞着，直到晚潮退去，纸面上只剩下柔和的窗光。', expression: 'squeeze', body: 'nestle', glow: 'soft' },
            { speaker: 'inner', text: '后来每次听见水波晃动的声音，我都会在玻璃前多站一会儿。' },
        ],
    },
    PRIVATE_GARDEN: {
        title: '箱庭私藏', theme: 'lamplight',
        beats: [
            { speaker: 'inner', text: '这一晚，客厅的落地灯留在了她最习惯的那一格亮度。', expression: 'calm', body: 'rest', glow: 'warm' },
            { speaker: 'inner', text: '我把盛过果冻的小勺搁在桌沿，柄轻轻朝向她靠近的方向。', expression: 'curious', body: 'peek' },
            { speaker: 'inner', text: '门帘外的人来过一次，又顺着楼梯另一头慢慢走远，没有再敲门。', expression: 'puzzled', body: 'pause' },
            { speaker: 'lutie', text: '……是回来的灯。你没有走远。', expression: 'happy', body: 'nestle', pulse: true, glow: 'warm' },
            { speaker: 'inner', text: '我把写满私记的那一册留在她一眼就能望见的地方。', expression: 'squeeze', body: 'open', glow: 'warm' },
            { speaker: 'inner', text: '深湾外面雾色正浓，而这里仍有一盏灯，等着一双认路的手。', expression: 'happy', body: 'sway' },
        ],
    },
    FOG_SEA: {
        title: '放归迷雾海', theme: 'fog-sea',
        beats: [
            { speaker: 'inner', text: '西北浅滩笼着低雾，涨起的早潮轻轻漫过湿润的碎石，一直拍到我蹲着的鞋边。', expression: 'curious', body: 'open', glow: 'soft' },
            { speaker: 'inner', text: '我双手捧着那只盛满舱水的便携透明玻璃盒，轻轻掀开盒盖，把盒口慢慢浸进冰凉的海水里。', expression: 'calm', body: 'pause' },
            { speaker: 'inner', text: '她在淡水与海水交汇的那条清亮水线边停了一停，回头望向岸上。', expression: 'sparkle', body: 'sway', glow: 'bright' },
            { speaker: 'lutie', text: '……那边的水，也在动。没有玻璃边了。', expression: 'sparkle', body: 'open', pulse: true, glow: 'bright' },
            { speaker: 'inner', text: '海面下亮起一小点轻盈的荧光，随着远潮缓缓游向开阔处。', expression: 'happy', body: 'bounce', glow: 'soft' },
            { speaker: 'inner', text: '我站在雾气里没有催促，只把她最后回望的地方记进了手记。' },
        ],
    },
    REVERSAL: {
        title: '逆转之刹那', theme: 'turning-tide',
        beats: [
            { speaker: 'inner', text: '第八年的清潮退去后，水底暗处竟还亮着不止一粒微光。', expression: 'puzzled', body: 'pause', glow: 'soft' },
            { speaker: 'inner', text: '我重新核对全部观测记录，把手稳稳按在足以改写水流的阀门上。', expression: 'curious', body: 'peek' },
            { speaker: 'inner', text: '另一侧的玻璃微微亮起，我停住呼吸，等她自己决定要不要游过来。', expression: 'sparkle', body: 'open', pulse: true, glow: 'bright' },
            { speaker: 'lutie', text: '……下一次醒来的时候，你还在玻璃那边吗？', expression: 'sparkle', body: 'peek', pulse: true, glow: 'bright' },
            { speaker: 'inner', text: '阀针越过平日止步的刻度，水面退开一寸，旧周期的回声随之停住。', expression: 'happy', body: 'pause', glow: 'warm' },
            { speaker: 'inner', text: '我把这一次逆潮的选择写在空白页首，连同所有尚待回答的明天。' },
        ],
    },
    UNCLASSIFIED: {
        title: '未归档的余响', theme: 'wild-memory',
        beats: [
            { speaker: 'inner', text: '归档表翻到最后一页，仍找不到与她留下的词相合的任何一栏。', expression: 'curious', body: 'peek', glow: 'soft' },
            { speaker: 'inner', text: '我沿着手记一页页往回找，回到那个词第一次在水中发亮的下午。', expression: 'puzzled', body: 'sway' },
            { speaker: 'inner', text: '那一点不按目录生长的微光穿过旧页，安静地停在了她指尖之前。', expression: 'sparkle', body: 'open' },
            { speaker: 'lutie', text: '……这个。不是书上的，是我自己的。', expression: 'sparkle', body: 'nod', pulse: true, glow: 'warm' },
            { speaker: 'inner', text: '我把原先印好的分类标签慢慢揭下来，在封面留出一块干干净净的空白。', expression: 'happy', body: 'nestle', glow: 'warm' },
            { speaker: 'inner', text: '那片空白里不再写编号，只写下属于她自己的词。' },
        ],
    },
};
// 导演卡和六幕底本采用内容盘点 §3.2.1。旧的已预留尾声继续使用原有舞台。
export const finaleCards = {
    STILL_WATER: {
        title: '如初', caption: '不再挽留，看她静静退回最初的样子',
        direction: "起手：深夜或微蓝清晨主水池，循环泵降至最低轻鸣。玻璃那头退回巴掌大、几乎全透明、核芯悬着一粒淡青微光的初生水母凝体；桌边旧观测本已合上、笔帽盖好。\n落点：彻底的静、干净的归零。不翻旧账、不作弊暗示“其实她还记得”——只是窗光落进水里时，她仍像八年前第一天一样本能地轻轻转向亮处。\n唯一物理动作池（二选一）：把主灯调暗一格，只留窗边天光 / 隔着玻璃，安静多坐一会儿（严禁贴掌画圈、敲两下、呵白雾）。\n衔接：<snapshot> 仅写无声速写或 Yuma 心底一句短语；落幕无缝接入二周目缸底微光渐亮转场。",
        actions: ["把主灯调暗一格，只留窗边天光", "隔着玻璃，安静多坐一会儿"],
        beats: [
            { speaker: 'inner', text: '循环泵降回最低的轻鸣，屋里静得像八年前的第一个夜晚。' },
            { speaker: 'inner', text: '玻璃那头不再有熟悉的轮廓，只剩一团巴掌大小、几乎全透明的水光，悬在深处轻轻浮动。' },
            { speaker: 'inner', text: '我合上桌边已经停笔的观测本，没有再念出任何名字。' },
            { speaker: 'inner', text: '一缕淡青天光落进水里，那团透明的小东西顺着水波慢悠悠转过来，轻轻追着亮处晃了一下。' },
            { speaker: 'inner', text: '她只是像最初那一天一样，本能地追着暖一点的光游过去。' },
            { speaker: 'inner', text: '我把主灯调暗一格，在玻璃前安静坐了很久，听水流一点点回到最初的声音。' },
        ],
    },
    LETTING_GO: {
        title: '道别', caption: '翻开这八年的手记，向这段时光郑重说再见',
        direction: "起手：暖黄晚照落于临窗木桌，写满八年、纸边沾水卷皱的厚旧观测本平摊开来，桌角静置本局代表旧物（严禁出现提箱）。\n落点：承认有限、温厚体面的郑重结案。与《如初》相反，核心就是一页页往前翻阅八年、配合 3 张留影闪回确认这段时光真实存在过，再亲手落笔写完最后一个日期说再见。\n唯一收束动作池（二选一）：写完今天的日期，轻轻合上手记 / 留着那一页摊在窗光里，轻声说再见。",
        actions: ["写完今天的日期，轻轻合上手记", "留着那一页摊在窗光里，轻声说再见"],
        beats: [
            { speaker: 'inner', text: '我把写满八年的旧观测本摊在窗台灯下，翻到最后一张空白页，纸边还留着从前沾水卷起的细纹。' },
            { speaker: 'inner', text: '向前翻去，一页页满是笨拙的幼体素描、记错日期的天气，和桌边一件件攒下来的旧物名字。' },
            { speaker: 'inner', text: '池水拍过玻璃的声音很轻，她安静浮在那片暖黄的窗光里，随着水纹极慢地舒展了一下伞缘。' },
            { speaker: 'inner', text: '原来八年摊开在纸上，也不过是这厚厚一册；可每一页落笔的时候，屋里都不是空的。' },
            { speaker: 'inner', text: '我在末页工工整整写下最后一个日期，吹干墨迹，把钢笔轻轻搁回本脊。' },
            { speaker: 'inner', text: '“谢谢你这八年。”我对着安静晃动的水光轻声说完，让晚潮慢慢覆过窗边。' },
        ],
    },
    PRIVATE_GARDEN: {
        title: '留灯', caption: '在浅水台边亮着灯，陪她安安静静走完最后这一程',
        direction: "起手：深夜浅水台，无玻璃阻隔；岸边矮几亮着一盏调至她最习惯亮度的暖黄小灯，柔光铺在水面。露缇半身浮在恒温浅水里、清瘦半透的手臂搭在湿石阶沿，眼睛亮亮地望着身旁的 Yuma（椅背可搭薄毯或本局旧物）。\n落点：高难守果的专属奖赏——明知天亮潮就要落，仍把这最后一夜留给彼此。绝不按停周期逆转永生（留给正式版《定格》），彻底删除旧版“门帘外的人走远”的阴郁感；允许她清亮温柔地唤出「Yuma」与自然聊起本局旧习惯/旧物，节奏由玩家亲手合本收尾。",
        actions: ["把薄毯往手边拉一拉", "轻轻覆住她的指尖"],
        beats: [
            { speaker: 'inner', text: '这一晚，浅水台岸边的小灯留在了她最习惯的那一格暖黄亮度，柔柔地铺在水面上。' },
            { speaker: 'inner', text: '没有玻璃隔着。她半身浮在恒温浅水里，清透得发轻的手臂搭在湿石阶边，安安静静朝我凑近了一点。' },
            { speaker: 'inner', text: '我坐在石阶旁，把搭在椅背上的旧薄毯往手边拉了拉，没有去碰灯钮，也没有看墙上的钟。' },
            { speaker: 'lutie', text: '……Yuma。灯还亮着，你没有走远，真好。' },
            { speaker: 'inner', text: '“嗯，今晚不关灯。”我伸手轻轻覆住她搭在浅水里的指尖，水波顺着掌心微微荡开。' },
            { speaker: 'inner', text: '外海夜雾渐浓，我们都没再说话，只在暖灯底下坐着。' },
        ],
    },
    FOG_SEA: {
        title: '放归', caption: '用透明玻璃盒带她去没有玻璃边界的迷雾海，把自由还给她',
        direction: "起手：清晨低雾西北浅滩，早潮漫过湿润碎石。Yuma 双手捧着轻巧的便携透明玻璃盒（盛满熟悉的观察舱淡水，彻底废除沉重黄铜水箱）蹲在浅浪边。\n高光物理切口（联动水土设定）：掀盖将盒口浸入海水时，轻浅淡水与沉厚饱满、托力极大且携浓厚外海以太的迷雾海海水无声交融，她清淡的微光忽然像遇见熟人般舒展亮起一瞬。\n唯一放归动作池（二选一）：慢慢放低透明玻璃盒，让海水漫进盒口 / 松开手，目送她滑向开阔的雾海。\n落点：开阔、清透、松手成全的自由感，不写成绝望遗弃。",
        actions: ["慢慢放低透明玻璃盒，让海水漫进盒口", "松开手，目送她滑向开阔的雾海"],
        beats: [
            { speaker: 'inner', text: '西北浅滩笼着低雾，涨起的早潮轻轻漫过湿润的碎石，一直拍到我蹲着的鞋边。' },
            { speaker: 'inner', text: '我双手捧着那只盛满舱水的便携透明玻璃盒，轻轻掀开盒盖，把盒口慢慢浸进冰凉的海水里。' },
            { speaker: 'inner', text: '盒中轻浅的淡水与外海沉厚的潮水无声交融；一沾上外海浓厚的以太与托力，她原本清淡的微光忽然舒展着亮了一瞬。' },
            { speaker: 'lutie', text: '……水，没有边了。Yuma。' },
            { speaker: 'inner', text: '她在水线边停了一停，回头望向雾里的岸边，随后借着一股涌浪轻盈地滑向开阔深处。' },
            { speaker: 'inner', text: '我提着只剩一汪浅海水的空玻璃盒站在雾里，一直看到那点淡青微光融进整片迷雾海。' },
        ],
    },
    UNCLASSIFIED: {
        title: '{她自己的词}', caption: '不按既定目录归档，只记下她自己长出来的这个词',
        direction: "开场前 GM 必须先通读「本局事实摘要」「未了事项」以及 {wildWord} 的诞生年份、亲星、旧伴星与留影，搞清楚这个词在本局里究竟因何而生、承载过哪几件具体的事（若与约定/旧物相关，必须说清当年到底约过什么、一起经历过什么），再在 writersRoom 内按其情感底色自主择一执导（废除“撕蓝标签”套路）：\n  1. 【演法 A · 补白切片点题】：借手记切入前几年一段紧扣 {wildWord} 与本局真实旧事的短日常切片（例如当年定下这件事的那个午后或共同经历），演完自然落回第 8 年安静的水边形成对照点题（约定、日常习惯、具象往事类野生词首选此演法）；\n  2. 【演法 B · 借壳变奏】：借用《道别》翻手记、《留灯》浅台夜话或《放归》望海之一的空间与呼吸，剥除原结局套路，将本局 2～3 笔具体旧事全部收束到 {wildWord}（适合情感底色偏向留恋、释怀或远方的野生词）；\n  3. 【演法 C · 静默一转初生小球】：先以 1～2 笔极简具体的旧日印记接住 {wildWord} 在第 8 年水底最后一眼微光，随即切入深水暗场与下一周目缸底刚亮起、带着一丝熟悉偏色的小光球（适合诗意/轮回/水光意象野生词；放行同款微光转场）；\n  4. 【演法 D · 空白页唯一落笔】：Yuma 一页页翻过观测本里记着 2～3 件本局真实旧事的旧页（具体点出旧页里的物件、画面或往事，严禁只用一句“翻过写满字迹的旧页”草草带过），最后停在唯一干净的空白页，只为这个谁也没教过、只属于她的词落笔（适合顽皮、独立、自我意识鲜明的野生词）。\n硬护栏：无论选 A/B/C/D 哪一种，开场都必须把 {wildWord} 稳稳钉在 2～3 个本局具体事实或约定内容上，绝不允许写成“只剩一个抽象词＋空白页写字/勾指”的空壳；记住忘词的是露缇不是 Yuma，Yuma 与观测本记得八年实事，露缇的台词则严格守住她的失词边界与真实 Tier；补白闪回末尾必须稳稳收回第 8 年水边不穿帮；末尾围绕 {wildWord} 的具体前史给出 1～2 个真正不同情感侧重的收束动作（严禁“先写字再勾指 vs 先勾指再写字”这类同义顺序互换）。",
        actions: [],
        beats: [
            { speaker: 'inner', text: '八年走到尾声，那些一页页教给她的名字与道理，大多已经顺着晚潮轻轻退淡了。' },
            { speaker: 'inner', text: '可水面之下，还悬着一点不属于任何旧目录的微光——那是连我当初也没料到，她会自己生出来的词。' },
            { speaker: 'inner', text: '水底那点浅青微光随水流轻轻晃了一下，没有很快散掉。' },
            { speaker: 'lutie', text: '……这个，留下来了。是我自己的。' },
            { speaker: 'inner', text: '我把观测本翻到最后一张干干净净的空白页，没有再写日期，也没有添任何说明。' },
            { speaker: 'inner', text: '纸页中央只孤零零落着这一个词，墨迹很快干了。' },
        ],
    },
};
export const twoBeat = (stage) => !!stage?.endingGenre && stage.endingGenre !== 'dialogue';
export function endingPolicy(stage) {
    if (!stage.endingGenre)
        return {};
    const { endingGenre, allowLutieSpeech, tier, location, wildStyle } = stage;
    return { endingGenre, allowLutieSpeech, tier, location, ...(wildStyle && { wildStyle }) };
}
export function directedStage(stage, brief) {
    if (!stage.endingGenre || !stage.isWild)
        return stage;
    const style = brief?.wildStyle;
    const wildStyle = style === 'A' || style === 'B' || style === 'C' || style === 'D' ? style : stage.wildStyle ?? 'D';
    const allowLutieSpeech = wildStyle !== 'C' && stage.tier !== 0;
    const fallbackBeats = stage.fallbackBeats.filter(b => allowLutieSpeech || b.speaker !== 'lutie');
    return { ...stage, wildStyle, allowLutieSpeech, fallbackBeats };
}
const stageForIntent = {
    reverse: 'REVERSAL', release: 'FOG_SEA', keep: 'PRIVATE_GARDEN', farewell: 'LETTING_GO',
};
function survivingMinds({ run }) {
    return liveStars(run.web).map(node => ({
        node, ...starMetrics(run.web, node.id), mature: node.role === 'fruit' &&
            Object.hasOwn(run.web.fruitMaturedAt, node.id),
    })).sort((a, b) => b.reinforcement - a.reinforcement || compareId(a.node.id, b.node.id));
}
const awaitingEnding = ({ run }) => run.phase === 'summary' && run.slice === 42 && run.lastDecay?.slice === 42 && !run.ending;
function shoreRecognized(state) {
    const { run } = state;
    return run.recognitions?.some(r => {
        const item = run.items.find(i => i.id === r.itemId);
        return item?.dest === 'shoal' && item.mode === 'solo' && item.source !== 'scene' &&
            item.slice !== undefined && item.slice <= 32 && run.snapshots.some(m => m.id === r.memoryId && m.slice <= 32) &&
            recognitionEvidence(state, r);
    });
}
export function finaleOptions(state) {
    const { run } = state;
    const intents = ['none', 'farewell'];
    const minds = survivingMinds(state);
    const mature = minds.filter(entry => entry.mature);
    if (run.pendingEnding && run.pendingEnding.policyVersion !== 3 && minds.filter(entry => entry.mature || entry.isMind).length >= 2)
        intents.push('reverse');
    const visited = run.history.some(entry => entry.outing?.dest === 'shoal' && entry.outing.mode === 'carry');
    const hasFruit = (id) => mature.some(entry => entry.node.id === id);
    if ((hasFruit('freedom') || hasFruit('boundary')) && (visited || shoreRecognized(state)))
        intents.push('release');
    if (hasFruit('home') || hasFruit('identity'))
        intents.push('keep');
    const candidates = awaitingEnding(state) ? sealCandidates(run, 0).map(({ id, core, echo }) => ({
        id, name: core.name, isWild: core.isWild, isMind: core.isMind, spectrum: core.spectrum, ...(echo && { echo }),
    })) : [];
    const natural = awaitingEnding(state) && routeEnding(state, { intent: 'none', nodeIds: [] });
    return { intents: awaitingEnding(state) ? intents : [], candidates, ending: run.ending,
        ...(natural && { natural: { title: natural.title, stageId: natural.stageId, caption: natural.caption } }) };
}
export function validSeal(cores) {
    return cores.length <= 1 || (cores.length <= 3 && cores.every(core => !core.isMind));
}
function selectedCores(state, choice, at) {
    const pending = state.run.pendingEnding;
    const legacy = pending && pending.policyVersion === undefined;
    const validIntent = legacy && choice?.intent === 'release'
        ? survivingMinds(state).some(m => m.mature && ['freedom', 'identity'].includes(m.node.id)) &&
            state.run.history.some(h => h.outing?.dest === 'shoal' && h.outing.mode === 'carry')
        : finaleOptions(state).intents.includes(choice?.intent);
    if ((pending && pending.policyVersion !== undefined && pending.policyVersion !== 2 && pending.policyVersion !== 3) ||
        !awaitingEnding(state) || !Number.isFinite(at) || at < 0 || !Array.isArray(choice?.nodeIds) ||
        !validIntent || choice.nodeIds.length > 3 ||
        new Set(choice.nodeIds).size !== choice.nodeIds.length)
        return null;
    const candidates = sealCandidates(state.run, at);
    const cores = choice.nodeIds.map(id => candidates.find(c => c.id === id)?.core ?? null);
    if (cores.some(core => !core))
        return null;
    const valid = cores.filter(core => core !== null);
    return validSeal(valid) ? valid : null;
}
function snapshotCards({ run }, nodeId, stage) {
    const related = run.snapshots.slice().reverse().find(entry => entry.nodeId === nodeId);
    const ranked = [run.snapshots[0], related, run.snapshots.at(-1), ...run.snapshots];
    const selected = [...new Map(ranked.filter(entry => entry !== undefined).map(entry => [entry.id, entry])).values()]
        .slice(0, 3).sort((a, b) => a.slice - b.slice);
    const cards = selected.map(entry => ({ quote: entry.quote, source: 'observation', memoryId: entry.id, ...(entry.location && { location: entry.location }) }));
    if (!run.pendingEnding || run.pendingEnding.policyVersion === 3)
        return cards;
    while (cards.length < 3)
        cards.push({ quote: stage.beats[cards.length % stage.beats.length].text, source: 'fallback' });
    return [cards[0], cards[1], cards[2]];
}
function routeEnding(state, choice) {
    const minds = survivingMinds(state);
    const fruit = minds.filter(entry => entry.mature);
    const wild = minds.filter(entry => entry.node.role === 'dynamic' && entry.isMind);
    const anchored = wild.filter(entry => choice.nodeIds.includes(entry.node.id));
    const anchoredWild = anchored.length > 0 && anchored.length === choice.nodeIds.length;
    const legacy = !!state.run.pendingEnding && state.run.pendingEnding.policyVersion !== 3;
    let stageId = choice.intent === 'none'
        ? fruit.length || legacy && state.run.caseRecalled ? 'LETTING_GO' : 'STILL_WATER'
        : stageForIntent[choice.intent];
    let subtitle = wild[0]?.node ?? fruit[0]?.node;
    const activeCanon = choice.intent !== 'none' && !(legacy && choice.intent === 'farewell');
    if (!activeCanon && wild.length && (!fruit.length || wild[0].reinforcement + EPS >= 1.3 * fruit[0].reinforcement || anchoredWild)) {
        stageId = 'UNCLASSIFIED';
        subtitle = (anchoredWild ? anchored[0] : wild[0]).node;
    }
    const stage = legacyStages[stageId];
    if (!legacy && stageId !== 'REVERSAL') {
        const card = finaleCards[stageId];
        const pending = state.run.pendingEnding;
        const tier = computeCognitiveTier(state.run);
        const isWild = stageId === 'UNCLASSIFIED';
        const title = isWild ? subtitle?.name?.trim() || '空白' : card.title;
        const location = stageId === 'PRIVATE_GARDEN' ? { kind: 'room', room: 'wetdeck' }
            : stageId === 'FOG_SEA' ? { kind: 'outing', dest: 'shoal' } : { kind: 'window' };
        const endingGenre = stageId === 'PRIVATE_GARDEN' ? 'dialogue' : stageId === 'LETTING_GO' ? 'montage' : 'monologue';
        const allowLutieSpeech = stageId === 'PRIVATE_GARDEN' || stageId !== 'STILL_WATER' && tier !== 0;
        const actions = isWild ? ['在空白页写下「' + title + '」', '把「' + title + '」轻声念给她听'] : card.actions;
        const fallbackBeats = card.beats.flatMap(b => {
            if (b.speaker !== 'lutie')
                return [b];
            if (stageId === 'FOG_SEA' && tier <= 1)
                return [{ speaker: 'inner', text: '她停在水线边，用透明的伞缘极轻地蹭过我浸在水里的指尖。' }];
            return allowLutieSpeech ? [b] : [];
        });
        return directedStage({
            stageId, title, isWild, caption: card.caption, tier, endingGenre, allowLutieSpeech, location, actions,
            ...(isWild && { wildStyle: pending?.wildStyle ?? 'D' }),
            subtitleNode: isWild && subtitle ? { id: subtitle.id, name: title } : null,
            visualTheme: stage.theme, toneGuardrail: card.direction.replaceAll('{wildWord}', title),
            keySnapshots: stageId === 'LETTING_GO' ? snapshotCards(state, subtitle?.id, stage) : [], fallbackBeats,
        }, pending?.sceneBrief);
    }
    const sheet = {
        stageId, isWild: stageId === 'UNCLASSIFIED', title: stage.title,
        subtitleNode: subtitle ? { id: subtitle.id, name: subtitle.name } : null,
        visualTheme: stage.theme, toneGuardrail: '保留露缇的选择与感官经验，让告别、照护及干预各自承担情感重量。',
        keySnapshots: snapshotCards(state, subtitle?.id, stage),
        fallbackBeats: stage.beats,
    };
    if (endingLocation(sheet).kind === 'window')
        return sheet;
    return { ...sheet, fallbackBeats: stage.beats.map(({ glassTouch, ...beat }) => beat) };
}
export function previewEnding(state, choice) {
    return selectedCores(state, choice, 0) ? routeEnding(state, choice) : null;
}
export function matchesEndingReservation({ run }, choice, createdAt) {
    const pending = run.pendingEnding;
    return !pending || (pending.createdAt === createdAt && pending.choice.intent === choice.intent &&
        pending.choice.nodeIds.length === choice.nodeIds.length && pending.choice.nodeIds.every((id, i) => id === choice.nodeIds[i]));
}
export function endingSheet(state) {
    const { run } = state;
    if (run.pendingEnding)
        return previewEnding(state, run.pendingEnding.choice);
    return run.turn?.finale ? previewEnding(restoreSummary(state, run.turn.finale), run.turn.finale.choice) : null;
}
export function endingLocation(stage) {
    if (stage.location)
        return stage.location;
    switch (stage.visualTheme) {
        case 'wild-memory': return stage.keySnapshots.find(card => card.location)?.location ?? { kind: 'window' };
        case 'lamplight': return { kind: 'room', room: 'living' };
        case 'fog-sea': return { kind: 'outing', dest: 'shoal' };
        case 'institute': return { kind: 'outing', dest: 'institute' }; // Archived NORLENS readings.
        default: return { kind: 'window' };
    }
}
export function localEndingOpening(stage) {
    const beats = stage.fallbackBeats.slice(0, 3);
    const choices = (stage.actions ?? []).map(label => ({ label, hint: '' }));
    return { id: 'ending-' + stage.stageId, where: stage.title, beats: [...beats.slice(0, -1), { ...beats.at(-1), choices }] };
}
// The printed text is the common score. Only the chosen gesture gets a cutaway.
export function localEndingClose(stage, label, afterBeat) {
    const skip = stage.endingGenre === 'dialogue' && afterBeat >= 3 ? 4 : 3;
    const beats = [...stage.fallbackBeats.slice(skip)];
    const second = label === stage.actions?.[1];
    const gesture = stage.stageId === 'LETTING_GO' ? second ? '我把手记留在窗光里，那一页一直摊着。' : '我把手记轻轻合上。'
        : stage.stageId === 'STILL_WATER' && second ? '我隔着玻璃，安静多坐了一会儿。'
            : stage.stageId === 'FOG_SEA' ? second ? '我松开了手。' : '我把盒口再放低一点，让海水漫进去。'
                : stage.isWild ? second ? '我对着水面，轻声念了一遍「' + stage.title + '」。' : '我写下「' + stage.title + '」。' : '';
    if (gesture) {
        const insert = { speaker: 'inner', text: gesture };
        if (stage.stageId === 'STILL_WATER')
            beats.splice(-1, 1, insert);
        else
            beats.splice(stage.stageId === 'FOG_SEA' ? 0 : Math.max(0, beats.length - 1), 0, insert);
    }
    const snapshotQuote = beats.at(-1).text;
    return { kind: 'close', beats, afterBeat, snapshotQuote, journal: { entry: snapshotQuote }, settlement: {} };
}
export function validEndingBeats(beats) {
    return Array.isArray(beats) && beats.length > 0 && beats.every(b => validBeat(b) && b.choices === undefined);
}
export function finalizeRun(state, choice, createdAt, renderedBeats) {
    return archiveEnding(state, choice, createdAt, renderedBeats);
}
function restoreSummary(state, pendingEnding) {
    return { ...state, run: { ...state.run, turn: null, phase: 'summary', pendingEnding } };
}
export function finishEndingScene(state) {
    const turn = state.run.turn;
    if (state.run.phase !== 'theatre' || !turn?.finale || !turn.script || turn.choice === null || !turn.settlement)
        return state;
    const branch = sceneSelection(turn.script, turn.choice);
    if (!branch || !turn.decisions?.length)
        return state;
    const beats = sceneBeats(turn.script, branch);
    if (turn.beat !== beats.length - 1)
        return state;
    const summary = restoreSummary(state, turn.finale);
    const next = archiveEnding(summary, turn.finale.choice, turn.finale.createdAt, beats, {
        decisions: turn.decisions, snapshotQuote: branch.snapshotQuote, journal: turn.script.journal,
        ...(turn.settlement.gmNote !== undefined && { gmNote: turn.settlement.gmNote }),
        ...(turn.settlement.runChronicle !== undefined && { runChronicle: turn.settlement.runChronicle }),
    });
    return next === summary ? state : next;
}
function archiveEnding(state, choice, createdAt, renderedBeats, interaction) {
    const cores = selectedCores(state, choice, createdAt);
    if (!cores || !matchesEndingReservation(state, choice, createdAt) || (renderedBeats !== undefined && !validEndingBeats(renderedBeats)))
        return state;
    const { pendingEnding: _pending, ...run } = state.run;
    const stage = routeEnding(state, choice);
    if (renderedBeats && stage.allowLutieSpeech === false && renderedBeats.some(b => b.speaker === 'lutie'))
        return state;
    const { runChronicle: chronicleProposal, ...details } = interaction ?? {};
    const runChronicle = buildRunChronicle(run, stage, chronicleProposal, details.gmNote, details.snapshotQuote);
    const heirlooms = durableItems.filter(item => run.recognitions?.some(r => r.templateId === item.templateId && recognitionEvidence(state, r) &&
        run.items.some(held => held.id === r.itemId && itemTemplate(held)?.target === item.target))).map(({ templateId }) => ({ templateId, templateVersion: 2 }));
    const ending = {
        heirlooms, runIndex: run.runIndex, stage, beats: renderedBeats ? structuredClone(renderedBeats) : stage.fallbackBeats,
        ...details, runChronicle, coreIds: cores.map(core => core.id), completedAt: createdAt,
    };
    const profile = { ...state.profile, cabinet: [...state.profile.cabinet, ...cores.filter(core => !state.profile.cabinet.some(entry => entry.id === core.id))] };
    const records = stage.stageId === 'UNCLASSIFIED' ? profile.wildArchive : profile.canonArchive[stage.stageId];
    const existing = records.find(entry => entry.runIndex === run.runIndex && entry.completedAt === createdAt);
    if (existing)
        return { ...state, run: { ...run, ending: existing } };
    if (stage.stageId === 'UNCLASSIFIED')
        profile.wildArchive = [...profile.wildArchive, ending];
    else
        profile.canonArchive = { ...profile.canonArchive, [stage.stageId]: [...profile.canonArchive[stage.stageId], ending] };
    return { ...state, run: { ...run, ending }, profile };
}
