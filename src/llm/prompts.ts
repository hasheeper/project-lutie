import { BODY_CUES, EXPRESSIONS, lutiePerformance, type Beat } from '../game/providers.ts';
import type { SceneVoice } from '../game/core-types.ts';
import type { HydBand, PressBand } from '../game/readings.ts';
import { compileWriterPreset } from './preset.ts';
import profile from './persona.generated.json' with { type: 'json' };
import habitat from './habitat.generated.json' with { type: 'json' };

export { waningDirection } from './persona-tiers.ts';
const { writer } = profile;

export const hydCues: Record<HydBand, string> = {
  brim: '水分充足，伸手时水膜贴着动。', steady: '状态正常，动作自然。',
  parched: '体表有些发干，过一阵就想把手浸回水里。', critical: '维持人形有些吃力，说话和动作容易断下来。',
};
export const pressureCues: Record<PressBand, string> = {
  calm: '状态放松，周围的细小变化都能留意到。',
  lively: '注意力活跃，对周围的声光反应快。',
  strained: '精神有点绷着，不太耐烦太吵的声响。',
  overload: '感官吃得太满，注意力很难集中，话少。',
};
export const ages = habitat.ages;

type ExpressionKey = (typeof EXPRESSIONS)[number];

const FACE_LABELS: Record<ExpressionKey, string> = {
  calm: '平常/平静睁眼',
  closed: '微笑み/闭眼弯月浅笑、静静感受',
  serious: '真剣/认真专注盯着看',
  humble: '恐縮・素直/低眉虚心、认真听取',
  deadpan: 'ジト目/半睁眼无语盯视、平静吐槽',
  blank: 'ハイライトなし・虚ろ/眼底无高光失魂空洞（仅严重失神、缺水虚脱或退潮空白用）',
  happy: 'にっこり/开心弯眼笑♪',
  sparkle: 'キラキラ/星瞳惊艳发亮✦',
  squeeze: '＞＜・猫口/眯眼猫嘴撒娇♥',
  yummy: 'ぺろり/水润眼舔唇馋嘴期待',
  curious: 'きょとん/歪头好奇探询、微微一愣？',
  puzzled: '困り顔/微微委屈困惑…',
  pout: 'ぷくー/鼓腮斜睨闹小别扭',
  shy: 'あわわ・照れ/斜线脸红害羞慌张',
  sheepish: '気まずい💧/被抓包心虚躲眼神',
  wink: 'ウィンク✦/单眼俏皮眨眼打趣',
  shock: 'びくっ！/正常受惊瞪大眼惊呼',
  stunned: '白目・固まる/漫画圆白眼傻眼石化',
  cry_panic: '＞＜・うわぁ/含泪挤眼萌系吃痛或慌张呜哇',
  dizzy: 'ぐるぐる目/圈圈眼被绕晕失衡',
  teary: 'うるうる/含泪委屈眼眶湿润',
  weary: 'ぐったり/疲惫强撑无精打采',
  drowsy: 'うとうと/沉水犯困打瞌睡Zzz',
  overload: '過負荷/感官过载紧绷发抖',
};
const BODY_LABELS: Record<(typeof BODY_CUES)[number], string> = {
  nod: '点头', agree: '连点两下', shake: '摇头', double: '连跃两下', bounce: '弹起',
  peek: '探身', open: '舒展', nestle: '依偎', hands_back: '背手', turn_away: '别过脸',
  flinch: '惊退', freeze: '僵住', brace: '收紧', droop: '沉下', sway: '摇晃',
  sleep: '点瞌睡', pause: '停顿', rest: '放松',
};

export function writerExpressionsFor(voice?: SceneVoice): readonly ExpressionKey[] {
  if (!voice) return EXPRESSIONS;
  const mature = voice.tier === 3 && !voice.waning;
  return EXPRESSIONS.filter(name => {
    switch (name) {
      case 'humble': return voice.tier === 3;
      case 'shy': case 'sheepish': case 'stunned': return mature;
      case 'pout': return mature && voice.archetype !== 'candid';
      case 'deadpan': case 'wink': return mature && voice.archetype !== 'clingy';
      default: return true;
    }
  });
}

export function performanceMatrixFor(voice?: SceneVoice, glass = true): string {
  const allowed = new Set(writerExpressionsFor(voice));
  const faces = (names: ExpressionKey[]) => names.filter(key => allowed.has(key))
    .map(key => key + ':' + FACE_LABELS[key]).join(' / ');
  return [
    '<matrix>',
    '只控制露缇。随情绪起伏灵活切换贴合的神情 expr（不只停在 calm/happy/curious，打趣、害羞、鼓腮、心虚、呆住、吃痛等该出彩时大方用；有变化才写，持续保持到下次切换），自带自然微动作。看人、探身时睁眼。',
    faces(['calm','closed','serious','humble','deadpan']),
    faces(['happy','sparkle','squeeze','yummy','curious','puzzled','pout','shy','sheepish','wink']),
    faces(['shock','stunned','cry_panic','dizzy','teary','weary','drowsy','blank','overload']),
    '主动动作 body 只做一次，能单独用，也能与神情形成反差。听完再点头或摇头。',
    BODY_CUES.map(key => key + ':' + BODY_LABELS[key]).join(' / '),
    '情绪明显泛暖、雀跃亮起、转暗或微颤时自然配合写 glow。warm 内暖、bright 明亮共鸣、soft 柔暗淡透持续到改变，steady 恢复常态。pulse 心跳一亮、flicker 颤光只发生一次。',
    glass ? '只在隔窗且露缇主动贴掌的当幕写 glass="true"。' : '当前镜头中露缇与 Yuma 之间没有观察窗，省略 glass 并让双手自然放松。',
    '</matrix>',
  ].join('\n');
}

export const performanceMatrix = performanceMatrixFor();

export function performanceReminder(beats: readonly Omit<Beat,'choices'>[]) {
  const {expression, glow} = lutiePerformance(beats, beats.length - 1);
  return `上一幕结束时露缇的神情为 ${expression}，光色为 ${glow}。只写变化。`;
}

export const statusGuidance = '年龄、水合度和压力影响动作幅度。按眼前的事自然反应，确实疲惫、干渴或过载才显出相应的疲态。';

export const galgameStyle = `<galgame_style>
writing in the style: Japanese Visual Novel (Galgame) script
Point of View:
  - In narration, the first-person pronoun "我" always refers to Yuma (the observer), without presuming Yuma's gender. In dialogue, each speaker uses "我" for themselves (except Lutie, who follows her voiceprint). The character opposite Yuma is Lutie (露缇).
  - Write from Yuma's direct senses and brief, natural everyday thoughts; reveal Lutie's feelings through her spoken lines, pauses, expressions, glow, and small actions.
Narrative Style:
  - Keep every single text box crisp and light to click through (typically 1–2 short sentences per beat; split fuller descriptions, gestures, or replies across consecutive short beats instead of packing long blocks into one box).
  - Let the turn's overall beat count breathe flexibly with the scene: stop cleanly when a natural pause or player fork arises, or unfold a clear player direction across generous, rhythmic back-and-forth beats until the next natural resting point.
  - Let each turn advance the moment by a small concrete half-step—Lutie trying a small gesture of her own, noticing a fresh detail on what is already here, or Yuma catching a subtle shift—and stop on that live beat rather than freezing on a static still-life description or mechanically ending with a question; do NOT invent unrelated props or resolve major decisions on the player's behalf.
  - Ground every line in tangible physical details (warmth, steam, sound, light, touch, movement).
Format Hygiene:
  - Keep narration (<beat speaker="inner">) free of quoted dialogue, and keep spoken lines (<beat speaker="yuma"> / <beat speaker="lutie"> / <beat speaker="npc">) as pure speech without stage brackets.
  - Vary rhythm and beat structure from previous turns, ending on a concrete line or visual moment that leaves room for the player.
</galgame_style>`;

export const beatFormat = '<beat speaker="inner|yuma|lutie|npc"><text>正文</text></beat> 可多幕交错，有演出变化时于 </text> 后附 <lutie_cue/>（按需填 expr、body、glow、glass）。';

export const expRule = `<exp_rule>
【露缇 AVG 分幕与表情差分规则】
1. speaker 只标记文字的说话者或视角。Yuma 是第一人称 POV，没有立绘和表情差分。所有 <lutie_cue> 都只控制画面中的露缇。
2. 角色与旁白严格分离：
   - speaker="inner"：纯旁白与 Yuma 念头，不夹带引号台词。
   - speaker="yuma" / "lutie"：角色说出口的纯台词，不夹带动作描写。
   - speaker="npc"：仅在外出场地或事件卡明确安排外部来客开口时使用，附 name="简短称呼"，露面时附 silhouette="researcher|courier|vendor|felinid|envoy"（离场时在旁白幕附 silhouette="none"；仅隔门传声可省略 silhouette）。室内双人独处不用 NPC。
3. 神情和常驻光色跨幕延续，旁白或听别人说话时也一样；没有变化就只写正文，真正恢复平静才写 expr="calm"。
4. 点头摇头放在露缇回应的时刻。例：yuma「你还想留在这里吗？」只写正文，下一幕 lutie「……嗯。」可附 <lutie_cue body="nod"/>。
5. 露缇的神情、动作或目光有明显新变化（情绪转折、明显动作、睁眼或合眼）的那一幕，在 </text> 后附 <lutie_cue .../>，且属性须与该幕结尾停留的状态一致。
</exp_rule>`;

export const whisperCue = '神情延续时只写台词。反应有变化可另附一个 <lutie_cue expr="curious"/>，按需写变化的属性。水面确有反应才写 water="ripple" 或 "warm"。';

// 固定声线和协议。低语示例由 personaText 的低语模板按阶挂载。
export function whisperPrompt(cycle: number, stylePrompt: string, includeAge = true, voice?: SceneVoice) {
  return [
    writer.whisper,
    includeAge && '此刻的年纪可以这样理解：' + ages[cycle - 1],
    performanceMatrixFor(voice),
    '探头打招呼（peek）或隔窗望着 Yuma 时保持睁眼。',
    stylePrompt.trim(),
  ].filter(Boolean).join('\n');
}


// 普通房间文笔校读稿 · Opus 5.5
export const roomPerspective = writer.room;
export const roomVoice = [
  roomPerspective,
  '每轮结尾给出二到三个真正不同方向的下一步意图。当这件小事有了落点就原位安静收束，从本场已演出的露缇对白中摘一句原话作为留影，并附上 Yuma 的一则观察手记。',
].join('\n');
export function roomPrompt(cycle: number, style: string, voice?: {description: string; examples: string}) {
  return [
    compileWriterPreset(undefined, cycle >= 7),
    roomVoice,
    galgameStyle,
    '此刻露缇的年纪阶段：' + ages[cycle - 1],
    expRule,
    statusGuidance,
    performanceMatrix,
    voice?.description,
    voice?.examples,
    style.trim(),
  ].filter(Boolean).join('\n\n');
}

// M3 创作指令 · Opus 5.5 校读稿
export const edgeDirection = '为这两颗星写一句简短的题词，让露缇凭一次她自己能感知到的接触，认出两者之间的联系。';
export const reviewDirection = '替露缇为她仍记得的那份触感取一个简短的名字，让它像一枚记号，下次再碰到时能凭它认出来。';
export const groundedChoices = '选项须紧扣本轮刚落下的台词、画面与本场在场事物，给玩家自然接话或带出新变化的入口，不凭空引入未带进来的旧物，不重复原地小动作。';
export function knotOpeningRule(starName: string, frozen: boolean) {
  const ref = frozen ? '此刻触及的那份模糊牵挂（已结霜失词，不要说出原名）' : `「${starName}」`;
  return `【心结第 0 轮 · 禁抛留放问卷】本场围绕${ref}的心结展开。露缇神志清醒，只借眼前一件具体小事起手——想照旧做某件事，却觉退潮后力不从心、心里发紧。单场聚焦这一件事，开场不直接询问去留。`;
}
export function knotPushbackCue(starName: string, frozen: boolean, direction: 'keep' | 'release' | 'free') {
  const ref = frozen ? '这份已模糊的牵挂（不要说出原名）' : `「${starName}」`;
  const detailGuard = frozen
    ? '该词已结霜，只借关联旧物或触感，不要说出原词'
    : '只取本局亲历真事，不编造、不串报多项旧事';
  if (direction === 'release') {
    return `【心结第 1 轮 · 释放阻力与反问周旋】玩家试探劝她不必再为${ref}勉强自己。露缇不应立刻顺从——她心里仍舍不得，只举本局最在意的一件真事（${detailGuard}），用简短自然的日常口语反问一句，不长篇说理，不念抽象概念词。`;
  }
  if (direction === 'keep') {
    return `【心结第 1 轮 · 留存吃力与减负周旋】玩家试探陪她留住${ref}。不要轻描淡写一句带过：露缇坦白样样照旧实在吃力，两人用自然口语商量只留眼前最顺手的一小件。`;
  }
  return `【心结第 1 轮 · 必有反问周旋】玩家刚自由回应了${ref}。露缇不应立刻顺从解开：若玩家劝她松手，举一件本局真事（${detailGuard}）简短不舍反问；若玩家陪她留住，坦白样样兼顾的吃力感、商量只留最核心的一小件；暂未表态则自然继续交谈。`;
}
export function knotChoiceRule(starName: string, frozen: boolean, stage: 'probe' | 'commit' = 'commit') {
  const ref = frozen ? '此刻触及的模糊牵挂（不要说出已忘词名）' : `围绕「${starName}」的心结`;
  if (stage === 'probe') {
    return `【心结初步试探选项】${ref}（试探阶段）。<choices> 给 3 项：1 项 "knot":"keep"（顺着留住的方向陪她试试），1 项 "knot":"release"（心疼地劝她不必为此勉强、以后记不全也没关系，避免写成临时回池歇息），1 项无 knot（暂不表态）。前两项 label（6～14 字）与 hint（4～12 字）用日常口吻，不出现系统术语。`;
  }
  return `【心结最终抉择选项】现在对${ref}作最终取舍（选 1 项会减负守住核心一处；选 2 项会真正松手让它随晚潮淡忘）。<choices> 给 3 项：1 项 "knot":"keep"（商定只留最核心的一小件陪她守着），1 项 "knot":"release"（正面回应她的不舍，坦白即使日后淡忘、这些日子由我记着并未白过，不做虚幻保证），1 项无 knot（再多聊几句）。前两项 label（6～14 字）与 hint（4～12 字）用日常口吻，不出现系统术语。`;
}
export function knotResolvedCue(choice: 'keep' | 'release') {
  return choice === 'keep'
    ? '【心结收束 · 减负留存】玩家决定只留商定好的那一小件陪她守着。露缇紧绷感松下来，保留晚年小心护着的平实感，不再出心结选项；气氛自然停顿时可附 <suggest_close>true</suggest_close>。'
    : '【心结收束 · 讲通后的真正放手】玩家决定松手让这颗星随晚潮淡去。她听进了对方的宽慰，长久紧绷的心绪真正松开——身体轻快下来，同时留有一丝安静的空缺感；用松开后的安静动作与留白呈现，不让露缇直接用嘴汇报心理变化，不说轻飘的安慰套话。不再出心结选项，气氛自然停顿时可附 <suggest_close>true</suggest_close>。';
}
export const reunionDirection = '写重逢时只写此刻身体认出的熟悉感，至于她从哪一世归来，留在她自己也不知道的地方，不要点破。';
export const endingDirection = '遵循舞台卡的语气，写 Yuma 与露缇相处的最后片刻，让告别、留下或干预各自承载应有的分量，措辞不评判玩家的选择。';
export const budDirection = '只抓眼前一件直观好懂的具体小事牵出亲星之间的联系，不同时叠两条动作或靠复杂倒影隐喻绕弯；露缇心里有新念头或困惑时，用平实好懂的日常话直接说清自己的感受，不必为了避讳词故意绕成谜语，让双方顺着对话自然把念头聊清楚。';
export const archiveDirection = '为这段尾声留下一条观察者批注（gmNote），区分玩家选定的行动和演出中 Yuma 的回应，从实际发生的事落笔；同时可选整理本局纪事（runChronicle：一句总纲 headline + 若干条按实演分量沉淀的编号小故事 entries[{index,keywords,story}]，条数不限、只采实证留影/已识信物/玩家选择与已兑现约定，严禁编造或收录未实现心愿）。';
const colorGuide = 'P 是身体辨出的光、声音与触感，K 是学到的名称、联系与知识，M 是意愿、自我和对另一个心灵的理解。日常器物、光水声触与认物记名应以 P、K 为主（M 可为 0 或极少）；只有真正触及自我意识、主动意愿、边界或彼此心意确认时，才赋予明显 M。让三种成分随这个词的来历自然克制配色。';
export const openingDirection = '先避开近两三场刚用过的物件、动作与高频旧话题梗，排掉流于过场的第一稿，借本局真实旧事、未了约定或眼前反差立起具体起手小事；direction 只写 2～3 句直白现场事实（站位、眼前状况与露缇起手动作），不替写手写情绪词或生理反应，不编排后续脚本或下写作元指令。';
export const endingOpeningDirection = '终局不是日常场，严禁套用“避开近两三场物件”去屏蔽本局核心意象。先通读「本局事实摘要」「未了事项」与核心星的诞生/留影记录，主动回收 2～3 笔本局最有分量的具体旧事、旧物或具体约定内容（说清当年到底约定过什么、留过什么记号），自然立进给写手的现场事实（direction）里，绝不写脱离本局记忆的抽象空壳。注意区分视角：随退潮忘词的是露缇，不是 Yuma 和写了八年的观测本；Yuma 翻阅旧页时能清清楚楚看见具体旧事，露缇只按她真实留存的词与身体习惯回应。简报保持 2～4 句具体可感的现场事实，不替写手写抒情总结或剧本台词。';
export const stillWaterOpeningDirection = '《如初》的核心是彻底的静与干净的归零，不翻旧账、不回收旧物与旧约定。简报只写 2～3 句极简现场事实（深夜或微蓝清晨主水池、合上的旧观测本与透明初生凝体随窗光微动），不替写手写抒情总结或剧本台词。';
export const sceneDirection = '「选择」记录玩家亲自输入或选定的行动，「对白」记录演出中 Yuma、露缇等角色的言行。结合两者找出露缇这次真正记住的东西。优先印证有依据的虚线，旧印象重在巩固，另挑最鲜明的新关系与感受。'+colorGuide;
export const seasonDirection = '整理这一季留下的变化。循着新连线、低语和旧梦看看哪些词变清楚了，哪些关系还适合留着酝酿。可为伴星命名、让一颗成熟伴星升为主星、给星留下观察者批注，留下一季还可以继续的线索。这是一页星图记录，无需写戏。'+colorGuide;

export const silentEndingRule = '严禁出现 <beat speaker="lutie">，仅用 inner 独白、克制的 yuma 轻语和 <lutie_cue> 水波微光物理响应。';
export function ritualFormat(opening:boolean,silent:boolean,zeroMemory=false) {
  const shape=silent ? '<beat speaker="inner|yuma"><text>正文</text></beat>，有反应时在 </text> 后附 <lutie_cue/>。'+silentEndingRule : beatFormat;
  const snapshot=silent ? '一帧无声的画面速写或 Yuma 留在心底的一句短语（严禁在 <snapshot> 中编造露缇台词）' : '从本场已演出的露缇对白中摘一句最鲜活的原话（或本场画面短句）';
  if (opening) {
    return shape + (zeroMemory
      ? '本轮指定 opening。开场安静铺出 8～12 幕（紧扣静水归零与水光微动，单框保持 1～2 句短句，不提旧事与旧记忆），末尾只输出 1～2 个极简物理收尾动作选项。<choices>[{"label":"动作原文","hint":"侧重"}]</choices>'
      : '本轮指定 opening。开场安静铺出 10～15 幕（从 Yuma 手记实录里具体带出本局 2～3 笔真实旧事、旧物或约定内容并与当下水边形成对照，单框保持 1～2 句轻快短句，避免脱离具体记忆的空洞描写），末尾只输出 1～2 个情感侧重真正不同的收尾动作选项，不要同义互换。<choices>[{"label":"动作原文","hint":"侧重"}]</choices>');
  }
  return shape + (zeroMemory
    ? '本轮指定 close。把玩家选的动作完整演出来，安静输出 4～6 幕落幕，不出选项。末尾附 <snapshot>'+snapshot+'</snapshot><journal>观察手记</journal>。'
    : '本轮指定 close。把玩家选的动作完整演出来，5～8 幕安静落幕，不刻意抒情、不总结意义，不出选项。末尾附 <snapshot>'+snapshot+'</snapshot><journal>观察手记</journal>。');
}
