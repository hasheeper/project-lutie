import { BODY_CUES, type EXPRESSIONS } from '../game/providers.ts';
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
  calm: '状态放松，周围的小动静都能留意到。',
  lively: '注意力活跃，对周围的声光反应快。',
  strained: '精神有点绷着，不太耐烦太吵的动静。',
  overload: '感官吃得太满，注意力很难集中，话少。',
};
export const ages = habitat.ages;

type ExpressionKey = (typeof EXPRESSIONS)[number];

const BASE_WRITER_EXPRESSIONS: readonly ExpressionKey[] = [
  'calm', 'closed', 'serious', 'curious',
  'happy', 'sparkle', 'squeeze', 'yummy',
  'puzzled', 'dizzy', 'shock', 'teary',
  'drowsy', 'blank', 'weary', 'overload',
];

const WRITER_EXPRESSION_SPECS: Record<Exclude<ExpressionKey, 'gentle' | 'sleepy'>, string> = {
  calm: '[clean] Neutral, serene default gaze with soft mint breathing. Natural everyday looking/listening; use for genuine quiet stillness, NOT as a lazy fallback for every beat.',
  closed: '[clean] Gently closed crescent smiling eyes, relaxed brows, faint blush, closed-lip smile (no ♪ note). Quiet eyes-closed calm or listening—keep eyes open (calm/curious/humble/happy) when looking at Yuma or peeking over.',
  serious: '[clean] Steady focused gaze, earnest knitted brows, and a small straight mouth. Concentrating intently, observing closely, or holding firm on a calm point.',
  curious: "Attentive head-tilt, asymmetric questioning brows, small 'o' mouth, floating mint '?' bubble. Asking, noticing a new sound/light/object, leaning in to check.",
  happy: 'Bright crescent-eye smile, open happy mouth, peach blush, floating rose musical note (♪). Genuine joy, warm everyday smiling, or laughing happily with Yuma (use \'closed\' for quiet eyes-closed serenity).',
  sparkle: "Starry-eyed fascination with glowing star highlights, small 'o' mouth, floating star sparkle (✦). Mesmerized by light, prisms, shiny objects, or sudden wonder.",
  squeeze: "Tightly squeezed '><' eyes, happy cat mouth (ω), rosy blush, cozy shoulder tuck, floating water-heart (♥). Being patted, playfully pampered, or melting in cute delight.",
  yummy: 'Dewy expectant eyes, soft drooping brows, cute tongue-out smile, honey star sparkles. Eager for a sweet treat, tasty snack, or warm refreshing water.',
  humble: 'Soft drooping brows, gently lowered gaze, small quiet smile, floating water-ripple mark. Calm caring or quiet reassurance (use sparingly for genuine warm moments, not routine replies).',
  shy: "High-intensity flustered blush: full pink hatched cheeks, worried brows, tiny wavy 'awawa' mouth, rose fluster splashes, BOTH ARMS tucked bashfully behind her back. Overwhelmed by praise, sudden closeness, or acute embarrassment.",
  wink: "One eye closed in a crisp smile arc, light open laugh, playful tilt, golden star glint (✦). Lighthearted teasing or cheeky banter ('Caught you' / 'Leave it to me')—use sparingly.",
  pout: "Inflated puffed cheeks ('-(' mouth), serious brows, turned-away sideways glance, floating rose puff cloud. Small sulk, playful jealousy, or quietly tugging Yuma's attention back.",
  deadpan: "[clean] Flat half-lidded stare ('jitome') with fixed unmoving cool pupils, flat brows, straight mouth. Dryly pointing out an excuse or contradiction, unimpressed silent stare ('Really now...?').",
  huff: "Serious focused eyes, knitted brows, pressed/bitten lip, visible coral anger-vein mark (💢). Playfully indignant or clearly miffed at being brushed off—only when annoyance visibly flares (use 'serious' without 💢 for calm focus).",
  puzzled: "Furrowed worried brows, slightly downturned uncertain lip, floating '···' water dots. Confused, tilting her head over something she can't quite grasp.",
  sheepish: "Eyes dart aside then sneak a peek back, worried brows, wavy mouth, arms lightly tucked in, ice-blue sweatdrop (💧) at temple. ONLY when caught red-handed in a small mistake, teased about a slip-up, or guilty peeking—NOT for mild shyness or normal pauses.",
  dizzy: 'Swirling dizzy eyes (@_@), wavy mouth, off-balance sway, spinning lilac spiral mark. Overwhelmed by too much info at once, bewildered, or playfully spun out.',
  shock: "Wide startled eyes, high brows, gasping 'O' mouth, floating coral '!' mark. Sudden noise, unexpected movement, or mild fright.",
  teary: 'Glistening teary eyes with a slipping tear drop, drooping sad brows, trembling downturned mouth. Hurt, lonely, emotionally shaken, or stinging dryness.',
  drowsy: "Half-lidded sleepy eyes, drooping brows, tiny breathy 'o' mouth, gentle nod, floating 'Zzz' sleep bubbles. Genuinely getting sleepy or dozing in warm water (do NOT use for awake tenderness—use 'closed' so Zzz won't break the mood).",
  weary: "Tired watery eyes, sad brows, pale cool cheeks, flat mouth, small ice-blue sigh bubbles. Fatigued and pushing through dryness, heavy strain, or late-cycle exhaustion (colder and sighing, unlike cozy 'drowsy').",
  blank: '[clean] Highlight-less vacant gaze, flat brows, straight mouth. Zoning out, dazed stillness, or mildly dehydrated spacing-out.',
  overload: 'Heavy dark forehead pressure shadow, vacant eyes, sad brows, pale cheeks, lilac stress lines, tense trembling posture. Acute sensory or pressure overload.',
  hollow: '[clean] Dim unfocused gaze, pale cheeks, faint fading glow. Late-cycle (Year 7-8) memory thinning or quiet withdrawal.',
};

const WRITER_EXPRESSION_SECTIONS: readonly (readonly [string, readonly (keyof typeof WRITER_EXPRESSION_SPECS)[]])[] = [
  ['# 🟢 Daily Basics, Warmth & Focus', ['calm', 'closed', 'serious', 'curious', 'humble']],
  ['# ✨ Joy, Sparkle & Playful', ['happy', 'sparkle', 'squeeze', 'yummy', 'wink', 'shy']],
  ['# 🫧 Stubbornness, Dry Wit & Mild Annoyance', ['pout', 'deadpan', 'huff']],
  ['# 💧 Confusion, Awkwardness, Startle & Fragile', ['puzzled', 'sheepish', 'dizzy', 'shock', 'teary']],
  ['# 💤 Drowsy, Weary, Blank, Overload & Fading', ['drowsy', 'weary', 'blank', 'overload', 'hollow']],
];

export function writerExpressionsFor(voice?: SceneVoice): readonly (keyof typeof WRITER_EXPRESSION_SPECS)[] {
  if (!voice) return Object.keys(WRITER_EXPRESSION_SPECS) as (keyof typeof WRITER_EXPRESSION_SPECS)[];
  const allowed = new Set<keyof typeof WRITER_EXPRESSION_SPECS>(BASE_WRITER_EXPRESSIONS as readonly (keyof typeof WRITER_EXPRESSION_SPECS)[]);
  if (voice.tier === 3) {
    allowed.add('humble');
    if (!voice.waning) {
      allowed.add('shy');
      allowed.add('huff');
      allowed.add('sheepish');
      if (voice.archetype === 'clingy') {
        allowed.add('pout');
      } else if (voice.archetype === 'candid') {
        allowed.add('deadpan');
        allowed.add('wink');
      } else {
        allowed.add('pout');
        allowed.add('deadpan');
      }
    }
  }
  if (voice.waning) allowed.add('hollow');
  return WRITER_EXPRESSION_SECTIONS.flatMap(([, keys]) => keys.filter(key => allowed.has(key)));
}

const MATRIX_BODY_AND_STAGE = `Body_Cues_Matrix (body):
  # Open & Attentive
  rest: "Relaxed neutral floating posture."
  open: "Arms gently spreading open, welcoming, comfortable breathing."
  peek: "Curious head-tilt leaning closer to look or inspect."
  pause: "Still attentive halt, listening or hesitating mid-thought."

  # Lively & Responsive
  bounce: "Buoyant joyful upward lift and crisp happy bounce."
  nod: "Lutie's affirmative reply or recognition, after the other speaker finishes."
  double: "Bright double-beat perk/affirmation when genuinely lit up."
  nestle: "Shy cozy shoulder-tuck leaning softly inward (pairs well with squeeze/happy)."

  # Recoil, Droop & Deep
  flinch: "Crisp startled recoil pulling slightly back (pairs well with shock)."
  shake: "Lutie's negative reply, refusal or correction, after the other speaker finishes."
  sway: "Soft off-balance sway when dizzy or drifting."
  droop: "Low sinking posture with drooping shoulders (pairs well with teary/weary)."
  brace: "Guarded shoulder-tuck bracing against heavy pressure (pairs well with overload/weary)."
  sleep: "Slow deep-water resting sway (pairs well with drowsy)."

Stage_Channels:
  glow: "steady (calm breathing) | soft (gentle dim light) | warm (cozy warmth) | pulse (lively emotional pulse) | bright (clear radiant gleam) | flicker (wavering/startled/unstable)."
  pulse: "true triggers a bioluminescent bell pulse for delight, glass contact, or emotional stir; false otherwise."
  glass: "Default false. True only when Lutie deliberately places her palm against the observation pane separating her from Yuma in this beat."
</matrix>`;

export function performanceMatrixFor(voice?: SceneVoice): string {
  const allowed = new Set(writerExpressionsFor(voice));
  const exprBlocks = WRITER_EXPRESSION_SECTIONS.flatMap(([heading, keys]) => {
    const picked = keys.filter(key => allowed.has(key));
    if (!picked.length) return [];
    return ['  ' + heading, ...picked.map(key => `  ${key}: "${WRITER_EXPRESSION_SPECS[key]}"`), ''];
  });
  return [
    '<matrix>',
    'All channels describe Lutie, regardless of speaker. Omit unchanged expression and glow. Use only the keys below.',
    'Note the visual distinction: [clean] expressions have NO comic mark (ideal for quiet, tender, or serious scenes); marked expressions display a visible floating gel mark (♪ / ✦ / ? / ♥ / 💢 / puff / 💧 / Zzz / etc.) or distinct arm posture—match their energy to the beat.',
    '',
    'Expressions_Matrix (expr):',
    ...exprBlocks,
    MATRIX_BODY_AND_STAGE,
  ].join('\n');
}

export const performanceMatrix = performanceMatrixFor();

export const statusGuidance = `<status_guidance>
Physiology (hydration, pressure) and age stage act as natural background state—they color how Lutie reacts to what is happening right now, never replacing the scene's actual activity or forcing Yuma into soothing/bedtime talk.
Drowsy / Weary / Blank / Overload / Hollow expressions fit genuine fatigue, dry discomfort, heavy strain, or late-cycle fading.
Avoid repeating the exact same expr + body on consecutive beats when the moment shifts; let Lutie's face and body react continuously like a live visual novel sprite.
</status_guidance>`;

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

export const beatFormat = '<beat speaker="inner|yuma|lutie|npc"><text>正文</text><exp-think>露缇此刻的表里情绪与选态理由</exp-think><lutie_cue/></beat> 可多幕交错。speaker 标记文字视角，lutie_cue 只控制露缇。可选属性为 expr、body、glow、pulse、glass，按需填写。来客说话用 speaker="npc" 并附 name 和可选 silhouette。';

export const expRule = `<exp_rule>
【露缇 AVG 分幕与表情差分规则】
1. speaker 只标记文字的说话者或视角。Yuma 是第一人称 POV，没有立绘和表情差分。所有 <lutie_cue> 都只控制画面中的露缇。
2. 角色与旁白严格分离：
   - speaker="inner"：纯旁白与 Yuma 念头，保持轻快短句，一幕聚焦一个清晰镜头，长景拆成多幕衔接。
   - speaker="yuma"：Yuma 说出口的纯台词（保持自然短口语）。
   - speaker="lutie"：露缇说出口的纯台词（保持省去自称、清透直白的自然口语）。
   - speaker="npc"：仅在场景确有外部人物（外出摊主/船员/同僚，或事件卡明确安排的访客）开口时克制使用，需附 name="简短称呼"，在场露面时附 silhouette="researcher|courier|vendor|felinid|envoy"（离场时在旁白幕附 silhouette="none"；仅隔门传声可省略 silhouette）。访客说话同样简短鲜活、带出自己的说话习惯与眼前动作，背景融在举动里而不集中科普，把戏眼留给两人。室内双人独处严禁无故塞入 NPC。
3. 旁白描述环境、Yuma 的动作或念头时，默认用 <lutie_cue/> 延续露缇的神情。只有真的平静下来才写 expr="calm"。动作和闪光只在当幕发生。默认手臂自然放下，只有隔窗且露缇主动把手掌贴上玻璃时才写 glass="true"。
4. 听别人说话时，露缇可以自然地看过去、迟疑或保持原来的神情。点头 nod、摇头 shake 表达她听完后的态度，放在她回应的那一刻。她也可以只用眼神或一句话回答。
   例：yuma「你还想留在这里吗？」配 <lutie_cue/>。下一幕可选 lutie「……嗯。」配 <lutie_cue expr="closed" body="nod"/>，或 inner「她轻轻摇了摇头。」配 <lutie_cue body="shake"/>。
5. 每幕依次输出 <text>、<exp-think>（简短拆解露缇此刻的表层反应、藏不住的小心思与情绪强弱，并据此选定最贴合且不撞漫符的差分）和 <lutie_cue .../>（取自 <matrix> 白名单）。
</exp_rule>`;

const WHISPER_EXPRESSION_LABELS: Record<keyof typeof WRITER_EXPRESSION_SPECS, string> = {
  calm: '平静常态',
  closed: '闭眼弯月浅笑·静静感受时用',
  serious: '冷静专注',
  deadpan: '平涂盯视无语',
  blank: '放空发呆',
  hollow: '晚年失焦暗淡',
  happy: '弯月开心笑·音符♪',
  sparkle: '星瞳惊艳·星芒✦',
  curious: '歪头好奇·问号?',
  squeeze: '眯眼猫嘴撒娇·水心♥',
  yummy: '吐舌馋嘴·金星',
  wink: '俏皮单眼笑·星芒',
  humble: '柔垂温柔包容浅笑·水珠涟漪',
  shy: '满脸红晕背手慌乱·水花',
  sheepish: '心虚抓包偷瞄·汗滴💧',
  pout: '鼓腮斜睨小别扭·气团',
  huff: '较真小恼咬唇·怒筋💢',
  puzzled: '皱眉困惑·省略水珠',
  dizzy: '晕眩螺旋眼',
  shock: '受惊圆睁·叹号!',
  teary: '含泪委屈·泪珠',
  drowsy: '半眯犯困·Zzz',
  weary: '疲惫强撑·叹气泡',
  overload: '过载暗影·应激线',
};
const WHISPER_EXPRESSION_GROUPS: readonly (readonly [string, readonly (keyof typeof WRITER_EXPRESSION_SPECS)[]])[] = [
  ['无漫符微表情', ['calm', 'closed', 'serious', 'deadpan', 'blank', 'hollow']],
  ['明快与亲近', ['happy', 'sparkle', 'curious', 'squeeze', 'yummy', 'humble', 'wink']],
  ['害羞别扭与小脾气', ['shy', 'sheepish', 'pout', 'huff']],
  ['困惑受惊与倦意', ['puzzled', 'dizzy', 'shock', 'teary', 'drowsy', 'weary', 'overload']],
];
function whisperExpressionGuide(voice?: SceneVoice) {
  const allowed = new Set(writerExpressionsFor(voice));
  return WHISPER_EXPRESSION_GROUPS
    .flatMap(([group, keys]) => {
      const picked = keys.filter(key => allowed.has(key));
      return picked.length ? [group + '：' + picked.map(key => `${key}(${WHISPER_EXPRESSION_LABELS[key]})`).join('、')] : [];
    })
    .join('；');
}

// 固定声线和协议。低语示例由 personaText 的低语模板按阶挂载。
export function whisperPrompt(cycle: number, stylePrompt: string, includeAge = true, voice?: SceneVoice) {
  return [
    writer.whisper,
    includeAge && '此刻的年纪可以这样理解：' + ages[cycle - 1],
    '可用表情（按情绪强弱与漫符选用）：' + whisperExpressionGuide(voice) + '。可用动作：' + BODY_CUES.join('、') + '。',
    'lutie_cue 只控制露缇。探头打招呼（peek）或隔窗望着 Yuma 时保持睁眼，closed 留给闭眼回味或贴窗静静感受；回答 Yuma 时可用 nod 肯定、shake 否定。默认双手放松，只有露缇主动贴上观察窗时才用 glass="true"。',
    stylePrompt.trim(),
  ].filter(Boolean).join('\n');
}


// 普通房间文笔校读稿 · Opus 5.5
export const roomPerspective = writer.room;
export const roomVoice = [
  roomPerspective,
  '每轮结尾给出二到三个真正不同方向的下一步意图。当这件小事有了落点就收束，留下一句露缇在这次相处中说过的话，并附上 Yuma 的一则观察手记。',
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
export const groundedChoices = '选项须推动具体话题、旧事或情绪变化；不用通用隔窗手势或“挪半寸台灯/偏折页”这类无推进微操凑数。';
export function knotOpeningRule(starName: string, frozen: boolean) {
  const ref = frozen ? '此刻触及的那份模糊牵挂（已结霜失词，勿说原名）' : `「${starName}」`;
  return `【心结第 0 轮 · 禁抛留放问卷】本场围绕${ref}的心结展开。露缇神志清醒，只借眼前 1 件具体小事起手（想照从前那样做或提起这件事，却发觉退潮后力不从心、心里发紧）；不把多件旧事塞进同一句报菜名或演成胡言乱语，不开场问“还要不要留着”。`;
}
export function knotPushbackCue(starName: string, frozen: boolean, direction: 'keep' | 'release' | 'free') {
  const ref = frozen ? '这份已模糊的牵挂（勿说原名）' : `「${starName}」`;
  const detailGuard = frozen
    ? '该词已结霜，只借关联旧物或触感，勿说原词'
    : '只取本局亲历真事，不编造、不串报多项旧事';
  if (direction === 'release') {
    return `【心结第 1 轮 · 释放阻力与反问周旋】玩家试探劝她别再为了守住${ref}硬扛。严禁露缇一秒顺从！她心里不舍得，只搬出本局最在意的那 1 件具体真事（${detailGuard}）直白反问：“要是以后真的慢慢忘了，那以前一起……是不是就全白费了？”双方说日常人话，不念“整团旧事/顺水淡掉”类抽象词。`;
  }
  if (direction === 'keep') {
    return `【心结第 1 轮 · 留存吃力与减负周旋】玩家试探陪她留住${ref}。不要一句口号就轻松保住：露缇坦白样样照旧抓紧实在吃力，两人用平常人话商量只留眼前最顺手的一小件、别的先不管。`;
  }
  return `【心结第 1 轮 · 必有反问周旋】玩家刚自由回应了${ref}。严禁露缇一秒顺从解开！若玩家劝她松手，搬出 1 件本局真事（${detailGuard}）不舍反问；若玩家陪她留住，流露全都要守的吃力感、商量只留最核心的一小件；暂未表态则顺着聊。`;
}
export function knotChoiceRule(starName: string, frozen: boolean, stage: 'probe' | 'commit' = 'commit') {
  const ref = frozen ? '此刻触及的模糊牵挂（勿说已忘词名）' : `围绕「${starName}」的心结`;
  if (stage === 'probe') {
    return `【心结初步试探选项】${ref}（试探阶段）。<choices> 给 3 项：1 项 "knot":"keep"（顺着留住的方向陪她试试），1 项 "knot":"release"（心疼地劝她别为这件事硬扛、以后记不全也没关系，勿写成“今晚先回暗槽睡一觉”），1 项无 knot（暂不表态）。前两项 label（6～14 字）与 hint（4～12 字）用日常口吻，不写“挽留/释怀/立锚/放生/减压”等系统词。`;
  }
  return `【心结最终落定选项】现在对${ref}作最终取舍（选 1 项会减负守住核心一处；选 2 项会真正松手让它随晚潮慢慢淡忘）。<choices> 给 3 项：1 项 "knot":"keep"（商定只留最核心的一小件陪她守着），1 项 "knot":"release"（正面回应不舍，坦白说哪怕以后真的淡忘了、这些日子我替你记着没有白过，别承诺“睡一觉不会散”），1 项无 knot（再多聊几句）。前两项 label（6～14 字）与 hint（4～12 字）用日常口吻，不写系统词。`;
}
export function knotResolvedCue(choice: 'keep' | 'release') {
  return choice === 'keep'
    ? '【心结落定 · 减负留存】玩家决定只留商定好的那一小件陪她守着。露缇紧绷感松下来，保有晚年小心护着的平实分量，不再出心结选项；余韵落稳时可附 <suggest_close>true</suggest_close>。'
    : '【心结落定 · 讲通后的真正放手】玩家决定松手让这颗星随晚潮慢慢淡忘。露缇听进去了“这些日子我替你记着、没有白过”，心里那股硬撑劲真正松开——不是“回暗槽睡一觉”，也严禁说出“不会散 / 睡醒再念一遍 / 去不去都不要紧 / 水暖和就很安稳”的套话；余味落在身体松快下来、心里留有一丝安静的空缺感。不再出心结选项；余韵落稳时可附 <suggest_close>true</suggest_close>。';
}
export const reunionDirection = '写重逢时只写此刻身体认出的熟悉感，至于她从哪一世归来，留在她自己也不知道的地方，不要点破。';
export const endingDirection = '遵循舞台卡的语气，写 Yuma 与露缇相处的最后片刻，让告别、留下或干预各自承载应有的分量，措辞不评判玩家的选择。';
export const budDirection = '借眼前一件具体小事牵出亲星之间的联系，让那个尚未成形的新念头在互动里慢慢浮出来，留给双方一起辨认。';
export const archiveDirection = '为这段尾声留下一条观察者批注（gmNote），区分玩家选定的行动和演出中 Yuma 的回应，从实际发生的事落笔；同时可选整理本局纪事（runChronicle：一句总纲 headline + 若干条按实演分量沉淀的编号小故事 entries[{index,keywords,story}]，条数不限、只采实证留影/已识信物/玩家选择与已兑现约定，严禁编造或收录未实现心愿）。';
const colorGuide = 'P 是身体辨出的光、声音与触感，K 是学到的名称、联系与知识，M 是意愿、自我和对另一个心灵的理解。日常器物、光水声触与认物记名应以 P、K 为主（M 可为 0 或极少）；只有真正触及自我意识、主动意愿、边界或彼此心意确认时，才赋予明显 M。让三种成分随这个词的来历自然克制配色。';
export const openingDirection = '先避开近两三场刚用过的物件与动作，排掉流于过场的第一稿，借本局真实旧事、未了约定或眼前反差立起具体起手小事；简报只写 2～3 句直白现场事实（站位、眼前状况与露缇起手动作），不替写手写情绪词或生理反应，不编排后续脚本或下写作元指令。';
export const endingOpeningDirection = '终局不是日常场，严禁套用“避开近两三场物件”去屏蔽本局核心意象。先通读「本局事实摘要」「未了事项」与核心星的诞生/留影记录，主动回收 2～3 笔本局最有分量的具体旧事、旧物或具体约定内容（说清当年到底约定过什么、留过什么记号），自然立进给写手的现场事实（direction）里，绝不写脱离本局记忆的抽象空壳。注意区分视角：随退潮忘词的是露缇，不是 Yuma 和写了八年的观测本；Yuma 翻阅旧页时能清清楚楚看见具体旧事，露缇只按她真实留存的词与身体习惯回应。简报保持 2～4 句具体可感的现场事实，不替写手写抒情总结或剧本台词。';
export const stillWaterOpeningDirection = '《如初》的核心是彻底的静与干净的归零，不翻旧账、不回收旧物与旧约定。简报只写 2～3 句极简现场事实（深夜或微蓝清晨主水池、合上的旧观测本与透明初生凝体随窗光微动），不替写手写抒情总结或剧本台词。';
export const sceneDirection = '「选择」记录玩家亲自输入或选定的行动，「对白」记录演出中 Yuma、露缇等角色的言行。结合两者找出露缇这次真正记住的东西。优先印证有依据的虚线，旧印象重在巩固，另挑最鲜明的新关系与感受，有触动才给灵感。'+colorGuide;
export const seasonDirection = '整理这一季留下的变化。循着新连线、低语和旧梦看看哪些词变清楚了，哪些关系还适合留着酝酿。可为伴星命名、让一颗成熟伴星升为主星、给星留下观察者批注，留下一季还可以继续的线索。这是一页星图记录，无需写戏。'+colorGuide;

export const silentEndingRule = '严禁出现 <beat speaker="lutie">，仅用 inner 独白、克制的 yuma 轻语和 <lutie_cue> 水波微光物理响应。';
export function ritualFormat(opening:boolean,silent:boolean,zeroMemory=false) {
  const shape=silent ? '<beat speaker="inner|yuma"><text>正文</text><lutie_cue/></beat>。'+silentEndingRule : beatFormat;
  const snapshot=silent ? '一帧无声的画面速写或 Yuma 留在心底的一句短语（严禁在 <snapshot> 中编造露缇台词）' : '留影原句';
  if (opening) {
    return shape + (zeroMemory
      ? '本轮指定 opening。开场安静铺出 8～12 幕（紧扣静水归零与水光微动，单框保持 1～2 句短句，不翻旧账、不硬塞旧记忆），末尾只输出 1～2 个极简物理收束动作选项。<choices>[{"label":"动作原文","hint":"侧重"}]</choices>'
      : '本轮指定 opening。开场从容铺足 10～15 幕（从 Yuma 手记实录里具体带出本局 2～3 笔真实旧事、旧物或约定内容并与当下水边形成对照，单框仍保持 1～2 句轻快短句，绝不写脱离具体记忆的空洞口号），末尾只输出 1～2 个有真正不同情感侧重的物理告别/收束动作选项（严禁写成“先 A 再 B / 先 B 再 A”的同义顺序互换）。<choices>[{"label":"动作原文","hint":"侧重"}]</choices>');
  }
  return shape + (zeroMemory
    ? '本轮指定 close。把玩家所选原文落实到动作，安静输出 4～6 幕落幕，不出选项。末尾附 <snapshot>'+snapshot+'</snapshot><journal>观察手记</journal>。'
    : '本轮指定 close。把玩家所选原文落实到动作，从容输出 5～8 幕把情感与余韵稳稳落透，不出选项。末尾附 <snapshot>'+snapshot+'</snapshot><journal>观察手记</journal>。');
}
